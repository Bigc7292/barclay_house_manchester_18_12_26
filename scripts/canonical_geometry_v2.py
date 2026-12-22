"""Joined geometry v2; never modifies frozen baseline recipes or source assets."""
import argparse, copy, json
from pathlib import Path
import numpy as np
import canonical_scene_parity as p
import canonical_scene_pack as k
R=p.ROOT
PUB=R/'public'
E1='054b5de6f78b469cb9f4d0312a857a050aa60bad0be76ac3b1765e9338f09b28'
DONORS=[
 ('review-assets/east-f2-39/upper-registration-e1-f2-39-review.glb','f9fe8105bec66d2cb94659751dba58544230c8f0309eb8acfa948774498e3a86','review-assets/east-f2-39/east-reentrant-W-F2-39-mask.json',5),
 ('review-assets/canal-f3-pair/upper-registration-e1-F3-canal-pair-study.glb','3defe513772d42af283daf1882e78cf1a120da931c5146f387bb726da3786720','review-assets/canal-f3-pair/geometry-report.json',9)]
def js(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def exact_write(path,data):
 if path.exists():
  assert path.read_bytes()==data, 'refusing to overwrite different artifact '+str(path)
 else:path.write_bytes(data)
def write(path,obj):exact_write(path,(json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
def asset(url,raw):return {'url':url,'sha256':p.sha(raw),'bytes':len(raw)}
def combine():
 src=p.read(PUB/'review-external-first/upper-registration-e1-review.glb',E1)
 original,ob=p.asdoc(src); b=p.Builder(src); masked=set(); report=[]
 for filename,h,proof,count in DONORS:
  donor,db=p.asdoc(p.read(R/filename,h)); mask=js(R/proof);mask=mask.get('mask',mask)
  assert mask['sourceSha256']==E1
  i,pr=mask['mesh'],mask['primitive']; assert (i,pr) not in masked;masked.add((i,pr))
  assert donor['materials']==original['materials'] and db.startswith(ob)
  assert donor['nodes'][:len(original['nodes'])]==original['nodes']
  assert donor['accessors'][:len(original['accessors'])]==original['accessors']
  op=original['meshes'][i]['primitives'][pr]
  orig=p.acc(original,ob,op['indices']).reshape(-1,3)
  assert len(orig)==mask['expectedTriangles'] and orig[mask['triangles']].tolist()==mask['originalTriangleTriples']
  b.mask([mask])
  changed=donor['meshes'][i]['primitives'][pr]
  assert np.array_equal(p.acc(b.d,b.bin,b.d['meshes'][i]['primitives'][pr]['indices']),p.acc(donor,db,changed['indices']))
  for m,mesh in enumerate(original['meshes']):
   if m!=i:assert donor['meshes'][m]==mesh
  newnodes=donor['nodes'][len(original['nodes']):]
  assert len(newnodes)==count and len(donor['meshes'])==len(original['meshes'])+count
  for node in newnodes:
   n=copy.deepcopy(node);m=copy.deepcopy(donor['meshes'][n['mesh']]);assert not n.get('children')
   for prim in m['primitives']:
    idx=prim['indices'];attrs=prim['attributes'];prim['indices']=b.clone_acc(donor,db,idx)
    prim['attributes']={key:b.clone_acc(donor,db,val) for key,val in attrs.items()}
    assert p.accinfo(b.d,b.bin,prim['indices'])==p.accinfo(donor,db,idx)
    for key,val in attrs.items():assert p.accinfo(b.d,b.bin,prim['attributes'][key])==p.accinfo(donor,db,val)
   n['mesh']=len(b.d['meshes']);b.d['meshes'].append(m)
   b.d['scenes'][0]['nodes'].append(len(b.d['nodes']));b.d['nodes'].append(n)
  report.append({'mesh':i,'primitive':pr,'ordinals':mask['triangles'],'sourceTriangles':len(orig),'addedNodes':count,'donorSHA256':h})
 raw=b.bytes(); d,bi=p.asdoc(raw)
 assert bi.startswith(ob) and d['materials']==original['materials'] and d['nodes'][:len(original['nodes'])]==original['nodes']
 assert len(d['nodes'])==len(original['nodes'])+14
 return raw,report

def main():
 a=argparse.ArgumentParser();a.add_argument('--east-native',type=Path,required=True);a.add_argument('--proof-out',type=Path,required=True);args=a.parse_args()
 assert not args.proof_out.exists()
 e1,owned=combine(); url='/review-geometry-v2/upper-registration-e1-f2-f3.glb'
 out=PUB/url.lstrip('/');out.parent.mkdir(exist_ok=True);exact_write(out,e1)
 review=js(R/'src/three/externalFirstManifest.json'); front=js(R/'docs/frontarch-five-mask-proof.json')
 assert front['sourceSha256']==js(R/'docs/canonical-scene-manifest.json')['protected']['stage/plain.glb']
 for old,new in zip(front['oldEntriesMustMatch'],front['replaceExistingCanonicalMaskEntries']):
  i=review['canonicalMasks'].index(old);assert set(old['triangles']) <= set(new['triangles'])
  review['canonicalMasks'][i]=new
 idx=[i for i,a in enumerate(review['add']) if a['sha256']==E1];assert len(idx)==1
 review['add'][idx[0]]=asset(url,e1);review['add'].append(front['asset'])
 v2=R/'src/three/externalGeometryV2Manifest.json';write(v2,review)
 m=js(p.MANIFEST);m['schema']='barclay-canonical-scene-v2';m['revision']='3a167373ad49a9ccdd828ab76afd14ed4d783234'
 m['sourceManifest']={'path':str(v2.relative_to(R)).replace('\\','/'),'sha256':p.sha(v2.read_bytes())};m['addOrder']=review['add']
 m['features']['frontArchWFG10']={'groups':6,'caveat':'one inherited + five measured arch profiles; proposed replacement details, visual gate pending'}
 m['features']['E1']={'groups':4,'openingRef':'W/F3/37 retained + W/F2/39 + distinct F3 short-return pair','caveat':'historical drawing/photo-informed; current installation/depth inferred'}
 m['geometryV2Ownership']=owned;m['gate']='Joined isolated review only; native and standalone appearance/interactive QA HOLD'
 for entry in m['maskOwnership']:
  if entry['mesh']==6 and entry['target']=='canonical':entry['removed']=len(next(x for x in review['canonicalMasks'] if x['mesh']==6 and x['primitive']==entry['primitive'])['triangles']);entry['owner']='six ground arches'
 v2proof=R/'docs/canonical-geometry-v2-manifest.json';write(v2proof,m)
 p.MANIFEST=v2proof;p.MANIFEST_SEMANTIC_SHA=p.sha(json.dumps(m,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
 c,n,report=p.build(PUB,args.east_native)
 g=report['geometryParity'];print('joined geometry',g['triangles'],g['visibleMeshNodes'],g['primitives'],g['degenerateLocalFaces'])
 assert not g['degenerateLocalFaces']
 k.INPUTS={'canonical':p.sha(c),'native':p.sha(n)}
 cp,cr=k.repack(c,'canonical');np_,nr=k.repack(n,'native')
 cd,cb=p.asdoc(cp);nd,nb=p.asdoc(np_);attrs=dict(p.BASE_ATTR);attrs.pop((25,2));attrs[(55,0)]=['TEXCOORD_1']
 assert p.geometry_equal(cd,cb,nd,nb,p.BASE_UV,attrs)==g
 args.proof_out.mkdir(parents=True)
 for name,data in [('canonical-scene.glb',c),('native-scene-proof.glb',n),('canonical-scene-packed.glb',cp),('native-scene-packed.glb',np_)]: (args.proof_out/name).write_bytes(data)
 write(args.proof_out/'canonical-v2-full-parity.json',report)
 native=PUB/'hybrid/canonical-review/native-scene-v2-packed.glb';exact_write(native,np_)
 compact={x:{kk:vv for kk,vv in rr.items() if kk not in ('duplicateViews','accessorsOldOrder','bufferViewsOldToNew')} for x,rr in [('canonical',cr),('native',nr)]}
 compact.update({'geometrySnapshotExact':True,'triangleCount':g['triangles'],'visibleMeshNodes':g['visibleMeshNodes'],'primitives':g['primitives'],'degenerateLocalFaces':g['degenerateLocalFaces'],'inputLocks':report['inputLocks'],'geometryV2Ownership':owned,'manifestSha256':p.sha(v2proof.read_bytes()),'reviewManifestSha256':p.sha(v2.read_bytes()),'fullParitySha256':p.sha((args.proof_out/'canonical-v2-full-parity.json').read_bytes())})
 write(R/'docs/canonical-geometry-v2-pack-manifest.json',compact)
 print('packed',compact['canonical']['bytes'],compact['canonical']['sha256'],compact['native']['bytes'],compact['native']['sha256'])
if __name__=='__main__':main()
