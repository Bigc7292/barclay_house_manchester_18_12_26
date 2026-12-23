"""Copy the existing front modeled lower block rhythm onto detached west UV1 albedo.
Upper already uses original front joint map at exact 2m projected UV phase.
Only the two identical lower west projected image payloads are extended.
"""
import argparse,collections,copy,hashlib,io,json,math,struct
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];SHA=lambda b:hashlib.sha256(b).hexdigest();WALL='ec2390e48815c83f8d06b93c9aebcaeee9b579daccaa635520312cd8074bf07e';GEO='96a576acb9816f2d74baf2e9f168a9ea44f7f826981267df0d4c5b9a95cf8e1f';TEX='3ea8d6b537a3e719142f33a5a4d79275740beea91830b12e3e1d4bdd0cd62144';WIDTH=25.5878-20.63

def load(b):n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
def view(d,b,i):v=d['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
def get(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=struct.Struct('<'+{5126:'f',5125:'I',5123:'H'}[a['componentType']]*{'VEC3':3,'SCALAR':1}[a['type']]);return [s.unpack_from(b,o+k*v.get('byteStride',s.size))for k in range(a['count'])]
def reference():
 d,b=load((ROOT/'public/stage/plain.glb').read_bytes());p=d['meshes'][37]['primitives'][1];pos=get(d,b,p['attributes']['POSITION']);norm=get(d,b,p['attributes']['NORMAL']);ix=[v[0]for v in get(d,b,p['indices'])];rows=collections.defaultdict(set)
 for j in range(0,len(ix),3):
  ids=ix[j:j+3];v=[pos[i]for i in ids];ns=[norm[i]for i in ids];xmin,xmax=min(x[0]for x in v),max(x[0]for x in v);ymin,ymax=min(x[1]for x in v),max(x[1]for x in v);zmin=min(x[2]for x in v)
  if all(n[2]>.97 for n in ns) and xmax-xmin>.25 and abs(ymax-ymin-.718)<.01 and zmin>.4:rows[(round(ymin,3),round(ymax,3))].add((round(xmin,3),round(xmax,3)))
 out=[]
 for (lo,hi),ints in sorted(rows.items()):
  gaps=[(x[1],y[0])for x in ints for y in ints if .05<y[0]-x[1]<.10];joints=sorted(set(round((a+b)/2,3)for a,b in gaps));
  if not joints:continue
  phase=min((0.,.8),key=lambda p:sum(abs((j-p+.8)%1.6-.8)for j in joints));assert all(abs((j-phase+.8)%1.6-.8)<.002 for j in joints)
  widths=sorted(round(b-a,3)for a,b in gaps);out.append({'yRange':[lo,hi],'phase':phase,'rhythm':1.6,'jointWidthMedian':widths[len(widths)//2],'observedFrontJoints':joints})
 assert len(out)==5;return out

def lower(d,b):
 matches=[]
 for i,m in enumerate(d['materials']):
  if m.get('name')=='Portland stone west first-bay REVIEW':
   t=d['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']];k=t['source'];v=d['images'][k]['bufferView'];matches.append((k,v))
 assert len(set(matches))==1;return matches[0]
def patch(raw,png):
 d,b=load(raw);orig=copy.deepcopy(d);k,v=lower(d,b);assert SHA(view(d,b,v))==TEX;bb=bytearray(b);bb.extend(b'\0'*(-len(bb)%4));d['bufferViews'].append({'buffer':0,'byteOffset':len(bb),'byteLength':len(png)});bb.extend(png);bb.extend(b'\0'*(-len(bb)%4));d['images'][k]={'mimeType':'image/png','bufferView':len(d['bufferViews'])-1};d['buffers'][0]['byteLength']=len(bb);assert bb[:len(b)]==b;assert d['bufferViews'][:-1]==orig['bufferViews'];assert all(d[key]==orig[key]for key in orig if key not in ('images','bufferViews','buffers'));assert all(x==d['images'][i]for i,x in enumerate(orig['images'])if i!=k);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);out=struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(bb),len(j),b'JSON')+j+struct.pack('<I4s',len(bb),b'BIN\0')+bb;return out

def main():
 a=argparse.ArgumentParser();a.add_argument('--wall',type=Path,required=True);a.add_argument('--geometry',type=Path,required=True);a.add_argument('--out',type=Path,required=True);x=a.parse_args();out=x.out.resolve();assert not out.is_relative_to(ROOT)and out.name.startswith('west-course-');out.mkdir(exist_ok=False);wall=x.wall.read_bytes();geo=x.geometry.read_bytes();assert SHA(wall)==WALL and SHA(geo)==GEO;d,b=load(wall);k,v=lower(d,b);raw=view(d,b,v);dg,bg=load(geo);kg,vg=lower(dg,bg);assert view(dg,bg,vg)==raw and SHA(raw)==TEX;rows=reference();source=Image.open(io.BytesIO(raw)).convert('RGB');assert source.size==(512,640);im=source.copy();p=im.load();orig=source.load();count=0
 # Wrap projected x negative from the model street corner's front x=0. A
 # source row's exact repeated joint phase continues around edge12. Only five
 # evidenced courses, no extrapolation into plinth/frieze/oriel opening.
 for yy in range(im.height):
  y=5.763-(yy+.5)*6.063/im.height
  row=next((r for r in rows if r['yRange'][0]<=y<=r['yRange'][1]),None)
  if row is None:continue
  for xx in range(im.width):
   xcoord=-(xx+.5)*WIDTH/im.width;distance=abs((xcoord-row['phase']+.8)%1.6-.8);half=row['jointWidthMedian']/2
   # Neutral bounded joint shadow only (same source model lower groove scale).
   # Avoid a fully black seam or synthetic carved recess; new geometry lane owns depth.
   w=max(0.,1-distance/half);new=tuple(round(c*(1-.22*w))for c in orig[xx,yy]);p[xx,yy]=new
   if new!=orig[xx,yy]:count+=1
 buf=io.BytesIO();im.save(buf,format='PNG',optimize=True);png=buf.getvalue();assert Image.open(io.BytesIO(png)).tobytes()==im.tobytes();products=[]
 for name,raw in (('west-wall-coursed-fixture.glb',wall),('west-registered-coursed-fixtures.glb',geo)):
  p=patch(raw,png);(out/name).write_bytes(p);products.append({'name':name,'sourceSHA':SHA(raw),'sha256':SHA(p),'bytes':len(p)})
 report={'sourceFrontMesh':37,'sourcePrimitive':1,'frontBlockRows':rows,'lowerChangedTexels':count,'texturePixels':512*640,'lowerOldImageSHA':TEX,'newImageSHA':SHA(png),'newImageBytes':len(png),'onlyJointTexelsModified':True,'allOtherDecodedPixelsExact':True,'upperFrontJointMapUnchanged':True,'allOtherGeometryMaterialAndSourceBinaryExact':True,'products':products,'fixtureOnly':True};(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
