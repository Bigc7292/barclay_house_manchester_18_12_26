import bpy,math,time,json,struct,hashlib,sys,pathlib,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=Path(__file__).parent;support=json.loads((p/'bed-support.json').read_text());report=[];start=time.monotonic();SAMPLES=20;RADIUS=.105
for bed in ['g13_bed1','g13_bed2']:
 records=json.loads((p/f'{bed}-folded-parts.json').read_text());verts=[];faces=[]
 for part in records:
  off=len(verts);verts+=part['positions'];faces += [[a+off,b+off,c+off] for a,b,c in np.array(part['indices']).reshape(-1,3).tolist()]
 for part in support['frame']+[support['runner'][0 if bed=='g13_bed1' else 1]]:
  off=len(verts);verts+=np.array(part['positions']).reshape(-1,3).tolist();faces += [[a+off,b+off,c+off] for a,b,c in np.array(part['indices']).reshape(-1,3).tolist()]
 sceneBVH=BVHTree.FromPolygons([Vector(v) for v in verts],faces,all_triangles=True,epsilon=0.00002)
 # All local AO, deterministic cosine-weighted hemisphere. Exact source frame,
 # approved foot throw and new bedding used as occluders; never modify their
 # materials. Rays limited to 105 mm, gentle capped attenuation.
 binary=bytearray(b'BHP4'+struct.pack('<I',3));stats=[];original=(p/f'{bed}-padded-bedding.bin').read_bytes();oldQuiltEnd=16+11522*27+69120*2
 for k,r in enumerate(records[:1]):
  v=np.array(r['positions'],dtype=np.float64);n=np.array(r['normals'],dtype=np.float64);uv=np.array(r['uv'],dtype=np.float64);idx=np.array(r['indices'],dtype=np.int64);assert len(v)==len(n)==len(uv) and len(v)<65535 and np.isfinite(v).all() and np.isfinite(n).all() and np.isfinite(uv).all();n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8);ao=[];strength=.27 if k==0 else .16
  for i,(xyz,no) in enumerate(zip(v,n)):
   normal=Vector(no);tangent=normal.cross(Vector((0,1,0)) if abs(no[1])<.85 else Vector((1,0,0))).normalized();bitangent=normal.cross(tangent).normalized();origin=Vector(xyz)+normal*.0017;occ=0
   for j in range(SAMPLES):
    u=(j+.5)/SAMPLES;phi=(j*2.399963229728653+(i%17)*.37)%(2*math.pi);rad=math.sqrt(u);direction=(tangent*(rad*math.cos(phi))+bitangent*(rad*math.sin(phi))+normal*math.sqrt(1-u)).normalized();hit,_,_,distance=sceneBVH.ray_cast(origin,direction,RADIUS)
    if hit is not None and distance is not None and distance>.001:occ+=(1-distance/RADIUS)**1.8
   factor=1-strength*occ/SAMPLES;ao.append(round(255*factor))
  colors=np.array(ao,dtype=np.uint8);normq=np.round(n*32767).clip(-32767,32767).astype('<i2');binary+=struct.pack('<II',len(v),len(idx))+v.astype('<f4').tobytes()+normq.tobytes()+uv.astype('<f4').tobytes()+colors.tobytes()+idx.astype('<u2').tobytes();stats.append({'name':r['name'],'v':len(v),'triangles':len(idx)//3,'AOquantiles':np.quantile(colors,[0,.01,.05,.5,.95,1]).tolist(),'meanAO':float(colors.mean()),'min':v.min(0).tolist(),'max':v.max(0).tolist()});print(bed,stats[-1],flush=True)
 assert len(binary)==oldQuiltEnd;binary+=original[oldQuiltEnd:];f=p/f'{bed}-folded-bedding.bin';f.write_bytes(binary);report.append({'bed':bed,'parts':stats,'bytes':len(binary),'sha256':hashlib.sha256(binary).hexdigest()})
(p/'padded-export-manifest.json').write_text(json.dumps(report,indent=2));print('EXPORT',report,'seconds',time.monotonic()-start,flush=True)
