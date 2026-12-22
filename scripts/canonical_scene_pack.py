"""Deterministic exact-buffer dedup/prune of frozen canonical and native proof GLBs.
Keeps all material/texture/sampler/image object indices stable. No raster re-encode.
"""
import argparse,copy,json,gzip
from pathlib import Path
from canonical_scene_parity import asdoc,pack,req,sha,body,accinfo,resolvedmat,geometry_equal,BASE_UV,BASE_ATTR,ROOT
INPUTS={
 'canonical':'1460d91b5250769564cd5c6b1fb995a1b302e1644b2b04182b21554adb0f4b79',
 'native':'091f9aa070727ecb2652617fb1ad2b83105e50ed8190a13b86967e907e2e4421'
}
SNAPSHOT=ROOT/'docs/canonical-scene-parity-snapshot.json'
def stable(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)
def eq(a,b,msg):req(stable(a)==stable(b),msg)  # signed -0.0 preserved in descriptors
def repack(src,kind):
 req(sha(src)==INPUTS.get(kind),'wrong frozen canonical/native proof hash')
 old,obi=asdoc(src);d=copy.deepcopy(old);usedA=set()
 for mesh in d['meshes']:
  for p in mesh['primitives']:
   usedA.add(p['indices']);usedA.update(p['attributes'].values())
 keptA=sorted(usedA);am={a:i for i,a in enumerate(keptA)}
 usedV={old['accessors'][i]['bufferView'] for i in keptA}|{i['bufferView'] for i in old.get('images',[])}
 imageV={i['bufferView'] for i in old.get('images',[])}
 # Conservative guarantee: retain every declared image object, even unused texture
 # objects, to preserve texture/source/sampler indices and all material bindings.
 # Dedup only exact payload plus same non-offset bufferView descriptor.
 unique=[];vm={};bykey={};bin=bytearray();dupe=[];remapped=[]
 for i in sorted(usedV):
  v=copy.deepcopy(old['bufferViews'][i]);raw=body(old,obi,i);descriptor=copy.deepcopy(v);descriptor.pop('byteOffset',None)
  k=(stable(descriptor),sha(raw))
  found=bykey.get(k)
  if found is not None:
   orig,new=found;req(raw==body(old,obi,orig),'hash collision: unequal payload')
   vm[i]=new;dupe.append({'oldView':i,'firstOldView':orig,'bytes':len(raw),'role':'image' if i in imageV else 'accessor','sha256':sha(raw)});continue
  new=len(unique);bykey[k]=(i,new);vm[i]=new;v['byteOffset']=len(bin);bin.extend(raw);bin.extend(b'\0'*((-len(raw))%4));unique.append(v);remapped.append(i)
 d['bufferViews']=unique
 d['accessors']=[{**old['accessors'][i],'bufferView':vm[old['accessors'][i]['bufferView']]} for i in keptA]
 d['images']=[{**i,'bufferView':vm[i['bufferView']]} for i in old.get('images',[])]
 for m in d['meshes']:
  for p in m['primitives']:
   p['indices']=am[p['indices']];p['attributes']={k:am[x] for k,x in p['attributes'].items()}
 result=pack(d,bytes(bin));after,bi=asdoc(result)
 # Independently restore remapped IDs; all metadata and negative-zero extrema exact.
 for i in sorted(usedV):
  a=copy.deepcopy(old['bufferViews'][i]);c=copy.deepcopy(after['bufferViews'][vm[i]])
  a.pop('byteOffset',None);c.pop('byteOffset',None);eq(a,c,'retained buffer descriptor mismatch')
  req(body(old,obi,i)==body(after,bi,vm[i]),'retained payload changed')
 for oldidx,newidx in am.items():
  x=copy.deepcopy(after['accessors'][newidx]);x['bufferView']=old['accessors'][oldidx]['bufferView']
  eq(x,old['accessors'][oldidx],'accessor descriptor/signed-zero mismatch')
  eq(accinfo(old,obi,oldidx),accinfo(after,bi,newidx),'resolved accessor data mismatch')
 for i,im in enumerate(after['images']):
  x={**im,'bufferView':old['images'][i]['bufferView']};eq(x,old['images'][i],'image metadata mismatch')
  req(body(old,obi,old['images'][i]['bufferView'])==body(after,bi,im['bufferView']),'image bytes changed')
 for i in range(len(old['materials'])):eq(resolvedmat(old,obi,i),resolvedmat(after,bi,i),'material resolved mismatch')
 reverted=copy.deepcopy(after)
 for m in reverted['meshes']:
  for p in m['primitives']:
   p['indices']=keptA[p['indices']];p['attributes']={k:keptA[x] for k,x in p['attributes'].items()}
 for k in ['accessors','bufferViews','images','buffers']:reverted[k]=old[k]
 eq(reverted,old,'other scene metadata changed')
 report={'kind':kind,'inputSha256':sha(src),'sha256':sha(result),'inputBytes':len(src),'bytes':len(result),'savedBytes':len(src)-len(result),
         'inputAccessors':len(old['accessors']),'accessors':len(after['accessors']),'inputBufferViews':len(old['bufferViews']),'bufferViews':len(after['bufferViews']),
         'allImageObjectsPreserved':len(old['images']),'allTextureObjectsPreserved':len(old['textures']),'allSamplersPreserved':len(old['samplers']),'allMaterialSlotsPreserved':len(old['materials']),
         'unreferencedViewBytes':sum(v['byteLength'] for i,v in enumerate(old['bufferViews']) if i not in usedV),'dedupExactPayloadBytes':sum(x['bytes'] for x in dupe),'dedupImagePayloadBytes':sum(x['bytes'] for x in dupe if x['role']=='image'),'duplicateViews':dupe,
         'accessorsOldOrder':keptA,'bufferViewsOldToNew':vm,'allRetainedViewBytesExact':True,'allMaterialTextureSamplerIndicesStable':True,'imageMetadataAndPayloadExact':True,'signedZeroDescriptorExact':True}
 return result,report
def verify_pair(c,n,snapshot):
 cd,ci=asdoc(c);nd,ni=asdoc(n);attrs=dict(BASE_ATTR);attrs.pop((25,2));attrs[(55,0)]=['TEXCOORD_1']
 actual=geometry_equal(cd,ci,nd,ni,BASE_UV,attrs)
 eq(actual,snapshot['geometryParity'],'frozen 122-primitive snapshot drift')
 return actual
def run(c,n):
 snapshot=json.loads(SNAPSHOT.read_text())
 req(snapshot['canonicalSha256']==INPUTS['canonical'] and snapshot['nativeSha256']==INPUTS['native'],'wrong reference snapshot')
 cp,cr=repack(c,'canonical');np,nr=repack(n,'native');verify_pair(cp,np,snapshot)
 for r,a,b in [(cr,c,cp),(nr,n,np)]:
  # mtime=0 avoids changing gzip envelope; level6 illustrative, not native wire measure
  r['localGzip6InputBytes']=len(gzip.compress(a,compresslevel=6,mtime=0));r['localGzip6Bytes']=len(gzip.compress(b,compresslevel=6,mtime=0))
 return cp,np,{'referenceSnapshotSha256':sha(SNAPSHOT.read_bytes()),'geometrySnapshotExact':True,'canonical':cr,'native':nr,'nativeRuntimeQA':'HOLD actual native Google appearance/load; local gzip estimate only'}
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--proof-dir',type=Path,required=True);ap.add_argument('--output',type=Path,required=True);a=ap.parse_args();req(not a.output.exists(),'refusing overwrite')
 c=(a.proof_dir/'canonical-scene.glb').read_bytes();n=(a.proof_dir/'native-scene-proof.glb').read_bytes();cp,np,r=run(c,n)
 a.output.mkdir(parents=True);(a.output/'canonical-scene-packed.glb').write_bytes(cp);(a.output/'native-scene-packed.glb').write_bytes(np);(a.output/'canonical-pack-proof.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n',encoding='utf-8')
 for x in ['canonical','native']:print({k:v for k,v in r[x].items() if k not in ('duplicateViews','accessorsOldOrder','bufferViewsOldToNew')})
if __name__=='__main__':main()
