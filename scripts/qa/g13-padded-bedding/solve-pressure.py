import bpy,bmesh,math,time,json,struct,sys,pathlib,hashlib,statistics
from mathutils import Vector
from pathlib import Path
start=time.monotonic();p=Path(__file__).parent;bed=sys.argv[-1] if sys.argv[-1] in ('g13_bed1','g13_bed2') else 'g13_bed1';seed=1.2 if bed=='g13_bed1' else 2.8;nx=72;nz=80;n=(nx+1)*(nz+1)
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=36;scene.render.fps=24;scene.render.threads_mode='FIXED';scene.render.threads=2
support=json.loads((p/'bed-support.json').read_text());expected='818ebfa05e2df02aa2a94dc8481b73d44810d12522beaf4fb1effe8ea7e55460' if bed=='g13_bed1' else 'ed69221b9ae23f63f8360302456485cb9f4eb987baf9b1c12ed6162ef52b990a';raw=(p/f'{bed}-physical-bedding.bin').read_bytes();assert hashlib.sha256(raw).hexdigest()==expected
vcount,icount=struct.unpack_from('<II',raw,8);assert vcount==11522 and icount==69120;off=16;positions=list(struct.iter_unpack('<fff',raw[off:off+vcount*12]));off+=vcount*12;uv=list(struct.iter_unpack('<ff',raw[off:off+vcount*8]));off+=vcount*8;indices=list(struct.iter_unpack('<HHH',raw[off:off+icount*2]));assert len(positions)==vcount
# The previous actual solved gravity cloth positions are the initial bottom/hem
# support of this new genuinely pressure-inflated two-panel fabric casing.
def obj(name,verts,faces):m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
def mat(name,rgb):m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
white=mat('White padded cloth',(.86,.84,.80));navy=mat('Original locked navy support',(.08,.1,.15))
def collision(o,outer=.003):o.modifiers.new('Source collider','COLLISION');o.collision.thickness_outer=outer;o.collision.thickness_inner=.001;o.collision.cloth_friction=8;return o
for i,r in enumerate(support['frame']):
 v=r['positions'];ii=r['indices'];o=obj(r['name']+str(i),[(v[j],v[j+2],v[j+1]) for j in range(0,len(v),3)],[(ii[j],ii[j+2],ii[j+1]) for j in range(0,len(ii),3)]);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();o.data.materials.append(white if i==0 else navy)
 if i in (0,1,2,3,4):collision(o)
r=support['runner'][0 if bed=='g13_bed1' else 1];v=r['positions'];ii=r['indices'];runner=obj('LOCKED runner geometry',[(v[j],v[j+2],v[j+1]) for j in range(0,len(v),3)],[(ii[j],ii[j+2],ii[j+1]) for j in range(0,len(ii),3)]);runner.data.materials.append(navy)
def clamp(x):return max(0,min(1,x))
def smooth(x):t=clamp(x);return t*t*(3-2*t)
def g(x):return math.exp(-x*x)
def h(x):u=clamp((x/.6825+1)/2);return .39+.046*math.sin(2*math.pi*u+seed)+.013*math.cos(5*math.pi*u)
verts=[];pins=[];loweridx={};ptarget=[];sideRest={}
for j in range(nz+1):
 for i in range(nx+1):
  k=j*(nx+1)+i;x,y,z=positions[k];a=2*i/nx-1;v=j/nz;edge=i==0 or i==nx or j==0 or j==nz;span=min((1-abs(a))*.68,v*1.35,(1-v)*1.35);taper=smooth(span/.075);visible=1-smooth((z-(h(x)-.165))/.145)
  lateral=smooth((abs(a)-.77)/.18)*(1-smooth((z-(h(x)-.16))/.13));x=x*(1-lateral)+a*.674*lateral;z=z*(1-lateral)+(-.43+1.35*v)*lateral;y=y*(1-lateral)+(support['support'][k]+.007)*lateral;sideRest[k]=(x,y,z,lateral)
  # Broad pillow-pressed troughs, asymmetric turned-back ridge and thick duvet
  # casing rest volume. These offsets are initial pattern, final positions come
  # from actual pressure/gravity solves on both sewn panels.
  ridge=.052*g((z-(-.25+.12*a+.045*math.sin(5*a+seed)))/.085)
  broad=.025*g((z-(.04-.17*a))/.16)*g((a+.2)/.78)
  trough=.025*g((x+.25)/.16)*g((z+.22)/.14)+.021*g((x-.25)/.17)*g((z+.23)/.13)
  loft=visible*taper*(.052+ridge+broad-trough)
  # folded side drape is physically narrow near side, retain generous upper loft
  # without starting a self-intersecting offset on actual inward/outward folds.
  loft*=1-.49*smooth((abs(x)-.54)/.10)
  verts.append((x,z,y+loft));ptarget.append((x,z,y+loft))
  if z>=h(x)-.012:pins.append((k,1.0))
  elif z>=h(x)-.055:pins.append((k,.2+.8*smooth((z-(h(x)-.055))/.043)))
  elif abs(a)>.90:pins.append((k,.18+.30*smooth((abs(a)-.90)/.10)))
  elif j==0 and i%9==0:pins.append((k,.24))
# Previous quilt shell order is top n nodes then one lower node per interior grid
# vertex. Under-runner support already matches exact locked original runner.
for j in range(nz+1):
 for i in range(nx+1):
  k=j*(nx+1)+i
  if i==0 or i==nx or j==0 or j==nz:loweridx[k]=k;continue
  loweridx[k]=len(verts);x,y,z=positions[loweridx[k]];tx,ty,tz,lateral=sideRest[k];a=2*i/nx-1;v=j/nz;span=min((1-abs(a))*.68,v*1.35,(1-v)*1.35);taper=smooth(span/.075);x=x*(1-lateral)+tx*lateral;z=z*(1-lateral)+tz*lateral;y=y*(1-lateral)+(ty-.012*taper)*lateral;verts.append((x,z,y));ptarget.append((x,z,y))
  if z>=h(x)-.012:pins.append((loweridx[k],1.0))
  elif z>=h(x)-.055:pins.append((loweridx[k],.2+.8*smooth((z-(h(x)-.055))/.043)))
  # Light internal tether at a few lower points in pillow area, not pinned top.
  elif abs(a)>.90:pins.append((loweridx[k],.18+.30*smooth((abs(a)-.90)/.10)))
  elif j%13==0 and i%12==0 and abs(x)<.50 and z<.15:pins.append((loweridx[k],.10))
assert len(verts)==vcount
faces=[(a,c,b) for a,b,c in indices];cloth=obj('G13 closed padded quilt pressure case',verts,faces);cloth.data.materials.append(white)
uvlayer=cloth.data.uv_layers.new(name='Actual previous rest UV');
for face in cloth.data.polygons:
 face.use_smooth=True
 for li in face.loop_indices:uvlayer.data[li].uv=uv[cloth.data.loops[li].vertex_index]
bm=bmesh.new();bm.from_mesh(cloth.data);bad=sum(1 for e in bm.edges if not e.is_manifold);vol=bm.calc_volume(signed=True);bm.free();assert bad==0 and vol>0,(bad,vol)
# Pillow-weight compression: soft ellipsoid proxy moves down from above to the
# top of inflated quilt, leaving natural compression. Not exported or visible.
for side,yy in [(-1,-.275),(1,-.24)]:
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=1,location=(side*.26,yy,.86));o=bpy.context.object;o.name='Pillow weight contact proxy';o.dimensions=(.43,.26,.13);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);collision(o,.002);o.hide_render=True;o.location.z=.86;o.keyframe_insert('location',frame=1);o.location.z=.715+.008*side;o.keyframe_insert('location',frame=18);o.keyframe_insert('location',frame=36)
vg=cloth.vertex_groups.new(name='Exact locked runner and seam pin weights')
for i,w in pins:vg.add([i],w,'REPLACE')
mod=cloth.modifiers.new('Sewn pressure + internal springs, gravity collision','CLOTH');s=mod.settings;s.quality=4;s.mass=.22;s.tension_stiffness=23;s.compression_stiffness=19;s.shear_stiffness=10;s.bending_stiffness=.10;s.tension_damping=5;s.compression_damping=5;s.shear_damping=4;s.bending_damping=.5;s.air_damping=4;s.vertex_group_mass=vg.name;s.pin_stiffness=18;s.use_pressure=True;s.uniform_pressure_force=.36;s.pressure_factor=1.0;s.use_pressure_volume=True;s.target_volume=vol;s.use_internal_springs=True;s.internal_spring_max_length=.10;s.internal_spring_normal_check=True;s.internal_tension_stiffness=8;s.internal_compression_stiffness=12
cs=mod.collision_settings;cs.use_collision=True;cs.distance_min=.003;cs.use_self_collision=True;cs.self_distance_min=.003;cs.collision_quality=3;mod.point_cache.frame_start=1;mod.point_cache.frame_end=36
samples=[];last=None
for f in range(1,37):
 scene.frame_set(f);dg=bpy.context.evaluated_depsgraph_get();ev=cloth.evaluated_get(dg);coords=[tuple(v.co) for v in ev.data.vertices];assert len(coords)==vcount and all(math.isfinite(q) for v in coords for q in v)
 if f in (1,5,10,18,26,36):
  bounds=[[min(v[k] for v in coords),max(v[k] for v in coords)] for k in range(3)];lofts=[coords[k][2]-coords[q][2] for k,q in loweridx.items() if k!=q and abs(coords[k][0])<.45 and -.30<coords[k][1]<.18];sample={'frame':f,'bounds':bounds,'medianBodyThicknessM':statistics.median(lofts),'maxBodyThicknessM':max(lofts),'meanVertexMovement':statistics.mean(math.dist(a,b) for a,b in zip(verts,coords)),'elapsed':time.monotonic()-start};samples.append(sample);print(sample,flush=True)
 last=coords
 if time.monotonic()-start>110:break
final=f;dg=bpy.context.evaluated_depsgraph_get();ev=cloth.evaluated_get(dg);me=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=dg);freeze=bpy.data.objects.new('EVALUATED pressure quilt shell',me);scene.collection.objects.link(freeze);cloth.hide_render=True;cloth.hide_set(True)
bm=bmesh.new();bm.from_mesh(me);bad=sum(1 for e in bm.edges if not e.is_manifold);v2=bm.calc_volume(signed=True);bm.free();report={'bed':bed,'sourceSHA':expected,'frames':final,'vertexCount':vcount,'triangles':len(indices),'initialVolume':vol,'finalVolume':v2,'badEdges':bad,'pins':len(pins),'samples':samples,'runtimeSeconds':time.monotonic()-start,'pressure':.36,'targetVolume':vol,'mass':.22,'selfDistance':.003,'note':'Actual closed shell pressure, gravity, internal springs, exact support, real compression proxy animation. No runtime physics or source geometry touched.'}
(p/f'{bed}-pressure-report.json').write_text(json.dumps(report,indent=2));(p/f'{bed}-pressure-geometry.json').write_text(json.dumps({'positions':[(a,c,b) for a,b,c in last],'indices':indices,'uv':uv,'initialThree':[(a,c,b) for a,b,c in verts],'pins':pins}));bpy.ops.wm.save_as_mainfile(filepath=str(p/f'{bed}-pressure-solver.blend'));print('SAVED',report,flush=True)
