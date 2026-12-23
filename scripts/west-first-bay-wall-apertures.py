"""Fixture-only aperture cuts into already-approved west first-bay overlay.
Exact evidence polygons owned by ExteriorEvidence; no inferred extra openings.
Original raw source vertices/UV0/normal/AO and manifest remain locked.
"""
import argparse,copy,importlib.util,json,math,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('ws',ROOT/'scripts/west-first-bay-standalone-overlay.py');ws=importlib.util.module_from_spec(spec);spec.loader.exec_module(ws);wc=ws.wc
POLY_SHA='629dd6e58099748de467c4fedc535297d23cca807edc6a0d39484532519d3174'
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def area2(poly):return abs(sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(poly,poly[1:]+poly[:1])))/2
def orientation(poly):
 z=sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(poly,poly[1:]+poly[:1]));sgn=1 if z>0 else -1;assert all(sgn*cross(poly[i-1],poly[i],poly[(i+1)%len(poly)])>=-1e-9 for i in range(len(poly)));return sgn
def subtract(tris,hole,xy):
 sign=orientation(hole);out=[];clip_area=0
 for tri in tris:
  pts=[xy(v)for v in tri]
  if any(max(sign*cross(a,b,q)for q in pts)<=1e-10 for a,b in zip(hole,hole[1:]+hole[:1])):out.append(tri);continue
  remaining=list(tri)
  for a,b in zip(hole,hole[1:]+hole[:1]):
   if len(remaining)<3:break
   inside,outside=wc.clip(remaining,lambda v:sign*cross(a,b,xy(v)))
   out+=wc.triangulate(outside);remaining=inside
  clip_area+=sum(wc.area(t)for t in wc.triangulate(remaining))
 assert abs(sum(wc.area(t)for t in tris)-sum(wc.area(t)for t in out)-clip_area)<5e-6
 return out,clip_area
def bary(t,p):
 (x,y),(a,b),(c,d)=t;u,v=p;det=(b-d)*(x-c)+(c-a)*(y-d)
 if abs(det)<1e-12:return(-1,-1,-1)
 r=((b-d)*(u-c)+(c-a)*(v-d))/det;s=((d-y)*(u-c)+(x-c)*(v-d))/det;return r,s,1-r-s
def point_in(poly,p):
 sign=orientation(poly);return all(sign*cross(a,b,p)>=0 for a,b in zip(poly,poly[1:]+poly[:1]))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--apertures',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);args=ap.parse_args();out=args.out.resolve();assert not out.is_relative_to(ROOT)and out.name.startswith('west-apertures-');out.mkdir(exist_ok=False);assert wc.sha(args.apertures.read_bytes())==POLY_SHA;ev=json.loads(args.apertures.read_text());holes={x['id']:x['polygon_sY']for x in ev['holes']};assert len(holes)==5 and all(min(p[0]for p in h)>wc.SEAM for h in holes.values());[orientation(h)for h in holes.values()];ws.locks()
 orig,ob=wc.load((ROOT/'public/stage/plain.glb').read_bytes());d=copy.deepcopy(orig);b=bytearray(ob);meshes=[];records=[];masks=[];manifest=json.loads((ROOT/'src/three/externalGeometryV3Manifest.json').read_text());random.seed(231223)
 for mi,upper in ((25,True),(34,False)):
  p=orig['meshes'][mi]['primitives'][0];a={k:wc.vals(orig,ob,i)for k,i in p['attributes'].items()};assert 'COLOR_0'in a;raw=wc.vals(orig,ob,p['indices']);src=[tuple(v[0]for v in raw[i:i+3])for i in range(0,len(raw),3)];layers=[(37,38)]if upper else [(48,49),(52,53)];allords=[i for pair in layers for i in pair];first=layers[0][0];v0=a['POSITION'][src[first][0]];v1=a['POSITION'][src[first][1]];delta=tuple(v1[i]-v0[i]for i in range(3));assert abs(math.hypot(delta[0],delta[2])-wc.LENGTH)<.001
  def s(v):return sum((v['POSITION'][i]-v0[i])*delta[i]for i in range(3))/wc.LENGTH
  def xy(v):return (s(v),v['POSITION'][1])
  old=next((m for m in manifest['canonicalMasks']if m['mesh']==mi and m['primitive']==0),None);assert not old or(old['expectedTriangles']==len(src)and set(allords).isdisjoint(old['triangles']));masks.append({'mesh':mi,'primitive':0,'expectedTriangles':len(src),'newOrdinals':allords,'mergedOrdinals':sorted(allords+(old['triangles']if old else []))})
  rest=[];picked=[]
  for li,ords in enumerate(layers):
   before=[[{k:arr[j]for k,arr in a.items()}for j in src[i]]for i in ords];remaining=[];colored=[];srcarea=sum(wc.area(t)for t in before)
   for tri in before:
    # Lower backing is retained original material, never painted behind outer skin.
    if li>0:remaining.append(tuple(tri));continue
    inside,outside=wc.clip(tri,lambda v:s(v)-wc.SEAM);remaining+=wc.triangulate(outside)
    if upper:inside,lower=wc.clip(inside,lambda v:v['POSITION'][1]-wc.Y);remaining+=wc.triangulate(lower)
    colored+=wc.triangulate(inside)
   assert abs(sum(wc.area(t)for t in remaining+colored)-srcarea)<1e-7
   targets=holes if upper else {'W-FG-06':holes['W-FG-06']};removed={}
   for k,hole in targets.items():
    remaining,x=subtract(remaining,hole,xy);colored,y=subtract(colored,hole,xy);removed[k]=x+y;assert abs(x+y-area2(hole))<.001,(mi,k,x+y,area2(hole))
   maxerr=0
   for t in remaining+colored:
    for v in t:
     q=xy(v);tri,w=next((o,w)for o in before if min(w:=bary([xy(x)for x in o],q))>=-1e-7)
     for k in a:
      pred=[sum(w[j]*tri[j][k][i]for j in range(3))for i in range(len(v[k]))];maxerr=max(maxerr,max(abs(x-y)for x,y in zip(pred,v[k])))
   assert maxerr<1e-6
   area=sum(wc.area(t)for t in remaining+colored);assert abs(area+sum(removed.values())-srcarea)<1e-5
   ymin=min(xy(v)[1]for t in before for v in t);ymax=max(xy(v)[1]for t in before for v in t)
   projected=[([xy(v)for v in t],is_colored)for group,is_colored in ((remaining,False),(colored,True))for t in group]
   for _ in range(15000):
    q=(random.random()*wc.LENGTH,ymin+random.random()*(ymax-ymin));actual=[is_colored for coords,is_colored in projected if min(bary(coords,q))>=0];want=0 if any(point_in(h,q)for h in targets.values())else 1;assert len(actual)==want,(mi,li,q,len(actual),want)
    if want:assert actual[0]==(li==0 and q[0]>=wc.SEAM and (not upper or q[1]>=wc.Y))
   rest+=remaining;picked+=colored;records.append({'mesh':mi,'layer':'body'if upper else('outer_skin'if li==0 else 'backing'),'ordinals':ords,'sourceArea':srcarea,'remainingArea':area,'removedApertureAreas':removed,'sampleCoverage15000Pass':True,'attributeInterpolationMaxResidual':maxerr,'plainTriangles':len(remaining),'coloredTriangles':len(colored)})
  tex=ws.upper_tex(d,b,orig,ob)if upper else wc.texture(d,b,orig,ob,False)[0];mat=copy.deepcopy(orig['materials'][p['material']]);mat['name']='Burmantofts white glazed faience west first-bay REVIEW'if upper else 'Portland stone west first-bay REVIEW';mat['pbrMetallicRoughness']['baseColorTexture']={'index':tex,'texCoord':1};mat['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1];d['materials'].append(mat);mid=len(d['materials'])-1;mesh={'name':f'West registered aperture source plane {mi}','primitives':[]}
  for group,selected in ((rest,False),(picked,True)):
   vv=[copy.deepcopy(v)for t in group for v in t];keys=list(a)
   if selected:
    lo,hi=(wc.Y,19.781)if upper else(-.3,wc.Y)
    for v in vv:v['TEXCOORD_1']=((wc.LENGTH-s(v))/wc.WIDTH,(hi-v['POSITION'][1])/(hi-lo))
    if 'TEXCOORD_1'not in keys:keys.append('TEXCOORD_1')
   attrs={k:wc.ac(d,b,[v[k]for v in vv],k)for k in keys};mesh['primitives'].append({'attributes':attrs,'indices':wc.ac(d,b,[(i,)for i in range(len(vv))],'index'),'material':mid if selected else p['material']})
  meshes.append(mesh)
 raw,packed,pb=ws.compact(d,b,meshes,orig)
 for m,n in zip(meshes,packed['meshes']):
  for p,q in zip(m['primitives'],n['primitives']):
   for k,i in p['attributes'].items():assert wc.vals(d,b,i)==wc.vals(packed,pb,q['attributes'][k])
   assert wc.vals(d,b,p['indices'])==wc.vals(packed,pb,q['indices'])
 ws.locks();(out/'west-first-bay-wall-apertures-fixture.glb').write_bytes(raw); report={'sourceSHA':ws.SHA,'aperturesSHA':POLY_SHA,'candidateSHA':wc.sha(raw),'candidateBytes':len(raw),'proposedMasks':masks,'layers':records,'sourceAOAndAllLocksExact':ws.LOCKS,'sourceGeometryAndOriginalUVsUntouched':True,'onlyEvidencePolygonsCut':True,'opaqueLowerPanelExcluded':True,'sourceTransformChainExact':True,'fixtureOnly':True};(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
