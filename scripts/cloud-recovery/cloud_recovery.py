#!/usr/bin/env python3
"""Offline, fail-closed recovery verifier. Never contacts provider, installs or copies credentials."""
import argparse
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import sys
import zipfile

JS_PINS = {"bun": "1.5.0", "@patchgg/cli": "2.14.1", "@sparticuz/chromium": "158.0.1", "playwright-core": "1.66.1"}
PY_PINS = {"shapely": "2.2.0", "trimesh": "5.2.6"}
HEX = re.compile(r"^[0-9a-f]{64}$")
COMMIT = re.compile(r"^[0-9a-f]{40}$")
REPO = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
SLUG = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$")
KINDS = {"source","donor","checkpoint","toolchain-lock","registry","evidence"}
LIMIT = 8 * 1024 * 1024
BUFFER = 1024 * 1024
BLOCKED_DIRS = {".git", ".ssh", ".aws", ".pch", ".config", ".kaggle", ".gnupg", ".credentials"}
BLOCKED_NAME = re.compile(r"(?i)(^|[._-])(credentials?|secrets?|access[_-]?token|refresh[_-]?token|api[_-]?key|session[_-]?cookie|device[_-]?code|private[_-]?key)([._-]|$)")
BLOCKED_TEXT = re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{25,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}|(?i:authorization:\s*bearer\s+[a-z0-9_-]{20,})")
SCAN_EXT = {".json",".txt",".md",".py",".js",".ts",".yaml",".yml",".ini",".toml",".cfg",".conf",".csv",".xml",".lock",".sh",".ps1"}
class RecoveryError(ValueError): pass

def require(condition, reason):
    if not condition:
        raise RecoveryError(reason)

def validate_digest(v):
    require(isinstance(v,str) and HEX.fullmatch(v), "Expected lowercase SHA-256")
    return v

def validate_repo(repo, commit):
    require(isinstance(repo,str) and REPO.fullmatch(repo) and all(x not in (".","..") for x in repo.split("/")), "Expected owner/repository")
    require(isinstance(commit,str) and COMMIT.fullmatch(commit), "Expected full 40-hex Git commit")

def safe_name(name, basename=False):
    require(isinstance(name,str) and 0<len(name)<=512 and "\\" not in name and ":" not in name and "\x00" not in name and not name.startswith("/"), "Unsafe relative name")
    parts = name.split("/")
    require(all(p not in ("", ".", "..") and not p.endswith((" ",".")) for p in parts), "Unsafe path component")
    for p in parts:
        q=p.casefold()
        require(q not in BLOCKED_DIRS and not q.startswith(".env") and q not in (".netrc",".npmrc",".pypirc","id_rsa","id_ed25519","kaggle.json","auth.json","cookies.json") and not BLOCKED_NAME.search(q) and not q.endswith((".pem",".pfx",".p12",".key")), "Sensitive filename rejected")
        require(not re.match(r"(?i)^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)",p), "Reserved device filename")
        require(not any(ord(c)<32 or ord(c)==127 for c in p), "Control character in path")
    require(not basename or len(parts)==1, "Artifact names must be basenames")
    return PurePosixPath(*parts)

def regular(path):
    require(path.is_file() and not path.is_symlink(), "Expected regular local file")
    return path

def base_dir(path):
    require(path.is_absolute() and path.is_dir() and not path.is_symlink() and path.resolve()==path, "Use existing canonical absolute input directory")
    return path

def unique_json(data):
    def pairs(rows):
        out={}
        for k,v in rows:
            require(k not in out,"Duplicate JSON key")
            out[k]=v
        return out
    require(len(data)<=LIMIT,"Manifest too large")
    try:
        return json.loads(data,object_pairs_hook=pairs)
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise RecoveryError("Invalid manifest JSON") from None

def stream_hash(src, path_name, dst=None):
    h=hashlib.sha256();size=0;tail=b""
    scan=PurePosixPath(path_name).suffix.casefold() in SCAN_EXT
    while True:
        b=src.read(BUFFER)
        if not b: break
        if scan:
            require(not BLOCKED_TEXT.search(tail+b),"Possible credential content rejected")
            tail=b[-512:]
        h.update(b);size+=len(b)
        if dst is not None: dst.write(b)
    return h.hexdigest(),size

def check_file(path, digest, length=None):
    validate_digest(digest)
    with regular(path).open("rb") as f:
        actual,n=stream_hash(f,path.name)
    require(actual==digest,"File SHA mismatch")
    if length is not None: require(type(length)is int and length>=0 and n==length,"File size mismatch")
    return {"sha256":actual,"bytes":n}

def load_manifest(path,expected):
    require(regular(path).stat().st_size<=LIMIT,"Manifest too large")
    data=path.read_bytes()
    require(not BLOCKED_TEXT.search(data),"Possible credential content rejected")
    require(hashlib.sha256(data).hexdigest()==validate_digest(expected),"Manifest SHA mismatch")
    return unique_json(data)

def git_read(repo_dir, expected_repo, expected_commit):
    validate_repo(expected_repo,expected_commit)
    base_dir(repo_dir)
    def run(*args):
        # No networking, shell execution, credential printing or copied auth config.
        p=subprocess.run(["git","--no-optional-locks","-c","core.fsmonitor=false","-C",str(repo_dir),*args],capture_output=True,text=True,timeout=25)
        require(p.returncode==0,"Git verification failed")
        return p.stdout.strip()
    require(run("rev-parse","--show-toplevel")==str(repo_dir),"Git directory is not checkout root")
    require(run("rev-parse","--verify","HEAD")==expected_commit,"Unexpected Git commit")
    url=run("config","--local","--get","remote.origin.url")
    pattern=r"(?:https://github\.com/|git@github\.com:)([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+?)(?:\.git)?"
    match=re.fullmatch(pattern,url)
    require(match and match.group(1).casefold()==expected_repo.casefold(),"Unexpected or credential-bearing Git origin")
    require(not run("status","--porcelain","--untracked-files=no"),"Tracked Git files are dirty")
    return {"repository":expected_repo,"commit":expected_commit,"trackedClean":True}

def parse_members(m, field=None):
    if field is not None:
        require(isinstance(field,str) and isinstance(m,dict) and field in m,"Expected manifest members field")
        m=m[field]
    require(isinstance(m,dict) and m,"Missing per-member manifest")
    known=set();out={}
    for name,v in m.items():
        safe_name(name);fold=name.casefold()
        require(fold not in known,"Casefold member duplicate")
        known.add(fold)
        require(isinstance(v,dict) and set(v)=={"sha256","bytes"},"Invalid manifest member")
        validate_digest(v["sha256"]);require(type(v["bytes"])is int and v["bytes"]>=0,"Invalid member size")
        out[name]=v
    return out

def verify_zip(path, spec, source_root, extract=None):
    # Member manifest is either an explicitly named internal file or a separately SHA-bound supplied sidecar.
    require(isinstance(spec,dict) and set(spec)<= {"manifestMember","manifestSidecar","membersField","maxUncompressedBytes"},"Invalid ZIP specification")
    internal=spec.get("manifestMember");side=spec.get("manifestSidecar")
    require(bool(internal)!=bool(side),"Select one ZIP inventory source")
    cap=spec.get("maxUncompressedBytes")
    require(type(cap)is int and 0<cap<=200*1024**3,"Explicit bounded ZIP size required")
    if internal: safe_name(internal)
    else:
        require(isinstance(side,dict) and set(side)=={"filename","sha256"},"Invalid sidecar inventory")
        safe_name(side["filename"],True)
        sidepath=source_root/side["filename"]
        m=load_manifest(sidepath,side["sha256"])
    try: z=zipfile.ZipFile(path)
    except zipfile.BadZipFile: raise RecoveryError("Invalid ZIP") from None
    with z:
        entries=z.infolist();seen=set();files={};directories=set();total=0
        require(0<len(entries)<=250000,"ZIP entry limit")
        for i in entries:
            require(i.orig_filename==i.filename,"Unsafe ZIP original name")
            name=i.filename.rstrip("/") if i.is_dir() else i.filename
            safe_name(name);fold=name.casefold()
            require(fold not in seen,"Duplicate/casefold ZIP entry")
            seen.add(fold)
            mode=(i.external_attr>>16)&0xffff
            typ=stat.S_IFMT(mode)
            require(typ in (0,stat.S_IFDIR,stat.S_IFREG) and not i.flag_bits&1,"Nonregular/encrypted archive member")
            require(i.is_dir() or typ!=stat.S_IFDIR,"Malformed ZIP file type")
            if i.is_dir(): directories.add(name);continue
            require(typ!=stat.S_IFLNK,"Symbolic-link archive member")
            total+=i.file_size
            require(total<=cap,"ZIP uncompressed size cap exceeded")
            files[name]=i
        # Reject file/directory prefix collision (including case-insensitive filesystems).
        filefold={x.casefold() for x in files}
        for name in set(files)|directories:
            parts=name.split("/")
            require(not any("/".join(parts[:j]).casefold() in filefold for j in range(1,len(parts))),"ZIP file/dir collision")
        if internal:
            require(internal in files and files[internal].file_size<=LIMIT,"Missing/oversized embedded manifest")
            raw_inventory=z.read(internal);require(not BLOCKED_TEXT.search(raw_inventory),"Possible credential content rejected");m=unique_json(raw_inventory)
        members=parse_members(m,spec.get("membersField"))
        require(set(files)==set(members)|({internal}if internal else set()),"Member inventory mismatch")
        for name,rec in members.items():
            i=files[name];require(i.file_size==rec["bytes"],"Member size mismatch")
            # Reading entire ZipExtFile checks CRC; SHA is independent.
            try:
                with z.open(i) as src:
                    if extract is None: dig,n=stream_hash(src,name)
                    else:
                        target=extract/safe_name(name)
                        target.parent.mkdir(parents=True,exist_ok=True)
                        with target.open("xb") as dst:dig,n=stream_hash(src,name,dst)
            except zipfile.BadZipFile: raise RecoveryError("ZIP CRC failure") from None
            require(dig==rec["sha256"] and n==rec["bytes"],"Member digest mismatch")
        # Retain embedded manifest verbatim alongside extracted members.
        if extract is not None and internal:
            target=extract/safe_name(internal);target.parent.mkdir(parents=True,exist_ok=True)
            with target.open("xb") as f:f.write(z.read(internal))
        return {"verifiedMembers":len(members),"uncompressedBytes":total,"crcAndSha":True}

def validate_manifest(m,repo,commit):
    validate_repo(repo,commit)
    require(isinstance(m,dict) and set(m)=={"schemaVersion","repository","commit","requiredKinds","artifacts"} and m["schemaVersion"]==1,"Unsupported recovery manifest")
    require(m["repository"]==repo and m["commit"]==commit,"Manifest Git identity mismatch")
    rows=m["artifacts"]
    require(isinstance(rows,list) and 0<len(rows)<=500,"Missing artifact list")
    used=set();provided=set();kinds=set()
    for a in rows:
        require(isinstance(a,dict) and set(a) in ({"name","filename","kind","bytes","sha256"},{"name","filename","kind","bytes","sha256","zip"}),"Invalid artifact record")
        name=a["name"];require(isinstance(name,str) and SLUG.fullmatch(name),"Invalid artifact label")
        safe_name(name,True);safe_name(a["filename"],True)
        require(name.casefold() not in used and a["filename"].casefold() not in provided,"Duplicate artifact label or provided filename")
        used.add(name.casefold());provided.add(a["filename"].casefold())
        require(isinstance(a["kind"],str) and a["kind"]in KINDS,"Unsupported artifact kind");kinds.add(a["kind"])
        require(type(a["bytes"])is int and a["bytes"]>=0,"Invalid artifact size");validate_digest(a["sha256"])
        require(("zip"in a)==a["filename"].casefold().endswith(".zip"),"ZIP archives require explicit inventory")
    required=m["requiredKinds"]
    require(isinstance(required,list) and bool(required) and all(isinstance(k,str) and k in KINDS for k in required) and set(required)<=kinds,"Required artifact kind missing")
    return rows

def verify_inputs(rows, source_root):
    results=[]
    for a in rows:
        path=source_root/a["filename"]
        r={"name":a["name"],"filename":a["filename"],"kind":a["kind"],**check_file(path,a["sha256"],a["bytes"])}
        if "zip"in a:r["zip"]=verify_zip(path,a["zip"],source_root)
        results.append(r)
    return results

def write_new(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("xb") as f:f.write(data)

def json_bytes(obj):
    return (json.dumps(obj,sort_keys=True,indent=2)+"\n").encode()

def recipe_files():
    return {
       "toolchain/package.json":json_bytes({"name":"private-recovery-toolchain","version":"1.0.0","private":True,"dependencies":JS_PINS}),
       "toolchain/requirements.txt":"".join(f"{k}=={v}\n" for k,v in PY_PINS.items()).encode(),
    }

def require_fresh(dest,source,repo):
    require(dest.is_absolute() and dest.parent.is_dir() and dest.parent.resolve()==dest.parent and not dest.exists() and not dest.is_symlink(),"Destination must be fresh canonical absolute path with existing parent")
    require(not any(dest==p or dest.is_relative_to(p) or p.is_relative_to(dest) for p in (source,repo)),"Restore destination must be separate from inputs and Git checkout")

def restore(dest,source,repo,manifest,manifest_sha,git,rows,results):
    require_fresh(dest,source,repo)
    # mkdir is exclusive; never rename over an existing directory, never delete on failure.
    needed=sum(x["bytes"]+x.get("zip",{}).get("uncompressedBytes",0) for x in results)
    require(shutil.disk_usage(dest.parent).free>needed+20*1024*1024,"Insufficient destination disk space")
    dest.mkdir(mode=0o700,exist_ok=False)
    write_new(dest/"restore-started.txt",b"Not valid until complete-receipt.json exists and verification passes.\n")
    for a in rows:
        p=source/a["filename"];q=dest/"archives"/a["filename"]
        q.parent.mkdir(parents=True,exist_ok=True)
        with regular(p).open("rb") as inp,q.open("xb")as out:
            dig,n=stream_hash(inp,a["filename"],out)
        require(dig==a["sha256"] and n==a["bytes"],"Source changed during copy")
        if "zip"in a:
            # Preserve externally supplied inventory itself, exact SHA, not a regenerated claim.
            side=a["zip"].get("manifestSidecar")
            if side:
                sp=source/side["filename"]
                check_file(sp,side["sha256"])
                target=dest/"inventories"/a["name"]/side["filename"]
                write_new(target,sp.read_bytes())
                check_file(target,side["sha256"])
            root=dest/"restored"/a["name"]
            root.mkdir(parents=True,exist_ok=False)
            verify_zip(q,a["zip"],source,root)
    for name,b in recipe_files().items():write_new(dest/name,b)
    write_new(dest/"recovery-manifest.json",manifest)
    require(check_file(dest/"recovery-manifest.json",manifest_sha),"Manifest copy failed")
    receipt={"schemaVersion":1,"manifestSHA256":manifest_sha,"git":git,"verifiedArtifacts":results,"toolPins":{"npm":JS_PINS,"python":PY_PINS},"status":"complete-offline","paidExecution":False,"providerContact":False,"credentialsCopied":False}
    # Independent verification of extracted member files before recording completion.
    check_restored_tree(dest,rows,manifest_sha,receipt,expect_receipt=False)
    write_new(dest/"complete-receipt.json",json_bytes(receipt))
    # Start marker deliberately retained, not removed: the exact complete receipt is positive authority.
    return receipt

def check_restored_tree(dest,rows,manifest_sha,receipt,expect_receipt=True):
    base_dir(dest)
    if expect_receipt:
        observed=unique_json(regular(dest/"complete-receipt.json").read_bytes())
        require(observed==receipt,"Completion receipt mismatch")
    require(check_file(dest/"recovery-manifest.json",manifest_sha),"Restored manifest mismatch")
    for name,data in recipe_files().items():
        require(regular(dest/name).read_bytes()==data,"Tool pin recipe mismatch")
    for a in rows:
        q=dest/"archives"/a["filename"];check_file(q,a["sha256"],a["bytes"])
        if "zip"in a:
            spec=a["zip"];side=spec.get("manifestSidecar");root=dest/"restored"/a["name"];base_dir(root)
            invroot=dest/"inventories"/a["name"] if side else dest
            verify_zip(q,spec,invroot)
            with zipfile.ZipFile(q)as z:
                if side:m=load_manifest(invroot/side["filename"],side["sha256"])
                else:m=unique_json(z.read(spec["manifestMember"]))
                records=parse_members(m,spec.get("membersField"))
                for name,rec in records.items():
                    path=root/safe_name(name)
                    require(path.resolve()==path,"Unexpected symlink or alias in restored tree")
                    check_file(path,rec["sha256"],rec["bytes"])
                internal=spec.get("manifestMember")
                expected=set(records)|({internal}if internal else set())
                if internal:require(regular(root/safe_name(internal)).read_bytes()==z.read(internal),"Embedded restored manifest mismatch")
                actual=set()
                for p in root.rglob("*"):
                    require(not p.is_symlink(),"Unexpected symlink in restored tree")
                    if p.is_file():actual.add(p.relative_to(root).as_posix())
                require(actual==expected,"Restored member inventory mismatch")
    return True

def installed_tool_versions(node_modules):
    base_dir(node_modules)
    result={}
    for name,expected in JS_PINS.items():
        p=node_modules/name/"package.json"
        r=unique_json(regular(p).read_bytes());found=r.get("version")
        require(found==expected,"Installed npm pin mismatch")
        result[name]=found
    for name,expected in PY_PINS.items():
        try:found=importlib.metadata.version(name)
        except importlib.metadata.PackageNotFoundError:raise RecoveryError("Missing Python package")from None
        require(found==expected,"Installed Python pin mismatch");result[name]=found
    return result

def resources(directory):
    memory=None
    try:memory=os.sysconf("SC_PAGE_SIZE")*os.sysconf("SC_PHYS_PAGES")
    except (ValueError,AttributeError,OSError):pass
    return {"freeBytes":shutil.disk_usage(directory).free,"hostPhysicalMemoryBytes":memory,"python":sys.version.split()[0]}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest",type=Path,required=True);p.add_argument("--manifest-sha256",required=True)
    p.add_argument("--repository",required=True);p.add_argument("--commit",required=True);p.add_argument("--git-dir",type=Path,required=True)
    p.add_argument("--input-dir",type=Path,required=True);p.add_argument("--destination",type=Path)
    modes=p.add_mutually_exclusive_group();modes.add_argument("--apply",action="store_true");modes.add_argument("--verify-restored",action="store_true")
    p.add_argument("--check-installed-toolchain",type=Path,help="Explicit node_modules path; verify installed exact npm & current Python distributions without installation")
    a=p.parse_args()
    try:
        source=base_dir(a.input_dir)
        git=git_read(a.git_dir,a.repository,a.commit)
        require(regular(a.manifest).stat().st_size<=LIMIT,"Manifest too large")
        manifest=a.manifest.read_bytes();require(not BLOCKED_TEXT.search(manifest),"Possible credential content rejected")
        require(hashlib.sha256(manifest).hexdigest()==validate_digest(a.manifest_sha256),"Manifest SHA mismatch")
        rows=validate_manifest(unique_json(manifest),a.repository,a.commit)
        results=verify_inputs(rows,source)
        report={"mode":"dry-verify/no-write/no-network","git":git,"artifacts":results,"toolPins":{"npm":JS_PINS,"python":PY_PINS},"status":"verified-inputs","resources":resources(source),"paidExecution":False,"providerContact":False,"credentialsCopied":False}
        if a.check_installed_toolchain:report["installedVersions"]=installed_tool_versions(a.check_installed_toolchain)
        if a.apply or a.verify_restored: require(a.destination is not None,"Explicit destination required")
        if a.destination is not None and not a.verify_restored:require_fresh(a.destination,source,a.git_dir)
        if a.apply:report=restore(a.destination,source,a.git_dir,manifest,a.manifest_sha256,git,rows,results)
        if a.verify_restored:
            expected={"schemaVersion":1,"manifestSHA256":a.manifest_sha256,"git":git,"verifiedArtifacts":results,"toolPins":{"npm":JS_PINS,"python":PY_PINS},"status":"complete-offline","paidExecution":False,"providerContact":False,"credentialsCopied":False}
            check_restored_tree(a.destination,rows,a.manifest_sha256,expected);report["status"]="verified-restored"
        print(json.dumps(report,indent=2))
        return 0
    except (RecoveryError,OSError,zipfile.BadZipFile,subprocess.TimeoutExpired) as e:
        # Never print raw subprocess stderr, manifest data, provider URLs, file names or credentials.
        print("Recovery HOLD: "+(str(e) if isinstance(e,RecoveryError) else type(e).__name__),file=sys.stderr);return 2
if __name__=="__main__":raise SystemExit(main())

