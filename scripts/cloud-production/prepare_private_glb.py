"""Offline, fail-closed cloud Blender input preparation for static generated GLBs.
No network calls or paid sessions in this command. Output is private, not a repo artifact.
"""
import argparse, copy, hashlib, json, math, pathlib, re, struct
from collections import Counter

def sha(data): return hashlib.sha256(data).hexdigest()
def split_glb(raw):
    if len(raw)<28: raise ValueError("truncated GLB")
    magic,version,total,n,kind=struct.unpack_from("<5I",raw)
    if (magic,version,total,kind)!=(0x46546c67,2,len(raw),0x4e4f534a): raise ValueError("not a complete GLB v2")
    doc=json.loads(raw[20:20+n]); length,kind=struct.unpack_from("<2I",raw,20+n); b=raw[28+n:]
    if kind!=0x004e4942 or length!=len(b): raise ValueError("invalid BIN")
    if len(doc.get("buffers",[]))!=1 or doc["buffers"][0].get("uri") or doc["buffers"][0]["byteLength"]>len(b): raise ValueError("external or invalid buffer")
    if any("uri" in i for i in doc.get("images",[])):raise ValueError("external image forbidden")
    if doc.get("animations") or doc.get("skins"): raise ValueError("animated/skinned assets need separate contract")
    allowed={"KHR_materials_sheen","KHR_materials_clearcoat","KHR_materials_transmission","KHR_materials_ior","KHR_materials_specular","KHR_materials_unlit","KHR_texture_transform"}
    if set(doc.get("extensionsUsed",[]))-allowed:raise ValueError("unreviewed extension")
    return doc,b
def prune(raw):
    doc,bin=split_glb(raw)
    old=doc["nodes"];scene=doc["scenes"][doc.get("scene",0)];roots=scene["nodes"]
    seen=set(); stack=set()
    def walk(i):
        if not isinstance(i,int) or i<0 or i>=len(old): raise ValueError("invalid node")
        if i in seen or i in stack: raise ValueError("non-tree/shared/cyclic node")
        stack.add(i);seen.add(i);n=old[i]
        if any(k in n for k in ("skin","camera","extensions")):raise ValueError("unexpected node type")
        for c in n.get("children",[]):walk(c)
        stack.remove(i)
    for r in roots:walk(r)
    node_ids=sorted(seen);remap={v:i for i,v in enumerate(node_ids)}
    names=[old[i].get("name") for i in roots]
    if any(not name for name in names) or len(names)!=len(set(names)):raise ValueError("active roots must have unique names")
    nodes=[]
    tris=0;mesh_count=0
    for idx in node_ids:
        n=copy.deepcopy(old[idx]);n.pop("extras",None)
        if "children" in n:n["children"]=[remap[c] for c in n["children"]]
        if "mesh" in n:
            mesh_count+=1
            for prim in doc["meshes"][n["mesh"]]["primitives"]:
                if prim.get("mode",4)!=4 or prim.get("targets"):raise ValueError("non-triangle/morph geometry")
                tris+=doc["accessors"][prim.get("indices",prim["attributes"]["POSITION"])]["count"]//3
        nodes.append(n)
    if not mesh_count:raise ValueError("empty active geometry")
    doc["nodes"]=nodes;doc["scenes"]=[{"nodes":[remap[i] for i in roots]}];doc["scene"]=0
    doc.pop("extras",None);doc["asset"].pop("extras",None)
    # Remove unreferenced nodes only; preserve exact active mesh/material and unchanged binary bytes.
    j=json.dumps(doc,separators=(",",":"),allow_nan=False).encode();j+=b" "*((-len(j))%4)
    result=struct.pack("<5I",0x46546c67,2,28+len(j)+len(bin),len(j),0x4e4f534a)+j+struct.pack("<2I",len(bin),0x004e4942)+bin
    return result,{"inputSha256":sha(raw),"preparedSha256":sha(result),"binarySha256":sha(bin),"activeRootNames":names,"activeNodes":len(nodes),"inactiveNodesPruned":len(old)-len(nodes),"activeMeshNodes":mesh_count,"activeTriangles":tris}
def checked_vector(v,key):
    if not isinstance(v,list) or len(v)!=3 or not all(isinstance(x,(int,float)) and math.isfinite(x) for x in v):raise ValueError("invalid "+key)
    return v
def prepare(config,out):
    if config.get("schemaVersion")!="private-cloud-render-v1" or config.get("sourceValidation")!="generated-geometry-validated-private":raise ValueError("source validation gate")
    if not re.fullmatch("[0-9a-f]{64}",config.get("canonicalReceiptSha256","")):raise ValueError("unbound source receipt")
    source=pathlib.Path(config.get('canonicalReceiptPath',''))
    if not source.is_file() or sha(source.read_bytes())!=config['canonicalReceiptSha256']:raise ValueError('missing or wrong private canonical receipt')
    out.mkdir(parents=True,exist_ok=False)
    inputs=[]; seen=set(); roles=set()
    for rec in config["inputs"]:
        p=pathlib.Path(rec["path"])
        if p.suffix.lower()!=".glb" or not p.is_file():raise ValueError("only generated GLB allowed")
        role=rec["role"]
        if not re.fullmatch("[a-z0-9-]{1,40}",role) or role in roles:raise ValueError("invalid duplicate role")
        roles.add(role);raw=p.read_bytes()
        if sha(raw)!=rec["sha256"]:raise ValueError("source hash mismatch")
        result,meta=prune(raw)
        if rec.get("expectedActiveRootNames")!=meta["activeRootNames"]:raise ValueError("active root receipt mismatch")
        if seen.intersection(meta["activeRootNames"]):raise ValueError("duplicate cross-input root")
        seen.update(meta["activeRootNames"]);name=role+".glb";(out/name).write_bytes(result);inputs.append({"name":name,"role":role,**meta})
    camera=config["camera"];checked_vector(camera["locationXYZ"],"camera location");checked_vector(camera["targetXYZ"],"camera target")
    if not 12<=camera["lensMm"]<=70:raise ValueError("invalid camera")
    for l in config["lights"]:
        checked_vector(l["locationXYZ"],"light location");checked_vector(l["targetXYZ"],"light target");checked_vector(l["color"],"light color")
        if not (0<=l["watts"]<=3000 and .1<=l["sizeM"]<=10):raise ValueError("invalid light")
    r=config["render"];w,h=r["resolution"]
    if not 1<=w<=1280 or not 1<=h<=720 or not 1<=r["samples"]<=32:raise ValueError("bounded proof only")
    if not 1<=r["maxRenderCredits"]<=10 or not 1<=r["maxSessionSeconds"]<=300:raise ValueError("cost cap")
    world=config.get("world")
    if world is not None:
        checked_vector(world['color'],'world color')
        if not 0 <= world['strength'] <= 1 or not -2 <= world['exposureEV'] <= 1 or any(not 0 <= x <= 1 for x in world['color']):raise ValueError('invalid bounded world calibration')
    receipt={"schemaVersion":"private-cloud-render-prepared-v1","sourceReceiptSha256":config["canonicalReceiptSha256"],"inputs":inputs,"camera":camera,"lights":config["lights"],"render":r,"publicPublish":False,"paidExecution":False}
    if world is not None:receipt["world"]=world
    (out/"prepared-receipt.json").write_text(json.dumps(receipt,indent=2))
    return receipt
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("config",type=pathlib.Path);p.add_argument("output",type=pathlib.Path);a=p.parse_args();print(json.dumps(prepare(json.loads(a.config.read_text(encoding="utf-8-sig")),a.output),indent=2))
