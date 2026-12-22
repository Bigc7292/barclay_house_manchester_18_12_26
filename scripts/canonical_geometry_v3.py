"""Build one V3 scene from non-overlapping donor suffixes with frozen owners."""
import argparse, copy, json
from pathlib import Path
import numpy as np
import canonical_scene_parity as p
import canonical_scene_pack as k
from canonical_geometry_v2 import exact_write, write, js, asset
R=p.ROOT; PUB=R/'public'
V2='0ac52ded56f09b2e04076874a96891959d9fd6bb39541bcd262197f8d73a92e3'
F2='288b549aa4b2fd88e51436c5058dd37839d1a4e4950e7aba4d73c914885c6b17'
F3='2645af57fbca4b4691005f2b347ddcd1d996bf6eee18449a3219663131206d91'
SOURCE='/review-geometry-v2/upper-registration-e1-f2-f3.glb'
DEST='/review-geometry-v3/upper-registration-e1-v3.glb'
NATIVE='/hybrid/canonical-review/native-scene-v3-packed.glb'
COUNT=(155053,141,157)
def mask_proof(original,ob,donor,db,i,ordinals,count):
 op=original['meshes'][i]['primitives'][0]; dp=donor['meshes'][i]['primitives'][0]
 assert {k:v for k,v in op.items() if k!='indices'}=={k:v for k,v in dp.items() if k!='indices'}
 raw=p.acc(original,ob,op['indices']).reshape(-1,3);assert len(raw)==count
 kept=np.delete(raw,ordinals,axis=0)
 assert np.array_equal(kept,p.acc(donor,db,dp['indices']).reshape(-1,3))
 return {'mesh':i,'primitive':0,'expectedTriangles':count,'triangles':ordinals,'originalTriangleTriples':raw[ordinals].tolist()}
def combine(f2,f3):
 src=p.read(PUB/SOURCE.lstrip('/'),V2)
 o,ob=p.asdoc(src); b=p.Builder(src); records=[]; owner=set()
 inputs=((f2,F2,49,[2,3,8,9],14,9,196,'North wing short return'),
         (f3,F3,44,[2,3],8,8,608,'East reentrant W-F3-40'))
 assert len(o['nodes'])==len(o['meshes'])==58
 for fname,h,i,ords,total,new_count,new_tri,tag in inputs:
  donor,db=p.asdoc(p.read(fname,h))
  assert i not in owner;owner.add(i)
  assert db.startswith(ob)
  for key in ['materials','textures','images','samplers']:
   assert donor[key]==o[key]
  for key in ['accessors','nodes','bufferViews']:
   assert donor[key][:len(o[key])]==o[key]
  for j,m in enumerate(o['meshes']):
   if j!=i:assert donor['meshes'][j]==m
   else:assert len(donor['meshes'][j]['primitives'])==len(m['primitives'])==1
  rule=mask_proof(o,ob,donor,db,i,ords,total); b.mask([rule])
  changed=donor['meshes'][i]['primitives'][0]
  kept=b.d['meshes'][i]['primitives'][0]
  assert np.array_equal(p.acc(b.d,b.bin,kept['indices']),p.acc(donor,db,changed['indices']))
  added=donor['nodes'][58:]
  assert len(added)==new_count and len(donor['meshes'])==58+new_count
  assert donor['scenes'][0]['nodes']==o['scenes'][0]['nodes']+list(range(58,58+new_count))
  assert {n['mesh'] for n in added}==set(range(58,58+new_count))
  tc=0; names=[]
  for z in added:
   n=copy.deepcopy(z);m=copy.deepcopy(donor['meshes'][n['mesh']])
   assert n['name'].startswith(tag) and not n.get('children'); names.append(n['name'])
   for q in m['primitives']:
    old_idx=q['indices'];old_attr=q['attributes'];q['indices']=b.clone_acc(donor,db,old_idx)
    q['attributes']={key:b.clone_acc(donor,db,j) for key,j in old_attr.items()}
    for old,new in [(old_idx,q['indices']),*((old_attr[key],j) for key,j in q['attributes'].items())]:
     assert p.accinfo(b.d,b.bin,new)==p.accinfo(donor,db,old)
    tc+=donor['accessors'][old_idx]['count']//3
   n['mesh']=len(b.d['meshes']);b.d['meshes'].append(m)
   b.d['scenes'][0]['nodes'].append(len(b.d['nodes']));b.d['nodes'].append(n)
  assert tc==new_tri
  records.append({**rule,'addedNodes':new_count,'addedTriangles':tc,'netTriangles':tc-len(ords),'donorSha256':h,'nodeNames':names})
 raw=b.bytes(); d,bi=p.asdoc(raw)
 assert bi.startswith(ob) and d['materials']==o['materials'] and d['nodes'][:58]==o['nodes']
 assert len(d['nodes'])==75 and len(set(n['name'] for n in d['nodes'][58:]))==17
 return raw,records
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--canal-f2',type=Path,required=True);ap.add_argument('--reentrant-f3',type=Path,required=True);ap.add_argument('--east-native',type=Path,required=True);ap.add_argument('--proof-out',type=Path,required=True);a=ap.parse_args()
 assert not a.proof_out.exists()
 merged,own=combine(a.canal_f2,a.reentrant_f3)
 out=PUB/DEST.lstrip('/');out.parent.mkdir(exist_ok=True);exact_write(out,merged)
 contract=js(R/'docs/canonical-geometry-v2-manifest.json')
 v2=R/'src/three/externalGeometryV2Manifest.json';review=js(v2)
 assert p.sha(v2.read_bytes().replace(b'\r\n',b'\n'))==contract['sourceManifest']['sha256']
 ix=[i for i,x in enumerate(review['add']) if x['url']==SOURCE and x['sha256']==V2]
 assert len(review['add'])==7 and len(ix)==1
 review['add'][ix[0]]=asset(DEST,merged)
 mf=R/'src/three/externalGeometryV3Manifest.json';write(mf,review)
 contract['schema']='barclay-canonical-scene-v3'
 contract['revision']='84e62e7b1c61557b5ee015cef10c9c559176ae9f'
 contract['sourceManifest']={'path':'src/three/externalGeometryV3Manifest.json','sha256':p.sha(mf.read_bytes())}
 contract['addOrder']=review['add'];contract['geometryV3Ownership']=own
 contract['features']['E1']={'groups':7,'openingRefs':['W/F3/37','W/F2/39','W/F3/34','W/F3/35','W/F2/34','W/F2/35','W/F3/40'],'caveat':'historic drawing/photo-informed, proposed/new work and exact current finish not verified'}
 contract['gate']='Isolated structural parity; visual/native/physical mobile are HOLD. Do not promote.'
 cm=R/'docs/canonical-geometry-v3-manifest.json';write(cm,contract)
 p.MANIFEST=cm;p.MANIFEST_SEMANTIC_SHA=p.sha(json.dumps(contract,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
 c,n,r=p.build(PUB,a.east_native);g=r['geometryParity']
 assert (g['triangles'],g['visibleMeshNodes'],g['primitives'])==COUNT and not g['degenerateLocalFaces']
 canonical_hash,native_hash=p.sha(c),p.sha(n);k.INPUTS={'canonical':canonical_hash,'native':native_hash}
 cp,cr=k.repack(c,'canonical');np_,nr=k.repack(n,'native')
 cd,cb=p.asdoc(cp);nd,nb=p.asdoc(np_);attrs=dict(p.BASE_ATTR);attrs.pop((25,2));attrs[(55,0)]=['TEXCOORD_1']
 assert p.geometry_equal(cd,cb,nd,nb,p.BASE_UV,attrs)==g
 assert 28+int.from_bytes(np_[12:16],'little')<=196608
 a.proof_out.mkdir(parents=True)
 exact_write(a.proof_out/'canonical-scene-v3-packed.glb',cp)
 exact_write(a.proof_out/'native-scene-v3-packed.glb',np_)
 snap=R/'docs/canonical-geometry-v3-snapshot.json';write(snap,r)
 native=PUB/NATIVE.lstrip('/');exact_write(native,np_)
 compact={x:{kk:vv for kk,vv in rr.items() if kk not in ('duplicateViews','accessorsOldOrder','bufferViewsOldToNew')} for x,rr in [('canonical',cr),('native',nr)]}
 compact.update({'geometrySnapshotExact':True,'triangleCount':g['triangles'],'visibleMeshNodes':g['visibleMeshNodes'],'primitives':g['primitives'],'degenerateLocalFaces':g['degenerateLocalFaces'],'inputLocks':r['inputLocks'],'geometryV3Ownership':own,'manifestSha256':p.sha(cm.read_bytes()),'reviewManifestSha256':p.sha(mf.read_bytes()),'fullParitySha256':p.sha(snap.read_bytes())})
 write(R/'docs/canonical-geometry-v3-pack-manifest.json',compact)
 print('V3 merged',len(merged),p.sha(merged),'world',COUNT,'canonical',len(cp),p.sha(cp),'native',len(np_),p.sha(np_),'header bytes',28+int.from_bytes(np_[12:16],'little'))
if __name__=='__main__':main()
