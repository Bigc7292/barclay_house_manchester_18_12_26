"""Neutral red45 GLB partition-only proof. No material gain, source route or original asset writes."""
import argparse, collections, copy, hashlib, json, pathlib, struct
PIN='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
PINLEN=22511836
TARGETS={(9,0):[(8,9),(974,975),(1022,1023),(167,168),(183,184)],(29,0):[(2,3)],(21,0):[(226,227)],(19,0):[(262,263)],(2,0):[(32,33)],(9,1):[(184,185,186,188,190,191,193,194,195,196,307,308,309,310,311,314,442,443,444,445,446,447,448,449,450,451,452)]}
sha=lambda b:hashlib.sha256(b).hexdigest()
def parse(raw):
 magic,version,total,n,tag=struct.unpack_from('<4sIII4s',raw,0);assert (magic,version,total,tag)==(b'glTF',2,len(raw),b'JSON')
 d=json.loads(raw[20:20+n]);length,tag=struct.unpack_from('<I4s',raw,20+n);assert tag==b'BIN\0'and length+28+n==len(raw);b=raw[28+n:];assert len(d['buffers'])==1 and d['buffers'][0]['byteLength']==len(b) and not d.get('extensionsUsed')and not d.get('extensionsRequired');assert not any(x.get('uri')for x in d['buffers']+d['images']);return d,b,28+n

def index(d,b,p):
 a=d['accessors'][p['indices']];v=d['bufferViews'][a['bufferView']];typ={5121:'B',5123:'H',5125:'I'}[a['componentType']];size=struct.calcsize('<'+typ);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size);assert a['type']=='SCALAR'and not a.get('sparse')and not a.get('normalized')and a['count']%3==0 and p.get('mode',4)==4
 assert off+(a['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength'];arr=[struct.unpack_from('<'+typ,b,off+i*stride)[0]for i in range(a['count'])];return [tuple(arr[i:i+3])for i in range(0,len(arr),3)],a['componentType']

def append_index(d,b,rows,component):
 assert rows and all(len(x)==3 for x in rows);flat=[v for x in rows for v in x];fmt={5121:'B',5123:'H',5125:'I'}[component];data=struct.pack('<'+fmt*len(flat),*flat);b.extend(b'\0'*(-len(b)%4));off=len(b);b.extend(data);vi=len(d['bufferViews']);d['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data),'target':34963});ai=len(d['accessors']);d['accessors'].append({'bufferView':vi,'componentType':component,'count':len(flat),'type':'SCALAR','min':[min(flat)],'max':[max(flat)]});return ai

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',type=pathlib.Path,required=True);ap.add_argument('--mapping',type=pathlib.Path,required=True);ap.add_argument('--outdir',type=pathlib.Path,required=True);a=ap.parse_args();raw=a.input.read_bytes();assert len(raw)==PINLEN and sha(raw)==PIN;src,sourcebin,srcprefix=parse(raw);d=copy.deepcopy(src);b=bytearray(sourcebin)
 mapping=json.loads(a.mapping.read_text());assert mapping['pins']['native']==PIN and mapping['all33NewAnd12PriorUniqueExact'];targetset={(m,p,o)for (m,p),groups in TARGETS.items()for g in groups for o in g};assert len(targetset)==45 and sum(len(g)for g in TARGETS.values())==10;assert set(tuple(r['native'][1:])for r in mapping['mappingRows'])==targetset and all(r['source'][1:]==r['native'][1:]and r['worldMaxError']==0 and r['vertexIdsExact']for r in mapping['mappingRows']);rows=[];appended={}
 for (m,p),groups in TARGETS.items():
  old=src['meshes'][m]['primitives'][p];idx,ct=index(src,sourcebin,old);selected=[o for g in groups for o in g];assert len(selected)==len(set(selected))and all(0<=o<len(idx)for o in selected);keep=[o for o in range(len(idx))if o not in set(selected)];retained=copy.deepcopy(old);retained['indices']=append_index(d,b,[idx[o]for o in keep],ct);d['meshes'][m]['primitives'][p]=retained;new=[]
  for group in groups:
   cp=copy.deepcopy(old);cp['indices']=append_index(d,b,[idx[o]for o in group],ct);mi=len(d['materials']);d['materials'].append(copy.deepcopy(src['materials'][old['material']]));cp['material']=mi
   pi=len(src['meshes'][m]['primitives'])+len(appended.get(m,[]));appended.setdefault(m,[]).append(cp);new.append({'candidatePrimitive':pi,'ordinals':list(group),'materialClone':mi,'indices':cp['indices']})
  rows.append({'mesh':m,'primitive':p,'sourceTriangleCount':len(idx),'retainedTriangleCount':len(keep),'retainedIndexAccessor':retained['indices'],'sourceMaterial':old['material'],'componentType':ct,'newPrimitives':new})
 for m,prims in appended.items():d['meshes'][m]['primitives'].extend(prims)
 b.extend(b'\0'*(-len(b)%4));d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4);out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b;newhash=sha(out);prefix=28+len(j);dst=a.outdir/f'native-scene-v3-red45-neutral-r1-{newhash[:12]}.glb';note=a.outdir/'native-red45-neutral-structural-manifest.json';assert a.outdir.is_dir()and not dst.exists()and not note.exists()and dst.resolve()!=a.input.resolve();dst.write_bytes(out);assert sha(a.input.read_bytes())==PIN
 report={'status':'NEUTRAL_TRANSPORT_ONLY_NOT_NATIVE_VISUAL_CORRECTION','sourceSHA':PIN,'sourceBytes':PINLEN,'sourcePrefix':srcprefix,'candidateFilename':dst.name,'candidateSHA':newhash,'candidateBytes':len(out),'candidatePrefix':prefix,'prefixMarginAt196608':196608-prefix,'sourceBinExactPrefix':sha(sourcebin),'sourceBinBytes':len(sourcebin),'retainedOriginalBinBytes':len(sourcebin),'appendedIndexAndPadBytes':len(b)-len(sourcebin),'sourceMaterials':len(src['materials']),'candidateMaterials':len(d['materials']),'sourcePrimitives':sum(len(x['primitives'])for x in src['meshes']),'candidatePrimitives':sum(len(x['primitives'])for x in d['meshes']),'sourceAccessors':len(src['accessors']),'candidateAccessors':len(d['accessors']),'sourceBufferViews':len(src['bufferViews']),'candidateBufferViews':len(d['bufferViews']),'selectedTriangles':len(targetset),'groups':rows,'neutralMaterialDescriptorsExact':True,'p1PrivateAtlasNotYetCreated':True,'allOriginalTexturesImagesSamplersUnchanged':True,'noColorGain':True,'noWestAddins':True,'noRouteModification':True,'boundedMinimumPrefixBytes':prefix,'nextPowerOfTwo64KiBRange':((prefix+65535)//65536)*65536}
 note.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k!='groups'},indent=2))
if __name__=='__main__':main()
