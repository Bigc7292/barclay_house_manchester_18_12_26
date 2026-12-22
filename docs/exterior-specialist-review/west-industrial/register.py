import pathlib,struct,json,hashlib,numpy as np
r=pathlib.Path('.'); o=r/'REVIEW_WEST_INDUSTRIAL_2026-12-22'; root=r/'REVIEW_CANONICAL_INTEGRATED_2026-12-22/review'; src=root/'public/stage/plain.glb'; ext=r/'REVIEW_COMBINED_E1_G13_2026-12-22/review/public'; esc=r/'REVIEW_EXTERNAL_FIRST_2026-12-22/westescape/west-escape-rigid-shift-review.glb'
def load(p):
 z=p.read_bytes(); j=struct.unpack_from('<I',z,12)[0];return json.loads(z[20:20+j]),memoryview(z)[28+j:]
def arr(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]; k={'VEC3':3,'SCALAR':1}[a['type']];t=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);return np.ndarray((a['count'],k),t,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*t.itemsize),t.itemsize))
a=np.array([-23.23,-15.55]); c=np.array([-24.62,10]); L=np.linalg.norm(c-a);t=(c-a)/L;n=np.array([-t[1],t[0]])
# E06-C full 3500px rater, 0–12.5m scale bar 2961–3379px
sc=(3379-2961)/12.5; ws=1516.; we=2360.; brk=2197.; xx=np.array([1583.,1691.5,1822.5,1970.,2118.])
widths=[3.097,3.149,4.078,4.157,4.157];groups=[]
for floor, py, h in [(1,1467.5,2.60),(2,1345.,2.00),(3,1234.5,2.12),(4,1119.,None)]:
 mid=5.763+(1543-py)/sc
 for j,x in enumerate(xx):
  cs=(x-ws)/sc; cb=L-(we-x)/sc
  groups.append(dict(ref=f'W/F{floor}/{j+1:02}',centerFromCanalAnchor_m=cs,centerFromStreetAnchor_m=cb,approxCenterY_m=mid,widthPD_m=widths[j] if floor<4 else None,heightPD_m=h,approxRawElevationHeight_m=({1:87,2:68,3:70,4:64}[floor])/sc,depthSurveyed=False))
d,b=load(src);masks=[]; transforms={}
def walk(i,p):
 q=d['nodes'][i]
 if 'matrix' in q: m=np.asarray(q['matrix']).reshape(4,4).T
 else:
  x,y,z,w=q.get('rotation',(0,0,0,1));m=np.eye(4);m[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*q.get('scale',(1,1,1));m[:3,3]=q.get('translation',(0,0,0))
 transforms[i]=p@m
 for k in q.get('children',[]):walk(k,transforms[i])
for i in d['scenes'][0]['nodes']:walk(i,np.eye(4))
for i,nod in enumerate(d['nodes']):
 name=nod.get('name','')
 if not (name.startswith(('Window_02_','Window_03_','Window_04_','Window_05_')) or name=='HERO_body'):continue
 for j,p in enumerate(d['meshes'][nod['mesh']]['primitives']):
  pos=arr(d,b,p['attributes']['POSITION']).astype(float); pos=pos@transforms[i][:3,:3].T+transforms[i][:3,3]; idx=arr(d,b,p['indices']).reshape(-1,3); v=pos[idx]
  # stage child coordinates already analyzer asset local; don't add root anchor.
  normal=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]); norm=np.linalg.norm(normal,axis=1); np.divide(normal,norm[:,None],out=normal,where=norm[:,None]!=0)
  xz=v[:,:,[0,2]]; vo=(xz-a)@n; vs=(xz-a)@t
  near=(np.min(vs,axis=1)>=-.06)&(np.max(vs,axis=1)<=L+.06)&(np.max(np.abs(vo),axis=1)<=.24)
  hits=np.flatnonzero(near & (normal[:,[0,2]]@n>.99))
  if len(hits):masks.append(dict(node=i,mesh=nod['mesh'],name=name,primitive=j,expectedTriangles=len(idx),candidatePlaneTriangles=hits.tolist(),uExtent=[float(vs[hits].min()),float(vs[hits].max())],deltaDepth=[float(vo[hits].min()),float(vo[hits].max())]))
sd,sb=load(esc); pts=np.vstack([arr(sd,sb,p['attributes']['POSITION']) for m in sd['meshes'] for p in m['primitives']]); ss=(pts[:,[0,2]]-a)@t; depth=(pts[:,[0,2]]-a)@n
legacy=[6.56,10.49,13.78,17.10]; proposed=[next(q for q in groups if q['ref']==f'W/F{i}/03')['approxCenterY_m']-next(q for q in groups if q['ref']==f'W/F{i}/03')['approxRawElevationHeight_m']/2 for i in range(1,5)]
locks={}
for f in [src,src.with_name('plain.ao.bin'),src.with_name('plain.ao.json'),ext/'hybrid/side-rear-geometry-overlay.glb',ext/'hybrid/project-side-rear-geometry-v4.glb',esc]: locks[str(f.relative_to(r))]=hashlib.sha256(f.read_bytes()).hexdigest()
pdfs=list((r/'DRAWINGS_LIBRARY').glob('**/*.pdf'))
for p in pdfs:
 if any(f in p.name for f in ['12982-E06-C','12982-65 Rev D','Window Schedule PD Rev D','12982-05-RevA - EXISTING Elevations','12982-2017-A']):
  locks[str(p.relative_to(r))]=hashlib.sha256(p.read_bytes()).hexdigest()
report=dict(decision='HOLD full replacement, hold merged prototype; candidatePlaneTriangles is a locator only, not active masks',modelEdge12=dict(origin=a.tolist(),streetEnd=c.tolist(),length=L),raster=dict(scalePixPerM=sc,canalStart=ws,streetEnd=we,dressedBreak=brk,drawnLength=(we-ws)/sc,endpointGap=L-(we-ws)/sc,industrialEndFromCanal=(brk-ws)/sc),groups=groups,stair=dict(projectedSMin=float(ss.min()),projectedSMax=float(ss.max()),depthMin=float(depth.min()),depthMax=float(depth.max()),existingSillBands=legacy,drawingApproxOpeningBottom=proposed,deltaVsExistingLandings=[round(a-b,5) for a,b in zip(proposed,legacy)],clearance='HOLD; prior SAT validated old 7-group model, model cannot establish as-built existence'),candidatePlaneLocators=masks,lockedHashes=locks)
(o/'REGISTER.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps({k:report[k] for k in ['modelEdge12','raster','stair']},indent=2));print([(m['name'],m['mesh'],m['primitive'],len(m['candidatePlaneTriangles'])) for m in masks])
