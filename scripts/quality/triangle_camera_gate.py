"""CPU-only generated GLB camera evidence; no renderer, network, or file publication."""
from __future__ import annotations
import argparse, hashlib, json, math, struct
from pathlib import Path
import numpy as np

SCHEMA = "triangle-camera-gate-v1"
MAX_RAYS = 32_768

def sha(data): return hashlib.sha256(data).hexdigest()
def file_sha(path): return sha(Path(path).read_bytes())
def finite_vec(x, name):
    a=np.asarray(x,dtype=np.float64)
    if a.shape!=(3,) or not np.isfinite(a).all(): raise ValueError(name)
    return a
def require(condition, message):
    if not condition: raise ValueError(message)

def read_glb(path, digest):
    payload=Path(path).read_bytes()
    require(sha(payload)==digest,"asset SHA mismatch")
    require(len(payload)>=28,"GLB truncated")
    magic,version,total,n,kind=struct.unpack_from("<5I",payload)
    require((magic,version,total,kind)==(0x46546c67,2,len(payload),0x4e4f534a),"invalid GLB")
    g=json.loads(payload[20:20+n]); length,kind=struct.unpack_from("<2I",payload,20+n); b=payload[28+n:]
    require((length,kind)==(len(b),0x004e4942),"invalid GLB BIN")
    require(len(g.get("buffers",[]))==1 and "uri" not in g["buffers"][0] and g["buffers"][0]["byteLength"]<=len(b),"external/invalid buffer")
    require(not g.get("animations") and not g.get("skins"),"animated/skinned scene needs dedicated gate")
    require(not any("uri" in i for i in g.get("images",[])),"external image URI")
    return g,b

def access(g,b,i,kind):
    a=g["accessors"][i]; require(a["type"]==kind and "sparse" not in a,"unsupported accessor")
    v=g["bufferViews"][a["bufferView"]]; require(v.get("buffer",0)==0,"invalid buffer")
    cnt={"VEC3":3,"SCALAR":1}[kind]; dt={5126:"<f4",5125:"<u4",5123:"<u2",5121:"u1"}.get(a["componentType"])
    require(dt and ((kind=="VEC3" and dt=="<f4") or (kind=="SCALAR" and dt!="<f4")),"unsupported component")
    size=np.dtype(dt).itemsize; off=v.get("byteOffset",0)+a.get("byteOffset",0); stride=v.get("byteStride",cnt*size); count=a["count"]
    require(count>0 and stride>=cnt*size and off>=v.get("byteOffset",0) and off+(count-1)*stride+size*cnt<=v.get("byteOffset",0)+v["byteLength"]<=len(b),"bad accessor range")
    a0=np.ndarray((count,cnt),dtype=dt,buffer=b,offset=off,strides=(stride,size))
    require(np.isfinite(a0).all(),"nonfinite vertex")
    return a0

def matrix(n):
    if "matrix" in n:
        m=np.asarray(n["matrix"],dtype=np.float64).reshape(4,4).T
        require(np.isfinite(m).all() and np.allclose(m[3],[0,0,0,1]),"nonaffine matrix")
        return m
    x,y,z,w=np.asarray(n.get("rotation",[0,0,0,1]),dtype=np.float64)
    require(np.isclose(x*x+y*y+z*z+w*w,1,atol=1e-5),"nonunit quaternion")
    scale=finite_vec(n.get("scale",[1,1,1]),"invalid scale"); require(np.all(abs(scale)>1e-12),"singular scale")
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    m=np.eye(4); m[:3,:3]=R@np.diag(scale); m[:3,3]=finite_vec(n.get("translation",[0,0,0]),"translation")
    return m

class Scene:
    """All selected scene nodes, including an explicit render-only ceiling if used."""
    def __init__(self, assets, base):
        self.nodes={}; self.blocks=[]; self.chunks=[]; self.labels=[]; self.asset_hashes={}; self.triangle_count=0
        for a in assets:
            aid=a["id"]; require(isinstance(aid,str) and aid and aid not in self.asset_hashes,"duplicate asset id")
            require(a.get("role") in ("scene","render-only-ceiling"),"missing asset role")
            g,b=read_glb(base/a["path"],a["sha256"]); self.asset_hashes[aid]=a["sha256"]
            roots=g["scenes"][g.get("scene",0)]["nodes"]; require(roots,"empty scene")
            seen=set()
            def go(i,parent,ancestors):
                require(isinstance(i,int) and 0<=i<len(g["nodes"]) and i not in seen,"cyclic/shared invalid node")
                seen.add(i); n=g["nodes"][i]; name=n.get("name",""); require("skin" not in n and not n.get("extensions"),"unsupported node")
                m=parent@matrix(n); active_anc=ancestors+(i,); start=self.triangle_count
                if "mesh" in n:
                    for p in g["meshes"][n["mesh"]]["primitives"]:
                        require(p.get("mode",4)==4 and not p.get("targets") and not p.get("extensions"),"unsupported primitive")
                        V=access(g,b,p["attributes"]["POSITION"],"VEC3"); V=V@m[:3,:3].T+m[:3,3]
                        f=access(g,b,p["indices"],"SCALAR").reshape(-1) if "indices" in p else np.arange(len(V))
                        require(len(f)%3==0 and int(f.max())<len(V),"invalid triangle indices")
                        T=V[f.reshape(-1,3)].astype(np.float32); require(np.isfinite(T).all(),"nonfinite geometry")
                        # Retain all triangles, including near foreground geometry, irrespective of alpha mode.
                        lbl=f"{aid}:{active_anc[0]}:{i}:{name}"; self.labels.append(lbl)
                        self.chunks.append(T); self.blocks.append(np.full(len(T),len(self.labels)-1,np.int32)); self.triangle_count+=len(T)
                for j in n.get("children",[]): go(j,m,active_anc)
                self.nodes[(aid,i)]={"name":name,"range":(start,self.triangle_count),"ancestorPath":active_anc}
            for root in roots:go(root,np.eye(4),())
        require(self.triangle_count>0,"empty active geometry")
        self.T=np.concatenate(self.chunks); self.tag=np.concatenate(self.blocks); self.mn=self.T.min(1);self.mx=self.T.max(1);self.ct=(self.mn+self.mx)*.5
        self.full=BVH(self,np.arange(len(self.T),dtype=np.int32))
        self.world_triangle_sha=sha(self.T.astype("<f4").tobytes())
    def target(self, selectors):
        require(isinstance(selectors,list) and len(selectors)>0,"empty target selectors")
        indices=[]
        for s in selectors:
            q=self.nodes.get((s["assetId"],s["nodeIndex"]))
            require(q and s.get("expectedName")==q["name"] and q["name"],"missing/inactive/wrong target")
            l,h=q["range"]; require(h>l,"empty target node")
            indices.extend(range(l,h))
        ix=np.unique(indices).astype(np.int32)
        require(len(ix)>0,"zero triangles")
        return ix

class BVH:
    def __init__(self, scene, idx):
        self.scene=scene; self.lo=scene.mn[idx].min(0);self.hi=scene.mx[idx].max(0)
        if len(idx)<=16:self.idx=idx;self.children=None
        else:
            axis=int(np.argmax(self.hi-self.lo));idx=idx[np.argsort(scene.ct[idx,axis],kind="stable")];h=len(idx)//2
            self.children=(BVH(scene,idx[:h]),BVH(scene,idx[h:]));self.idx=None
    def trace(self,eye,dirs,ix,depth,hit,near):
        if not len(ix):return
        d=dirs[ix]; inv=1/np.where(abs(d)<1e-9,np.copysign(1e-9,d),d)
        a=(self.lo-eye)*inv;b=(self.hi-eye)*inv
        lo=np.maximum(np.minimum(a,b).max(1),near[ix]);hi=np.minimum(np.maximum(a,b).min(1),depth[ix]);ix=ix[lo<=hi]
        if not len(ix):return
        if self.children:
            for ch in self.children:ch.trace(eye,dirs,ix,depth,hit,near)
        else:
            T=self.scene.T;A=T[self.idx,0];E=T[self.idx,1]-A;F=T[self.idx,2]-A;D=dirs[ix,None,:];H=np.cross(D,F[None,:,:]);det=np.sum(H*E[None,:,:],axis=2)
            valid=abs(det)>1e-8; inv=np.divide(1.,det,out=np.zeros_like(det),where=valid);S=eye-A
            u=np.sum(S[None,:,:]*H,axis=2)*inv;Q=np.cross(S,E);v=np.sum(D*Q[None,:,:],axis=2)*inv
            t=np.sum(F*Q,axis=1)[None,:]*inv
            ok=valid&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(t>=near[ix,None])
            t=np.where(ok,t,np.inf);j=t.argmin(1);z=t[np.arange(len(ix)),j];better=z<depth[ix];depth[ix[better]]=z[better];hit[ix[better]]=self.idx[j[better]]

def basis(camera):
    eye=finite_vec(camera["locationXYZ"],"camera location");target=finite_vec(camera["targetXYZ"],"camera target")
    f=target-eye; require(np.linalg.norm(f)>.001,"zero camera look");f/=np.linalg.norm(f)
    x=np.cross(f,[0,1,0]);require(np.linalg.norm(x)>.001,"vertical camera requires explicit up");x/=np.linalg.norm(x);y=np.cross(x,f)
    lens=float(camera["lensMm"]);sw=float(camera.get("sensorWidthMm",36));near=float(camera.get("nearPlaneM",.045));far=float(camera.get("farPlaneM",1000))
    require(12<=lens<=70 and 16<=sw<=70 and 0<near<=.10 and near<far<=10000,"invalid camera optics")
    return eye,f,x,y,sw/(2*lens),near,far

def verify_stance(view, base, hashes):
    """Hash bind source-safe stance receipt; never claims actual walking verification."""
    s=view["stanceEvidence"];path=base/s["path"];require(file_sha(path)==s["sha256"],"stance SHA mismatch")
    a=json.loads(path.read_text());require(a["schemaVersion"]=="source-safe-camera-stance-v1" and a["status"]=="PASS","standpoint source gate not passed")
    require(a["assetHashes"]==hashes,"stance bound to wrong asset hashes")
    require(a["cameraLocationXYZ"]==view["camera"]["locationXYZ"],"stance bound to another position")
    require(isinstance(a.get("method"),str) and a["method"],"missing stance method")
    return {"sha256":s["sha256"],"qualification":"Source-safety receipt binding only; no actual native entry or reachability implied."}

def audit_view(scene, view, base):
    stance=verify_stance(view,base,scene.asset_hashes)
    eye,f,x,y,k,near,far=basis(view["camera"]); w,h=view["rays"];require(isinstance(w,int) and isinstance(h,int) and w>=8 and h>=8 and w*h<=MAX_RAYS,"invalid ray dimensions")
    xx,yy=np.meshgrid((np.arange(w)+.5)/w*2-1,1-(np.arange(h)+.5)/h*2)
    dirs=f+xx.reshape(-1,1)*x*k+yy.reshape(-1,1)*y*k*h/w; dirs/=np.linalg.norm(dirs,axis=1)[:,None]
    # Clip in forward-axis plane, not euclidean ray sphere.
    fd=dirs@f;rp=near/fd;rf=far/fd;n=w*h;ix=np.arange(n)
    depth=rf.copy();hit=np.full(n,-1,np.int32);scene.full.trace(eye,dirs,ix,depth,hit,rp)
    out={}; require(view.get("targets"),"zero targets")
    for q in view["targets"]:
        tid=q["id"];require(isinstance(tid,str) and tid and tid not in out,"invalid/duplicate target id")
        ti=scene.target(q["selectors"]);target=BVH(scene,ti);td=rf.copy();th=np.full(n,-1,np.int32);target.trace(eye,dirs,ix,td,th,rp)
        mask=th>=0; visible=mask&(hit>=0)&np.isin(hit,ti)&(abs(depth-td)<1e-4)
        targetpx=int(mask.sum()); vispx=int(visible.sum()); cover=vispx/n; vf=vispx/max(1,targetpx)
        V=np.unique(scene.T[ti].reshape(-1,3),axis=0);r=V-eye;z=r@f;valid=(z>=near)&(z<=far)
        u=(r[valid]@x)/(z[valid]*k);v=(r[valid]@y)/(z[valid]*k*h/w);fr=float(((abs(u)<=1)&(abs(v)<=1)).sum()/len(V))
        blocker=hit[mask&~visible];lbl=scene.tag[blocker[blocker>=0]];occluders={scene.labels[j]:int((lbl==j).sum()) for j in np.unique(lbl)}
        thresholds=q.get("thresholds",{});vmin=float(thresholds.get("visibleFraction",1));fmin=float(thresholds.get("inFrameVertexFraction",1));cmin=float(thresholds.get("screenCoverageFraction",.01))
        require(.90<=vmin<=1 and .95<=fmin<=1 and .001<=cmin<=1,"threshold below strict gate")
        status="PASS_SAMPLE_GEOMETRY" if targetpx and vf>=vmin and fr>=fmin and cover>=cmin else "HOLD"
        out[tid]={"status":status,"targetTriangleCount":len(ti),"targetWorldTriangleSHA256":sha(scene.T[ti].astype("<f4").tobytes()),"targetUniqueVertices":len(V),"targetOnlyRayHits":targetpx,"visibleRayHits":vispx,"visibleFraction":vf,"screenCoverageFraction":cover,"inFrameUniqueVertexFraction":fr,"clippedUniqueVertexCount":int(len(V)-((abs(u)<=1)&(abs(v)<=1)).sum()),"ndcBounds":[float(u.min()),float(u.max()),float(v.min()),float(v.max())] if len(u) else None,"foregroundBlockers":occluders,"thresholds":{"visibleFraction":vmin,"inFrameVertexFraction":fmin,"screenCoverageFraction":cmin}}
    return {"id":view["id"],"camera":view["camera"],"rays":[w,h],"stance":stance,"targets":out,"status":"PASS_SAMPLE_GEOMETRY" if all(q["status"]=="PASS_SAMPLE_GEOMETRY" for q in out.values()) else "HOLD"}

def audit(cfg, base):
    require(cfg.get("schemaVersion")==SCHEMA,"wrong input schema")
    require(cfg.get("assets") and cfg.get("views"),"missing assets/views")
    roles=[a["role"] for a in cfg["assets"]]
    require("scene" in roles and ("render-only-ceiling" in roles or cfg.get("renderCeilingExcludedReason")),"ceiling assumption must be explicit")
    scene=Scene(cfg["assets"],base)
    ids=set();poses=set();result=[]
    for v in cfg["views"]:
        require(isinstance(v["id"],str) and v["id"] and v["id"] not in ids,"duplicate view id")
        eye,forward,_,_,lensratio,near,far=basis(v["camera"]);key=tuple(np.round(np.r_[eye,forward,lensratio,near,far],8));require(key not in poses,"duplicate camera pose cannot count as distinct evidence")
        poses.add(key);ids.add(v["id"]);result.append(audit_view(scene,v,base))
    distinct={tid:[v["id"] for v in result if v["targets"].get(tid,{}).get("status")=="PASS_SAMPLE_GEOMETRY"] for tid in sorted({t for v in result for t in v["targets"]})}
    return {"schemaVersion":"triangle-camera-gate-receipt-v1","status":"PASS_SAMPLE_GEOMETRY" if all(v["status"]=="PASS_SAMPLE_GEOMETRY" for v in result) else "HOLD","assetHashes":scene.asset_hashes,"activeWorldTriangleSHA256":scene.world_triangle_sha,"activeTriangleCount":len(scene.T),"views":result,"distinctPassedViewCoverage":distinct,"qualification":"Finite sampled CPU triangle geometry only; alpha treated conservatively opaque, selected source-safe stance hash binding only, not final visual, physical lighting, native/interaction or rights acceptance."}

def main():
    p=argparse.ArgumentParser();p.add_argument("input",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    try:
        payload=a.input.read_bytes(); r=audit(json.loads(payload),a.input.resolve().parent);r["inputSha256"]=sha(payload)
    except Exception as e:
        r={"schemaVersion":"triangle-camera-gate-receipt-v1","status":"HOLD","error":type(e).__name__+": "+str(e),"qualification":"Invalid/missing evidence, fail closed."}
    if a.input.is_file():r.setdefault("inputSha256",file_sha(a.input))
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(r,indent=2))
    return 0 if r["status"]=="PASS_SAMPLE_GEOMETRY" else 1
if __name__=="__main__":raise SystemExit(main())
