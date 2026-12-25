import numpy as np,hashlib,json,pathlib,sys
p=pathlib.Path(__file__).parent;src=pathlib.Path(sys.argv[-1]);g=json.loads((src/'GothicBed_01_1k.gltf').read_text());raw=(src/'GothicBed_01.bin').read_bytes();assert hashlib.sha256(raw).hexdigest()=='2276e86480c49dfb63a4671a9637621f88727708cf83342156c157a1d89f747b'
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
v=acc(0).astype(float);t=acc(3).reshape(-1,3);groups=json.loads((p/'components.json').read_text());duvet=np.array(next(x['triangles'] for x in groups if x['id']==2));pillowMask=sorted(sum([q['triangles'] for q in groups if q['id'] in (13,14)],[]));keep=np.ones(len(t),bool);keep[pillowMask]=False;keep[duvet]=False;verts,remap=np.unique(t[duvet].ravel(),return_inverse=True);qv=v[verts];qt=remap.reshape(-1,3);uv=acc(2)[verts];runs=[]
for i in pillowMask:
 if runs and runs[-1][0]+runs[-1][1]==i:runs[-1][1]+=1
 else:runs.append([i,1])
print('pillow mask',len(pillowMask),'retained',len(t)-len(pillowMask),'runs',runs,'source duvet',len(duvet),len(qv))
(p/'pillow-mask.json').write_text(json.dumps({'runs':runs,'retainedTriangles':len(t)-len(pillowMask),'sourceDuvetTriangles':len(duvet),'sourceDuvetVertices':len(qv)},indent=2))
bounds=[v.min(0),v.max(0)];k=min(np.array([1.52,1.44,2.02])/(bounds[1]-bounds[0]));center=np.array([(bounds[0][0]+bounds[1][0])/2,bounds[0][1],(bounds[0][2]+bounds[1][2])/2])
for id in ['g12_bed1','g12_bed2','g11_bed']:
 s=k*np.array([.74,1,.95] if id=='g12_bed2' else [1.,1.,1.]);fit=lambda a:(np.array(a)-center)*s
 q={'id':id,'scale':s.tolist(),'rawCenter':center.tolist(),'sourceMask':sorted(duvet.tolist()+pillowMask),'positions':fit(qv).tolist(),'indices':qt.tolist(),'uv':uv.tolist(),'protectedRawPositions':v.tolist(),'protectedRawIndices':t[keep].tolist(),'report':{'originalDuvetRetainedExact':True,'sourceDuvetTriangles':len(duvet),'sourceDuvetVertices':len(qv)}}
 (p/f'{id}-quilt-solved.json').write_text(json.dumps(q))
