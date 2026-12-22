import argparse, pathlib, hashlib, json, numpy as np, base64
parser=argparse.ArgumentParser()
parser.add_argument('npz',type=pathlib.Path); parser.add_argument('manifest',type=pathlib.Path)
args=parser.parse_args(); output=pathlib.Path(__file__).parent
d=np.load(args.npz,allow_pickle=False)
names=['means','scales','quats','opacities','colors']; expected=[(4650,3),(4650,3),(4650,4),(4650,),(4650,3)]
assert set(d.files)==set(names)
for k,s in zip(names,expected): assert d[k].shape==s and d[k].dtype==np.float32 and np.isfinite(d[k]).all(),k
assert (d['scales']>0).all() and ((d['opacities']>=0)&(d['opacities']<=1)).all() and ((d['colors']>=0)&(d['colors']<=1)).all()
assert np.max(np.abs(np.linalg.norm(d['quats'],axis=1)-1))<1e-5
data=np.column_stack([d[k] for k in names]).astype('<f4'); raw=data.tobytes()
cards=json.loads(args.manifest.read_text())['frames']
cams=[{k:f[k] for k in ['center_id','view','split','K','w2cOpenCV','position','target']} for f in cards]
m=dict(schema='generic-gaussian-rgb-v1',sourceNPZsha256=hashlib.sha256(args.npz.read_bytes()).hexdigest(),sourceManifestSHA256=hashlib.sha256(args.manifest.read_bytes()).hexdigest(),count=len(data),stride=14,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),cameraCount=len(cams),cameras=cams)
(output/'viewer-manifest.json').write_text(json.dumps(m,indent=2))
(output/'gaussians.f32').write_bytes(raw)
# Conventional Gaussian splat PLY export: black/zero normal fields, SH degree0,
# sigmoid opacity and exp scale in conventional inverse representation.
# Explicitly bound exact endpoints for finite encoding; no byte/pixel equivalence claim.
eps=np.finfo(np.float32).eps; o=np.clip(d['opacities'],eps,1-eps)
ply=np.column_stack([d['means'],np.zeros_like(d['means']),(d['colors']-.5)/0.28209479177387814,np.log(o/(1-o)),np.log(d['scales']),d['quats']]).astype('<f4')
fields=['x','y','z','nx','ny','nz','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3']
header='ply\nformat binary_little_endian 1.0\nelement vertex '+str(len(data))+'\n'+''.join('property float '+f+'\n' for f in fields)+'end_header\n'
(output/'gaussians-degree0.ply').write_bytes(header.encode()+ply.tobytes())
src=(output/'raster.mjs').read_text(encoding='utf-8-sig').replace('export function','function')
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Generic learned Gaussian proof (offline)</title><style>body{background:#10151b;color:#e2e8f0;font:16px system-ui;max-width:860px;margin:24px auto;padding:16px}canvas{width:min(100%,640px);height:auto;display:block;background:#888}button,select{padding:10px;font:inherit}</style><h1>Generic learned Gaussian viewer</h1><p>CPU reference rasterizer, 4,650 learned splats. Not Barclay House or a photorealism claim. No network, no external dependencies.</p><label>Recorded camera <select id=views></select></label><button id=prev>Previous</button><button id=next>Next</button><p id=status></p><canvas id=display width=160 height=120></canvas><script>"""+src+"""
const cameras="""+json.dumps(cams,separators=(',',':'))+""";
const values=new Float32Array(Uint8Array.from(atob('"""+base64.b64encode(raw).decode()+"""'), c=>c.charCodeAt(0)).buffer);
const views=document.getElementById('views'),display=document.getElementById('display'),ctx=display.getContext('2d');
for(const [i,c] of cameras.entries()){const op=document.createElement('option');op.value=i;op.textContent=c.center_id+' view '+c.view+' ('+c.split+')';views.appendChild(op);}
views.value=cameras.findIndex(c=>c.split==='test');
function draw(){const c=cameras[Number(views.value)], start=performance.now();const r=renderGaussians(values,c);ctx.putImageData(new ImageData(r.rgba,160,120),0,0);document.getElementById('status').textContent=c.center_id+' '+c.split+' | '+r.visible+' projected | '+(performance.now()-start).toFixed(1)+' ms CPU raster+Canvas';}
views.onchange=draw;document.getElementById('prev').onclick=()=>{views.selectedIndex=(views.selectedIndex+cameras.length-1)%cameras.length;draw();};document.getElementById('next').onclick=()=>{views.selectedIndex=(views.selectedIndex+1)%cameras.length;draw();};draw();
</script></html>"""
(output/'offline-viewer.html').write_text(html,encoding='utf-8')
print(json.dumps({k:v for k,v in m.items() if k!='cameras'}))

