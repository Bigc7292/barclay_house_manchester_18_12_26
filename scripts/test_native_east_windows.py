"""Read-only independent geometry tests after scripts/native_east_windows.py."""
import unittest,json,numpy as np
from native_east_windows import G,ROOT,D,C,edge,windows,LOCK,sha
class NativeEast(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.source=G(D/'project-side-rear-geometry-v4.glb')
  cls.candidate=G(D/'native-east-windows-review.glb')
  cls.standalone=G(D/'native-east-windows-standalone-reference.glb')
 def test_protected_and_scope(self):
  for k,h in LOCK.items():self.assertEqual(sha(ROOT/'public'/k),h)
  a,b=self.source,self.candidate
  self.assertTrue(b.b.startswith(a.b))
  self.assertEqual(a.d['nodes'],b.d['nodes'][:len(a.d['nodes'])])
  self.assertEqual(a.d['accessors'],b.d['accessors'][:len(a.d['accessors'])])
  self.assertEqual(a.d['bufferViews'],b.d['bufferViews'][:len(a.d['bufferViews'])])
  self.assertEqual(a.d['materials'],b.d['materials'][:len(a.d['materials'])])
  self.assertEqual(a.d['images'],b.d['images'])
  self.assertEqual(a.d['textures'],b.d['textures'])
  self.assertEqual(a.d['samplers'],b.d['samplers'])
  self.assertEqual([i for i,m in enumerate(a.d['meshes']) if m!=b.d['meshes'][i]],[25])
  t,_=a.tri(26,0);q,_=b.tri(26,0)
  self.assertTrue(np.array_equal(t[[i for i in range(39)if i not in (29,30,31,32)]],q))
 def test_exact_reference_world_geometry(self):
  b,o=self.candidate,self.standalone
  self.assertEqual(len(b.d['nodes'])-len(self.source.d['nodes']),5)
  self.assertEqual(len(windows),20)
  count=0
  for i in range(5):
   t,ids=b.tri(i+59,0);r,_=o.tri(i,0)
   self.assertTrue(np.array_equal(t,r))
   x=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(x,axis=1)/2
   self.assertGreater(float(ar.min()),1e-9);count+=len(t)
   p=b.d['meshes'][b.d['nodes'][i+59]['mesh']]['primitives'][0]
   normals=b.acc(p['attributes']['NORMAL'])[ids[:,0]]
   self.assertTrue(np.all((x*normals).sum(1)>0))
  self.assertEqual(count,2372)
 def test_edge_plane_and_seam(self):
  t,_=self.candidate.tri(59,0)
  area=0.;seam=[]
  for e,offset in [(6,0),(7,edge(6)[3])]:
   a,u,n,L=edge(e);xs=(t[:,:,[0,2]]-a)@u;dist=(t[:,:,[0,2]]-a)@n
   mask=(np.max(abs(dist),axis=1)<.0005)&(np.min(xs,axis=1)>=-.001)&(np.max(xs,axis=1)<=L+.001)
   tt=t[mask];xy=np.stack([xs[mask],tt[:,:,1]],axis=2)
   def covered(pt):
    p=np.array(pt); A=xy[:,0];B=xy[:,1];C=xy[:,2]
    def cr(x,y):return x[:,0]*y[:,1]-x[:,1]*y[:,0]
    ori=np.sign(cr(B-A,C-A))
    d=[]
    for z,w in [(A,B),(B,C),(C,A)]:
     v=w-z;d.append(ori*cr(v,p-z)/np.maximum(np.linalg.norm(v,axis=1),1e-12))
    return bool(np.any(np.min(d,axis=0)>=-.001))
   # sample four perimeter edges; at common seam inside aperture, mask opening excluded correctly
   pts=[(s,y) for s in np.linspace(0,L,51) for y in (-.5,19.781)]
   pts += [(s,y) for s in (0,L) for y in np.linspace(-.5,19.781,101)]
   wanted=[(s,y)for s,y in pts if not any(w['start']+1e-4<offset+s<w['end']-1e-4 and w['sill']+1e-4<y<w['head']-1e-4 for w in windows)]
   self.assertTrue(all(covered(pt)for pt in wanted));seam.append(len(wanted))
   for w in windows:
    lo=max(0,w['start']-offset);hi=min(L,w['end']-offset)
    if hi-lo>.01:
     for s in np.linspace(lo+.003,hi-.003,11):
      for y in np.linspace(w['sill']+.003,w['head']-.003,11):
       self.assertFalse(covered((s,y)))
   area+=np.linalg.norm(np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]),axis=1).sum()/2
  self.assertAlmostEqual(area,95.7622309679,places=3)
  print('independent seam samples',seam,'replacement area',area)
if __name__=='__main__':unittest.main()

