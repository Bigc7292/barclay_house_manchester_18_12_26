import bpy,bmesh,math,time,json,pathlib,numpy as np,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;bed=sys.argv[-1];start=time.monotonic();r=json.loads((p/f'{bed}-padded-parts.json').read_text());source=np.array(r[0]['positions']);indices=np.array(r[0]['indices']).reshape(-1,3);n=73*81;sup=json.loads((p/'bed-support.json').read_text());l=0 if bed=='g13_bed1' else 1
def tree(v,t):return BVHTree.FromPolygons([Vector(x) for x in np.array(v).reshape(-1,3)],np.array(t).reshape(-1,3).tolist(),all_triangles=True,epsilon=0)
def smooth(x):t=np.clip(x,0,1);return t*t*(3-2*t)
# A locally turned-back filled duvet edge, physically constrained beneath the
# original decorative cushions and ahead of the original foot runner.
# Pattern is asymmetric across the width: crest bends down and rolls back
# toward the head at left, broad right side softened by compression. Avoid
# new surface under fixed pillow contacts.
v=source.copy();x,y,z=source[:n].T;seed=1 if l==0 else 2.5
center=.258-.027*np.sin(3*x+seed)+.023*x
lo=.132+.03*np.exp(-((x+.16)/.25)**2);hi=.343-.018*np.sin(4*x+seed)
t=np.clip((z-lo)/(hi-lo),0,1);widthMask=1-smooth((abs(x)-.48)/.16)
# Rounded crest with smaller adjacent tucked valley and broad sagging tails.
# Cross-sectional crest raised ahead of pillow, sharp inner turned edge and
# looser shallow fall toward original throw.
crest=np.exp(-((z-center)/.049)**2)
inner=np.exp(-((z-(center-.044))/.020)**2)
ridge=(.088+.025*np.sin(4*x+seed)+.013*np.cos(9*x+seed))*crest-.016*inner
env=smooth((z-lo)/.034)*(1-smooth((z-(hi-.034))/.034))*widthMask
# Exact pillow source triangles: conservative range of source vertex proximity.
# No geometry movement where a fixed pillow lower surface lies within 15mm.
pillows=[tree(a['positions'],a['indices']) for a in r[1:]]
for k,xyz in enumerate(source[:n]):
 a=env[k]
 if a<=0:continue
 pos=Vector(xyz);d=min([q[3] if (q:=tr.find_nearest(pos))[0] is not None else 10 for tr in pillows]);a*=float(smooth((d-.022)/.038));env[k]=a
v[:n,1]+=env*ridge
v[:n,2]+=env*.025*np.sin(2*math.pi*t)*np.exp(-((z-center)/.067)**2)
# quilt inside surface: crease and contact remain stable, not lifting entire
# underside. Keep locked full runner, side/perimeter, pillows and lower sheet.
assert np.max(np.abs(v[:,0]))<=.681
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=24;scene.render.fps=24;scene.render.threads_mode='FIXED';scene.render.threads=2
def obj(name,verts,faces):
 m=bpy.data.meshes.new(name);m.from_pydata([(a,c,b) for a,b,c in verts],[],[(a,c,b) for a,b,c in faces]);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
def collision(o):
 o.modifiers.new('Exact protected support','COLLISION');o.collision.thickness_outer=.002;o.collision.thickness_inner=.001;o.collision.cloth_friction=10
for part in sup['frame']+[sup['runner'][l]]+r[1:]:
 o=obj(part.get('name','runner'),np.array(part['positions']).reshape(-1,3),np.array(part['indices']).reshape(-1,3))
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();collision(o)
cloth=obj('Asymmetric folded padded duvet shell',v,indices)
for face in cloth.data.polygons:face.use_smooth=True
vg=cloth.vertex_groups.new(name='Preserve exact V4 substrate and sewn roll crest')
for k in range(len(v)):
 # Outside changed visible patch or lower leaf exactly pinned; crest rest
 # retained partly, shoulders/edges settle with actual gravity/self contact.
 if k>=n or env[k]<.015:weight=1.
 else:weight=.15+.63*float(crest[k]**3)
 vg.add([k],float(weight),'REPLACE')
bm=bmesh.new();bm.from_mesh(cloth.data);vol=bm.calc_volume(signed=True);bad=sum(1 for e in bm.edges if not e.is_manifold);bm.free();assert vol>0 and not bad
mod=cloth.modifiers.new('Gravity, folded shell pressure and exact supports','CLOTH');s=mod.settings;s.quality=5;s.mass=.24;s.tension_stiffness=20;s.compression_stiffness=14;s.shear_stiffness=8;s.bending_stiffness=.07;s.tension_damping=5;s.compression_damping=5;s.shear_damping=4;s.bending_damping=.5;s.air_damping=4;s.vertex_group_mass=vg.name;s.pin_stiffness=24;s.use_pressure=True;s.uniform_pressure_force=.18;s.pressure_factor=1.;s.use_pressure_volume=True;s.target_volume=vol;s.use_internal_springs=True;s.internal_spring_max_length=.08;s.internal_spring_normal_check=True;s.internal_tension_stiffness=5;s.internal_compression_stiffness=10
cs=mod.collision_settings;cs.use_collision=True;cs.distance_min=.002;cs.use_self_collision=True;cs.self_distance_min=.002;cs.collision_quality=3;mod.point_cache.frame_start=1;mod.point_cache.frame_end=24
for f in range(1,25):
 scene.frame_set(f);dg=bpy.context.evaluated_depsgraph_get();ev=cloth.evaluated_get(dg);q=np.array([(u.co.x,u.co.z,u.co.y) for u in ev.data.vertices]);assert np.isfinite(q).all()
 if f in [1,8,16,24]:print(bed,f,'peak lift',float((q-source)[:,1].max()),'outside',float(np.max(np.abs(q[:n][env<.015]-source[:n][env<.015]))),'bounds',q.min(0),q.max(0),'elapsed',time.monotonic()-start,flush=True)
# Snap truly frozen original vertex coordinates exactly, only remove solver
# numerical float noise at pinned subset, preserving protected source region.
protected=np.ones(len(v),bool);protected[:n]=env<.015;q[protected]=source[protected]
assert np.max(np.abs(q[:,0]))<=.681
qtree=tree(q,indices)
pairs=[len(qtree.overlap(tr)) for tr in pillows];assert pairs==[0,0],pairs
rt=sup['runner'][l];runner=tree(rt['positions'],rt['indices']);base=tree(source,indices);baseR=len(base.overlap(runner));actualR=len(qtree.overlap(runner));assert actualR<=baseR,(actualR,baseR)
nrm=np.zeros_like(q);tri=q[indices];cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);assert np.min(np.linalg.norm(cross,axis=1))>1e-10
for j in range(3):np.add.at(nrm,indices[:,j],cross)
nrm=nrm/np.maximum(np.linalg.norm(nrm,axis=1,keepdims=True),1e-12)
r[0]['positions']=q.tolist();r[0]['normals']=nrm.tolist()
(p/f'{bed}-folded-parts.json').write_text(json.dumps(r));report={'bed':bed,'changedVertices':int(np.count_nonzero(np.any(q!=source,axis=1))),'maxLift':float((q-source)[:,1].max()),'maxDisplacement':float(np.linalg.norm(q-source,axis=1).max()),'pillowOverlapPairs':pairs,'runnerOverlapBefore':baseR,'runnerOverlapAfter':actualR,'frames':24,'seconds':time.monotonic()-start,'volumeRest':vol}
(p/f'{bed}-folded-report.json').write_text(json.dumps(report,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(p/f'{bed}-folded.blend'));print(report,flush=True)
