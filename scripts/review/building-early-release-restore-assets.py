from pathlib import Path
import hashlib,json,subprocess,shutil,concurrent.futures
root=Path('candidate'); base='https://barclayhousemanchestergf.vercel.app'
manifest=json.loads((root/'src/three/westCornerReviewManifest.json').read_text())
speed=json.loads((root/'src/three/reviewTextureSpeedV3Manifest.json').read_text())
known=[
{'url':'/stage/plain.glb','sha256':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','bytes':17149972},
{'url':'/stage/plain.ao.bin','sha256':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde'},
{'url':'/stage/plain.ao.json','sha256':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415'},
{'url':'/hybrid/side-rear-geometry-overlay.glb','sha256':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806','bytes':1093308},
{'url':'/review-west-upper-gf/west-three-upper-gf-wall-v2.glb','sha256':'9f11a472d0d11275d7a9b22f2adc0c0db4d634f5053d677dc736b1948727db78','bytes':570112},
{'url':'/review-west-upper-gf/west-three-upper-gf-glazing-v1.glb','sha256':'f0f1d86b412642a96395365a46d7cae7d65de54f6093d8faf219ea7ff9507e62','bytes':2869036}]
assets={x['url']:x for x in known+manifest['add']+[x['derivative'] for x in speed['assets']]}
def restore(x):
 p=root/'public'/x['url'].lstrip('/');p.parent.mkdir(parents=True,exist_ok=True)
 if x['url']=='/stage/plain.glb':shutil.copyfile('../meshopt-review/plain.glb',p)
 else:subprocess.run(['curl','-fsSL','--max-time','35','--retry','0','-o',str(p),base+x['url']],check=True)
 actual=hashlib.sha256(p.read_bytes()).hexdigest()
 assert actual==x['sha256'],(x['url'],actual)
 assert 'bytes' not in x or p.stat().st_size==x['bytes'],x['url']
 print(x['url'],p.stat().st_size,actual,flush=True)
 return {'path':str(p),'url':x['url'],'bytes':p.stat().st_size,'sha256':actual}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as e:verified=list(e.map(restore,assets.values()))
Path('building-assets.json').write_text(json.dumps(verified,indent=2)+'\n')
print('verified',len(verified),'assets',sum(x['bytes'] for x in verified),'bytes')
