"""Detached correction of mathematically coincident west upper slab exterior faces.
Masks only three original slab side pairs; retained outside geometry + verified
standalone AO vertex colors packed in an independent add-in. No source edits.
"""
import argparse,copy,importlib.util,json,math,struct,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('ws',ROOT/'scripts/west-first-bay-standalone-overlay.py');ws=importlib.util.module_from_spec(spec);spec.loader.exec_module(ws);wc=ws.wc
P=(-23.23,-15.55);DX=-1.39;DZ=25.55;L=math.hypot(DX,DZ)
def plane(v):
 p=v['POSITION'];return ((p[0]-P[0])*DX+(p[2]-P[1])*DZ)/L,p[1]
def dist(v):
 p=v['POSITION'];return ((p[0]-P[0])*(-DZ)+(p[2]-P[1])*DX)/L
def bary(t,p):
 (x,y),(a,b),(c,d)=t;u,v=p;det=(b-d)*(x-c)+(c-a)*(y-d);r=((b-d)*(u-c)+(c-a)*(v-d))/det;s=((d-y)*(u-c)+(x-c)*(v-d))/det;return r,s,1-r-s

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);out=ap.parse_args().out.resolve();assert not out.is_relative_to(ROOT) and out.name.startswith('west-slab-');out.mkdir(exist_ok=False);ws.locks();src=ROOT/'public/stage/plain.glb';orig,ob=wc.load(src.read_bytes());d=copy.deepcopy(orig);b=bytearray(ob);ao=(ROOT/'public/stage/plain.ao.bin').read_bytes();layout=json.loads((ROOT/'public/stage/plain.ao.json').read_text());assert len(ao)==layout['byteLength'];seq=[]
 def walk(i):
  n=orig['nodes'][i];m=n.get('mesh')
  if m is not None:seq.extend((m,j,orig['accessors'][p['attributes']['POSITION']]['count'])for j,p in enumerate(orig['meshes'][m]['primitives']))
  for k in n.get('children',[]):walk(k)
 for i in orig['scenes'][0]['nodes']:walk(i)
 assert [x[2]for x in seq]==layout['counts'];offset=0;offs={}
 for m,j,c in seq:offs[(m,j)]=offset;offset+=c
 assert offset==len(ao);manifest=json.loads((ROOT/'src/three/externalGeometryV3Manifest.json').read_text()); rows=[];mask=[];verts=[];random.seed(1623)
 for mi in (16,20,24):
  p=orig['meshes'][mi]['primitives'][0];assert p['material']==2 and not orig['materials'][2].get('occlusionTexture');a={k:wc.vals(orig,ob,i)for k,i in p['attributes'].items()};assert set(a)=={'POSITION','NORMAL'};n=len(a['POSITION']);start=offs[(mi,0)];a['COLOR_0']=[(c,c,c)for c in (math.floor(255-(255-x)*.26+.5)/255 for x in ao[start:start+n])];ix=wc.vals(orig,ob,p['indices']);tris=[tuple(v[0]for v in ix[i:i+3])for i in range(0,len(ix),3)];ordinals=(46,47);existing=next(m for m in manifest['canonicalMasks']if m['mesh']==mi and m['primitive']==0);assert set(existing['triangles']).isdisjoint(ordinals) and existing['expectedTriangles']==len(tris);old=[];rest=[];inside=[]
  for i in ordinals:
   tri=[{k:v[j]for k,v in a.items()}for j in tris[i]];assert max(abs(dist(v))for v in tri)<1e-6;old.append(tri);kept,removed=wc.clip(tri,lambda v:wc.SEAM-plane(v)[0]);rest+=wc.triangulate(kept);inside+=wc.triangulate(removed)
  total=sum(wc.area(t)for t in old);assert abs(sum(wc.area(t)for t in rest+inside)-total)<1e-8
  assert min(v['POSITION'][1]for t in inside for v in t)>wc.Y and max(v['POSITION'][1]for t in inside for v in t)<19.781 # same exact dressed wall covers this plane
  assert min(plane(v)[0]for t in inside for v in t)>=wc.SEAM-1e-6 and max(plane(v)[0]for t in rest for v in t)<=wc.SEAM+1e-6
  lo=min(v['POSITION'][1]for t in old for v in t);hi=max(v['POSITION'][1]for t in old for v in t)
  for _ in range(10000):
   pt=(random.random()*L,lo+random.random()*(hi-lo));matches=[t for t in rest+inside if min(bary([plane(v)for v in t],pt))>=0];assert len(matches)==1;assert (matches[0] in inside)==(pt[0]>=wc.SEAM)
  verts.extend(v for t in rest for v in t);mask.append({'mesh':mi,'primitive':0,'expectedTriangles':len(tris),'newOrdinals':list(ordinals),'mergedOrdinals':sorted(existing['triangles']+list(ordinals))});rows.append({'mesh':mi,'sourceOrdinals':ordinals,'sourceArea':total,'retainedArea':sum(wc.area(t)for t in rest),'duplicateAreaUnderWall':sum(wc.area(t)for t in inside),'yRange':[lo,hi],'aoOffset':start,'aoCount':n,'retainedTriangles':len(rest),'removedCoincidentTriangles':len(inside),'randomCoverageSamples':10000,'sourcePlaneResidualMax':max(abs(dist(v))for t in old for v in t)})
 # Original slab geometry sits at canceling translation root chain, so add-in
 # nodes at scene-local zero exactly match source slab positions after loader.
 attrs={k:wc.ac(d,b,[v[k]for v in verts],k)for k in ('POSITION','NORMAL','COLOR_0')};mesh={'name':'Three west slab retained exterior edges AO exact','primitives':[{'attributes':attrs,'indices':wc.ac(d,b,[(i,)for i in range(len(verts))],'index'),'material':2}]};raw,packed,pb=ws.compact(d,b,[mesh,{'name':'Unused no geometry placeholder','primitives':[]}],orig)
 # compact() uses west body/base chain, body world transform cancels root
 # translation exactly. Remove unused frame branch; no extra render object.
 packed['nodes'][0]['children']=[1];packed['nodes']=packed['nodes'][:2];packed['meshes']=packed['meshes'][:1];j=json.dumps(packed,separators=(',',':')).encode();j+=b' '*(-len(j)%4);raw=struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(pb),len(j),b'JSON')+j+struct.pack('<I4s',len(pb),b'BIN\0')+pb
 for k,i in attrs.items():assert wc.vals(d,b,i)==wc.vals(packed,pb,packed['meshes'][0]['primitives'][0]['attributes'][k])
 ws.locks();(out/'west-slab-coincident-side-correction.glb').write_bytes(raw);report={'sourceSHA':ws.SHA,'candidateSHA':wc.sha(raw),'candidateBytes':len(raw),'masks':mask,'rows':rows,'lockedAOLayoutAndBytesExact':True,'allRuntimeAOCountsExact':True,'aoFormula':'floor(255-(255-rawAO)*0.26+0.5)/255, then barycentric color interpolation','allRetainedAttributeBytesExactAfterCompact':True,'wallCoversRemovedFaces':True,'noRuntimeIntegration':True};(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
