"""Bounded, reproducible Radiance illuminance probe QA. No site/lux or release claim."""
from __future__ import annotations
import argparse, hashlib, json, math, os, pathlib, subprocess
COEFFICIENTS=(.265,.670,.065)
def sha(path):return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()
def illuminance(rgb):
    if len(rgb)!=3 or any(not math.isfinite(v) or v<0 for v in rgb):
        raise ValueError("nonfinite, negative or incomplete irradiance")
    # Standard Radiance white-light efficacy and RGB photopic weighting.
    return 179*sum(w*v for w,v in zip(COEFFICIENTS,rgb))
def parse_output(raw,ids):
    if not ids or len(set(ids))!=len(ids):
        raise ValueError("probe IDs must be nonempty and unique")
    rows=[tuple(float(v) for v in line.split()) for line in raw.strip().splitlines() if line.strip()]
    if len(rows)!=len(ids):raise ValueError("probe count mismatch")
    lux=[illuminance(row) for row in rows]
    if lux[0]<=0:raise ValueError("external reference must be strictly positive")
    return [{"id":i,"irradianceRGB_Wm2":r,"conditionalLux":l,"relativeToExternalPercent":100*l/lux[0]} for i,r,l in zip(ids,rows,lux)]
def sanity_control(rows,kind,limit):
    if kind not in {"empty-sky","sealed"} or not math.isfinite(limit) or limit<0:
        raise ValueError("invalid control")
    expected=100 if kind=="empty-sky" else 0
    return max((abs(p["relativeToExternalPercent"]-expected) for p in rows[1:]),default=0)<=limit
def convergence(prior,higher,relative_limit=.05):
    if [p["id"] for p in prior]!=[p["id"] for p in higher]:raise ValueError("probe identity mismatch")
    return [{"id":b["id"],"relativeChange":abs(b["relativeToExternalPercent"]-a["relativeToExternalPercent"])/max(1e-12,abs(b["relativeToExternalPercent"])),
             "withinLimit":abs(b["relativeToExternalPercent"]-a["relativeToExternalPercent"])/max(1e-12,abs(b["relativeToExternalPercent"]))<=relative_limit} for a,b in zip(prior[1:],higher[1:])]
def actual_probe(rtrace,raypath,octree,points,ids,ambient_bounces=3,ambient_divisions=1024,timeout=20):
    # No out-of-scope GPU/cloud, one CPU thread, confined to explicit supplied octree and points.
    if ambient_bounces not in range(1,6) or ambient_divisions not in {128,256,512,1024,2048,4096} or not 1<=timeout<=30:raise ValueError("test exceeds bounded probe settings")
    files=[pathlib.Path(x).resolve() for x in (rtrace,octree,points)]
    exe,octree,points=files; data=points.read_bytes()
    if len(ids)>64 or len(data.splitlines())!=len(ids):raise ValueError("probe budget or point count")
    # Six finite components, unit normal and nonzero direction.
    for line in data.decode().splitlines():
        v=[float(x) for x in line.split()]
        if len(v)!=6 or not all(math.isfinite(x) for x in v) or abs(sum(x*x for x in v[3:])-1)>1e-6:raise ValueError("invalid probe position/normal")
    args=[str(exe),"-I+","-h","-n","1","-u-","-ab",str(ambient_bounces),"-ad",str(ambient_divisions),"-as",str(ambient_divisions//4),"-aa","0","-lw",".0001","-ov",str(octree)]
    env={**os.environ,"RAYPATH":str(pathlib.Path(raypath).resolve())}
    p=subprocess.run(args,input=data,capture_output=True,check=True,timeout=timeout,env=env,cwd=octree.parent)
    v=subprocess.run([str(exe),"-version"],capture_output=True,text=True,check=True,timeout=5,env=env)
    return {"solverVersion":v.stdout.strip(),"binarySHA256":sha(exe),"inputOctreeSHA256":sha(octree),"pointSHA256":sha(points),"commandFlags":args[1:-1],
            "rawOutput":p.stdout.decode(),"stderr":p.stderr.decode(errors="replace"),"computed":parse_output(p.stdout.decode(),ids),
            "scope":"Hypothetical computed irradiance, not observed site conditions; first probe external reference; model/sky/VLT/material/closure provenance must accompany this receipt.","paidExecution":False,"releaseAuthorized":False}
def main():
    a=argparse.ArgumentParser();a.add_argument("--rtrace",required=True);a.add_argument("--raypath",required=True);a.add_argument("--octree",required=True);a.add_argument("--points",required=True);a.add_argument("--ids",required=True,help="Comma-separated IDs; first must be external reference");a.add_argument("--output",required=True);a.add_argument("--ab",type=int,default=3);a.add_argument("--ad",type=int,default=1024)
    x=a.parse_args();p=pathlib.Path(x.output)
    if p.exists():raise SystemExit("Refusing to overwrite existing receipt")
    result=actual_probe(x.rtrace,x.raypath,x.octree,x.points,x.ids.split(","),x.ab,x.ad);p.write_text(json.dumps(result,indent=2))
if __name__=="__main__":main()
