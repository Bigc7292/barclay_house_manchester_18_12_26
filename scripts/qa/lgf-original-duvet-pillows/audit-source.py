import pathlib,json,numpy as np, hashlib
from collections import defaultdict
from PIL import Image
p=pathlib.Path(__import__('sys').argv[-1]);g=json.loads((p/'GothicBed_01_1k.gltf').read_text());raw=(p/'GothicBed_01.bin').read_bytes()
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
v=acc(0);n=acc(1);uv=acc(2);t=acc(3).reshape(-1,3);print('source',hashlib.sha256(raw).hexdigest(),'vertices',len(v),'triangles',len(t),'bounds',v.min(0),v.max(0),'materials',g['materials'],'images',g['images'])
_,first,rev=np.unique(np.round(v/1e-5).astype('int64'),return_index=True,return_inverse=True,axis=0);parent=np.arange(len(first))
def find(a):
 while a!=parent[a]:parent[a]=parent[parent[a]];a=parent[a]
 return a
def union(a,b):
 a,b=find(a),find(b)
 if a!=b:parent[b]=a
for a,b,c in rev[t]:union(a,b);union(a,c)
groups=defaultdict(list)
for i,x in enumerate(rev[t][:,0]):groups[find(x)].append(i)
cols=g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['uri'];img=Image.open(p/cols).convert('RGB');ar=np.array(img);out=[]
for k,inds in enumerate(sorted(groups.values(),key=len,reverse=True)):
 ind=np.array(inds);unique=np.unique(t[ind]);vv=v[unique];u=uv[t[ind]].mean(1);pix=ar[np.minimum((u[:,1]%1*ar.shape[0]).astype(int),ar.shape[0]-1),np.minimum((u[:,0]%1*ar.shape[1]).astype(int),ar.shape[1]-1)]
 out.append({'id':k,'triangleCount':len(ind),'vertexCount':len(unique),'bounds':[vv.min(0).tolist(),vv.max(0).tolist()],'uvBounds':[u.min(0).tolist(),u.max(0).tolist()],'colorMedian':np.median(pix,axis=0).tolist(),'triangles':inds})
 print(k,len(ind),len(unique),vv.min(0).round(4),vv.max(0).round(4),'color',np.median(pix,axis=0))
(pathlib.Path(__file__).parent/'components.json').write_text(json.dumps(out))
