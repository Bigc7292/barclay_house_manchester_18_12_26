"""Bake elevation-local weathering over the existing GLB textures, not new architecture.
Run offline with Python/Pillow/numpy. Original asset, UVs and mesh topology are untouched.
"""
import json, struct, io
from pathlib import Path
import numpy as np
from PIL import Image
from PIL import ImageFilter

ROOT=Path(__file__).resolve().parent.parent
data=(ROOT/'public/stage/plain.glb').read_bytes()
end=20+struct.unpack_from('<I',data,12)[0]
doc=json.loads(data[20:end]); buf=data[end+8:]
S=640; W=S*3; H=S*2
# Original model coordinates (metres). The side-base group is facade-local.
indices=[12,13,14,20]
rng=np.random.default_rng(20261222)
def array(i):
    a=doc['accessors'][i]; v=doc['bufferViews'][a['bufferView']]
    count={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
    dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
    size=np.dtype(dtype).itemsize
    return np.ndarray((a['count'],count),dtype,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',count*size),size))
def texture(index):
    img=doc['images'][doc['textures'][index]['source']]
    b=doc['bufferViews'][img['bufferView']]; o=b.get('byteOffset',0)
    return np.asarray(Image.open(io.BytesIO(buf[o:o+b['byteLength']])).convert('RGB'))
def project(pos,normal):
    axis=np.argmax(np.abs(normal),axis=1)
    tile=np.where(axis==0,np.where(normal[:,0]>=0,0,1),np.where(axis==2,np.where(normal[:,2]>=0,2,3),np.where(normal[:,1]>=0,4,5)))
    u=np.where(axis==0,(pos[:,2]+23)/38,(pos[:,0]+26)/42)
    v=np.where(axis==1,(pos[:,2]+23)/38,(20.5-pos[:,1])/21.5)
    # 2px border around each region
    return np.stack([(tile%3)*S+3+np.clip(u,0,1)*(S-6),(tile//3)*S+3+np.clip(v,0,1)*(S-6)],axis=1)
def field(w,h):
    return np.asarray(Image.fromarray(rng.integers(0,256,(h,w),dtype=np.uint8)).resize((S,S),Image.Resampling.BICUBIC),dtype=np.float32)/255
def modifier(index,t):
    y=20.5-(np.arange(S)[:,None]-3)/(S-6)*21.5
    fine=field(300,240); mottled=field(53,36); runoff=field(125,8); scatter=field(21,13)
    if t>=4 or index==13:
        tone=.99-.055*mottled-.024*fine-.07*scatter
    else:
        tone=.985-.06*mottled-.035*fine
        stain=np.zeros((S,S),np.float32)
        for lip,reach,strength in [(19.8,.55,.24),(16.3,.40,.16),(12.98,.48,.16),(9.69,.46,.16),(5.76,.70,.24)]:
            dy=lip-y
            streak=np.clip((runoff-.36)*1.6,0,1)*np.exp(-np.maximum(dy,0)/(reach*(.5+scatter)))*(dy>=0)
            stain+=strength*(.18+.82*streak)*np.exp(-np.maximum(dy,0)/reach)*(dy>=0)
        # Dampness retreats upward from the existing base, not an invented brick course.
        damp=np.exp(-np.maximum(y,0)/(.55+scatter))* (.15+.16*runoff)
        tone-=stain+damp
    return np.stack([tone*.995,tone,np.maximum(0,tone-.013*(1-tone))],axis=-1)

assets=ROOT/'scripts/assets'; assets.mkdir(exist_ok=True)
for idx in indices:
    m=doc['materials'][idx]; image=texture(m['pbrMetallicRoughness']['baseColorTexture']['index']); ih,iw=image.shape[:2]
    # Seed any unmapped pixels by repeating the original material, then bake true source
    # UVs over the projected triangles within each tile.
    dy,dx=np.indices((H,W)); result=image[(dy*3)%ih,(dx*3)%iw].copy()
    for node in doc['nodes']:
        if node.get('name') not in ('HERO_body','HERO_side_block_base'):continue
        for p in doc['meshes'][node['mesh']]['primitives']:
            if p['material']!=idx:continue
            pos=array(p['attributes']['POSITION']).copy(); n=array(p['attributes']['NORMAL']); uv=array(p['attributes']['TEXCOORD_0'])
            if node['name']=='HERO_side_block_base':pos[:,0]-=24.62;pos[:,2]+=10
            targets=project(pos,n)
            for tr in array(p['indices']).reshape(-1,3):
                a,b,c=targets[tr]; v0=b-a; v1=c-a; det=np.linalg.det(np.stack([v0,v1]))
                if abs(det)<1e-4:continue
                lo=np.maximum(0,np.floor(np.min([a,b,c],axis=0)-1).astype(int));hi=np.minimum([W-1,H-1],np.ceil(np.max([a,b,c],axis=0)+1).astype(int))
                yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; delta=np.stack([xx-a[0],yy-a[1]],axis=-1)
                weights=delta@np.linalg.inv(np.stack([v0,v1]))
                u0,u1=weights[:,:,0],weights[:,:,1]; mask=(u0>=-.006)&(u1>=-.006)&(u0+u1<=1.006)
                tex=uv[tr[0]]+u0[...,None]*(uv[tr[1]]-uv[tr[0]])+u1[...,None]*(uv[tr[2]]-uv[tr[0]])
                source=image[np.floor((tex[...,1]%1)*ih).astype(int)%ih,np.floor((tex[...,0]%1)*iw).astype(int)%iw]
                result[yy[mask],xx[mask]]=source[mask]
    for t in range(6):
        l=(t%3)*S; top=(t//3)*S
        sl=result[top:top+S,l:l+S]
        sl[:]=np.clip(np.round(sl*modifier(idx,t)),0,255).astype(np.uint8)
    Image.fromarray(result).save(assets/f'native-weather-{idx}.jpg',quality=89,subsampling=0,optimize=True)
    print(m['name'],(assets/f'native-weather-{idx}.jpg').stat().st_size)

