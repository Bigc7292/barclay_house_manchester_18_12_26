import sys,json,pathlib,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;id=sys.argv[-1];report=json.loads((p/f'{id}-quilt-solved.json').read_text());v=np.array(report['positions']);t=np.array(report['indices']);rv=np.array(report['protectedRawPositions']);rt=np.array(report['protectedRawIndices']);s=np.array(report['scale']);center=np.array(report['rawCenter']);rv=(rv-center)*s
q=BVHTree.FromPolygons([Vector(a) for a in v],t.tolist(),all_triangles=True,epsilon=0);orig=BVHTree.FromPolygons([Vector(a) for a in rv],rt.tolist(),all_triangles=True,epsilon=0)
miss=0;below=0;minY=2
for x in np.linspace(-.55,.62,24):
 for z in np.linspace(-.95,-.72,24):
  P=(np.array([x,1.4,z])-center)*s;hit,_,_,_=q.ray_cast(Vector(P),Vector((0,-1,0)),2)
  if hit is None:miss+=1;continue
  rawY=hit.y/s[1]+center[1];minY=min(minY,rawY)
  if rawY<.38:below+=1
out={'headRays':576,'miss':miss,'belowRawY0.38':below,'minRawY':minY}
(p/f'{id}-head-coverage.json').write_text(json.dumps(out,indent=2));print(id,out,flush=True);assert not miss
