import pathlib, struct, json, math, hashlib, copy, argparse
from collections import defaultdict
parser=argparse.ArgumentParser(); parser.add_argument('--source',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,required=True);parser.add_argument('--manifest',type=pathlib.Path,required=True);parser.add_argument('--prototype',type=pathlib.Path,required=True);args=parser.parse_args(); BASE=args.source; P=args.output; assert not P.exists(),'Refusing overwrite'
EXPECTED='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'
source=BASE.read_bytes()
assert hashlib.sha256(source).hexdigest()==EXPECTED,'source mismatch'
jl=struct.unpack_from('<I',source,12)[0]; J=json.loads(source[20:20+jl]); B=source[28+jl:]
def get(ai):
 a=J['accessors'][ai]; v=J['bufferViews'][a['bufferView']]
 fmt={5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']]
 size=struct.calcsize('<'+fmt); start=v.get('byteOffset',0)+a.get('byteOffset',0)
 return [struct.unpack_from('<'+fmt,B,start+k*v.get('byteStride',size)) for k in range(a['count'])]
node=J['nodes'][6]; mesh=J['meshes'][node['mesh']]
assert node['name']=='Window_01_frame'
pr=mesh['primitives'][1]
assert J['materials'][pr['material']]['name']=='MAT_Mullions_DarkSteel'
attrs={k:get(v) for k,v in pr['attributes'].items()}
index=[e[0] for e in get(pr['indices'])]
pr0=mesh['primitives'][0]
index0=[e[0] for e in get(pr0['indices'])]
p0=get(pr0['attributes']['POSITION'])
glass=J['meshes'][J['nodes'][7]['mesh']]['primitives'][0]
gpos=get(glass['attributes']['POSITION'])
# W/FG numbering from 63J, source model registration (not surveyed coordinates).
# Each tuple: measured X selection bounds, exact spring patch ordinals, frame removal, lower bars, upper transom, relocated centre-bar ordinals.
BAYS={7:(5.2,7.95,[0,1],(12,114),(78,114),(126,138),[]),8:(9,11.6,[2,3],(174,276),(240,276),(288,300),[]),9:(12.7,15.4,[4,5],(336,426),(402,426),(438,450),list(range(12))),10:(22.2,24.85,[6,7],(486,588),(552,588),(600,612),[]),11:(25.8,28.6,[8,9],(648,750),(714,750),(762,774),[]),12:(29.7,32.5,[10,11],(810,912),(876,912),(924,936),[])}
stone=[]
for primitive in J['meshes'][33]['primitives'][:2]:stone+=get(primitive['attributes']['POSITION'])

def generate_bay(number):
 lo,hi,removed0,r1,cl,ut,reordered=BAYS[number]
 gb=[p for p in gpos if lo<p[0]<hi]
 xmin,xmax=min(v[0] for v in gb),max(v[0] for v in gb)
 xc=(xmin+xmax)/2;crown=max(v[1] for v in gb)
 spring_set={p0[z][1] for o in removed0 for z in index0[3*o:3*o+3]};assert len(spring_set)==1
 spring=spring_set.pop();rad=(xmax-xmin)/2;yf=crown-2.43
 assert abs(rad-1.25)<1e-6 and abs(crown-spring-rad)<1e-6 and abs(min(v[1] for v in gb)-.6)<1e-6
 assert all(abs(v[2]-.05)<1e-6 or abs(v[2]-.07)<1e-6 for v in gb)
 removed1=sorted(list(range(*r1))+list(range(*ut))+reordered);clip_ords=sorted(list(range(*cl))+reordered)
 assert len(removed0)==2 and len(removed1)==114 and len(clip_ords)==36
 for ords,positions,inds in [(removed0,p0,index0),(removed1,attrs['POSITION'],index)]:
  for oi in ords:assert all(xmin-1e-6<=positions[z][0]<=xmax+1e-6 for z in inds[3*oi:3*oi+3])
 # Independently verify three exact lower vertical bar groups and the upper transom, no other source triangles.
 cpoints=[attrs['POSITION'][z] for o in clip_ords for z in index[3*o:3*o+3]]
 assert abs(min(v[1] for v in cpoints)-.6)<1e-6 and abs(max(v[1] for v in cpoints)-spring)<1e-6
 xs=sorted(set(round(v[0]-xc,4) for v in cpoints));assert xs==[-.65,-.6,-.025,.025,.6,.65],xs
 # Geometric opening check: 108 exact stone intrados samples at radius 1.25; stone has positive setback.
 intrados=[v for v in stone if abs(v[0]-xc)<1.65 and v[1]>spring-.001 and v[1]<crown+.55 and v[2]<.66 and abs(math.hypot(v[0]-xc,v[1]-spring)-rad)<.01]
 assert len(intrados)==108,(number,len(intrados));assert min(v[2] for v in intrados)>.39
 EPS=1e-11
 def sub(a,b):return tuple(x-y for x,y in zip(a,b))
 def dot(a,b):return sum(x*y for x,y in zip(a,b))
 def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
 def norm(a):
  l=math.sqrt(dot(a,a)); assert l>EPS
  return tuple(x/l for x in a)
 def f32(v):return tuple(struct.unpack('<'+'f'*len(v),struct.pack('<'+'f'*len(v),*v)))
 out={k:[] for k in attrs}; ids=[]; groups=defaultdict(int)
 def add_vertex(v):
  i=len(out['POSITION'])
  for k in out:out[k].append(f32(v[k]))
  return i
 def triangle(V,group):
  p=[f32(v['POSITION']) for v in V]
  if math.sqrt(dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),cross(sub(p[1],p[0]),sub(p[2],p[0]))))<EPS:return False
  ids.extend(add_vertex(v) for v in V)
  groups[group]+=1
  return True
 def interp(a,b,t):
  return {k:tuple(x+(y-x)*t for x,y in zip(a[k],b[k])) for k in a}
 def clip_plane(poly,maxy):
  c=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   ya,yb=a['POSITION'][1],b['POSITION'][1]
   ain,bin=ya<=maxy,yb<=maxy
   if ain: c.append(a)
   if ain != bin: c.append(interp(a,b,(maxy-ya)/(yb-ya)))
  return c
 # Preserve exact source lower sections (interpolated only at trim plane). All source normals/UV/tangents are untouched on disk.
 # Choose bottom of new transversal as clip boundary to avoid overlapping faces.
 cut=yf-.024
 lower_verts=[]
 for o in clip_ords:
  v=[{k:attrs[k][z] for k in attrs} for z in index[o*3:o*3+3]]
  c=clip_plane(v,cut)
  for n in range(1,len(c)-1):triangle([c[0],c[n],c[n+1]],'retained-lower-bars')
 # Front axis is +Z. New geometry UVs are planar per face using source key 0.5m/pattern repeat. Old arrays never recomputed.
 def new_face(vertices,group):
  if len(vertices)<3:return
  n=norm(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])))
  # Choose tangent from first edge, preserve right-handed basis
  t=norm(sub(vertices[1],vertices[0])); bt=cross(n,t)
  origin=vertices[0]
  V=[]
  for p in vertices:
   q=sub(p,origin)
   V.append({'POSITION':p,'NORMAL':n,'TEXCOORD_0':(dot(q,t)*2,dot(q,bt)*2),'TANGENT':(*t,1.0)})
  for i in range(1,len(V)-1):assert triangle([V[0],V[i],V[i+1]],group)
 def solid(poly,z0,z1,group):
  # poly CCW in x,y (positive z). Shape is convex.
  assert len(poly)>=3
  a=sum(x1*y2-x2*y1 for (x1,y1),(x2,y2) in zip(poly,poly[1:]+poly[:1]))/2
  if a<0:poly=list(reversed(poly))
  assert abs(a)>EPS
  front=[(x,y,z1) for x,y in poly]; back=[(x,y,z0) for x,y in poly]
  new_face(front,group);new_face(list(reversed(back)),group)
  for k in range(len(poly)):
   l=(k+1)%len(poly)
   new_face([back[k],back[l],front[l],front[k]],group)
 def box(xa,xb,ya,yb,z0,z1,group):
  if xb-xa>.001 and yb-ya>.001:solid([(xa,ya),(xb,ya),(xb,yb),(xa,yb)],z0,z1,group)
 # Ring is continuous strip; no adjacent internal duplicate paired side faces.
 rinner=rad-.043; zlo=.084; zhi=.154
 N=56
 outer=[(xc+rad*math.cos(i*math.pi/N),spring+rad*math.sin(i*math.pi/N)) for i in range(N+1)]
 inner=[(xc+rinner*math.cos(i*math.pi/N),spring+rinner*math.sin(i*math.pi/N)) for i in range(N+1)]
 for i in range(N):
  o,o1=outer[i:i+2]; q,q1=inner[i:i+2]
  new_face([(*o,zhi),(*o1,zhi),(*q1,zhi),(*q,zhi)],'curved-head')
  new_face([(*q,zlo),(*q1,zlo),(*o1,zlo),(*o,zlo)],'curved-head')
  new_face([(*o,zlo),(*o1,zlo),(*o1,zhi),(*o,zhi)],'curved-head')
  new_face([(*q1,zlo),(*q,zlo),(*q,zhi),(*q1,zhi)],'curved-head')
 for i in [0,N]:
  o,q=outer[i],inner[i]; vs=[(*o,zlo),(*q,zlo),(*q,zhi),(*o,zhi)]
  new_face(vs if i==0 else list(reversed(vs)),'curved-head')
 # Use actual clear arch width, then source drawing's regular five-column proportions.
 cols=[(xc-rinner*.6,.022),(xc-rinner*.2,.055),(xc+rinner*.2,.055),(xc+rinner*.6,.022)]
 def high(x):return spring+math.sqrt(max(0,rinner*rinner-(x-xc)**2))
 for x,w in cols:
  a,b=x-w/2,x+w/2
  solid([(a,yf+.024),(b,yf+.024),(b,high(b)-.001),(a,high(a)-.001)],.084,.156,'four-vertical-grid-bars')
 # New base bar (no new stone, existing sill/stone profile held). Old perimeter remains.
 box(xc-rinner,xc+rinner,yf-.024,yf+.024,.074,.156,'upper-base-transom')
 # Segment horizontal bars around column mullions (no co-planar overlaps).
 def horizontal(y,w,z0,z1,group):
  y0,y1=y-w/2,y+w/2
  hw=rinner if y1<=spring else math.sqrt(max(0,rinner*rinner-(y1-spring)**2))
  a,b=xc-hw+.001,xc+hw-.001
  for x,colwidth in cols:
   if x-colwidth/2>=b or x+colwidth/2<=a:continue
   box(a,max(a,x-colwidth/2),y0,y1,z0,z1,group)
   a=max(a,x+colwidth/2)
  box(a,b,y0,y1,z0,z1,group)
 for dy,w in [(0.57,.047),(1.13,.024),(1.67,.024),(2.20,.038)]:
  horizontal(yf+dy,w,.084,.156,'orthogonal-transoms')
 # D40 lower side hoppers shown shut: opening symbols in drawings are not geometry.
 # Inset sash rails, do not tilt or assert opening angles. Offset face slightly to indicate separately fabricated section.
 for a,b in [(xc-rinner+.04,cols[1][0]-cols[1][1]/2-.018),(cols[2][0]+cols[2][1]/2+.018,xc+rinner-.04)]:
  y0,y1=yf+.052,yf+.52; w=.025
  # horizontal rails segmented around the thin mullion to avoid crossing grid bars
  box(a,a+w,y0,y1,.090,.144,'inset-sash-railing')
  box(b-w,b,y0,y1,.090,.144,'inset-sash-railing')
  for y in [y0,y1-w]:
   curr=a+w
   for x,cw in cols:
    if curr<x+cw/2 and b-w>x-cw/2:
     box(curr,max(curr,x-cw/2),y,y+w,.090,.144,'inset-sash-railing')
     curr=max(curr,x+cw/2)
   box(curr,b-w,y,y+w,.090,.144,'inset-sash-railing')
 # Integrated grille limited to upper arch cap, actual slot count inferred from drawing.
 for dy in [2.255,2.297,2.339]:
  horizontal(yf+dy,.013,.088,.145,'upper-grille-slats')
 # Verify float32 triangles and UV area (skip only old source coordinate anomalies; report).
 mins={};maxs={};bad_uv=0;area_min=float('inf')
 for k in range(0,len(ids),3):
  a,b,c=[out['POSITION'][i] for i in ids[k:k+3]]
  cp=cross(sub(b,a),sub(c,a)); ar=.5*math.sqrt(dot(cp,cp)); assert ar>1e-11;area_min=min(area_min,ar)
  uv=[out['TEXCOORD_0'][i] for i in ids[k:k+3]]
  u,v=sub(uv[1],uv[0]),sub(uv[2],uv[0])
  if abs(u[0]*v[1]-u[1]*v[0])<1e-11:bad_uv+=1
 assert bad_uv==0, bad_uv
 assert all(math.isfinite(x) for a in out.values() for v in a for x in v)
 assert len(ids)//3==1022 and groups['retained-lower-bars']==42 and groups['curved-head']==452
 assert max(v[2] for v in out['POSITION'])<=.15600001
 # Verify all added triangles reside in own actual window aperture, no new collapsed/duplicate geometry.
 assert min(v[0] for v in out['POSITION'])>=xmin-1e-6 and max(v[0] for v in out['POSITION'])<=xmax+1e-6
 assert min(v[1] for v in out['POSITION'])>=.599999 and max(v[1] for v in out['POSITION'])<=crown+1e-6
 seen=set()
 for k in range(0,len(ids),3):
  key=tuple(sorted(out['POSITION'][i] for i in ids[k:k+3]));assert key not in seen;seen.add(key)
 return out,ids,{'ref':f'W/FG/{number:02}','centreX':xc,'clearWidthM':2*rad,'crownY':crown,'springY':spring,'upperSectionBaseY':yf,'lowerBarCutY':cut,'stoneIntradosSamples':len(intrados),'stoneMinZ':min(v[2] for v in intrados),'newBounds':[[min(v[k] for v in out['POSITION']),max(v[k] for v in out['POSITION'])] for k in range(3)],'removed0':removed0,'removed1':removed1,'clipOrdinals':clip_ords,'newTriangles':len(ids)//3,'groups':dict(groups),'minAreaM2':area_min,'uvDegenerates':bad_uv,'duplicates':0}

# Keep accepted WFG10 as independent proof; regenerate in memory and compare exact attributes/indices.
proto=args.prototype.read_bytes();assert hashlib.sha256(proto).hexdigest()=='19e16598cc66d4a4f5ea5364963c743de197ea141023777d568a7efbfc931aaa'
pl=struct.unpack_from('<I',proto,12)[0];pj=json.loads(proto[20:20+pl]);pb=proto[28+pl:]
def proto_view(ai):
 a=pj['accessors'][ai];v=pj['bufferViews'][a['bufferView']];return pb[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
out,ids,ref=generate_bay(10);pp=pj['meshes'][0]['primitives'][0]
for name,values in out.items():assert b''.join(struct.pack('<'+'f'*len(v),*v)for v in values)==proto_view(pp['attributes'][name]),name
assert b''.join(struct.pack('<I',i) for i in ids)==proto_view(pp['indices'])
# Shared single copied source material/three PBR textures across 5 new meshes.
G={'asset':{'version':'2.0','generator':'Barclay FrontArch five reviewed profile overlays'},'scene':0,'scenes':[{'nodes':[]}], 'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'textures':[],'images':[],'samplers':[],'materials':[],'buffers':[{'byteLength':0}]}
buf=bytearray()
def view(data,target=None):
 while len(buf)%4:buf.append(0)
 b={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)}
 if target:b['target']=target
 buf.extend(data); G['bufferViews'].append(b);return len(G['bufferViews'])-1
def acc(data,kind,fmt,target):
 typ={'f':5126,'I':5125}[fmt]; n=len(data[0])
 a={'bufferView':view(b''.join(struct.pack('<'+fmt*n,*v) for v in data),target),'componentType':typ,'count':len(data),'type':kind}
 if kind=='VEC3' and data is out['POSITION']:
  a.update(min=[min(v[i] for v in data) for i in range(3)],max=[max(v[i] for v in data) for i in range(3)])
 G['accessors'].append(a); return len(G['accessors'])-1
mat=copy.deepcopy(J['materials'][pr['material']])
texmap={};imagemap={};samplemap={};image_hashes=[]
def relocate_texture(i):
 if i in texmap:return texmap[i]
 t=copy.deepcopy(J['textures'][i]); s=t['source']; im=copy.deepcopy(J['images'][s])
 if s not in imagemap:
  bv=J['bufferViews'][im['bufferView']]; raw=B[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
  im['bufferView']=view(raw);image_hashes.append({'source_image':s,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
  imagemap[s]=len(G['images']);G['images'].append(im)
 t['source']=imagemap[s]
 if 'sampler'in t:
  si=t['sampler']
  if si not in samplemap:samplemap[si]=len(G['samplers']);G['samplers'].append(copy.deepcopy(J['samplers'][si]))
  t['sampler']=samplemap[si]
 texmap[i]=len(G['textures']);G['textures'].append(t);return texmap[i]
for slot in [mat['normalTexture'],mat['pbrMetallicRoughness']['baseColorTexture'],mat['pbrMetallicRoughness']['metallicRoughnessTexture']]:
 slot['index']=relocate_texture(slot['index'])
G['materials'].append(mat)

reports=[ref]
for number in [7,8,9,11,12]:
 out,ids,report=generate_bay(number);reports.append(report)
 at={k:acc(a,{2:'VEC2',3:'VEC3',4:'VEC4'}[len(a[0])],'f',34962) for k,a in out.items()}
 ind=acc([(i,) for i in ids],'SCALAR','I',34963)
 name=f'FRONT_REVIEW_WFG{number:02}_D40B'
 mi=len(G['meshes']);ni=len(G['nodes']);G['meshes'].append({'name':name,'primitives':[{'attributes':at,'indices':ind,'material':0,'mode':4}]});G['nodes'].append({'name':name,'mesh':mi,'rotation':node['rotation'],'translation':node['translation']});G['scenes'][0]['nodes'].append(ni)
while len(buf)%4:buf.append(0)
G['buffers'][0]['byteLength']=len(buf);js=json.dumps(G,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<4sIII4s',b'glTF',2,12+8+len(js)+8+len(buf),len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf
reports.sort(key=lambda x:x['ref']);new=[r for r in reports if r['ref']!='W/FG/10'];mask=json.loads(args.manifest.read_text(encoding='utf-8-sig'))
old_entries=[m for m in mask['canonicalMasks'] if m['mesh']==6];assert len(old_entries)==2
union=[]
for pi,key in [(0,'removed0'),(1,'removed1')]:
 old=next(m for m in old_entries if m['primitive']==pi);assert old['triangles']==ref[key]
 added=[o for b in new for o in b[key]];assert len(set(added))==len(added) and not set(added)&set(old['triangles'])
 union.append({'mesh':6,'primitive':pi,'expectedTriangles':old['expectedTriangles'],'triangles':sorted(old['triangles']+added)})
summary={'sourceSha256':EXPECTED,'prototypeSha256':hashlib.sha256(proto).hexdigest(),'asset':{'url':'/review-frontarch-five/frontarch-five-arches.glb','sha256':hashlib.sha256(glb).hexdigest(),'bytes':len(glb)},'replaceExistingCanonicalMaskEntries':union,'oldEntriesMustMatch':old_entries,'newPerBayTriangles':5110,'newMaskedTriangles':580,'allSixAddedTriangles':6132,'allSixMaskedTriangles':696,'images':image_hashes,'bays':reports,'phase':'2018 schedule + 2019/2020 proposed frame profile, photo-supported straight grid; installed louvre/slat count not verified; lower fields and all masonry untouched'}
assert len(G['meshes'])==5 and len(G['materials'])==1 and len(G['images'])==3
assert sum(len(a['triangles']) for a in union)==696
P.mkdir(parents=True);(P/'frontarch-five-arches.glb').write_bytes(glb);(P/'frontarch-five-mask-proof.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k not in ['bays','replaceExistingCanonicalMaskEntries','oldEntriesMustMatch']},indent=2))
