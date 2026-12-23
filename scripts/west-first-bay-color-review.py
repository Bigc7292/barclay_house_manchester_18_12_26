"""West first-bay color-only native review derivative. No source or runtime writes.
Exact evidence ordinals from ExteriorEvidence, reviewed graphical seam 20.63m.
"""
import argparse,copy,hashlib,io,json,math,struct
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
PIN='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'; SEAM=20.63; LENGTH=25.5878; WIDTH=LENGTH-SEAM; Y=5.763
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(b):
 n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
def view(d,b,i):
 v=d['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
def vals(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);s=struct.Struct('<'+{5126:'f',5125:'I',5123:'H'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]);return [s.unpack_from(b,off+k*v.get('byteStride',s.size))for k in range(a['count'])]
def av(d,b,raw,target=None):
 b.extend(b'\0'*(-len(b)%4));v={'buffer':0,'byteOffset':len(b),'byteLength':len(raw)}
 if target:v['target']=target
 d['bufferViews'].append(v);b.extend(raw);return len(d['bufferViews'])-1
def ac(d,b,vec,kind):
 length=len(vec[0]);typ={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[length];code='I' if kind=='index' else 'f';raw=b''.join(struct.pack('<'+code*length,*v)for v in vec);a={'bufferView':av(d,b,raw,34963 if kind=='index' else 34962),'componentType':5125 if kind=='index' else 5126,'type':typ,'count':len(vec)}
 if kind=='POSITION':a.update(min=[min(v[i]for v in vec)for i in range(3)],max=[max(v[i]for v in vec)for i in range(3)])
 d['accessors'].append(a);return len(d['accessors'])-1
def mix(a,b,t):return {k:tuple(x+(y-x)*t for x,y in zip(a[k],b[k]))for k in a}
def clip(poly,f):
 inside=[];outside=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  x,y=f(a),f(b);(inside if x>=0 else outside).append(a)
  if (x>=0)!=(y>=0):
   p=mix(a,b,x/(x-y));inside.append(p);outside.append(p)
 return inside,outside
def area(p):
 x,y,z=[p[1]['POSITION'][i]-p[0]['POSITION'][i] for i in range(3)];u,v,w=[p[2]['POSITION'][i]-p[0]['POSITION'][i] for i in range(3)];return math.sqrt((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2)/2
def triangulate(poly):return [(poly[0],poly[i],poly[i+1])for i in range(1,len(poly)-1)if area((poly[0],poly[i],poly[i+1]))>1e-7]
def image(d,b,i):return Image.open(io.BytesIO(view(d,b,d['images'][i]['bufferView']))).convert('RGB')
def texture(d,b,orig,ob,upper):
 # Existing front textures only. Upper source joint tile luminance is a bounded
 # illustrative multiply over native front patina, not a measured course layout.
 ref=image(orig,ob,20 if upper else 4); joint=image(orig,ob,10); refp=ref.load();jp=joint.load();w,h=(512,1024) if upper else (512,640);lo,hi=(Y,19.781)if upper else(-.3,Y); out=Image.new('RGB',(w,h));op=out.load()
 for yy in range(h):
  y=hi-(yy+.5)*(hi-lo)/h
  for xx in range(w):
   distance=(xx+.5)*WIDTH/w
   if upper:
    r=refp[min(ref.width-1,round((.05+distance/39.2)*ref.width)),min(ref.height-1,max(0,round((20.45-y)/20.95*ref.height)))]
    j=jp[int((distance/2)%1*joint.width),int((-y/2)%1*joint.height)]; shade=max(.84,min(1.035,(sum(j)/3)/191.0))
   else:
    r=refp[int((distance/2)%1*ref.width),int((-y/2)%1*ref.height)]; nearest=min(abs(y-z)for z in (.5,1.3,2.1,2.9,3.7,4.5));shade=1-.22*max(0,1-nearest/.041)
   op[xx,yy]=tuple(round(max(0,min(255,c*shade)))for c in r)
 buf=io.BytesIO();out.save(buf,format='JPEG',quality=91,subsampling=0,optimize=True);raw=buf.getvalue();d['images'].append({'bufferView':av(d,b,raw),'mimeType':'image/jpeg'});d['samplers'].append({'wrapS':33071,'wrapT':33071,'magFilter':9729,'minFilter':9987});d['textures'].append({'source':len(d['images'])-1,'sampler':len(d['samplers'])-1});return len(d['textures'])-1,sha(raw),len(raw)
def main():
 a=argparse.ArgumentParser();a.add_argument('--out',type=Path,required=True);out=a.parse_args().out.resolve();assert not out.is_relative_to(ROOT) and out.name.startswith('west-proof-');out.mkdir(parents=True,exist_ok=False)
 raw=(ROOT/'public/hybrid/canonical-review/native-scene-v3-packed.glb').read_bytes();assert sha(raw)==PIN;orig,ob=load(raw);d=copy.deepcopy(orig);b=bytearray(ob);rows=[]
 for mi,ordinals,upper in ((25,(31,32),True),(34,(48,49),False)):
  p=copy.deepcopy(orig['meshes'][mi]['primitives'][0]);a={k:vals(orig,ob,i)for k,i in p['attributes'].items()};ix=vals(orig,ob,p['indices']);tris=[tuple(v[0]for v in ix[i:i+3])for i in range(0,len(ix),3)];v0=a['POSITION'][tris[ordinals[0]][0]];v1=a['POSITION'][tris[ordinals[0]][1]];delta=tuple(v1[i]-v0[i]for i in range(3));assert abs(math.hypot(delta[0],delta[2])-LENGTH)<.001
  def s(v):return sum((v['POSITION'][i]-v0[i])*delta[i]for i in range(3))/LENGTH
  rest=[];picked=[];orig_area=0
  for i in ordinals:
   poly=[{k:arr[j]for k,arr in a.items()}for j in tris[i]];orig_area+=area(poly);inside,outside=clip(poly,lambda v:s(v)-SEAM);rest+=triangulate(outside)
   if upper:inside,lower=clip(inside,lambda v:v['POSITION'][1]-Y);rest+=triangulate(lower)
   picked+=triangulate(inside)
  assert abs(sum(area(t)for t in rest+picked)-orig_area)<1e-7
  assert min(s(v)for t in picked for v in t)>=SEAM-1e-7
  old=d['meshes'][mi]['primitives'][0];old['indices']=ac(d,b,[(v,)for i,t in enumerate(tris)if i not in ordinals for v in t],'index')
  tex,h,nb=texture(d,b,orig,ob,upper);mat=copy.deepcopy(orig['materials'][p['material']]);oldmat=copy.deepcopy(mat);mat['name']='Burmantofts white glazed faience west first-bay REVIEW' if upper else 'Portland stone west first-bay REVIEW';mat['pbrMetallicRoughness']['baseColorTexture']={'index':tex,'texCoord':1};mat['pbrMetallicRoughness']['baseColorFactor']=[.77,.746,.70,1]if upper else [.945,.96,.98,1];d['materials'].append(mat);mid=len(d['materials'])-1
  # Prove normal/roughness/occlusion definitions, other channels, original source attributes unchanged.
  adjusted=copy.deepcopy(mat);adjusted['name']=oldmat['name'];adjusted['pbrMetallicRoughness']=copy.deepcopy(oldmat['pbrMetallicRoughness']);assert adjusted==oldmat
  for group,selected in ((rest,False),(picked,True)):
   vv=[copy.deepcopy(v)for t in group for v in t];keys=list(a)
   if selected:
    lo,hi=(Y,19.781)if upper else(-.3,Y)
    for v in vv:v['TEXCOORD_1']=((LENGTH-s(v))/WIDTH,(hi-v['POSITION'][1])/(hi-lo))
    if 'TEXCOORD_1'not in keys:keys.append('TEXCOORD_1')
   attrs={k:ac(d,b,[v[k]for v in vv],k)for k in keys};d['meshes'][mi]['primitives'].append({'attributes':attrs,'indices':ac(d,b,[(i,)for i in range(len(vv))],'index'),'material':mid if selected else p['material']})
  rows.append({'mesh':mi,'sourceOrdinals':ordinals,'originalArea':orig_area,'partitionArea':sum(area(t)for t in rest+picked),'retainedTriangles':len(rest),'coloredTriangles':len(picked),'coloredArea':sum(area(t)for t in picked),'coloredSRange':[min(s(v)for t in picked for v in t),max(s(v)for t in picked for v in t)],'textureSHA':h,'textureBytes':nb,'normalRoughnessAOAndUV0SourceUnchanged':True})
 assert b[:len(ob)]==ob
 for k in ['accessors','bufferViews','materials','textures','images','samplers']:assert d[k][:len(orig[k])]==orig[k]
 assert all(m==d['meshes'][i]for i,m in enumerate(orig['meshes'])if i not in (25,34));b.extend(b'\0'*(-len(b)%4));d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);outb=struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(b),len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b
 (out/'native-west-first-bay-review.glb').write_bytes(outb); report={'sourceSHA':PIN,'candidateSHA':sha(outb),'candidateBytes':len(outb),'prefixBytes':len(j)+28,'seamS':SEAM,'reviewOnly':True,'rows':rows,'originalBinaryPrefixAndSourceDescriptorsExact':True,'allNonTargetMeshesExact':True};(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
