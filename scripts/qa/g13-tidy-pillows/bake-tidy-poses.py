import math,time,json,struct,hashlib,pathlib,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;start=time.monotonic();support=json.loads((p/'bed-support.json').read_text());records=json.loads((p/'g13_bed2-tidy-parts.json').read_text());verts=[];faces=[]
for part in records:
 off=len(verts);verts+=part['positions'];faces += [[a+off,b+off,c+off] for a,b,c in np.array(part['indices']).reshape(-1,3).tolist()]
for part in support['frame']+[support['runner'][1]]:
 off=len(verts);verts+=np.array(part['positions']).reshape(-1,3).tolist();faces += [[a+off,b+off,c+off] for a,b,c in np.array(part['indices']).reshape(-1,3).tolist()]
sceneBVH=BVHTree.FromPolygons([Vector(v) for v in verts],faces,all_triangles=True,epsilon=.00002)
orig=(p/'g13_bed2-padded-bedding.bin').read_bytes();binary=bytearray(orig);o=8;report=[]
for k,r in enumerate(records):
 v=np.array(r['positions'],dtype=np.float64);n=np.array(r['normals'],dtype=np.float64);idx=np.array(r['indices'],dtype=np.int64);nv,ni=struct.unpack_from('<II',orig,o);assert (nv,ni)==(len(v),len(idx));o+=8
 lo=3370 if k==1 else 0;hi=nv
 if k:
  nn=n[lo:hi]/np.maximum(np.linalg.norm(n[lo:hi],axis=1,keepdims=True),1e-8);normq=np.round(nn*32767).clip(-32767,32767).astype('<i2')
  binary[o+lo*12:o+hi*12]=v[lo:hi].astype('<f4').tobytes()
  binary[o+nv*12+lo*6:o+nv*12+hi*6]=normq.tobytes()
  ao=[]
  for i,(xyz,no) in enumerate(zip(v[lo:hi],nn),lo):
   normal=Vector(no);tangent=normal.cross(Vector((0,1,0)) if abs(no[1])<.85 else Vector((1,0,0))).normalized();bitangent=normal.cross(tangent).normalized();origin=Vector(xyz)+normal*.0017;occ=0
   for j in range(20):
    u=(j+.5)/20;phi=(j*2.399963229728653+(i%17)*.37)%(2*math.pi);rad=math.sqrt(u);direction=(tangent*(rad*math.cos(phi))+bitangent*(rad*math.sin(phi))+normal*math.sqrt(1-u)).normalized();hit,_,_,dist=sceneBVH.ray_cast(origin,direction,.105)
    if hit is not None and dist is not None and dist>.001:occ+=(1-dist/.105)**1.8
   ao.append(round(255*(1-.16*occ/20)))
  binary[o+nv*26+lo:o+nv*26+hi]=np.array(ao,dtype=np.uint8).tobytes()
  report.append({'part':k,'verticesChanged':hi-lo,'AOmin':min(ao),'AOmax':max(ao)})
 o+=nv*27+ni*2
assert len(orig)==len(binary)==o
end=16+11522*27+69120*2;assert orig[:end]==binary[:end]
# exact rear pillow vertices incl AO, UVs and index connectivity, all other bytes.
nv=8457;base=end+8
for offset,size in [(base,3370*12),(base+nv*12,3370*6),(base+nv*18,nv*8),(base+nv*26,3370),(base+nv*27,47886*2)]:
 assert orig[offset:offset+size]==binary[offset:offset+size]
(p/'g13_bed2-tidy-bedding.bin').write_bytes(binary);output={'sha256':hashlib.sha256(binary).hexdigest(),'bytes':len(binary),'quiltSHA':hashlib.sha256(binary[:end]).hexdigest(),'parts':report,'seconds':time.monotonic()-start};(p/'tidy-export-report.json').write_text(json.dumps(output,indent=2));print(output,flush=True)
