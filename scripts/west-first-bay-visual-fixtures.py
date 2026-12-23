"""Prepare local-only matched West Corner visual QA fixtures. Does not run Vite or browser."""
import argparse,hashlib,json,shutil,subprocess,tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; BASE='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7'; OVERLAY='e78c0fa81302fef11757eb7693e95c313659b22e0055af5d45d30ac3f305b822';size=282588
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
LOCKS={'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415','hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'}
def prep(src,root,overlay,kind,dependency):
 dest=root/kind;dest.mkdir();tar=root/'source-e0c.tar'
 with tarfile.open(tar) as t:t.extractall(dest,filter='data')
 for name,digest in LOCKS.items():
  p=dest/'public'/name
  if not p.exists():
   old=src/'public'/name;assert sha(old)==digest;shutil.copyfile(old,p)
  assert sha(p)==digest
 # Same fixture telemetry and camera applied to baseline/candidate only; no app repo edit.
 p=dest/'src/data/buildingViews.ts';s=p.read_text();s=s.replace("eye: [-48, 53, 90], target: [0, 9, 0]", "eye: [-48, 13, 32], target: [-23, 9.7, 9]").replace("eye: [1.5, 3, 29], target: [-0.3, 2.9, 15]", "eye: [-36, 5.5, 23], target: [-24.2, 4.2, 8]");assert '[-48, 13, 32]' in s and '[-36, 5.5, 23]' in s;p.write_text(s)
 p=dest/'src/components/Exterior.tsx';s=p.read_text();anchor='try{renderer.render(scene,camera);}';replacement='try{renderer.render(scene,camera);renderer.domElement.dataset.westQa=JSON.stringify({selected,tod,eye:camera.position.toArray(),target:controls.target.toArray(),view:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),width:renderer.domElement.width,height:renderer.domElement.height,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});}';assert s.count(anchor)==1;s=s.replace(anchor,replacement);p.write_text(s)
 if kind=='candidate':
  asset=dest/'public/review-west-corner/west-first-bay-standalone-overlay.glb';asset.parent.mkdir();shutil.copyfile(overlay,asset);assert sha(asset)==OVERLAY
  p=dest/'src/three/externalGeometryV3Manifest.json';manifest=json.loads(p.read_text());m=next(x for x in manifest['canonicalMasks']if x['mesh']==25 and x['primitive']==0);assert m['expectedTriangles']==39 and m['triangles']==[29,30,31,32,33,34];m['triangles'] += [37,38];assert not any(x['mesh']==34 and x['primitive']==0 for x in manifest['canonicalMasks']);manifest['canonicalMasks'].append({'mesh':34,'primitive':0,'expectedTriangles':56,'triangles':[48,49]});manifest['add'].append({'url':'/review-west-corner/west-first-bay-standalone-overlay.glb','sha256':OVERLAY,'bytes':size});p.write_text(json.dumps(manifest,indent=2)+'\n')
 # No npm install. Existing shared node_modules is read-only for QA (Vite cache in fixture).
 subprocess.run(['powershell','-NoProfile','-Command',"New-Item -ItemType Junction -Path '"+str(dest/'node_modules').replace("'","''")+"' -Target '"+str(dependency).replace("'","''")+"' -ErrorAction Stop | Out-Null"],check=True)
 return {'fixture':str(dest),'cameraSourceSHA':sha(dest/'src/data/buildingViews.ts'),'telemetrySourceSHA':sha(dest/'src/components/Exterior.tsx'),'manifestSHA':sha(dest/'src/three/externalGeometryV3Manifest.json'),'locks':LOCKS}
def main():
 a=argparse.ArgumentParser();a.add_argument('--out',type=Path,required=True);a.add_argument('--overlay',type=Path,required=True);a.add_argument('--dependencies',type=Path,required=True);args=a.parse_args();out=args.out.resolve();assert not out.is_relative_to(ROOT)and out.name.startswith('west-visual-fixture-');assert sha(args.overlay)==OVERLAY and args.overlay.stat().st_size==size;dep=args.dependencies.resolve();assert (dep/'vite/package.json').is_file();out.mkdir(exist_ok=False)
 tar=out/'source-e0c.tar';subprocess.run(['git','archive','--format=tar','--output='+str(tar),BASE],cwd=ROOT,check=True)
 results=[prep(ROOT,out,args.overlay,k,dep)for k in ('baseline','candidate')];assert results[0]['cameraSourceSHA']==results[1]['cameraSourceSHA'] and results[0]['telemetrySourceSHA']==results[1]['telemetrySourceSHA'];(out/'fixture-report.json').write_text(json.dumps({'source':BASE,'baselineAndCandidate':results,'localOnly':True,'browserNotRun':True},indent=2));print(json.dumps(results,indent=2))
if __name__=='__main__':main()
