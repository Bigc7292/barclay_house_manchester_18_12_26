"""Local-only, standard library G13 camera manifest -> Nerfstudio dataset.
Validates PNG bytes and camera basis; no package imports, no training/network.
"""
import argparse, hashlib, json, math, re, shutil, struct
from pathlib import Path

TOL=1e-6
def require(check,msg):
    if not check: raise ValueError(msg)

def matrix_check(c,w,cv,wcv,k,width,height,p):
    for m in (c,w,cv,wcv,p):
        require(len(m)==4 and all(len(r)==4 and all(math.isfinite(x) for x in r) for r in m),"invalid matrix")
    for i in range(4):
        for j in range(4):
            require(abs(sum(c[i][z]*w[z][j] for z in range(4))-(i==j))<TOL,"matrix inverse mismatch")
            require(abs(cv[i][j]-c[i][j]*([1,-1,-1,1][j]))<TOL,"OpenCV c2w mismatch")
            require(abs(wcv[i][j]-w[i][j]*([1,-1,-1,1][i]))<TOL,"OpenCV w2c mismatch")
    require(all(abs(c[3][j]-[0,0,0,1][j])<TOL for j in range(4)),"nonaffine pose")
    r=[row[:3] for row in c[:3]]
    for i in range(3):
        for j in range(3):
            require(abs(sum(r[z][i]*r[z][j] for z in range(3))-(i==j))<TOL,"nonrigid rotation")
    d=(r[0][0]*(r[1][1]*r[2][2]-r[1][2]*r[2][1])-r[0][1]*(r[1][0]*r[2][2]-r[1][2]*r[2][0])+r[0][2]*(r[1][0]*r[2][1]-r[1][1]*r[2][0]))
    require(abs(d-1)<TOL,"left-hand basis")
    expect=[p[0][0]*width/2,p[1][1]*height/2,(1-p[0][2])*width/2,(1+p[1][2])*height/2]
    got=[k[x] for x in ("fx","fy","cx","cy")]
    require(all(math.isfinite(x) for x in got) and min(got[:2])>0,"invalid intrinsic")
    require(max(abs(a-b) for a,b in zip(expect,got))<TOL,"projection disagrees with K")

def convert(meta,raw,output=None):
    obj=json.loads(meta.read_text(encoding="utf-8-sig"))
    frames=[]; splits={"train":[],"val":[],"test":[]}; groups={}; seen=set(); seen_hash=set(); positions={}; source_images={}
    pending=[]
    for f in obj["frames"]:
        if f.get("datasetRole")=="repeat-QA-only":continue
        pose=f["pose"]; role=f.get("datasetRole",pose["split"]); p_id=pose["id"]
        require(role==pose["split"] and role in ("train","holdout","val","test"),f"invalid role {role}")
        center=pose.get("centerId") or re.sub(r"-a\d+$","",p_id)
        require(center!=p_id or "centerId" in pose,"missing center label")
        require(center not in groups or groups[center]==role,"center split leakage")
        groups[center]=role
        point=tuple(f["position"]); pos_key=tuple(round(x,5) for x in point)
        require(pos_key not in positions or positions[pos_key]==center,"same physical centre assigned multiple ids")
        positions[pos_key]=center
        c=f["c2wOpenGL"]; w=f["w2cOpenGL"]; cv=f["c2wOpenCV"]; wcv=f["w2cOpenCV"]; k=f["K"]
        require(max(abs(c[i][3]-point[i]) for i in range(3))<TOL,"translation mismatch")
        width,height=f["width"],f["height"]
        matrix_check(c,w,cv,wcv,k,width,height,f["projection"])
        # Input path is intentionally restricted to a PNG basename.
        name=f["file"]; require(Path(name).name==name and "\\" not in name and name.lower().endswith(".png"),"unsafe input name")
        require(name not in seen and p_id not in seen,f"duplicate frame {name}")
        seen.update([name,p_id])
        src=raw/name
        b=src.read_bytes(); sha=hashlib.sha256(b).hexdigest()
        require(sha.lower()==f["sha256"].lower(),f"SHA mismatch {name}")
        require(sha not in seen_hash,f"duplicate pixels {name}: exclude before training")
        seen_hash.add(sha)
        require(b[:8]==b"\x89PNG\r\n\x1a\n" and b[12:16]==b"IHDR" and struct.unpack(">II",b[16:24])==(width,height),f"PNG dimensions mismatch {name}")
        path="images/"+name
        frame={"file_path":path,"transform_matrix":c,"fl_x":k["fx"],"fl_y":k["fy"],"cx":k["cx"],"cy":k["cy"],"w":width,"h":height}
        frames.append(frame); pending.append((center,role,path)); source_images[path]=src
    held=sorted(g for g,r in groups.items() if r=="holdout")
    require(len(held)!=1,"holdout requires at least two complete centres for validation/test")
    # Deterministic interleaved centre assignment, locked before training.
    mapping={g:("val" if i%2==0 else "test") for i,g in enumerate(held)}
    for ctr,role,path in pending:splits[mapping.get(ctr,role)].append(path)
    require(all(splits.values()),"train/val/test must each be nonempty")
    doc={"camera_model":"OPENCV","k1":0.0,"k2":0.0,"p1":0.0,"p2":0.0,"frames":frames}
    doc.update({s+"_filenames":f for s,f in splits.items()})
    stats={s:len(v) for s,v in splits.items()}
    stats["centres"]=len(groups); stats["groupAssignment"]={g:mapping.get(g,r) for g,r in groups.items()}
    if output is not None:
        require(not output.exists(),"refusing to overwrite output")
        output.mkdir(parents=True)
        (output/"images").mkdir()
        for path,src in source_images.items():shutil.copyfile(src,output/path)
        (output/"transforms.json").write_text(json.dumps(doc,indent=2)+"\n",encoding="utf-8")
        (output/"conversion-audit.json").write_text(json.dumps(stats,indent=2)+"\n",encoding="utf-8")
    return stats,doc

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--metadata",type=Path,required=True)
    ap.add_argument("--raw-dir",type=Path,required=True)
    ap.add_argument("--output",type=Path,help="New local dataset path only. Omit to validate without writing.")
    args=ap.parse_args()
    stats,_=convert(args.metadata,args.raw_dir,args.output)
    print(json.dumps(stats,indent=2))

if __name__=="__main__":main()

