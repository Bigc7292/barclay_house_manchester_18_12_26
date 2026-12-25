import pathlib,json,numpy as np,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;id=sys.argv[-1];q=json.loads((p/f'{id}-quilt-solved.json').read_text());v=np.array(q['positions']);t=np.array(q['indices']);rv=np.array(q['protectedRawPositions']);rt=np.array(q['protectedRawIndices']);s=np.array(q['scale']);center=np.array(q['rawCenter']);rv=(rv-center)*s
def tr(v,t):return BVHTree.FromPolygons([Vector(a) for a in v],t.tolist(),all_triangles=True,epsilon=0)
a=tr(v,t);b=tr(rv,rt);pairs=a.overlap(b);mask=set(q['sourceMask']);original=np.array([j for j in range(18745) if j not in mask]);groups=json.loads((p/'components.json').read_text());bycomp={y:x['id'] for x in groups for y in x['triangles']};counts={}
for x,y in pairs:
 c=bycomp[original[y]];counts[c]=counts.get(c,0)+1
print(id,'intersection counts',counts,'pairs',len(pairs),flush=True)
for c in counts:
 if c not in (16,17):print('wood overlap',c,[(v[t[x]].mean(0)).tolist() for x,y in pairs if bycomp[original[y]]==c][:4])
