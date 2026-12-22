"""Independent read-only verification and projection (not WebGL/PBR) for six arch candidates."""
import argparse, pathlib, struct, json, hashlib, math
from PIL import Image,ImageDraw,ImageFont
p=argparse.ArgumentParser();p.add_argument('--source-public',type=pathlib.Path,required=True);p.add_argument('--five',type=pathlib.Path,required=True);p.add_argument('--prototype',type=pathlib.Path,required=True);p.add_argument('--proof',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args();sha=lambda b:hashlib.sha256(b).hexdigest()
locks={'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415','hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'}
assert {f:sha((a.source_public/f).read_bytes()) for f in locks}==locks
p=json.loads(a.proof.read_text());assert sha(a.five.read_bytes())==p['asset']['sha256'];assert sha(a.prototype.read_bytes())==p['prototypeSha256']
def read(f):
 b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b);return json.loads(b[20:20+n]),b[28+n:]
def view(j,b,i):v=j['bufferViews'][i];return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def arr(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];f={5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']];size=struct.calcsize('<'+f);start=v.get('byteOffset',0)+a.get('byteOffset',0)
 return [struct.unpack_from('<'+f,b,start+k*v.get('byteStride',size)) for k in range(a['count'])]
def tris(j,b,primitive):
 verts=arr(j,b,primitive['attributes']['POSITION']);ids=[v[0] for v in arr(j,b,primitive['indices'])];return [[verts[k] for k in ids[i:i+3]] for i in range(0,len(ids),3)]
J,B=read(a.source_public/'stage/plain.glb');F,Q=read(a.five);T,W=read(a.prototype);assert len(F['nodes'])==5 and len(F['materials'])==1 and len(F['images'])==3
assert all(sha(view(F,Q,im['bufferView']))==p['images'][i]['sha256'] for i,im in enumerate(F['images']))
assert all(node['rotation']==J['nodes'][6]['rotation'] and node['translation']==J['nodes'][6]['translation'] for node in F['nodes'])
source=[tris(J,B,pr) for pr in J['meshes'][6]['primitives']];new={int(n['name'].split('WFG')[1][:2]):tris(F,Q,F['meshes'][n['mesh']]['primitives'][0]) for n in F['nodes']};new[10]=tris(T,W,T['meshes'][0]['primitives'][0]);
image=Image.new('RGB',(1680,1080),'#f0eeea');d=ImageDraw.Draw(image);font=ImageFont.truetype('arial.ttf',25);small=ImageFont.truetype('arial.ttf',17);d.text((24,15),'W/FG/07–12 | exact six source openings and five added profiles',fill='#222',font=font);d.text((24,49),'Geometry projection only • below red: lower field retained, unverified • top slats proposed (installation unverified)',fill='#333',font=small)
results=[];owned=[set(),set()]
for row,label in [(0,'SOURCE (old radial frames)'),(1,'REVIEW (all six, incl. existing WFG10)')]:
 d.text((24,81+row*465),label,fill='#222',font=font)
 for i,bay in enumerate(p['bays']):
  n=int(bay['ref'][-2:]);xc=bay['centreX'];rad=bay['clearWidthM']/2;sp=bay['springY']; x0=24+i*276;y0=506+row*465;scale=78
  def xy(v):return (x0+(v[0]-xc+1.6)*scale,y0-v[1]*scale)
  shape=[(xc-rad,.6,0),(xc+rad,.6,0)]+[(xc+rad*math.cos(k*math.pi/100),sp+rad*math.sin(k*math.pi/100),0) for k in range(101)]
  d.polygon([xy(v) for v in shape],fill='#aaaeb0',outline='#aaa')
  selected=[];removed=0
  for pi,ts in enumerate(source):
   mask=set(bay['removed0' if pi==0 else 'removed1']) if row else set()
   if row:assert not owned[pi]&mask;owned[pi]|=mask
   for j,t in enumerate(ts):
    if all(abs(v[0]-xc)<1.31 for v in t):
     if j in mask:removed+=1
     else:selected.append((t,'#40535b'))
  if row:
   assert removed==116;candidate=new[n];assert len(candidate)==1022
   assert len(set(tuple(sorted(t)) for t in candidate))==len(candidate)
   for t in candidate:
    assert all(abs(v[0]-xc)<=rad+1e-6 and .599999<=v[1]<=bay['crownY']+1e-6 and .049999<=v[2]<=.156001 for v in t)
    ab=[t[1][k]-t[0][k] for k in range(3)];ac=[t[2][k]-t[0][k] for k in range(3)];cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];assert .5*math.sqrt(sum(v*v for v in cross))>1e-11
   selected.extend((t,'#203844') for t in candidate);results.append({'bay':bay['ref'],'newTriangles':len(candidate),'maskedTriangles':removed,'remainingAndNewTriangles':len(selected),'newAreaMinM2':bay['minAreaM2']})
  for tv,color in sorted(selected,key=lambda q:sum(v[2] for v in q[0])):d.polygon([xy(v) for v in tv],fill=color)
  y=xy((xc,bay['upperSectionBaseY'],0))[1];d.line((x0,y,x0+253,y),fill='#c34b46',width=2);d.text((x0+10,y0-390),bay['ref'],font=small,fill='#333')
assert [len(x) for x in owned]==[12,684]
for e in p['replaceExistingCanonicalMaskEntries']:assert owned[e['primitive']]==set(e['triangles'])
a.out.mkdir(parents=True,exist_ok=True);image.save(a.out/'six-arches-geometry-projection.png');(a.out/'independent-verification.json').write_text(json.dumps({'protected':locks,'sourceAndOverlayExact':True,'maskUnion':[len(x) for x in owned],'bays':results,'newTotalSix':6132,'newFive':5110,'newGeometryDegenerates':0,'duplicateNewFaces':0,'nativeAndPbr':'UNTESTED; geometry projection only'},indent=2)+'\n');print(json.dumps(results,indent=2))
