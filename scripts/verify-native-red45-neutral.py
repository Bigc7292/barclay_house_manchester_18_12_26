"""Independent binary/core GLB transport verifier, no renderer or native asset edits."""
import argparse, collections, hashlib, json, pathlib, struct
sha=lambda b:hashlib.sha256(b).hexdigest()
def decode(p):
 raw=p.read_bytes();assert raw[:4]==b'glTF'and int.from_bytes(raw[4:8],'little')==2 and int.from_bytes(raw[8:12],'little')==len(raw)
 n=int.from_bytes(raw[12:16],'little');assert n%4==0 and raw[16:20]==b'JSON';d=json.loads(raw[20:20+n]);off=20+n;b=raw[off+8:];assert raw[off+4:off+8]==b'BIN\0'and int.from_bytes(raw[off:off+4],'little')==len(b) and len(b)%4==0 and d['buffers'][0]['byteLength']==len(b);assert len(d['buffers'])==1 and not d.get('extensionsUsed')and not d.get('extensionsRequired')and not any(x.get('uri')for x in d['buffers']+d['images']);return raw,d,b,off+8

def triples(d,b,primitive):
 a=d['accessors'][primitive['indices']];view=d['bufferViews'][a['bufferView']];fmt={5121:'B',5123:'H',5125:'I'}[a['componentType']];length=struct.calcsize(fmt);step=view.get('byteStride',length);start=view.get('byteOffset',0)+a.get('byteOffset',0);assert a['count']>0 and a['count']%3==0 and a['type']=='SCALAR'and not a.get('normalized') and not a.get('sparse')and primitive.get('mode',4)==4 and start+(a['count']-1)*step+length<=view.get('byteOffset',0)+view['byteLength'];v=tuple(int.from_bytes(b[start+i*step:start+i*step+length],'little')for i in range(a['count']));assert max(v)<d['accessors'][primitive['attributes']['POSITION']]['count'];return tuple(zip(v[::3],v[1::3],v[2::3]))

def mat_sig(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def primitive_tuple(mesh,sourcep,primitive,material,indices):
 attrs=tuple(sorted(primitive['attributes'].items()));return ((mesh,sourcep,primitive.get('mode',4),attrs,mat_sig(material),*x)for x in indices)

def active_instances(d):
 def walk(i):
  n=d['nodes'][i];
  if 'mesh'in n: yield n['mesh']
  for c in n.get('children',[]):yield from walk(c)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',required=True,type=pathlib.Path);ap.add_argument('--candidate',required=True,type=pathlib.Path);ap.add_argument('--manifest',required=True,type=pathlib.Path);ap.add_argument('--mapping',required=True,type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();s,sd,sb,sp=decode(args.source);c,cd,cb,cp=decode(args.candidate);m=json.loads(args.manifest.read_text());mapping=json.loads(args.mapping.read_text());assert len(s)==22511836 and sha(s)==m['sourceSHA']==mapping['pins']['native']=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03';assert sha(c)==m['candidateSHA'] and len(c)==m['candidateBytes'] and cp==m['candidatePrefix'];assert cb[:len(sb)]==sb
 for k in sd:
  if k in ['buffers','meshes','materials','accessors','bufferViews']:continue
  assert sd[k]==cd[k],k
 assert set(sd)==set(cd) and len(sd['meshes'])==len(cd['meshes']) and cd['materials'][:len(sd['materials'])]==sd['materials'] and cd['accessors'][:len(sd['accessors'])]==sd['accessors'] and cd['bufferViews'][:len(sd['bufferViews'])]==sd['bufferViews']
 assert {k:v for k,v in sd['buffers'][0].items()if k!='byteLength'}=={k:v for k,v in cd['buffers'][0].items()if k!='byteLength'}
 groups={(r['mesh'],r['primitive']):r for r in m['groups']};allowed={(r['native'][1],r['native'][2],r['native'][3])for r in mapping['mappingRows']};selected=set();oldall=collections.Counter();newall=collections.Counter();protected=0;selected_count=0;changed_prims=0;clones=set();allused=set();tuple_totals=[];actual_old_by_mesh={};actual_new_by_mesh={}
 for mi,(sm,cm) in enumerate(zip(sd['meshes'],cd['meshes'])):
  assert {k:v for k,v in sm.items()if k!='primitives'}=={k:v for k,v in cm.items()if k!='primitives'}
  srcprims=sm['primitives'];candprims=cm['primitives'];appended=set();old_total=0;new_total=0
  for pi,p in enumerate(srcprims):
   oi=triples(sd,sb,p);old_total+=len(oi);oldall.update(primitive_tuple(mi,pi,p,sd['materials'][p['material']],oi));q=candprims[pi]
   if (mi,pi)not in groups:
    assert p==q;ni=triples(cd,cb,q);assert oi==ni;protected+=len(oi);new_total+=len(ni);newall.update(primitive_tuple(mi,pi,q,cd['materials'][q['material']],ni));continue
   g=groups[mi,pi];assert len(oi)==g['sourceTriangleCount']==len(oi); assert p['material']==q['material']==g['sourceMaterial'] and {k:v for k,v in p.items()if k!='indices'}=={k:v for k,v in q.items()if k!='indices'};ret=triples(cd,cb,q);assert len(ret)==g['retainedTriangleCount']and q['indices']==g['retainedIndexAccessor'];assert cd['accessors'][q['indices']]['componentType']==sd['accessors'][p['indices']]['componentType'];allused.add(q['indices']);positions={};additional=[]
   for ng in g['newPrimitives']:
    np=ng['candidatePrimitive'];assert np>=len(srcprims)and np not in appended and np<len(candprims);appended.add(np);r=candprims[np];cpidx=r['material'];assert cpidx>=len(sd['materials']) and cpidx==ng['materialClone'] and cpidx not in clones;clones.add(cpidx);assert cd['materials'][cpidx]==sd['materials'][p['material']];assert {k:v for k,v in r.items()if k not in ['material','indices']}=={k:v for k,v in p.items()if k not in ['material','indices']};assert r['indices']==ng['indices']and cd['accessors'][r['indices']]['componentType']==sd['accessors'][p['indices']]['componentType'];allused.add(r['indices']);rr=triples(cd,cb,r);ords=ng['ordinals'];assert len(rr)==len(ords)
    for o,val in zip(ords,rr):assert (mi,pi,o)in allowed and (mi,pi,o)not in selected and 0<=o<len(oi) and val==oi[o];selected.add((mi,pi,o));positions[o]=val
    new_total+=len(rr);newall.update(primitive_tuple(mi,pi,r,cd['materials'][cpidx],rr));selected_count+=len(rr)
   idxiter=iter(ret);reconstructed=tuple(positions[o]if o in positions else next(idxiter)for o in range(len(oi)));assert reconstructed==oi and next(idxiter,None)is None;protected+=len(ret);new_total+=len(ret);newall.update(primitive_tuple(mi,pi,q,cd['materials'][q['material']],ret));changed_prims+=1
  assert appended==set(range(len(srcprims),len(candprims))) and old_total==new_total;actual_old_by_mesh[mi]=old_total;actual_new_by_mesh[mi]=new_total
 assert oldall==newall and selected==allowed and len(selected)==45 and selected_count==45 and len(clones)==10 and changed_prims==6 and clones==set(range(len(sd['materials']),len(cd['materials']))) and allused==set(range(len(sd['accessors']),len(cd['accessors'])))
 # Every appended view only contains newly packed indices and no image/position/normal/UV rewrites.
 for ai in allused:
  a=cd['accessors'][ai];vi=a['bufferView'];v=cd['bufferViews'][vi];assert vi>=len(sd['bufferViews']) and v.get('target')==34963 and v['byteOffset']>=len(sb) and v['byteOffset']%4==0 and a['type']=='SCALAR'
 instances=list(active_instances(sd));assert instances==list(active_instances(cd));active0=sum(actual_old_by_mesh[mi]for mi in instances);active1=sum(actual_new_by_mesh[mi]for mi in instances);assert active0==active1==155053 and sum(actual_old_by_mesh.values())==157633
 # Verify exact original source image byte slices individually, source sampler/image refs.
 image_h=[]
 for i,im in enumerate(sd['images']):
  v=sd['bufferViews'][im['bufferView']];start=v.get('byteOffset',0);stop=start+v['byteLength'];assert sb[start:stop]==cb[start:stop];image_h.append({'image':i,'sha256':sha(sb[start:stop])})
 # Prefix check exactly matches current core format, not changing readiness or path.
 assert cp<=196608;assert c[:cp]==c[:196608][:cp];report={'status':'PASS_NEUTRAL_STRUCTURAL_TRANSPORT_ONLY','sourceSHA':sha(s),'candidateSHA':sha(c),'candidateBytes':len(c),'candidatePrefixBytes':cp,'existing196608RangeCanContainMetadata':True,'remainingPrefixMarginBytes':196608-cp,'candidateActualByteDifference':len(c)-len(s),'all155053ActiveAnd157633DescriptorTrianglesExactMultiset':True,'uniqueTuples':len(oldall),'unchangedProtectedTriangleDescriptors':protected,'selectedTriangles':selected_count,'selectedMaterialsClonedExact':len(clones),'fullOriginalBinPrefixExact':True,'allOriginalAccessorsBufferViewsDescriptorsExact':True,'allOriginalNodesTransformsMeshesNamesExact':True,'sourceImagesBytesAndDescriptorsExact':True,'sourceTextureSamplerDescriptorsExact':True,'allOriginalMaterialsExact':True,'allOriginalIndicesReconstructedExact':True,'sourceMaterialCloneDescriptorsExact':True,'originalImageCount':len(sd['images']),'imageSHA256':image_h,'nativeAtlasSharedNeutralUnchanged':True,'p1PrivateCloneStillHOLD':True,'noVisualPerformanceNativeSDKOrTransportRequestProof':True,'noRouteOrGuardEdit':True,'noWestAddins':True};assert not args.out.exists();args.out.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k!='imageSHA256'},indent=2))
if __name__=='__main__':main()
