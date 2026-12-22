"""Exact length native batch candidate. Reuse Canal's proved PNG IDAT methods only,
choose minimum largest verified savings until target size is met. No source GLB edits.
"""
from pathlib import Path
from PIL import Image
import json, struct, zlib, hashlib, io, copy, sys
PIN='4e807489010f17a5c66aec20f9cd587933d24787dfa630621ffd259ed7159aed'
ORIG='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
TARGET=22511836
sha=lambda b:hashlib.sha256(b).hexdigest()
def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
def pieces(d):
 assert d[:8]==b'\x89PNG\r\n\x1a\n'
 p=8;rows=[]
 while p<len(d):
  n,t=struct.unpack_from('>I4s',d,p);b=d[p+8:p+8+n];end=p+n+12
  assert d[p:end]==chunk(t,b);rows.append((t,b));p=end
 assert p==len(d) and rows[0][0]==b'IHDR' and rows[-1][0]==b'IEND'
 return rows
def repng(d,r):
 old=pieces(d);method=r['bestKind']
 if method=='Pillow-refilter9':
  tmp=io.BytesIO();Image.open(io.BytesIO(d)).save(tmp,format='PNG',optimize=True)
  parts=pieces(tmp.getvalue());assert parts[0]==old[0];ids=b''.join(b for t,b in parts if t==b'IDAT')
 else:
  raw=zlib.decompress(b''.join(b for t,b in old if t==b'IDAT'))
  strategy=zlib.Z_FILTERED if method=='zlib9-filtered' else zlib.Z_DEFAULT_STRATEGY
  c=zlib.compressobj(9,zlib.DEFLATED,15,9,strategy);ids=c.compress(raw)+c.flush()
 out=bytearray(d[:8]);done=False
 for t,b in old:
  if t!=b'IDAT':out+=chunk(t,b)
  elif not done:out+=chunk(t,ids);done=True
 assert len(out)==r['bestBytes']
 assert [(t,b)for t,b in pieces(out)if t!=b'IDAT']==[(t,b)for t,b in old if t!=b'IDAT']
 a,z=Image.open(io.BytesIO(d)),Image.open(io.BytesIO(out))
 assert (a.mode,a.size,a.info,a.tobytes())==(z.mode,z.size,z.info,z.tobytes())
 return bytes(out)
def load(p):
 b=p.read_bytes();magic,ver,total=struct.unpack_from('<III',b);assert magic==0x46546c67 and ver==2 and total==len(b)
 jl,jt=struct.unpack_from('<II',b,12);bl,bt=struct.unpack_from('<II',b,20+jl);assert jt==0x4e4f534a and bt==0x004e4942 and bl+jl+28==len(b)
 j=json.loads(b[20:20+jl]);return b,j,b[28+jl:],jl
def view(j,b,i):
 v=j['bufferViews'][i];return b[v['byteOffset']:v['byteOffset']+v['byteLength']]
def encode(j,b):
 meta=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();meta+=b' '*((-len(meta))%4)
 total=28+len(meta)+len(b);return struct.pack('<III',0x46546c67,2,total)+struct.pack('<II',len(meta),0x4e4f534a)+meta+struct.pack('<II',len(b),0x004e4942)+b
def build(j,b,replacements):
 k=copy.deepcopy(j);stream=bytearray()
 for i,v in sorted(enumerate(j['bufferViews']),key=lambda x:x[1]['byteOffset']):
  while len(stream)%4:stream.append(0)
  d=replacements.get(i,view(j,b,i));k['bufferViews'][i]['byteOffset']=len(stream);k['bufferViews'][i]['byteLength']=len(d);stream+=d
 while len(stream)%4:stream.append(0)
 k['buffers'][0]['byteLength']=len(stream)
 # GLB BIN buffer may contain legal unreferenced zero tail; determine exact declared
 # JSON length after updating buffer.byteLength (can change digit count).
 unpadded=len(encode(k,bytes(stream)))
 for _ in range(4):
  missing=TARGET-len(encode(k,bytes(stream)))
  if missing==0:break
  assert missing>=0 and missing%4==0
  stream+=b'\0'*missing;k['buffers'][0]['byteLength']=len(stream)
 raw=encode(k,bytes(stream));assert len(raw)==TARGET
 return raw,unpadded,k,bytes(stream)
def main():
 src,study,out,rept=map(Path,sys.argv[1:]);assert not out.exists() and not rept.exists()
 b,j,d,jl=load(src);assert sha(b)==PIN;st=json.loads(study.read_text());assert st['sourceSHA256']==ORIG
 views={im['bufferView'] for im in j['images']};accessor_views={a['bufferView'] for a in j['accessors']};assert views.isdisjoint(accessor_views)
 bysha={r['sha']:r for r in st['rows'] if r['pngSavings']>0}
 order=sorted(((i,bysha[sha(view(j,d,i))])for i in views if sha(view(j,d,i))in bysha),key=lambda ir:-ir[1]['pngSavings'])
 # Three largest proven PNG savings exceed the exact needed bytes by ~29k.
 chosen=[];total=0
 for i,r in order:
  chosen.append((i,r));total+=r['pngSavings']
  if total>=len(b)-TARGET+2048:break
 assert total>=len(b)-TARGET+2048
 repl={i:repng(view(j,d,i),r)for i,r in chosen}
 raw,unpadded,k,d2=build(j,d,repl);raw2,_,_,_=build(j,d,{i:repng(view(j,d,i),r)for i,r in chosen});assert raw==raw2
 out.write_bytes(raw);reread,n,d3,lj=load(out);assert reread==raw and lj+28<=196608 and n['buffers'][0]['byteLength']==len(d3)
 assert len(reread)==TARGET and all(v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=len(d3) for v in n['bufferViews'])
 stripped=copy.deepcopy(n);stripped['bufferViews']=j['bufferViews'];stripped['buffers']=j['buffers'];assert stripped==j
 changed=[]
 for i,a in enumerate(j['bufferViews']):
  x,y=view(j,d,i),view(n,d3,i);v=copy.deepcopy(n['bufferViews'][i]);v['byteOffset']=a['byteOffset'];v['byteLength']=a['byteLength'];assert v==a
  if i not in repl:assert x==y
  else:
   assert y==repl[i] and len(y)<len(x)
   a0,z0=Image.open(io.BytesIO(x)),Image.open(io.BytesIO(y));assert (a0.mode,a0.size,a0.info,a0.tobytes())==(z0.mode,z0.size,z0.info,z0.tobytes())
   non=lambda d:[(t,b)for t,b in pieces(d)if t!=b'IDAT'];assert non(x)==non(y)
   changed.append({'physicalView':i,'imageObjects':[k for k,im in enumerate(j['images'])if im['bufferView']==i],'sourceSha256':sha(x),'outputSha256':sha(y),'sourceBytes':len(x),'outputBytes':len(y),'decodedSamplesSha256':sha(a0.tobytes()),'nonIDATChunksAndMetadataExact':True})
 assert all(view(j,d,i)==view(n,d3,i)for i in accessor_views)
 padded=max(v['byteOffset']+v['byteLength']for v in n['bufferViews']);tail=d3[padded:];assert not any(tail)
 proof={'sourceCompactSha256':sha(b),'originalLiveV3Sha256':ORIG,'outputSha256':sha(raw),'exactBytes':len(raw),'prefixHeaderBytes':lj+28,'unpaddedBytes':unpadded,'tailZeroBytes':len(tail),'imageSavings':sum(x['sourceBytes']-x['outputBytes']for x in changed),'changedPhysicalImages':changed,'allOtherViewBytesExact':True,'allAccessorViewsExact':True,'allOtherJSONExceptOffsetsAndBufferSizeDeepEqual':True,'deterministicReencodeAndRepack':True,'imageSamplingDecodedMetadataExact':True}
 rept.write_text(json.dumps(proof,indent=2),encoding='utf-8');print(json.dumps(proof,indent=2))
if __name__=='__main__':main()

