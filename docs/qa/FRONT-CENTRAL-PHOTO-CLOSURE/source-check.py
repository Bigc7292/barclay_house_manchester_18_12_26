import struct,json,pathlib,numpy as np
p=pathlib.Path(r'C:\Users\Alfa\bh-geo-v3\public\stage\plain.glb')
b=p.read_bytes(); jl=struct.unpack_from('<I',b,12)[0]; d=json.loads(b[20:20+jl]); binary=b[28+jl:]
def arr(a):
    s=d['accessors'][a]; v=d['bufferViews'][s['bufferView']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[s['type']]; dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[s['componentType']]
    return np.ndarray((s['count'],n),np.dtype(dt),binary,offset=v.get('byteOffset',0)+s.get('byteOffset',0),strides=(v.get('byteStride',n*np.dtype(dt).itemsize),np.dtype(dt).itemsize))
def transform(n,p):
    q=np.array(n.get('rotation',[0,0,0,1])); x,y,z,w=q
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    return p@R.T+np.array(n.get('translation',[0,0,0]))
ref=d['nodes'][13]; origin=transform(ref,np.zeros((1,3)))[0]; axes=transform(ref,np.eye(3))-origin
prim=d['meshes'][14]['primitives'][0]; p=transform(d['nodes'][14],arr(prim['attributes']['POSITION'])); p=(p-origin)@axes.T
i=arr(prim['indices']).reshape(-1,3)
t=p[i]; mn=t.min(axis=1);mx=t.max(axis=1);cen=t.mean(axis=1)

# Five contiguous center groups from exact mesh 14/p0, eight triangles per slab
ranges=[(64,71),(76,83),(88,95),(100,107),(112,119)]
groups=[]
for lo,hi in ranges:
    tris=t[lo:hi+1]; bounds=np.stack([tris.min((0,1)),tris.max((0,1))])
    assert np.allclose(bounds[:,1],[10.438,12.428],atol=1e-4)
    assert np.allclose(bounds[:,2],[.12,.14],atol=1e-4)
    groups.append(dict(mesh=14,primitive=0,ordinals=[lo,hi],bounds=bounds.tolist()))
target=[16.2459,17.6349,18.2489,19.3999,20.0139,21.4029]
overlap=[groups[0]['bounds'][1][0]-target[0],target[-1]-groups[-1]['bounds'][0][0]]
assert min(overlap)>.06
crossP=d['meshes'][40]['primitives'][0]
cross=transform(d['nodes'][46],arr(crossP['attributes']['POSITION'])); cross=(cross-origin)@axes.T
crossbox=np.stack([cross.min(axis=0),cross.max(axis=0)])
report=dict(source="stage/plain.glb",sourceSha256=__import__('hashlib').sha256(b).hexdigest(),localBasisNode=13,groups=groups,targetIntervals=[target[0:2],target[2:4],target[4:6]],disallowedOverlapWithUnchangedNeighborsM=overlap,crossheadMesh=40,crossheadPrimitive=0,crossheadBounds=crossbox.tolist(),nominalHeadIfExistingSill=10.438+2.04,headConflictM=10.438+2.04-crossbox[0,1])
print(json.dumps(report,indent=2)); pathlib.Path(__file__).with_name('source-overlap.json').write_text(json.dumps(report,indent=2))

# Exact 13 planar generic slabs and 11 target rough intervals; graph shows dependency,
# not cut masks or 3D collision.
allOld=[]
for lo in range(16,161,12):
    tris=t[lo:lo+8]; bounds=np.stack([tris.min((0,1)),tris.max((0,1))])
    allOld.append(dict(ordinals=[lo,lo+7],x=[float(bounds[0,0]),float(bounds[1,0])]))
allNew=[]
for k in range(-5,6):
    center=18.8244+1.884*k; width=1.151 if k==0 else 1.389
    left,right=center-width/2,center+width/2
    hits=[]
    for j,o in enumerate(allOld):
        overlap=min(right,o['x'][1])-max(left,o['x'][0])
        if overlap>0:hits.append(dict(oldIndex=j,oldOrdinals=o['ordinals'],projectedOverlapM=overlap))
    allNew.append(dict(id=f"W/F2/{k+16:02d}",x=[left,right],overlaps=hits))
report['wholeRunOld']=allOld; report['wholeRunTarget']=allNew
pathlib.Path(__file__).with_name('source-overlap.json').write_text(json.dumps(report,indent=2))
