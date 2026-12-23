"""AO-safe standalone first-bay add-in preview, no runtime or source mutation."""
import argparse,copy,importlib.util,io,json,math,struct
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('wc',ROOT/'scripts/west-first-bay-color-review.py');wc=importlib.util.module_from_spec(spec);spec.loader.exec_module(wc)
SHA='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4';LOCKS={'stage/plain.glb':SHA,'stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415','hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'}
def locks():
 for p,h in LOCKS.items():assert wc.sha((ROOT/'public'/p).read_bytes())==h
def upper_tex(d,b,orig,ob):
 raw=wc.image(orig,ob,10);p=raw.load();out=Image.new('RGB',(512,1024));op=out.load()
 for yy in range(out.height):
  y=19.781-(yy+.5)*(19.781-wc.Y)/out.height
  for xx in range(out.width):
   u=-(xx+.5)*wc.WIDTH/out.width/2; v=y/2;op[xx,yy]=p[int(u%1*raw.width),int(v%1*raw.height)]
 buf=io.BytesIO();out.save(buf,format='JPEG',quality=91,subsampling=0,optimize=True);raw=buf.getvalue();d['images'].append({'bufferView':wc.av(d,b,raw),'mimeType':'image/jpeg'});d['samplers'].append({'wrapS':33071,'wrapT':33071,'magFilter':9729,'minFilter':9987});d['textures'].append({'source':len(d['images'])-1,'sampler':len(d['samplers'])-1});return len(d['textures'])-1

def compact(src,bin,meshes,orig):
 # Copy only used descriptors and data; the source canonical GLB is never packaged/changed.
 d={'asset':copy.deepcopy(src['asset']),'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':copy.deepcopy(meshes),'materials':[],'textures':[],'images':[],'samplers':[],'bufferViews':[],'accessors':[],'buffers':[{}]};b=bytearray(); maps={k:{}for k in ('bufferViews','accessors','materials','textures','images','samplers')}
 def cp(k,i):
  if i in maps[k]:return maps[k][i]
  x=copy.deepcopy(src[k][i])
  if k=='bufferViews':
   idx=wc.av(d,b,wc.view(src,bin,i),x.get('target'));assert idx==len(d[k])-1
   for key in x:
    if key not in ('buffer','byteOffset','byteLength','target'):d[k][idx][key]=x[key]
  else:
   if k in ('accessors','images'):x['bufferView']=cp('bufferViews',x['bufferView'])
   if k=='textures':
    x['source']=cp('images',x['source']);
    if 'sampler'in x:x['sampler']=cp('samplers',x['sampler'])
   if k=='materials':
    for container in (x,x.get('pbrMetallicRoughness',{})):
     for name,v in container.items():
      if name.endswith('Texture') and isinstance(v,dict):v['index']=cp('textures',v['index'])
   idx=len(d[k]);d[k].append(x)
  maps[k][i]=idx;return idx
 for mesh in d['meshes']:
  for p in mesh['primitives']:
   p['attributes']={k:cp('accessors',v)for k,v in p['attributes'].items()};p['indices']=cp('accessors',p['indices']);p['material']=cp('materials',p['material'])
 # Exact original parent chain: source root 38 -> body26, frame37 -> base36.
 for i in (38,26,37,36):
  n=copy.deepcopy(orig['nodes'][i]);n.pop('children',None);n.pop('mesh',None);d['nodes'].append(n)
 d['nodes'][0]['children']=[1,2];d['nodes'][1]['mesh']=0;d['nodes'][2]['children']=[3];d['nodes'][3]['mesh']=1
 b.extend(b'\0'*(-len(b)%4));d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);return struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(b),len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b,d,bytes(b)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);out=ap.parse_args().out.resolve();assert not out.is_relative_to(ROOT) and out.name.startswith('west-standalone-');out.mkdir(parents=True,exist_ok=False);locks()
 orig,ob=wc.load((ROOT/'public/stage/plain.glb').read_bytes());d=copy.deepcopy(orig);b=bytearray(ob);results=[];meshes=[]
 manifest=json.loads((ROOT/'src/three/externalGeometryV3Manifest.json').read_text()); masks=[]
 for mi,ordinals,upper in ((25,(37,38),True),(34,(48,49),False)):
  p=orig['meshes'][mi]['primitives'][0];a={k:wc.vals(orig,ob,i)for k,i in p['attributes'].items()};assert 'COLOR_0'in a # applyExteriorReleaseAO skips existing vertexColors
  raw=wc.vals(orig,ob,p['indices']);tris=[tuple(v[0]for v in raw[i:i+3])for i in range(0,len(raw),3)];v0=a['POSITION'][tris[ordinals[0]][0]];v1=a['POSITION'][tris[ordinals[0]][1]];delta=tuple(v1[i]-v0[i]for i in range(3));assert abs(math.hypot(delta[0],delta[2])-wc.LENGTH)<.001
  old=next((m for m in manifest['canonicalMasks']if m['mesh']==mi and m['primitive']==0),None);assert not old or (old['expectedTriangles']==len(tris) and set(ordinals).isdisjoint(old['triangles']));masks.append({'mesh':mi,'primitive':0,'expectedTriangles':len(tris),'newOrdinals':list(ordinals),'mergedOrdinals':sorted(list(ordinals)+(old['triangles']if old else []))})
  def s(v):return sum((v['POSITION'][i]-v0[i])*delta[i]for i in range(3))/wc.LENGTH
  rest=[];picked=[];orig_area=0
  for i in ordinals:
   poly=[{k:arr[j]for k,arr in a.items()}for j in tris[i]];orig_area+=wc.area(poly);inside,outside=wc.clip(poly,lambda v:s(v)-wc.SEAM);rest+=wc.triangulate(outside)
   if upper:inside,lower=wc.clip(inside,lambda v:v['POSITION'][1]-wc.Y);rest+=wc.triangulate(lower)
   picked+=wc.triangulate(inside)
  assert abs(sum(wc.area(t)for t in rest+picked)-orig_area)<1e-7
  tex=upper_tex(d,b,orig,ob)if upper else wc.texture(d,b,orig,ob,False)[0];mat=copy.deepcopy(orig['materials'][p['material']]);mat['name']='Burmantofts white glazed faience west first-bay REVIEW'if upper else 'Portland stone west first-bay REVIEW';mat['pbrMetallicRoughness']['baseColorTexture']={'index':tex,'texCoord':1};mat['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1];d['materials'].append(mat);mid=len(d['materials'])-1
  mesh={'name':f'West first-bay bounded source plane mesh {mi}','primitives':[]}
  for group,selected in ((rest,False),(picked,True)):
   vv=[copy.deepcopy(v)for t in group for v in t];keys=list(a)
   if selected:
    lo,hi=(wc.Y,19.781)if upper else(-.3,wc.Y)
    for v in vv:v['TEXCOORD_1']=((wc.LENGTH-s(v))/wc.WIDTH,(hi-v['POSITION'][1])/(hi-lo))
    if 'TEXCOORD_1'not in keys:keys.append('TEXCOORD_1')
   attrs={k:wc.ac(d,b,[v[k]for v in vv],k)for k in keys};mesh['primitives'].append({'attributes':attrs,'indices':wc.ac(d,b,[(i,)for i in range(len(vv))],'index'),'material':mid if selected else p['material']})
  meshes.append(mesh);results.append({'mesh':mi,'ordinals':ordinals,'sourceArea':orig_area,'partitionArea':sum(wc.area(t)for t in rest+picked),'retainedTriangles':len(rest),'coloredTriangles':len(picked),'coloredArea':sum(wc.area(t)for t in picked),'originalColorAttributePresent':True,'sourceAOUnchanged':True})
 raw,packed,pb=compact(d,b,meshes,orig)
 # All compact payloads must match generated source data when unpacked, including
 # the complete unchanged numeric attributes of every retained piece.
 for m,n in zip(meshes,packed['meshes']):
  for p,q in zip(m['primitives'],n['primitives']):
   for k,i in p['attributes'].items():assert wc.vals(d,b,i)==wc.vals(packed,pb,q['attributes'][k])
   assert wc.vals(d,b,p['indices'])==wc.vals(packed,pb,q['indices'])
 assert pb==wc.load(raw)[1];locks();(out/'west-first-bay-standalone-overlay.glb').write_bytes(raw);report={'sourceSHA':SHA,'candidateSHA':wc.sha(raw),'candidateBytes':len(raw),'reviewMaskProposal':masks,'rows':results,'protectedLocksExact':LOCKS,'sourceAOLayoutUnchanged':True,'allOverlayAttributeBytesExactAfterCompact':True,'geometryTransformParentChainExact':True,'notRuntimeIntegrated':True};(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
