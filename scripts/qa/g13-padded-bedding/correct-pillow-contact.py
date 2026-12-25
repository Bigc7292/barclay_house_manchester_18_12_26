import json,pathlib,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;sup=json.loads((p/'bed-support.json').read_text())
def tree(v,t):return BVHTree.FromPolygons([Vector(x) for x in np.array(v).reshape(-1,3)],np.array(t).reshape(-1,3).tolist(),all_triangles=True,epsilon=0)
out={}
for bed in ['g13_bed1','g13_bed2']:
 r=json.loads((p/f'{bed}-padded-parts.json').read_text());q=r[0];qv=np.array(q['positions']);qt=np.array(q['indices']).reshape(-1,3);quilt=tree(qv,qt);l=0 if bed=='g13_bed1' else 1
 sv=sup['runner'][l];rv=np.array(sv['positions']).reshape(-1,3);rt=np.array(sv['indices']).reshape(-1,3);rtree=tree(rv,rt);pairs=quilt.overlap(rtree)
 print(bed,'runner intersection details',[(i,j,qv[qt[i]].tolist(),rv[rt[j]].tolist()) for i,j in pairs[:3]],flush=True)
 sources=[(x['name'],tree(x['positions'],x['indices'])) for x in sup['frame']]+[('runner',rtree),('quilt',quilt)]
 meshes=[];counts=[1653,1717];off=0;t=np.array(r[1]['indices']).reshape(-1,3);v=np.array(r[1]['positions'])
 for name,i in zip(['rear left','rear right','front left','front right','ivory accent'],[l,1-l,1-l,l,l]):
  n=counts[i];tt=t[(t[:,0]>=off)&(t[:,0]<off+n)]-off;meshes.append((name,v[off:off+n].copy(),tt,1,off,n));off+=n
 meshes.append(('navy accent',np.array(r[2]['positions']),np.array(r[2]['indices']).reshape(-1,3),2,0,len(r[2]['positions'])))
 corrections=[]
 for k,(name,pv,pt,rec,start,n) in enumerate(meshes):
  others=sources+[(x[0],tree(x[1],x[2])) for j,x in enumerate(meshes) if j!=k]
  def hits(vv):
   tr=tree(vv,pt);return [(a,len(h)) for a,o in others if (h:=tr.overlap(o))]
  before=hits(pv);best=None
  for j in range(25):
   for i in range(17):
    if j and not name.startswith('rear'):continue
    if best is not None and i*i+j*j>best[0]:continue
    shift=np.array([0.,i*.0005,j*.0005]);vv=pv+shift
    if not hits(vv):best=(i*i+j*j,shift,vv)
   if best is not None and (j+1)**2>best[0]:break
  assert best is not None,(bed,name,before)
  shift=best[1];r[rec]['positions'][start:start+n]=best[2].tolist();meshes[k]=(name,best[2],pt,rec,start,n)
  corrections.append({'name':name,'initialOverlap':before,'translation':shift.tolist(),'remaining':hits(best[2])})
  print(bed,corrections[-1],flush=True)
 (p/f'{bed}-padded-parts.json').write_text(json.dumps(r));out[bed]=corrections
(p/'pillow-contact-corrections.json').write_text(json.dumps(out,indent=2))
