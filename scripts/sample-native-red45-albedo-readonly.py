import argparse,runpy,pathlib,numpy as np,json,collections,io,math
from PIL import Image
REPO=pathlib.Path(__file__).resolve().parents[1]
K=runpy.run_path(str(REPO/'scripts/west-first-bay-red-native-mapping-readonly.py'));load=K['load'];acc=K['acc'];inst=K['instances'];world=K['world'];pins=K['PINS'];root=K['ROOT'];d,b,*_=load(root/'public/hybrid/canonical-review/native-scene-v3-packed.glb',pins['native']);
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();assert not args.out.exists();M=json.loads((root/'docs/qa/west-first-bay-lookdev-2026-12-23/native-expanded-45-mapping-aggregate.json').read_text());exclude={tuple(x['native'][1:])for x in M['mappingRows']};pairs=[(9,0,[8,9]),(9,0,[974,975]),(9,0,[1022,1023]),(9,0,[167,168]),(9,0,[183,184]),(29,0,[2,3]),(21,0,[226,227]),(19,0,[262,263]),(2,0,[32,33])];
weights=np.asarray([(i/13,j/13,1-(i+j)/13)for i in range(1,12)for j in range(1,13-i)],float);assert weights.min()>0

def srgb_to_linear(v):return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def linear_to_srgb(v):return np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,0)**(1/2.4)-.055)
images={}
def source_texture(mat):
 x=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture');texture=d['textures'][x['index']];im=d['images'][texture['source']];v=d['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);key=texture['source'];
 if key not in images:images[key]=srgb_to_linear(np.asarray(Image.open(io.BytesIO(b[off:off+v['byteLength']])).convert('RGB'),float)/255)
 return images[key],d['samplers'][texture.get('sampler',0)],x.get('texCoord',0)

def sample(tex,sampler,uv):
 h,w,_=tex.shape;x=uv[:,0]*w-.5;y=uv[:,1]*h-.5;i=np.floor(x).astype(int);j=np.floor(y).astype(int);fx=x-i;fy=y-j;wrapS=sampler.get('wrapS',10497);wrapT=sampler.get('wrapT',10497);assert wrapS in (10497,33071)and wrapT in (10497,33071);axis=lambda x,L,mode:np.clip(x,0,L-1)if mode==33071 else x%L;i0=axis(i,w,wrapS);i1=axis(i+1,w,wrapS);j0=axis(j,h,wrapT);j1=axis(j+1,h,wrapT);return (tex[j0,i0]*(1-fx[:,None])+tex[j0,i1]*fx[:,None])*(1-fy[:,None])+(tex[j1,i0]*(1-fx[:,None])+tex[j1,i1]*fx[:,None])*fy[:,None]

def gettri(m,p,o):
 q=d['meshes'][m]['primitives'][p];a=q['attributes'];ix=acc(d,b,q['indices']).reshape(-1,3)[o];pos=acc(d,b,a['POSITION'])[ix].astype(float);mat=d['materials'][q['material']];tex,samp,uvindex=source_texture(mat);uv=acc(d,b,a['TEXCOORD_'+str(uvindex)])[ix].astype(float);factor=np.asarray(mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]);C=acc(d,b,a['COLOR_0'])[ix,:3].astype(float)if 'COLOR_0'in a else np.ones((3,3));
 if 'COLOR_0'in a and d['accessors'][a['COLOR_0']].get('normalized'):C=C/({5121:255,5123:65535}[d['accessors'][a['COLOR_0']]['componentType']]);return pos,uv,tex,samp,factor,C,q['material']
 return pos,uv,tex,samp,factor,C,q['material']

def fromtri(t,ww=weights):
 pos,uv,tex,samp,factor,C,material=t;rgb=sample(tex,samp,ww@uv);col=ww@C;return rgb*factor*col,rgb,col

def med(a):return np.median(a,axis=0)

def describe(vals):return dict(medianLinear=med(vals).tolist(),medianSRGB255=np.round(linear_to_srgb(med(vals))*255,2).tolist(),minLinear=vals.min(0).tolist(),maxLinear=vals.max(0).tolist())

# Inventory reference geometry across native active scene only, same material and geometric outward normal.
want={d['meshes'][m]['primitives'][p]['material']for m,p,_ in pairs};refs=collections.defaultdict(list);lookup={}
for node,m,T in inst(d):
 for p,q in enumerate(d['meshes'][m]['primitives']):
  if q['material']not in want:continue
  pos=world(acc(d,b,q['attributes']['POSITION']),T);ix=acc(d,b,q['indices']).reshape(-1,3);tri=pos[ix];cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);area=np.linalg.norm(cross,axis=1)/2
  for o in range(len(ix)):
   if area[o]<1e-8:continue
   rec=dict(key=(m,p,o),node=node,center=tri[o].mean(0),normal=cross[o]/(2*area[o]),area=float(area[o]),vertices=tri[o]);lookup[m,p,o]=rec
   if (m,p,o)not in exclude:refs[q['material']].append(rec)
report=[]
for m,p,ords in pairs:
 targets=[lookup[m,p,o]for o in ords];area= sum(x['area']for x in targets);center=sum(x['center']*x['area']for x in targets)/area;normal=targets[0]['normal'];material=d['meshes'][m]['primitives'][p]['material'];factor=np.asarray(d['materials'][material]['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1])[:3]);allr=[]
 for z in refs[material]:
  dot=float(z['normal']@normal)
  if dot<.9995:continue
  delta=z['center']-center;dist=float(np.linalg.norm(delta));yr=abs(float(delta[1]));areaRatio=z['area']/(area/2);score=dist+2*yr+abs(math.log(max(areaRatio,1e-6)))+ (0 if z['key'][:2]==(m,p)else 4)
  allr.append((score,dist,dot,z,areaRatio))
 allr.sort(key=lambda q:q[0]);picked=[];seen=[]
 for score,dist,dot,z,ar in allr:
  if any(np.linalg.norm(z['center']-b)<.10 for b in seen):continue
  picked.append((score,dist,dot,z,ar));seen.append(z['center'])
  if len(picked)==3:break
 vv=[];tx=[];co=[]
 for o in ords:
  q,r,s=fromtri(gettri(m,p,o));vv.append(q);tx.append(r);co.append(s)
 vals=np.concatenate(vv);tex=np.concatenate(tx);col=np.concatenate(co);target=med(vals);rr=[];records=[]
 for score,dist,dot,z,ar in picked:
  q,r,s=fromtri(gettri(*z['key']));rr.append(q);records.append(dict(mesh=z['key'][0],primitive=z['key'][1],ordinal=z['key'][2],name=d['meshes'][z['key'][0]].get('name'),distance_m=dist,normalDot=dot,areaRatio=ar,worldCenter=z['center'].tolist(),albedo=describe(q)))
 # Ratios are source-only albedo match proxies, not native appearance calibration.
 ref=med(np.concatenate(rr))if rr else target;ratio=ref/np.maximum(target,1e-9);factorCap=1/np.maximum(factor,1e-9);bounded=np.minimum(np.maximum(ratio,1.),factorCap)
 report.append(dict(mesh=m,primitive=p,ordinals=ords,sourceMaterial=material,materialName=d['materials'][material].get('name'),targetWorldCenter=center.tolist(),normal=normal.tolist(),sourceFactor=factor.tolist(),targetAlbedo=describe(vals),targetTexture=describe(tex),targetVertexColorMedian=med(col).tolist(),referenceCandidates=records,referencePooledMedianLinear=ref.tolist(),unboundedSourceRatio=ratio.tolist(),factorOnlyUpperBound=factorCap.tolist(),boundedBrightenOnlyFactorProxy=bounded.tolist(),predictedMedianSRGB255=np.round(linear_to_srgb(np.minimum(1,target*bounded))*255,2).tolist(),actualNativeVisualCalibrationRequired=True))
# p1 compare source patch samples vs adjacent same-plane original unmarked material11 local x/y.
q=d['meshes'][9]['primitives'][1];a=q['attributes'];pos=acc(d,b,a['POSITION']).astype(float);ix=acc(d,b,q['indices']).reshape(-1,3);selected={x[2]for x in exclude if x[:2]==(9,1)};p1bins=collections.defaultdict(list)
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
# Use denser deterministic barycentric grid for local field samples, preserving current native UV atlas semantics.
ww=np.asarray([(i/40,j/40,1-(i+j)/40)for i in range(1,39)for j in range(1,40-i)],float)
for o,ids in enumerate(ix):
 V=pos[ids];
 if np.max(np.abs(V[:,2]-.4))>.0005:continue
 xy=ww@V[:,:2];x,y=xy.T;vv,_,_=fromtri(gettri(9,1,o),ww)
 vert=(1-smooth(.95,1.1769070625305176,x))*smooth(6.350000381469727,6.8,y)*(1-smooth(19.2,19.619998931884766,y));hor=np.maximum(smooth(16.35,16.50,y)*(1-smooth(16.67,16.8,y)),smooth(16.98,17.13,y)*(1-smooth(17.29,17.44,y)))*(1-smooth(3.85,4.15,x));
 for low,high in [(6.35,9.688),(9.688,12.978),(12.978,16.30),(16.30,19.62)]:
  region=(y>=low)&(y<high);label=f'v-{low}-{high}';t=region&(vert>.8)&(x>=0);ref=region&(x>=1.2)&(x<=2.0)&(hor==0)
  if o in selected and np.any(t):p1bins[label+'-target'].extend(vv[t].tolist())
  if np.any(ref):p1bins[label+'-adjacent'].extend(vv[ref].tolist())
 for low,high in [(16.35,16.8),(16.98,17.44)]:
  region=(y>=low)&(y<high);label=f'h-{low}-{high}';t=region&(hor>.8)&(x>=1.3);ref=region&(x>4.18)&(x<5.0)
  if o in selected and np.any(t):p1bins[label+'-target'].extend(vv[t].tolist())
  if np.any(ref):p1bins[label+'-adjacent'].extend(vv[ref].tolist())
p1=[]
for key,z in p1bins.items():
 if not key.endswith('-target'):continue
 other=p1bins.get(key.replace('-target','-adjacent'),[])
 if not other:continue
 target=med(np.array(z));ref=med(np.array(other));ratio=ref/np.maximum(target,1e-9);p1.append(dict(scope=key,targetCount=len(z),adjacentCount=len(other),target=describe(np.array(z)),adjacent=describe(np.array(other)),sourceAlbedoRatio=ratio.tolist(),boundedBrightenOnlyProxy=np.minimum(np.maximum(ratio,1.),1/np.array([.77,.746,.70])).tolist(),nativeVisualCalibrationRequired=True))
out={'status':'READ_ONLY_NATIVE_LINEAR_ALBEDO_SWATCH_PROXIES_NOT_SHADED_CALIBRATION','nativeSHA':pins['native'],'method':'baseColor image decode sRGB->linear, bilinear with effective wrap, factor & vertex color multiply, deterministic triangle barycentric samples; no lighting/mipmap/shadow/reflection or SDK response. Nearest matching material normalDot>=.9995, rank same source primitive, position/y and area; inspect reference role before gain. Values not actual native shaded appearance.','pairs':report,'p1SamePlaneSourceSwatches':p1};path=args.out;path.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'pairs':[{'id':[r['mesh'],r['primitive'],r['ordinals']],'target':r['targetAlbedo']['medianSRGB255'],'ref':[x['albedo']['medianSRGB255']for x in r['referenceCandidates']],'refRoles':[[x['mesh'],x['primitive'],x['ordinal'],round(x['distance_m'],3)]for x in r['referenceCandidates']],'ratio':r['unboundedSourceRatio'],'bounded':r['boundedBrightenOnlyFactorProxy']}for r in report],'p1':[{'scope':r['scope'],'targetN':r['targetCount'],'refN':r['adjacentCount'],'target':r['target']['medianSRGB255'],'ref':r['adjacent']['medianSRGB255'],'ratio':r['sourceAlbedoRatio'],'bounded':r['boundedBrightenOnlyProxy']}for r in p1]},indent=2))
