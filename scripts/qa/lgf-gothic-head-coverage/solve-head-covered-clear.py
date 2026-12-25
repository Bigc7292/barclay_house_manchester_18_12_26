import bpy,bmesh,json,numpy as np,sys,math,hashlib,time,pathlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;id=sys.argv[-1];start=time.monotonic();seed={'g12_bed1':1.1,'g12_bed2':2.8,'g11_bed':4.2}[id]
src=pathlib.Path(sys.argv[-2]);g=json.loads((src/'GothicBed_01_1k.gltf').read_text());raw=(src/'GothicBed_01.bin').read_bytes();assert hashlib.sha256(raw).hexdigest()=='2276e86480c49dfb63a4671a9637621f88727708cf83342156c157a1d89f747b'
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
v=acc(0).astype(float);t=acc(3).reshape(-1,3);groups=json.loads((p/'components.json').read_text());mask=sorted(sum([q['triangles'] for q in groups if q['id'] in (2,13,14)],[]));keep=np.ones(len(t),bool);keep[mask]=False
bounds=[v.min(0),v.max(0)];k=min(np.array([1.52,1.44,2.02])/(bounds[1]-bounds[0]));s=k*np.array([.74,1,.95] if id=='g12_bed2' else [1.,1.,1.]);center=np.array([(bounds[0][0]+bounds[1][0])/2,bounds[0][1],(bounds[0][2]+bounds[1][2])/2]);fit=lambda a:(np.array(a)-center)*s;unfit=lambda a:np.array(a)/s+center
# All physical solving in actual fitted owner dimensions, not shared raw scale.
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=30;scene.render.fps=24;scene.render.threads_mode='FIXED';scene.render.threads=2
def obj(name,verts,faces):
 m=bpy.data.meshes.new(name);m.from_pydata([(a,c,b) for a,b,c in verts],[],[(a,c,b) for a,b,c in faces]);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
def collision(o,outer=.003):
 o.modifiers.new('source locked collision','COLLISION');o.collision.thickness_outer=outer;o.collision.thickness_inner=.001;o.collision.cloth_friction=9
# Exact material owner mask retains all other original triangles. No added
# visible mesh. Invisible central mattress proxy derived from source end
# mattress cross-section, needed because donor has no modeled hidden centre.
protected=obj('Exact locked donor mesh',fit(v),t[keep]);bm=bmesh.new();bm.from_mesh(protected.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(protected.data);bm.free();collision(protected)
bpy.ops.mesh.primitive_cube_add(size=1,location=tuple(fit([.034,.330,0.0])[[0,2,1]]));support=bpy.context.object;support.name='Invisible source-end bounded mattress proxy - not exported';support.dimensions=tuple((np.array([1.282,1.43,.206])*s[[0,2,1]]));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);be=support.modifiers.new('Rounded mattress proxy edges','BEVEL');be.width=.024;be.segments=4;bpy.ops.object.modifier_apply(modifier=be.name);collision(support)
def smooth(x):
 x=max(0.,min(1.,x));return x*x*(3-2*x)
def g(x):return math.exp(-x*x)
nx=64;nz=78;N=(nx+1)*(nz+1);verts=[];uv=[];pins=[];lower={};rest={}
# Existing source raw body width1.4937 and end mattress top .438; preserve
# original outer extents, shape side drape and seam toward source skirt.
for j in range(nz+1):
 for i in range(nx+1):
  u=i/nx;w=j/nz;a=2*u-1;z=-.966+1.821*w;edge=i==0 or i==nx or j==0 or j==nz
  x=.035+(.640+.092*smooth(w/.075))*a;side=smooth((abs(a)-.78)/.22)
  # Tucked foot and head edge, with natural uneven seam and gravity drape.
  end=smooth((w-.96)/.04);drape=max(side,.55*end)
  hem=.205+.026*math.sin(8*z+seed)+.019*math.cos(6*z-2*a+seed);hem=max(hem,.285*(1-smooth(w/.12)))
  base=(1-drape)*(.438+.013*g((z+.60)/.18))+drape*hem
  taper=smooth(min((1-abs(a))*.73,w*1.74,(1-w)*1.74)/.075)
  ridge=.045*g((z-(-.26+.135*a+.05*math.sin(4*a+seed)))/.10)
  drapeFold=.020*g((a-.24)/.56)*g((z-.26)/.24)
  broad=.019*math.sin(4.2*z+2*a+seed)*g((a+.18)/.86)
  loft=(.060+ridge+drapeFold+broad)*taper*(1-.55*side)
  rest[i,j]=(x,z,base,loft,side,taper)
  v0=fit([x,base+loft,z]);verts.append(v0.tolist());uv.append([v0[0]/.291023324,v0[2]/.280800015])
  if edge:pins.append((len(verts)-1,1. if j in (0,nz) else .77 if i in (0,nx) else .48))
  elif w<.055:pins.append((len(verts)-1,.45+.50*smooth((.055-w)/.055)))
  elif w>.94:pins.append((len(verts)-1,.45+.50*smooth((w-.94)/.06)))
  elif abs(a)>.91:pins.append((len(verts)-1,.22+.38*smooth((abs(a)-.91)/.09)))
# lower fabric leaf and sewn shared seam, no plastic geometric pad.
for j in range(nz+1):
 for i in range(nx+1):
  idx=j*(nx+1)+i
  if i==0 or i==nx or j==0 or j==nz:lower[idx]=idx;continue
  x,z,base,loft,side,taper=rest[i,j];lower[idx]=len(verts);v0=fit([x,base-.006*taper,z]);verts.append(v0.tolist());uv.append([v0[0]/.291023324,v0[2]/.280800015]);a=2*i/nx-1
  if j/nz<.055:pins.append((len(verts)-1,.45+.50*smooth((.055-j/nz)/.055)))
  elif j/nz>.94:pins.append((len(verts)-1,.45+.50*smooth((j/nz-.94)/.06)))
  elif abs(a)>.91:pins.append((len(verts)-1,.25+.35*smooth((abs(a)-.91)/.09)))
  elif j%11==0 and i%10==0:pins.append((len(verts)-1,.13))
indices=[]
for j in range(nz):
 for i in range(nx):
  a=j*(nx+1)+i;b=a+1;c=a+nx+1;d=c+1
  if (i==0 and j==0) or (i==nx-1 and j==nz-1):indices += [(a,c,d),(a,d,b),(lower[a],lower[d],lower[c]),(lower[a],lower[b],lower[d])]
  else:indices += [(a,c,b),(b,c,d),(lower[a],lower[b],lower[c]),(lower[b],lower[d],lower[c])]
# Corners with shared seam can create duplicate diagonal across a corner.
indices=[f for f in indices if len(set(f))==3];
cloth=obj('Sewn two-panel padded duvet',verts,indices);bm=bmesh.new();bm.from_mesh(cloth.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(cloth.data);bad=sum(not e.is_manifold for e in bm.edges);vol=bm.calc_volume(signed=True);bm.free();assert bad==0 and vol>0,(bad,vol)
for face in cloth.data.polygons:face.use_smooth=True
# Actual faces exported after normal orientation correction and axis conversion.
faces=[tuple(x.vertices) for x in cloth.data.polygons];indices=[(a,c,b) for a,b,c in faces]
vg=cloth.vertex_groups.new(name='Hem shaping and lower mattress contact')
for i,w in pins:vg.add([i],w,'REPLACE')
mod=cloth.modifiers.new('Two sewn panels under actual pressure and gravity','CLOTH');c=mod.settings;c.quality=4;c.mass=.22;c.tension_stiffness=23;c.compression_stiffness=19;c.shear_stiffness=10;c.bending_stiffness=.10;c.tension_damping=5;c.compression_damping=5;c.shear_damping=4;c.bending_damping=.5;c.air_damping=4;c.vertex_group_mass=vg.name;c.pin_stiffness=18;c.use_pressure=True;c.uniform_pressure_force=.31;c.pressure_factor=1.;c.use_pressure_volume=True;c.target_volume=vol;c.use_internal_springs=True;c.internal_spring_max_length=.10;c.internal_spring_normal_check=True;c.internal_tension_stiffness=8;c.internal_compression_stiffness=12
cs=mod.collision_settings;cs.use_collision=True;cs.distance_min=.003;cs.use_self_collision=True;cs.self_distance_min=.003;cs.collision_quality=3;mod.point_cache.frame_start=1;mod.point_cache.frame_end=30
for f in range(1,31):
 scene.frame_set(f);dg=bpy.context.evaluated_depsgraph_get();ev=cloth.evaluated_get(dg);q=np.array([(vv.co.x,vv.co.z,vv.co.y) for vv in ev.data.vertices]);assert np.isfinite(q).all()
 if f in [1,10,20,30]:
  thick=[q[a,1]-q[b,1] for a,b in lower.items() if a!=b and abs(q[a,0])<.32 and abs(q[a,2])<.5];print(id,f,q.min(0),q.max(0),'median central loft',np.median(thick),'elapsed',time.monotonic()-start,flush=True)
bm=bmesh.new();bm.from_mesh(ev.data);final=bm.calc_volume(signed=True);bad=sum(not e.is_manifold for e in bm.edges);bm.free();assert bad==0 and final>0
r={'id':id,'scale':s.tolist(),'rawCenter':center.tolist(),'sourceMask':mask,'positions':q.tolist(),'indices':indices,'uv':uv,'protectedRawPositions':v.tolist(),'protectedRawIndices':t[keep].tolist(),'report':{'frames':30,'faceCount':len(indices),'vertices':len(q),'initialVolume':vol,'finalVolume':final,'boundsFit':[q.min(0).tolist(),q.max(0).tolist()],'boundsRaw':[unfit(q).min(0).tolist(),unfit(q).max(0).tolist()],'medianLoftM':float(np.median(thick)),'seconds':time.monotonic()-start}}
(p/f'{id}-quilt-solved.json').write_text(json.dumps(r));bpy.ops.wm.save_as_mainfile(filepath=str(p/f'{id}-solver.blend'));print(r['report'],flush=True)
