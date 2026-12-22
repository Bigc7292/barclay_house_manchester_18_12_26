"""Independent decoder and orthographic geometry-only preview for F3/40 suffix."""
import argparse,hashlib,json,struct
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
SOURCE='50bcc875a45ae8bc86e4a166af060297bc170c35e81b3ed85e1935f1c497251b'
CANDIDATE='2645af57fbca4b4691005f2b347ddcd1d996bf6eee18449a3219663131206d91'
O=np.array([-.8536316269173615,13.940746987951806,-15.81262276094278]);basis=np.array([[-.4221881655022701,0,-.9065082199902149],[0,1,0],[.906508195953141,0,-.422188217113862]])
W,H=2.968,2.080
def sha(x):return hashlib.sha256(x).hexdigest()
def decode(p):
 b=p.read_bytes();h=struct.unpack_from('<IIIII',b);assert h[:3]==(0x46546c67,2,len(b))
 return b,json.loads(b[20:20+h[3]]),b[28+h[3]:]
def acc(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.ndarray((a['count'],k),dt,b,v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*dt.itemsize),dt.itemsize)).copy()
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('candidate',type=Path);p.add_argument('projection',type=Path);a=p.parse_args()
assert not a.projection.exists()
raw,d,b=decode(a.source);r,q,c=decode(a.candidate);assert sha(raw)==SOURCE and sha(r)==CANDIDATE and c.startswith(b)
for k in ('materials','images','textures','samplers'):assert d[k]==q[k]
for k in ('bufferViews','accessors','meshes','nodes'):assert d[k]==q[k][:len(d[k])]
assert len(q['nodes'])==66 and len(q['meshes'])==66 and q['scenes'][0]['nodes'][-5:]==list(range(61,66))
triangles=[];areas={}
# Model-local projected front areas of each face category must cover aperture exactly once.
for j in range(61,66):
 node=q['nodes'][j];assert set(node).issubset({'name','mesh','extras'});prim=q['meshes'][node['mesh']]['primitives'][0]
 v=acc(q,c,prim['attributes']['POSITION']);idx=acc(q,c,prim['indices']).reshape(-1,3);t=(v[idx]-O)@basis.T
 normal=acc(q,c,prim['attributes']['NORMAL'])[idx[:,0]]
 assert np.all((t[:,:,0]>=-2e-6)&(t[:,:,0]<=W+2e-6)&(t[:,:,1]>=-2e-6)&(t[:,:,1]<=H+2e-6))
 assert np.all((t[:,:,2]>=-.110002)&(t[:,:,2]<=-.054998))
 # Front-facing triangles only, excluding back and tiny projected extrusion sides.
 f=(normal@basis[2])>.99
 tt=t[f];u=tt[:,1,:2]-tt[:,0,:2];vv=tt[:,2,:2]-tt[:,0,:2];area=np.abs(u[:,0]*vv[:,1]-u[:,1]*vv[:,0])/2
 areas[j]=float(area.sum())
 for v in tt:triangles.append((v[:,:,].mean(axis=0)[2],j,v[:,:2]))
 if j==65:assert len(tt)==30 and prim['material']==3
 else:assert prim['material']==2
assert abs(sum(areas.values())-W*H)<2e-5
# PIL geometry-only raster colored per functional part; no architectural source image.
scale=300; margin=40;w=int(W*scale+2*margin);h=int(H*scale+2*margin+36)
im=Image.new('RGB',(w,h),(233,229,219));dr=ImageDraw.Draw(im)
colors={61:(44,49,51),62:(57,64,67),63:(42,46,49),64:(22,27,30),65:(130,161,176)}
for dep,j,tri in sorted(triangles,key=lambda x:x[0]):
 pts=[(margin+float(x)*scale,margin+float(H-y)*scale) for x,y in tri]
 dr.polygon(pts,fill=colors[j])
dr.text((margin,margin+H*scale+15),'W/F3/40 | decoded candidate front projection | 2+1+2, 15 panes, closed',fill=(20,20,20))
im.save(a.projection)
print('PASS independent decoder, 5 suffix nodes, 15 glass quads, front face area sum',sum(areas.values()),'expected',W*H,'no historic geometry mutated')
