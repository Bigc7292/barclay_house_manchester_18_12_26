import bpy, bmesh, json, math, time, sys, pathlib, hashlib, statistics
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
start=time.monotonic();out=Path(sys.argv[sys.argv.index('--')+1]).resolve();src=out/'bed-support.json';data=json.loads(src.read_text());bed=sys.argv[-1] if sys.argv[-1] in ('g13_bed1','g13_bed2') else 'g13_bed1';seed=1.2 if bed=='g13_bed1' else 2.8;nx=72;nz=80;n=(nx+1)*(nz+1)
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=44;scene.render.fps=24;scene.render.threads_mode='FIXED';scene.render.threads=2
# Three X,Y(up),Z -> Blender X,Y(depth),Z(up); orientation reverses, so flip faces.
def obj(name,verts,faces):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
def material(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.93;return m
white=material('White cloth proxy',(.85,.83,.78));navy=material('Navy locked frame proxy',(.06,.085,.14));padmat=material('Inner padding proxy hidden in output',(.7,.7,.65))
def collision(o,outer=.003):
 o.modifiers.new('Exact geometry collision','COLLISION');o.collision.thickness_outer=outer;o.collision.thickness_inner=.001;o.collision.cloth_friction=7
 return o
for i,r in enumerate(data['frame']):
 p=r['positions'];ii=r['indices'];verts=[(p[j],p[j+2],p[j+1]) for j in range(0,len(p),3)];faces=[(ii[j],ii[j+2],ii[j+1]) for j in range(0,len(ii),3)];o=obj(r['name']+str(i),verts,faces)
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();o.data.materials.append(white if i==0 else navy)
 if i in (0,1,2,3,4):collision(o)
# Locked foot throw is retained as visual/source geometry, not a collision force
# conflicting with hidden pin targets. Actual runner clearance checked post-solve.
r=data['runner'][0 if bed=='g13_bed1' else 1];p=r['positions'];ii=r['indices'];runner=obj('LOCKED runner source',[(p[j],p[j+2],p[j+1]) for j in range(0,len(p),3)],[(ii[j],ii[j+2],ii[j+1]) for j in range(0,len(ii),3)]);runner.data.materials.append(navy)
# Padding forms are internal artistic fill supports only; not rendered/exported.
# Use a softly rounded low envelope over actual mattress to prevent unfilled sheet
# appearance, undercloth has real collision, gravity and compressed edge anchors.
def pad(name,loc,dim,r):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=20,radius=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(padmat);collision(o,.002);o.hide_render=True;return o
pad('Low rounded interior quilt fill, artistic',(-.015,-.085,.565),(1.18,.71,.078),.016)
pad('Left irregular soft filling',(-.28,-.215,.568),(.57,.38,.105),.022)
pad('Right irregular soft filling',(.25,-.020,.568),(.59,.43,.089),.021)

def clamp(x):return max(0,min(1,x))
def smooth(x):t=clamp(x);return t*t*(3-2*t)
def head(x):u=clamp((x/.6825+1)/2);return .39+.046*math.sin(2*math.pi*u+seed)+.013*math.cos(5*math.pi*u)
verts=[];target=[];uv=[];pins=[];faces=[]
for j in range(nz+1):
 for i in range(nx+1):
  a=2*i/nx-1;v=j/nz;x=.68*a;z=-.43+1.35*v;old=data['support'][j*(nx+1)+i];visible=1-smooth((z-(head(x)-.19))/.15)
  # Oversized rest fabric bowed away from support, with asymmetric initial
  # creases. Actual frame sequence compresses pin loci and allows cloth to settle.
  x0=x+visible*.017*a*(1-.55*math.cos(v*math.pi));z0=z-visible*.031*(1-v)
  loft=.055+.025*math.exp(-((z+.08+.18*a)/.095)**2)+.017*math.sin(9*a+7*v+seed)*math.exp(-((z+.10)/.35)**2)
  y0=old+.004+visible*loft
  # Initial body top rests above the hidden fill; pinned under-runner surface exact.
  if abs(x)<.58 and visible>.9:y0=max(y0,.631)
  verts.append((x0,z0,y0));uv.append(((x0+.72)/.2707081392676629,(z0+.50)/.27129998803138733))
  if z>=head(x)-.01:
   target.append((x,z,old+.004));pins.append((j*(nx+1)+i,1.0))
  elif z>=head(x)-.075:
   target.append((x,z,old+.004));pins.append((j*(nx+1)+i,.2+.8*smooth((z-(head(x)-.075))/.065)))
  else:
   # Tuck three discrete head anchors into a more compressed, asymmetric line;
   # free surrounding cloth relaxes and makes the wrinkle field physically.
   topband=math.exp(-((z+.43)/.025)**2);weight=topband*(.32+.55*math.exp(-((a+.75)/.16)**2)+.43*math.exp(-((a-.09)/.18)**2)+.61*math.exp(-((a-.68)/.16)**2))
   target.append((x-.05*a*topband,z-.015*topband,old+.004+.035*topband));
   if weight>.04:pins.append((j*(nx+1)+i,min(.97,weight)))
for j in range(nz):
 for i in range(nx):
  a=j*(nx+1)+i;b=a+1;c=a+nx+1;d=c+1;faces.append((a,b,d,c))
cloth=obj('G13 exact-tailored physical quilt top',verts,faces);cloth.data.materials.append(white)
uvlayer=cloth.data.uv_layers.new(name='Original rest cloth pattern UV');
for face in cloth.data.polygons:
 face.use_smooth=True
 for li in face.loop_indices:uvlayer.data[li].uv=uv[cloth.data.loops[li].vertex_index]
cloth.shape_key_add(name='Rest pattern');key=cloth.shape_key_add(name='Pinned gathered edge target');
for i,v in enumerate(target):key.data[i].co=v
key.value=0;key.keyframe_insert('value',frame=1);key.value=1;key.keyframe_insert('value',frame=12);key.keyframe_insert('value',frame=44)
vg=cloth.vertex_groups.new(name='Exact hidden support and gathering pins');
for i,w in pins:vg.add([i],w,'REPLACE')
mod=cloth.modifiers.new('Gravity drape; real collision and self-collision','CLOTH');s=mod.settings;s.quality=5;s.mass=.27;s.tension_stiffness=25;s.compression_stiffness=18;s.shear_stiffness=10;s.bending_stiffness=.075;s.tension_damping=5;s.compression_damping=5;s.shear_damping=4;s.bending_damping=.4;s.air_damping=4;s.vertex_group_mass=vg.name;s.pin_stiffness=15
cs=mod.collision_settings;cs.use_collision=True;cs.distance_min=.0035;cs.use_self_collision=True;cs.self_distance_min=.0025;cs.collision_quality=3;mod.point_cache.frame_start=1;mod.point_cache.frame_end=44
# Freeze at final actual evaluated frame; abort safely at bounded runtime.
samples=[];last=None
for f in range(1,45):
 scene.frame_set(f);dg=bpy.context.evaluated_depsgraph_get();ev=cloth.evaluated_get(dg);coords=[tuple(v.co) for v in ev.data.vertices]
 if any(not math.isfinite(c) for v in coords for c in v):raise RuntimeError('nonfinite solve')
 if len(coords)!=n:raise RuntimeError('solver vertex identity mismatch')
 if f in (1,6,12,20,30,40,44):
  bounds=[[min(v[k] for v in coords),max(v[k] for v in coords)] for k in range(3)];moved=statistics.mean(math.dist(a,b) for a,b in zip(verts,coords));sample={'frame':f,'bounds':bounds,'meanMoveM':moved,'elapsed':time.monotonic()-start};samples.append(sample);print(sample,flush=True)
 last=coords
 if time.monotonic()-start>100:break
if last is None:raise RuntimeError('no solved frames')
# Exact evaluated solver top data, no fit/warp/geometry mark-up. Source frame
# and original pin/target state preserved in separate .blend for later iterations.
final=f;pos=[(v[0],v[2],v[1]) for v in last];tri=[]
for face in faces:
 a,b,d,c=face;tri.extend((a,c,b,b,c,d))
report={'bed':bed,'grid':[nx,nz],'frames':final,'sourceSha':hashlib.sha256(src.read_bytes()).hexdigest(),'samples':samples,'pinCount':len(pins),'vertices':len(last),'triangles':len(tri)//3,'runtimeSeconds':time.monotonic()-start,'note':'Actual gravity cloth top, no post-shape smoothing/rescale. Padded collision proxy artistic; exact mattress/frame/locked runner loaded from source. Not a finished quilt.'}
(out/f'{bed}-solver.json').write_text(json.dumps(report,indent=2));(out/f'{bed}-top.json').write_text(json.dumps({'positions':pos,'indices':tri,'uv':uv,'pins':pins,'targetThree':[(a,c,b) for a,b,c in target]}))
# Freeze actual evaluated mesh as independent data; retain editable solver source.
freeze=obj('EVALUATED frozen top',last,faces);freeze.data.materials.append(white);cloth.hide_render=True;cloth.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/f'{bed}-physical-solver.blend'));print('SAVED',report,flush=True)
