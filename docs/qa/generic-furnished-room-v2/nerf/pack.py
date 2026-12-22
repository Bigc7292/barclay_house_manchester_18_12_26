"""CPU-only packaging and independent ray checks; creates only caller-named new archive."""
import argparse, hashlib, io, json, zipfile
from pathlib import Path
import numpy as np
import worker
def digest(x): return hashlib.sha256(x).hexdigest()
def main(root,out):
    original=(root/"manifest.json").read_bytes()
    t=(root/"transforms.json").read_bytes()
    assert digest(original)=="0d75aa2f44684df5f4933709fa547fe9ec16118ef9c93609ced2d96b44f1ea64"
    assert digest(t)==worker.TRANSFORMS
    m=json.loads(original); m["frames"]=[r for r in m["frames"] if r["lighting"]=="day-neutral"]
    manifest=(json.dumps(m,ensure_ascii=True,indent=2)+"\n").encode()
    assert digest(manifest)==worker.MANIFEST
    names={"manifest.json":manifest,"transforms.json":t}
    projection_error=0.; direction_error=0.
    for r in m["frames"]:
        name=r["file"]; payload=(root/name).read_bytes(); assert digest(payload)==r["sha256"]
        names[name]=payload
        for w,h in ((worker.W,worker.H),(worker.EW,worker.EH)):
            o,d=worker.rays(r,w,h); ix=np.array([0,w-1,w*(h//2)+w//2,w*h-1])
            points=o[ix]+2*d[ix]; cv=np.array(r["w2cOpenCV"])
            cam=points@cv[:3,:3].T+cv[:3,3]
            proj=cam@np.array(r["K"]).T; p=proj[:,:2]/proj[:,2:]
            expected=np.column_stack(((ix%w+.5)*worker.W/w,(ix//w+.5)*worker.H/h))
            projection_error=max(projection_error,float(np.max(abs(p-expected))))
            direction_error=max(direction_error,float(np.max(abs(np.linalg.norm(d,axis=-1)-1))))
    assert projection_error<1e-10 and direction_error<1e-12
    assert len(names)==32 and sum(map(len,names.values()))==3890150
    split={s:[r["center_id"] for r in m["frames"] if r["split"]==s] for s in ("train","val","test")}
    assert list(map(len,split.values()))==[20,5,5] and len(set.union(*(set(v) for v in split.values())))==30
    # Analytic volume sanity independent of torch implementation, for constant sigma.
    delta=(worker.FAR-worker.NEAR)/worker.N; tau=np.full(worker.N,.7*delta)
    trans=np.exp(-np.r_[0,np.cumsum(tau[:-1])]); integrated=(trans*(-np.expm1(-tau))).sum()*.3+.5*np.exp(-tau.sum())
    expected=.3*(1-np.exp(-.7*(worker.FAR-worker.NEAR)))+.5*np.exp(-.7*(worker.FAR-worker.NEAR))
    assert abs(integrated-expected)<1e-12
    payload=(Path(__file__).parent/"worker.py").read_bytes()
    z=io.BytesIO()
    with zipfile.ZipFile(z,"w",zipfile.ZIP_DEFLATED) as f:
        for name,content in sorted({**{"dataset/"+k:v for k,v in names.items()},"worker.py":payload}.items()):
            meta=zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0));meta.compress_type=zipfile.ZIP_DEFLATED;f.writestr(meta,content)
    b=z.getvalue();assert len(b)<5_000_000
    with out.open("xb") as f:f.write(b)
    print(json.dumps({"archive_sha256":digest(b),"archive_bytes":len(b),"worker_sha256":digest(payload),"split":split,"ray_projection_max_px":projection_error,"ray_norm_max_error":direction_error,"numpy_volume_error":abs(integrated-expected),"torch_gradient":"not tested by this CPU script"},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("dataset",type=Path);p.add_argument("new_archive",type=Path);a=p.parse_args();main(a.dataset,a.new_archive)
