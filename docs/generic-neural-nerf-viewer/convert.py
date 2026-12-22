import argparse,json,pathlib,hashlib,numpy as np
parser=argparse.ArgumentParser();parser.add_argument('checkpoint',type=pathlib.Path);parser.add_argument('manifest',type=pathlib.Path);args=parser.parse_args()
out=pathlib.Path(__file__).parent
p=np.load(args.checkpoint,allow_pickle=False)
shapes={'w1':(33,32),'b1':(32,),'w2':(32,32),'b2':(32,),'wd':(32,1),'bd':(1,),'wc':(47,3),'bc':(3,)}
assert set(p.files)==set(shapes)
for n,s in shapes.items():assert p[n].shape==s and p[n].dtype==np.float32 and np.isfinite(p[n]).all(),n
weights={n:p[n].flatten().tolist() for n in shapes};cameras=[{k:f[k] for k in ['center_id','split','K','c2wOpenCV']} for f in json.loads(args.manifest.read_text())['frames']]
d=dict(schema='generic-neural-nerf-2x32-v1',checkpoint_sha256=hashlib.sha256(args.checkpoint.read_bytes()).hexdigest(),manifest_sha256=hashlib.sha256(args.manifest.read_bytes()).hexdigest(),weights=weights,shapes=shapes,cameras=cameras)
(out/'viewer-model.json').write_text(json.dumps(d,separators=(',',':')))
src=(out/'render.mjs').read_text(encoding='utf-8-sig').replace('export function','function')
html=(out/'viewer-template.html').read_text(encoding='utf-8-sig').replace('/*RENDER_ENGINE*/',src).replace('/*LEARNED_MODEL*/',json.dumps(d,separators=(',',':')))
(out/'interactive-nerf.html').write_text(html,encoding='utf-8')
print('Weights',sum(x.size for x in p.values()),'cameras',len(cameras),'checkpoint',d['checkpoint_sha256'])
