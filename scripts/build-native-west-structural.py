"""Separate native WEST structural copy: mapped active indices plus exact five embedded add-ins. No red/gain."""
import argparse,collections,copy,hashlib,json,pathlib,struct
PIN='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03';sha=lambda b:hashlib.sha256(b).hexdigest()
def parse(p,expect):
 raw=p.read_bytes();assert sha(raw)==expect;magic,ver,total,n,tag=struct.unpack_from('<4sIII4s',raw);assert (magic,ver,total,tag)==(b'glTF',2,len(raw),b'JSON');d=json.loads(raw[20:20+n]);bl,bt=struct.unpack_from('<I4s',raw,20+n);assert (bt,bl+n+28)==(b'BIN\0',len(raw));b=raw[n+28:];assert len(d['buffers'])==1 and d['buffers'][0]['byteLength']==len(b) and not d.get('extensionsUsed')and not d.get('extensionsRequired')and not any(x.get('uri')for x in d['buffers']+d.get('images',[]));assert set(d)<=set(['asset','scene','scenes','nodes','materials','meshes','textures','images','accessors','bufferViews','samplers','buffers']);return raw,d,b,n+28

def indices(d,b,p):
 a=d['accessors'][p['indices']];v=d['bufferViews'][a['bufferView']];t={5121:'B',5123:'H',5125:'I'}[a['componentType']];z=struct.calcsize('<'+t);o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',z);assert a['type']=='SCALAR'and a['count']%3==0 and not a.get('normalized')and not a.get('sparse')and p.get('mode',4)==4;q=[struct.unpack_from('<'+t,b,o+i*st)[0]for i in range(a['count'])];return [tuple(q[i:i+3])for i in range(0,len(q),3)],a['componentType']

def appendindex(d,b,rows,ctype):
 flat=[x for t in rows for x in t];assert flat;fmt={5121:'B',5123:'H',5125:'I'}[ctype];raw=struct.pack('<'+fmt*len(flat),*flat);b.extend(b'\0'*(-len(b)%4));o=len(b);b.extend(raw);vi=len(d['bufferViews']);d['bufferViews'].append({'buffer':0,'byteOffset':o,'byteLength':len(raw),'target':34963});ai=len(d['accessors']);d['accessors'].append({'bufferView':vi,'componentType':ctype,'count':len(flat),'type':'SCALAR','min':[min(flat)],'max':[max(flat)]});return ai

def merge(d,b,s,sb):
 arrays=['bufferViews','accessors','images','samplers','textures','materials','meshes','nodes'];off={k:len(d[k])for k in arrays};b.extend(b'\0'*(-len(b)%4));bo=len(b);b.extend(sb);assert bo%4==0
 for x in s.get('bufferViews',[]):
  q=copy.deepcopy(x);assert q['buffer']==0 and not q.get('extensions');q['byteOffset']=q.get('byteOffset',0)+bo;d['bufferViews'].append(q)
 for x in s.get('accessors',[]):
  q=copy.deepcopy(x);assert not q.get('sparse')and not q.get('extensions')and 'bufferView'in q;q['bufferView']+=off['bufferViews'];d['accessors'].append(q)
 for x in s.get('images',[]):
  q=copy.deepcopy(x);assert 'bufferView'in q and not q.get('uri')and not q.get('extensions');q['bufferView']+=off['bufferViews'];d['images'].append(q)
 for x in s.get('samplers',[]):d['samplers'].append(copy.deepcopy(x))
 for x in s.get('textures',[]):
  q=copy.deepcopy(x);assert 'source'in q and not q.get('extensions');q['source']+=off['images'];
  if 'sampler'in q:q['sampler']+=off['samplers']
  d['textures'].append(q)
 for x in s.get('materials',[]):
  q=copy.deepcopy(x);assert not q.get('extensions');p=q.get('pbrMetallicRoughness',{});
  for key in ['baseColorTexture','metallicRoughnessTexture']:
   if key in p:assert not p[key].get('extensions');p[key]['index']+=off['textures']
  for key in ['normalTexture','occlusionTexture','emissiveTexture']:
   if key in q:assert not q[key].get('extensions');q[key]['index']+=off['textures']
  d['materials'].append(q)
 for x in s.get('meshes',[]):
  q=copy.deepcopy(x);assert not q.get('weights')and not q.get('extensions');
  for p in q['primitives']:
   assert 'indices'in p and 'material'in p and not p.get('targets')and not p.get('extensions')and p.get('mode',4)==4;p['attributes']={k:v+off['accessors']for k,v in p['attributes'].items()};p['indices']+=off['accessors'];p['material']+=off['materials']
  d['meshes'].append(q)
 for x in s.get('nodes',[]):
  q=copy.deepcopy(x);assert not any(k in q for k in ['skin','camera','weights','extensions']);
  if 'mesh'in q:q['mesh']+=off['meshes']
  if 'children'in q:q['children']=[i+off['nodes']for i in q['children']]
  d['nodes'].append(q)
 roots=[i+off['nodes']for i in s['scenes'][s.get('scene',0)]['nodes']];d['scenes'][d.get('scene',0)]['nodes'].extend(roots);return {'offsets':off,'binStart':bo,'binBytes':len(sb),'binSHA':sha(sb),'rootNodes':roots,'addedCounts':{k:len(s.get(k,[]))for k in arrays}}

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--native',required=True,type=pathlib.Path);ap.add_argument('--inventory',required=True,type=pathlib.Path);ap.add_argument('--standalone',required=True,type=pathlib.Path);ap.add_argument('--outdir',required=True,type=pathlib.Path);a=ap.parse_args();raw,s,sb,prefix=parse(a.native,PIN);assert len(raw)==22511836;d=copy.deepcopy(s);b=bytearray(sb);j=json.loads(a.inventory.read_text());assert j['nativeSHA']==PIN and len(j['mappingRows'])==1236 and not j['overlapWithRed45']and not j['duplicateNativeTargets'];owners=collections.defaultdict(list)
 for r in j['mappingRows']:
  assert r['worldError']==0 and r['windingExact'];owners[r['nativeMesh'],r['nativePrimitive']].append(r['nativeOrdinal'])
 assert len(owners)==17 and sum(len(set(v))for v in owners.values())==1236;maskrows=[];removedroots=[]
 for (mi,pi),ords in owners.items():
  q=s['meshes'][mi]['primitives'][pi];ii,ct=indices(s,sb,q);assert len(set(ords))==len(ords)and all(0<=o<len(ii)for o in ords);mask=set(ords);keep=[o for o in range(len(ii))if o not in mask];row={'mesh':mi,'primitive':pi,'sourceCount':len(ii),'removedOrdinals':sorted(ords),'retainedCount':len(keep),'sourceMaterial':q['material']}
  if not keep:
   # Entire existing return trim primitive is targeted. Remove active root only, retaining all original node/mesh/attrs and bytes as dormant backup.
   assert (mi,pi)==(51,0)and len(s['meshes'][mi]['primitives'])==1 and len(ii)==240;nodes=[i for i,x in enumerate(s['nodes'])if x.get('mesh')==mi];assert nodes==[57]and nodes[0]in s['scenes'][s.get('scene',0)]['nodes'];d['scenes'][d.get('scene',0)]['nodes'].remove(nodes[0]);removedroots+=nodes;row['dormantOriginalRoot']=nodes[0]
  else:
   new=copy.deepcopy(q);new['indices']=appendindex(d,b,[ii[o]for o in keep],ct);d['meshes'][mi]['primitives'][pi]=new;row['newIndexAccessor']=new['indices']
  maskrows.append(row)
 assert removedroots==[57];assets=[];assert len(j['westAssets'])==5
 for asset in j['westAssets']:
  path=a.standalone/'public'/asset['url'][1:];rr,doc,bin,pr=parse(path,asset['sha256']);assert len(rr)==asset['bytes'];row=merge(d,b,doc,bin);row.update(url=asset['url'],sourceSHA=asset['sha256'],sourceBytes=asset['bytes'],sourceTriangles=asset['triangles']);assets.append(row)
 b.extend(b'\0'*(-len(b)%4));d['buffers'][0]['byteLength']=len(b);js=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4);out=struct.pack('<4sII',b'glTF',2,28+len(js)+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b;h=sha(out);dst=a.outdir/f'native-scene-v3-west-first-bay-structural-r1-{h[:12]}.glb';note=a.outdir/'native-west-structural-manifest.json';assert a.outdir.is_dir() and not dst.exists()and not note.exists()and dst.resolve()!=a.native.resolve();dst.write_bytes(out);assert sha(a.native.read_bytes())==PIN
 report={'status':'NATIVE_WEST_SEPARATE_STRUCTURAL_ONLY_NO_NATIVE_APPEARANCE','sourceSHA':PIN,'sourceBytes':len(raw),'sourcePrefix':prefix,'candidateFilename':dst.name,'candidateSHA':h,'candidateBytes':len(out),'candidatePrefix':28+len(js),'old196608RangeMargin':196608-28-len(js),'nextBounded64KiBRange':((28+len(js)+65535)//65536)*65536,'sourceBinBytes':len(sb),'sourceBinSHA':sha(sb),'sourceBinPrefixExact':True,'sourceActiveRoot57MovedDormantOnly':True,'removedActiveTargetTriangles':1236,'addedExactStandaloneReviewTriangles':sum(x['sourceTriangles']for x in assets),'maskGroups':maskrows,'assets':assets,'originalMaterialTextureSamplerImageDescriptorsUnchanged':True,'noRedMergeNoColorGainNoRoute':True};note.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k not in ['maskGroups','assets']},indent=2))
if __name__=='__main__':main()
