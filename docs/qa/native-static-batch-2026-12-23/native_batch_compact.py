"""Lossless native V3 static batching proof; never changes source GLB.
Usage python native_batch.py <exact-v3.glb> <new-out.glb> <new-proof.json>.
Only opaque indexed triangles with exactly identical ancestor transform chains,
material and complete vertex accessor format may share a representative node.
"""
import collections, copy, hashlib, json, pathlib, struct, sys
import numpy as np
PIN='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
DT={5120:np.dtype('i1'),5121:np.dtype('u1'),5122:np.dtype('<i2'),5123:np.dtype('<u2'),5125:np.dtype('<u4'),5126:np.dtype('<f4')}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
sha=lambda x:hashlib.sha256(x).hexdigest()
def load(p):
 b=p.read_bytes(); magic,ver,total=struct.unpack_from('<III',b,0); assert magic==0x46546c67 and ver==2 and total==len(b)
 jl,jt=struct.unpack_from('<II',b,12); assert jt==0x4e4f534a and jl%4==0
 j=json.loads(b[20:20+jl]); bl,bt=struct.unpack_from('<II',b,20+jl); assert bt==0x004e4942 and bl+28+jl==len(b)
 return b,j,b[28+jl:],jl
def parentmap(j):
 parents={}
 for i,n in enumerate(j['nodes']):
  for c in n.get('children',[]):
   assert c not in parents;parents[c]=i
 return parents
def transforms(j):
 pa=parentmap(j);memo={}
 def sig(i):
  if i not in memo:
   n=j['nodes'][i]; t=tuple((k,tuple(n[k])) for k in ('matrix','translation','rotation','scale') if k in n)
   assert all(all(np.isfinite(x) for x in a) for _,a in t)
   memo[i]=(sig(pa[i]) if i in pa else ()) + ((t,) if t else ())
  return memo[i]
 return [sig(i) for i in range(len(j['nodes']))]
def validate_shape(j):
 assert len(j['buffers'])==1 and 'uri' not in j['buffers'][0]
 assert not any(j.get(k) for k in ('extensionsUsed','extensionsRequired','animations','skins'))
 assert len(j['scenes'])==1 and j.get('scene',0)==0
 for a in j['accessors']:
  assert a['componentType'] in DT and a['type'] in NC and not a.get('sparse')
  v=j['bufferViews'][a['bufferView']]; assert v['buffer']==0 and 'byteStride' not in v
  assert a.get('byteOffset',0)+a['count']*DT[a['componentType']].itemsize*NC[a['type']]<=v['byteLength']
 for m in j['meshes']:
  assert set(m)<=set(['name','primitives'])
  for p in m['primitives']:
   assert p.get('mode',4)==4 and 'indices' in p and 'POSITION' in p['attributes'] and 'NORMAL' in p['attributes']
   assert set(p)<=set(['attributes','indices','material','mode'])
   assert j['materials'][p['material']].get('alphaMode','OPAQUE')=='OPAQUE'
 assert all('bufferView'in x and 'uri' not in x for x in j['images'])
def ar(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n=a['count']*NC[a['type']]
 return np.frombuffer(b,dtype=DT[a['componentType']],count=n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],NC[a['type']])
def groups(j):
 tr=transforms(j);out=collections.OrderedDict()
 assert len({n['mesh'] for n in j['nodes'] if 'mesh'in n})==sum('mesh'in n for n in j['nodes'])
 for ni,n in enumerate(j['nodes']):
  if 'mesh' not in n:continue
  for pi,p in enumerate(j['meshes'][n['mesh']]['primitives']):
   attrs=tuple((k,j['accessors'][p['attributes'][k]]['type'],j['accessors'][p['attributes'][k]]['componentType'],bool(j['accessors'][p['attributes'][k]].get('normalized',False))) for k in sorted(p['attributes']))
   key=(tr[ni],p['material'],p.get('mode',4),attrs)
   out.setdefault(key,[]).append((ni,pi,p))
 return out
def image_bytes(j,b,i):
 v=j['bufferViews'][j['images'][i]['bufferView']];return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def build(j,b):
 out=copy.deepcopy(j);out['meshes']=[];out['accessors']=[];out['bufferViews']=[];buf=bytearray();source_groups=groups(j); reps={};mapping=[];same_bytes={}
 for n in out['nodes']: n.pop('mesh',None)
 def write(data,target=None):
  key=(sha(data),len(data),target)
  if key in same_bytes:
   bi=same_bytes[key];v=out['bufferViews'][bi];assert bytes(buf[v['byteOffset']:v['byteOffset']+v['byteLength']])==data;return bi
  while len(buf)%4:buf.append(0)
  bv={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)}
  if target is not None:bv['target']=target
  out['bufferViews'].append(bv);buf.extend(data);bi=len(out['bufferViews'])-1;same_bytes[key]=bi;return bi
 def accessor(a,arr,target,calc_bounds=False):
  n={k:copy.deepcopy(v) for k,v in a.items() if k not in ('bufferView','byteOffset','count','min','max')}
  n.update(bufferView=write(arr.tobytes(),target),count=arr.shape[0])
  if calc_bounds:n['min']=arr.min(axis=0).tolist();n['max']=arr.max(axis=0).tolist()
  out['accessors'].append(n);return len(out['accessors'])-1
 for key,items in source_groups.items():
  rep=items[0][0];attrs={}
  for sem,_,_,_ in key[-1]:
   arrays=[ar(j,b,p['attributes'][sem]) for _,_,p in items]
   arr=np.concatenate(arrays,axis=0)
   first=j['accessors'][items[0][2]['attributes'][sem]]
   attrs[sem]=accessor(first,arr,34962,calc_bounds=sem=='POSITION' or all('min' in j['accessors'][p['attributes'][sem]] for _,_,p in items))
  offsets=[];ind=[];off=0
  for ni,pi,p in items:
   idx=ar(j,b,p['indices']).reshape(-1).astype(np.uint64);n=j['accessors'][p['attributes']['POSITION']]['count']
   assert idx.size%3==0 and idx.max()<n
   assert all(j['accessors'][i]['count']==n for i in p['attributes'].values())
   offsets.append(off);ind.append(idx+off);off+=n
  ix=np.concatenate(ind);assert ix.max()<=0xffffffff
  comp=5125 if ix.max()>65535 or any(j['accessors'][p['indices']]['componentType']==5125 for _,_,p in items) else 5123
  ia=accessor({'type':'SCALAR','componentType':comp},ix.astype(DT[comp]).reshape(-1,1),34963,True)
  prim={'attributes':attrs,'indices':ia,'material':key[1],'mode':key[2]}
  if rep not in reps:
   reps[rep]=len(out['meshes']);out['meshes'].append({'name':'Batch_'+j['nodes'][rep].get('name',str(rep)),'primitives':[]});out['nodes'][rep]['mesh']=reps[rep]
  m=out['meshes'][reps[rep]];pi=len(m['primitives']);m['primitives'].append(prim)
  mapping.append({'representativeNode':rep,'outputMesh':reps[rep],'outputPrimitive':pi,'material':key[1],'source':[{'node':ni,'primitive':pi0,'name':j['nodes'][ni].get('name'),'offset':offsets[k]}for k,(ni,pi0,_) in enumerate(items)]})
 for i,im in enumerate(out['images']):im['bufferView']=write(image_bytes(j,b,i))
 while len(buf)%4:buf.append(0)
 out['buffers']=[{'byteLength':len(buf)}]
 js=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode('utf-8');js+=b' '*((-len(js))%4)
 total=28+len(js)+len(buf);glb=struct.pack('<III',0x46546c67,2,total)+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf
 return glb,mapping
def tri_counter(j,b,key,items):
 # Independent triangle proof using the full oriented, raw attribute record per indexed vertex.
 # No welding, coordinate transforms, re-encoding or quantization used.
 c=collections.Counter();degenerate=0;uvzero=0;total=0
 for _,_,p in items:
  idx=ar(j,b,p['indices']).reshape(-1,3); n=j['accessors'][p['attributes']['POSITION']]['count'];assert np.max(idx)<n
  pos=ar(j,b,p['attributes']['POSITION']).astype(np.float64)[idx]
  cross=np.cross(pos[:,1]-pos[:,0],pos[:,2]-pos[:,0]);degenerate+=int(np.sum(np.einsum('ij,ij->i',cross,cross)==0))
  if 'TEXCOORD_0'in p['attributes']:
   uv=ar(j,b,p['attributes']['TEXCOORD_0']).astype(np.float64)[idx];a=uv[:,1]-uv[:,0];z=uv[:,2]-uv[:,0];uvzero+=int(np.sum((a[:,0]*z[:,1]-a[:,1]*z[:,0])==0))
  arrays=[ar(j,b,p['attributes'][sem]) for sem,_,_,_ in key[-1]]
  # Gather complete raw vertex tuples and build per-triangle byte records in source winding order.
  r=np.concatenate([a.view(np.uint8).reshape(n,-1) for a in arrays],axis=1)
  tl=np.ascontiguousarray(r[idx].reshape(len(idx),-1));c.update(hashlib.sha256(t.tobytes()).digest() for t in tl);total+=len(idx)
 return c,degenerate,uvzero,total
def validate(j,b,k,d,mapping):
 validate_shape(k)
 assert j['materials']==k['materials'] and j['textures']==k['textures'] and j['samplers']==k['samplers']
 assert all({x:y for x,y in a.items() if x!='bufferView'}=={x:y for x,y in z.items() if x!='bufferView'} for a,z in zip(j['images'],k['images']))
 assert len(j['images'])==len(k['images']) and all(image_bytes(j,b,i)==image_bytes(k,d,i) for i in range(len(j['images'])))
 assert j['scenes']==k['scenes'] and len(j['nodes'])==len(k['nodes'])
 assert all({a:b for a,b in x.items() if a!='mesh'}=={a:b for a,b in y.items() if a!='mesh'} for x,y in zip(j['nodes'],k['nodes']))
 src=groups(j);dst=groups(k);assert src.keys()==dst.keys()
 total=0;deg0=deg1=uv0=uv1=0;attr_count=0;ti=[];attrs_hash=hashlib.sha256()
 for key,items in src.items():
  si,sdeg,suv,sn=tri_counter(j,b,key,items);di,ddeg,duv,dn=tri_counter(k,d,key,dst[key])
  assert si==di and sn==dn and sdeg==ddeg and suv==duv
  total+=sn;deg0+=sdeg;deg1+=ddeg;uv0+=suv;uv1+=duv
  # Independent per-attribute raw ordered concatenation proves unused vertices, not only indices.
  for sem,_,_,_ in key[-1]:
   sa=b''.join(ar(j,b,p['attributes'][sem]).tobytes() for _,_,p in items)
   da=b''.join(ar(k,d,p['attributes'][sem]).tobytes() for _,_,p in dst[key])
   assert sa==da;attr_count+=1;attrs_hash.update(hashlib.sha256(sa).digest())
  cnt=hashlib.sha256()
  for q,n in sorted(si.items()):cnt.update(q);cnt.update(struct.pack('<Q',n))
  ti.append({'material':key[1],'sourcePrimitives':len(items),'outputPrimitives':len(dst[key]),'triangles':sn,'triangleMultisetSha256':cnt.hexdigest()})
 # The target must not introduce any geom degeneracy. Exact source zeros expected.
 assert deg0==0 and deg1==0
 return {'triangles':total,'geometricDegenerateSource':deg0,'geometricDegenerateOutput':deg1,'uv0ZeroAreaSource':uv0,'uv0ZeroAreaOutput':uv1,'rawGroupAttributeChecks':attr_count,'rawAttributesSha256':attrs_hash.hexdigest(),'imageSha256':[sha(image_bytes(j,b,i)) for i in range(len(j['images']))],'groups':ti}
def stats(j,b,jlen,size):
 return {'bytes':size,'jsonBytes':jlen,'bufferBytes':len(b),'nodes':len(j['nodes']),'meshNodes':sum('mesh'in n for n in j['nodes']),'meshes':len(j['meshes']),'primitives':sum(len(m['primitives']) for m in j['meshes']),'materials':len(j['materials']),'images':len(j['images']),'logicalImageBytes':sum(len(image_bytes(j,b,i)) for i in range(len(j['images']))),'physicalImageBytes':sum(j['bufferViews'][v]['byteLength'] for v in {im['bufferView'] for im in j['images']}), 'uniqueImageViews':len({im['bufferView'] for im in j['images']}),'bufferViews':len(j['bufferViews']),'accessors':len(j['accessors'])}
def main():
 src,out,report=map(pathlib.Path,sys.argv[1:]);assert src.resolve()!=out.resolve() and not out.exists() and not report.exists()
 raw,j,b,jl=load(src);assert sha(raw)==PIN;validate_shape(j)
 glb,mapping=build(j,b);out.write_bytes(glb)
 r,k,d,kl=load(out);assert glb==r;proof=validate(j,b,k,d,mapping)
 assert kl+28<=196608
 # deterministic reproduction from same source
 duplicate,_=build(j,b);assert duplicate==glb
 data={'sourceSha256':sha(raw),'outputSha256':sha(glb),'source':stats(j,b,jl,len(raw)),'output':stats(k,d,kl,len(glb)),'proof':proof,'mapping':mapping,'deterministicBytes':True,'imageBytesPreserved':True,'materialsSamplersTexturesDeepEqual':True,'nodeHierarchyAndNonMeshMetadataExact':True,'caveat':'Merged geometry shares representative node. Original node names/extras retained as metadata-only if mesh removed; source per-mesh semantics not preserved, mapping supplied. Native only, not a runtime-ready or renderer performance claim.'}
 report.write_text(json.dumps(data,indent=2),encoding='utf-8')
 print(json.dumps({k:data[k] for k in ['source','output','sourceSha256','outputSha256','deterministicBytes']},indent=2));print('proof', {k:v for k,v in proof.items()if k not in ['groups','imageSha256']})
if __name__=='__main__':main()



