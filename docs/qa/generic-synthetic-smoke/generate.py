"""Original analytic synthetic room, no external reads or inputs. CPU only."""
import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'
os.environ['OMP_NUM_THREADS'] = '1'
os.environ['MKL_NUM_THREADS'] = '1'
import hashlib
import json
import math
from pathlib import Path
import argparse
import numpy as np
from PIL import Image

W, H = 320, 240
F = 175.0
K = np.array([[F, 0, W/2], [0, F, H/2], [0, 0, 1.]])
# Invented generic test chamber, metres, Z-up. Every color and box authored here.
# (min xyz, max xyz, RGB base, analytic pattern)
BOXES = [
    ((-3.5,-3,-.12),(3.5,3,0),(.48,.53,.56),'grid'),
    ((-3.5,-3,3.2),(3.5,3,3.32),(.83,.84,.79),'plain'),
    ((-3.62,-3,0),(-3.5,3,3.2),(.69,.78,.75),'stripe'),
    ((3.5,-3,0),(3.62,3,3.2),(.77,.72,.65),'stripe'),
    ((-3.5,-3.12,0),(3.5,-3,3.2),(.69,.76,.84),'plain'),
    ((-3.5,3,0),(3.5,3.12,3.2),(.79,.76,.70),'plain'),
    ((-.65,-.45,0),(.65,.45,.68),(.22,.48,.70),'fine'),
    ((-.45,-.35,.68),(.38,.35,1.02),(.84,.59,.22),'plain'),
    ((-.35,.55,0),(.35,.94,1.42),(.58,.29,.23),'grid'),
    ((-1.08,-.40,0),(-.81,.40,.32),(.20,.59,.48),'plain'),
    ((1.00,.12,0),(1.55,.72,.98),(.72,.48,.55),'fine'),
    ((-1.60,2.98,.85),(.15,3,2.25),(.30,.48,.64),'grid'),
    ((3.48,-1.75,1.15),(3.50,-.45,2.60),(.70,.31,.20),'stripe'),
]

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def unit(v): return v/np.linalg.norm(v)
def camera(position,target):
    forward=unit(target-position)
    right=unit(np.cross(forward,[0,0,1.]))
    down=np.cross(forward,right)
    cv=np.eye(4); cv[:3,:3]=np.column_stack([right,down,forward]); cv[:3,3]=position
    gl=cv@np.diag([1,-1,-1,1])
    return cv,gl

def intersect(o,r,lo,hi):
    inv=1/np.where(np.abs(r)<1e-12,1e-12,r)
    a=(lo-o)*inv; b=(hi-o)*inv
    near=np.minimum(a,b); far=np.maximum(a,b)
    t=near.max(axis=-1); leave=far.min(axis=-1)
    valid=(leave>=np.maximum(t,1e-6))&(t>1e-6)
    axis=np.argmax(near,axis=-1)
    normal=np.eye(3)[axis]*np.take_along_axis(-np.sign(r),axis[:,None],axis=1)
    return np.where(valid,t,np.inf), normal

def render(cv):
    u,v=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
    ray=np.column_stack([(u.ravel()-W/2)/F,(v.ravel()-H/2)/F,np.ones(W*H)])
    r=ray@cv[:3,:3].T; o=cv[:3,3]
    depth=np.full(W*H,np.inf); ids=np.full(W*H,-1); normals=np.zeros_like(r)
    for i,(lo,hi,*_) in enumerate(BOXES):
        t,n=intersect(o,r,np.array(lo),np.array(hi)); m=t<depth
        depth[m]=t[m]; ids[m]=i; normals[m]=n[m]
    if not np.isfinite(depth).all(): raise ValueError('unexpected room hole')
    p=o+r*depth[:,None]; colors=np.zeros_like(p)
    light=unit(np.array([-.4,-.6,1.0]))
    shade=.70+.30*np.maximum(normals@light,0)
    for i,(_,_,base,pattern) in enumerate(BOXES):
        m=ids==i; q=p[m]; factor=np.ones(len(q))
        if pattern=='grid':
            # Axis-aligned analytic grooves only: no image maps.
            axes=abs(normals[m])<.5
            line=(abs(np.mod(q+.22,.44)-.22)<.010)&axes
            factor-=.17*np.any(line,axis=1)
        elif pattern=='stripe': factor+=.045*np.cos(2*math.pi*q[:,2]/.24)
        elif pattern=='fine': factor+=.04*np.sin(17*q[:,0]+19*q[:,1]+13*q[:,2])
        colors[m]=np.array(base)*factor[:,None]*shade[m,None]
    return np.rint(255*np.clip(colors,0,1)).astype(np.uint8).reshape(H,W,3)

def generate(out):
    out.mkdir(parents=False,exist_ok=False); (out/'images').mkdir()
    frames=[]; data=[]
    for i in range(12):
        theta=2*math.pi*i/12+.14
        pos=np.array([2.65*math.cos(theta),2.27*math.sin(theta),1.46+.12*math.sin(2*theta)])
        split='val' if i in (2,8) else 'test' if i in (5,11) else 'train'
        for j,target in enumerate(([.05,.15,.88],[.65*math.cos(theta+.9),.65*math.sin(theta+.9),1.26])):
            cv,gl=camera(pos,np.array(target)); name=f'images/c{i:02d}-view{j}.png'; p=out/name
            Image.fromarray(render(cv)).save(p,compress_level=6)
            frames.append({'file_path':name,'transform_matrix':gl.tolist()})
            data.append({'file':name,'sha256':sha(p),'bytes':p.stat().st_size,'center_id':f'c{i:02d}','view':j,'split':split,'width':W,'height':H,'K':K.tolist(),'position':pos.tolist(),'target':list(target),'c2wOpenGL':gl.tolist(),'w2cOpenGL':np.linalg.inv(gl).tolist(),'c2wOpenCV':cv.tolist(),'w2cOpenCV':np.linalg.inv(cv).tolist()})
    trans={'camera_model':'OPENCV','fl_x':F,'fl_y':F,'cx':W/2,'cy':H/2,'w':W,'h':H,'k1':0,'k2':0,'p1':0,'p2':0,'frames':frames}
    for split in ('train','val','test'): trans[split+'_filenames']=[x['file'] for x in data if x['split']==split]
    def write(name,obj): (out/name).write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n',encoding='utf8')
    write('transforms.json',trans)
    write('manifest.json',{'purpose':'generic procedural 3DGS pipeline smoke; not architectural or as-built evidence','unit':'metres','world':'right-handed XYZ, Z up','pixel_origin':'top-left pixel edge, samples at half pixel centres','frames':data,'geometry':BOXES,'renderer':'analytic CPU box intersections with original procedural color functions; no external input'} )

if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('output',type=Path); args=parser.parse_args(); generate(args.output)
