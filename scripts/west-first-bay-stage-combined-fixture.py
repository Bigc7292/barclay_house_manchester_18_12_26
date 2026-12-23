"""Local combined fixture only. Preserve previously verified candidate manifest/assets.
Requires exact detached geometry author's hash and approved mask proposal.
"""
import argparse,hashlib,json,shutil
from pathlib import Path
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);ap.add_argument('--wall',required=True,type=Path);ap.add_argument('--retained',required=True,type=Path);ap.add_argument('--mask-proposal',required=True,type=Path);ap.add_argument('--new-geometry',required=True,type=Path);ap.add_argument('--new-geometry-sha',required=True);args=ap.parse_args();r=args.fixture.resolve();assert r.name.startswith('west-visual-fixture-');c=r/'candidate';p=c/'src/three/externalGeometryV3Manifest.json';bak=r/'candidate-calibrated-before-apertures-manifest.backup.json';assert not bak.exists();assert sha(p)=='55268ebd71b9b5b8c9d6e55edbf38f9f5a33b2e2f63142824bacabc8444093af';assert sha(c/'src/three/exteriorMasonry.ts')=='ebc684720c6fcd159a1608cd70d33f7be4dbf0556faaa2ac6f09316266de31f8';shutil.copyfile(p,bak);m=json.loads(p.read_text());assert sha(args.wall)=='82777b425adb9f292c9239d3c8b88d4a9666027c8022594a7ee06eb625f3feaa';assert sha(args.retained)=='d373941ea42da0a094f6e5da5ee4de0877b5b2ed93f74b3ff72bc8b6d8f27afe';assert sha(args.mask_proposal)=='eeb946fc1be319431e587fa1f85a9ac54fde6ed1bcb44becdb448815a6a7d968';assert sha(args.new_geometry)==args.new_geometry_sha=='693b020a0a7f309353ae7fd62725328a847c64a34b34208777e933a668aa5636'
# Wall backing additional raw ordinals, body unchanged. Retain all preexisting source masks.
body=next(x for x in m['canonicalMasks']if x['mesh']==25 and x['primitive']==0);assert body['triangles']==[29,30,31,32,33,34,37,38];lower=next(x for x in m['canonicalMasks']if x['mesh']==34 and x['primitive']==0);assert lower['triangles']==[48,49];lower['triangles'] += [52,53]
prop=json.loads(args.mask_proposal.read_text())['sourceMaskProposal'];total=0;roles=[]
for kind in ('canonicalMasks','overlayMasks'):
 for proposal in prop[kind]:
  assert proposal['mesh'] in ({10,11,13,14,17,18,22,23}if kind=='canonicalMasks'else{0,1,2,3}) and proposal['primitive']==0
  new=proposal['triangles'];assert len(new)==len(set(new));old=next((x for x in m[kind]if x['mesh']==proposal['mesh'] and x['primitive']==proposal['primitive']),None)
  if old:
   assert old['expectedTriangles']==proposal['expectedTriangles'] and set(old['triangles']).isdisjoint(new);merged=sorted(old['triangles']+new);assert merged==proposal['mergedWithExisting'];old['triangles']=merged
  else:
   assert sorted(new)==proposal['mergedWithExisting'];m[kind].append({k:proposal[k]for k in ('mesh','primitive','expectedTriangles','triangles')})
  total+=len(new);roles.append({'kind':kind,'mesh':proposal['mesh'],'new':len(new)})
assert total==1224
# Original material-only add-in remains in filesystem and manifest backup, but
# candidate uses its aperture-aware successor exclusively. No duplicate walls.
old=next(x for x in m['add']if x['url']=='/review-west-corner/west-first-bay-standalone-overlay.glb');assert old['sha256']=='e78c0fa81302fef11757eb7693e95c313659b22e0055af5d45d30ac3f305b822';assert any(x['sha256']=='df84dd9838f1d2508f9c8b1862edfe250df150514f3af9372f95dec94c22db5a'for x in m['add'])
assets=[]
for source,name in ((args.wall,'west-first-bay-wall-apertures-fixture.glb'),(args.retained,'west-corner-retained-fixture-fragments-capped.glb'),(args.new_geometry,'west-corner-registered-fixture-glazing.glb')):
 target=c/'public/review-west-corner'/name;assert not target.exists();shutil.copyfile(source,target);assert sha(source)==sha(target);assets.append({'url':'/review-west-corner/'+name,'sha256':sha(target),'bytes':target.stat().st_size})
old.update(assets[0]);m['add'].extend(assets[1:]);p.write_text(json.dumps(m,indent=2)+'\n');report={'source':'e0c1da3','oldVerifiedFixtureManifest':sha(bak),'newCombinedManifest':sha(p),'assetEntries':assets,'extraGeometryMaskOrdinals':total,'maskRoles':roles,'materialCalibrationSHA':sha(c/'src/three/exteriorMasonry.ts'),'fixtureOnly':True,'actualBrowserPending':True};(r/'combined-fixture-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
