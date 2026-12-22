"""Source-locked analytic CPU furnished-room capture. No input except local v1 helpers."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):os.environ[k]='1'
import argparse,hashlib,importlib.util,json,math,time
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent
V1=D.parent/'generic-synthetic-smoke'/'generate.py'
V1_DATA_SHA='15bfb6725a0e4640fb80faf8b02a1233ff3e3778a08ae16cfef7eeb1333f6530'
W,H=480,360; FX=270.; FY=270.
K=np.array([[FX,0,W/2],[0,FY,H/2],[0,0,1.]])
VAL={2,8,14,20,26}; TEST={5,11,17,23,29}
WORLD=[
 ('floor',(-3.5,-3,-.12),(3.5,3,0),(.30,.19,.115),'wood'),
 ('ceiling',(-3.5,-3,3.2),(3.5,3,3.32),(.79,.79,.75),'plaster'),
 ('west wall',(-3.62,-3,0),(-3.5,3,3.2),(.59,.65,.59),'plaster'),
 ('east wall',(3.5,-3,0),(3.62,3,3.2),(.65,.56,.46),'plaster'),
 ('south wall',(-3.5,-3.12,0),(3.5,-3,3.2),(.62,.65,.71),'plaster'),
 ('north wall',(-3.5,3,0),(3.5,3.12,3.2),(.64,.63,.58),'plaster'),
 ('rug',(-1.65,-1.10,0),(1.45,1.05,.035),(.24,.36,.34),'woven'),
 ('sofa base',(-1.6,.43,.04),(1.2,1.44,.40),(.24,.28,.19),'woven'),
 ('sofa back',(-1.6,1.29,.40),(1.2,1.52,1.11),(.32,.36,.25),'woven'),
 ('sofa arm left',(-1.61,.43,.40),(-1.34,1.30,.74),(.22,.27,.19),'woven'),
 ('sofa arm right',(.94,.43,.40),(1.21,1.30,.74),(.22,.27,.19),'woven'),
 ('seat left',(-1.32,.47,.40),(-.23,1.28,.57),(.32,.36,.25),'woven'),
 ('seat right',(-.20,.47,.40),(.91,1.28,.57),(.32,.36,.25),'woven'),
 ('cushion ochre',(-1.18,.99,.57),(-.71,1.28,.94),(.61,.30,.10),'woven'),
 ('cushion rust',(.34,1.01,.57),(.84,1.28,.89),(.48,.17,.14),'woven'),
 ('coffee table top',(-.86,-.75,.47),(.52,-.04,.53),(.40,.25,.15),'wood'),
 ('table support A',(-.78,-.68,.035),(-.64,-.11,.47),(.18,.105,.055),'wood'),
 ('table support B',(.30,-.68,.035),(.44,-.11,.47),(.18,.105,.055),'wood'),
 ('closed paper book',(-.38,-.51,.53),(-.07,-.29,.58),(.61,.52,.38),'plaster'),
 ('closed book cover',(-.42,-.54,.58),(-.04,-.28,.598),(.49,.15,.11),'fine'),
 ('console',(-3.27,-1.92,.08),(-2.91,-.10,.69),(.27,.16,.09),'wood'),
 ('console cap',(-3.31,-1.96,.69),(-2.87,-.06,.76),(.39,.25,.14),'wood'),
 ('ceramic',(-3.15,-.66,.76),(-2.97,-.48,1.03),(.56,.52,.40),'clay'),
 ('console decoration',(-3.15,-1.24,.76),(-2.94,-1.03,.83),(.20,.35,.47),'fine'),
 ('lamp foot',(1.41,.91,.035),(1.83,1.33,.09),(.18,.14,.105),'metal'),
 ('lamp stand',(1.60,1.09,.09),(1.66,1.15,1.50),(.34,.21,.11),'metal'),
 ('lamp shade',(1.35,.84,1.49),(1.91,1.40,1.83),(.73,.64,.46),'woven'),
 ('north framed field',(-1.12,2.94,1.43),(.36,3,2.41),(.22,.14,.075),'wood'),
 ('north abstract panel',(-1.065,2.932,1.49),(.305,2.94,2.35),(.43,.50,.63),'art'),
 ('south shelf',(.96,-2.94,.14),(2.63,-2.50,.80),(.41,.27,.16),'wood'),
 ('shelf object red',(1.10,-2.89,.80),(1.35,-2.63,1.04),(.59,.22,.14),'clay'),
 ('shelf object blue',(1.49,-2.87,.80),(1.74,-2.65,1.24),(.18,.34,.47),'plaster'),
 ('bench seat',(2.05,-.70,.39),(2.81,.14,.54),(.39,.30,.24),'woven'),
 ('bench base',(2.16,-.62,.01),(2.70,.05,.39),(.24,.16,.10),'wood'),
]
PROFILES={'day-neutral':([-.52,-.37,1.0],[1.03,1.0,.93],.60,.45),
          'warm-shift':([.57,.25,1.0],[1.13,.83,.61],.52,.53)}

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load_v1():
    assert sha(V1.parent/'dataset/manifest.json')==V1_DATA_SHA
    s=importlib.util.spec_from_file_location('analytic_v1',V1)
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
    return m

def slabs(inv,o,lo,hi):
    near=[];far=[]
    for k in range(3):
        a=(lo[k]-o[k])*inv[:,k];b=(hi[k]-o[k])*inv[:,k]
        near.append(np.minimum(a,b));far.append(np.maximum(a,b))
    t=np.maximum(np.maximum(near[0],near[1]),near[2])
    leave=np.minimum(np.minimum(far[0],far[1]),far[2])
    return np.where((leave>=np.maximum(t,1e-6))&(t>1e-6),t,np.inf),near

def check_equivalent(base):
    rng=np.random.default_rng(118);r=rng.normal(size=(1024,3));o=np.array([1.1,1.2,1.36])
    inv=1/np.where(np.abs(r)<1e-12,1e-12,r)
    for _,lo,hi,*_ in WORLD:
        old,n=base.intersect(o,r,np.array(lo),np.array(hi));fresh,near=slabs(inv,o,lo,hi)
        assert np.array_equal(old,fresh)
        live=np.isfinite(fresh);axis=np.argmax(np.column_stack([x[live] for x in near]),axis=1)
        now=np.eye(3)[axis]*(-np.sign(r[live][np.arange(live.sum()),axis]))[:,None]
        assert np.array_equal(now,n[live])

def capture(base,cv,profile,check):
    u,v=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
    ray=np.column_stack([(u.ravel()-W/2)/FX,(v.ravel()-H/2)/FY,np.ones(W*H)])
    o=cv[:3,3]; r=ray@cv[:3,:3].T
    depth=np.full(W*H,np.inf);ids=np.full(W*H,-1);normal=np.zeros_like(r)
    inv=1/np.where(np.abs(r)<1e-12,1e-12,r)
    for i,(_,lo,hi,*_) in enumerate(WORLD):
        check()
        t,near=slabs(inv,o,lo,hi);use=t<depth
        ids[use]=i;depth[use]=t[use]
        picked=np.flatnonzero(use);face=np.argmax(np.column_stack([x[use] for x in near]),axis=1)
        normal[use]=0
        normal[picked,face]=-np.sign(r[picked,face])
    assert np.isfinite(depth).all() and np.all(depth>0)
    pos=o+r*depth[:,None]; colors=np.zeros_like(pos)
    ray/=np.linalg.norm(ray,axis=1)[:,None]
    lv,tint,ambient,direct=PROFILES[profile]; l=base.unit(np.array(lv))
    diffuse=np.maximum(normal@l,0)
    for i,(_,_,_,rgb,pat) in enumerate(WORLD):
        m=ids==i;p=pos[m];x,y,z=p.T; V=np.ones(len(p))
        if pat=='wood':
            V+=.08*np.sin(50*y+2*np.sin(4*x))+.045*np.sin(81*y+13*x)
            V-=.20*(abs(np.mod(y+.115,.23)-.115)<.0035)
        elif pat=='woven':V+=.035*np.sin(58*x+51*z)*np.cos(61*y-49*z)
        elif pat=='plaster':V+=.03*np.sin(39*x+47*y+37*z)*np.cos(17*x-19*y+29*z)
        elif pat=='fine':V+=.11*np.sin(21*x+40*y+55*z)
        elif pat=='art':V+=.38*np.sin(11*x+8*z)+.17*np.cos(29*x-15*z)
        col=np.array(rgb)*V[:,None]*(ambient+direct*diffuse[m,None])*np.array(tint)[None,:]
        if pat in {'clay','metal'}:
            view=-r[m]/np.linalg.norm(r[m],axis=1)[:,None]
            half=view+l;half/=np.maximum(np.linalg.norm(half,axis=1)[:,None],1e-9)
            col+=.16*np.maximum((half*normal[m]).sum(axis=1),0)[:,None]**(34 if pat=='metal' else 12)
        colors[m]=col
    rgb=np.clip(colors,0,1); srgb=np.where(rgb<=.0031308,12.92*rgb,1.055*rgb**(1/2.4)-.055)
    result=np.rint(srgb*255).astype(np.uint8).reshape(H,W,3)
    counts=np.bincount(ids,minlength=len(WORLD)).tolist()
    return result,{n:int(k) for (n,*_),k in zip(WORLD,counts) if k},{'near':float(depth.min()),'far':float(depth.max())}

def generate(out):
    start=time.perf_counter();cpu=time.process_time()
    def check():
        if time.perf_counter()-start>100 or time.process_time()-cpu>65:raise TimeoutError('bounded CPU capture')
    base=load_v1();check_equivalent(base);out.mkdir(exist_ok=False);(out/'images').mkdir()
    data=[]
    for i in range(30):
        theta=2*math.pi*i/30+.17
        pos=np.array([2.72*math.cos(theta),2.28*math.sin(theta),1.23+.32*((i%4)/3)+.075*math.sin(theta)])
        target=np.array([-.10+.44*math.cos(theta+.42),.12+.38*math.sin(theta+.66),1.02+.15*math.sin(2*theta)])
        split='val' if i in VAL else 'test' if i in TEST else 'train'
        cv,gl=base.camera(pos,target)
        for profile in ('day-neutral','warm-shift') if i in {11,23} else ('day-neutral',):
            check()
            group='relight-diagnostic' if profile=='warm-shift' else split
            name=f'images/c{i:02d}-{profile}.png';p=out/name
            rendered,visible,depth=capture(base,cv,profile,check);Image.fromarray(rendered).save(p,compress_level=4)
            data.append({'file':name,'sha256':sha(p),'bytes':p.stat().st_size,'center_id':f'c{i:02d}','split':group,'lighting':profile,'width':W,'height':H,'K':K.tolist(),'position':pos.tolist(),'target':target.tolist(),'c2wOpenGL':gl.tolist(),'w2cOpenGL':np.linalg.inv(gl).tolist(),'c2wOpenCV':cv.tolist(),'w2cOpenCV':np.linalg.inv(cv).tolist(),'visibility_pixel_counts':visible,'projected_depth_bounds_m':depth})
    standard=[f for f in data if f['lighting']=='day-neutral']
    transforms={'camera_model':'OPENCV','fl_x':FX,'fl_y':FY,'cx':W/2,'cy':H/2,'w':W,'h':H,'k1':0,'k2':0,'p1':0,'p2':0,'frames':[{'file_path':f['file'],'transform_matrix':f['c2wOpenGL']} for f in standard]}
    for split in ['train','val','test']: transforms[split+'_filenames']=[f['file'] for f in standard if f['split']==split]
    def write(path,obj):
        (out/path).write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n',encoding='utf8',newline='\n')
    write('manifest.json',{'purpose':'generic one-room reconstruction benchmark; no real estate, photorealism or current-condition claim','units':'m','world':'Z up right-handed XYZ','pixel_origin':'top left, pixel centers +0.5','source_v1_manifest_sha256':V1_DATA_SHA,'source_helpers_sha256':sha(V1),'generator_sha256':sha(Path(__file__)),'rights':'Original analytic geometry/light/material only; no external imagery, room dimensions, captures, textures, or user data. Open-source dependency code not included with pixels. Synthetic generic, not G13.','lights':PROFILES,'geometry':WORLD,'frames':data})
    write('transforms.json',transforms)
    print('Frames',len(data),'wall',round(time.perf_counter()-start,3),'CPU',round(time.process_time()-cpu,3))
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('out',type=Path);a=ap.parse_args();generate(a.out)

