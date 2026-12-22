"""Offline byte/decoded-pixel-preserving PNG recompression feasibility; never writes a model."""
from pathlib import Path as P
from PIL import Image
import io,struct,zlib,hashlib,json,sys,time,gzip
src,old,out=map(P,sys.argv[1:4])
def unpack(p):
 full=p.read_bytes(); off=20+struct.unpack_from('<I',full,12)[0]; return full,json.loads(full[20:off]),full[off+8:]
def sha(d):return hashlib.sha256(d).hexdigest()
def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
def pieces(d):
 assert d[:8]==b'\x89PNG\r\n\x1a\n'; p=8; out=[]
 while p<len(d):
  n,t=struct.unpack_from('>I4s',d,p); data=d[p+8:p+8+n]; end=p+n+12
  assert d[p:end]==chunk(t,data)
  out.append((t,data));p=end
 assert out[0][0]==b'IHDR' and out[-1][0]==b'IEND'
 return out
def make(original,idat):
 wrote=False; result=[]
 for t,b in original:
  if t!=b'IDAT':result.append(chunk(t,b));continue
  if not wrote:result.append(chunk(t,idat));wrote=True
 assert wrote
 return b'\x89PNG\r\n\x1a\n'+b''.join(result)
def image_bytes(j,b):
 for i,im in enumerate(j['images']):
  v=j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);yield i,im,v,b[off:off+v['byteLength']]
def payload_for(j,b):
 return {sha(d) for _,_,_,d in image_bytes(j,b)}
full,j,b=unpack(src);legacy,lj,lb=unpack(old)
assert sha(full)=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
seen={};legacy_hashes=payload_for(lj,lb); rows=[]
start=time.monotonic()
for i,im,v,d in image_bytes(j,b):
 h=sha(d)
 if h in seen:seen[h]['objects'].append(i);continue
 row=dict(objects=[i],view=im['bufferView'],bytes=len(d),sha=h,mime=im['mimeType'],alreadyV4=h in legacy_hashes,pngSavings=0)
 rows.append(row);seen[h]=row
 if im['mimeType']!='image/png':continue
 original=pieces(d); px=Image.open(io.BytesIO(d)); raw=px.tobytes()
 candidates={}
 def test(label,c):
  cp=pieces(c)
  assert [(t,x) for t,x in cp if t!=b'IDAT']==[(t,x) for t,x in original if t!=b'IDAT']
  dec=Image.open(io.BytesIO(c))
  assert (dec.size,dec.mode,dec.tobytes(),dec.info)==(px.size,px.mode,raw,px.info)
  candidates[label]=len(c)
 filtered=zlib.decompress(b''.join(x for t,x in original if t==b'IDAT'))
 for strat,label in [(zlib.Z_DEFAULT_STRATEGY,'zlib9'),(zlib.Z_FILTERED,'zlib9-filtered')]:
  co=zlib.compressobj(9,zlib.DEFLATED,15,9,strat)
  test(label,make(original,co.compress(filtered)+co.flush()))
 if px.mode in ('RGB','RGBA','L','LA'):
  buf=io.BytesIO()
  px.save(buf,format='PNG',optimize=True)
  alt=pieces(buf.getvalue())
  if alt[0][1]==original[0][1]:
   test('Pillow-refilter9',make(original,b''.join(x for t,x in alt if t==b'IDAT')))
 bestKind,best=min(candidates.items(),key=lambda x:x[1]); delta=len(d)-best
 row.update(mode=px.mode,dimensions=px.size,decodedSHA256=sha(raw),bestKind=bestKind,pngSavings=max(0,delta),bestBytes=min(best,len(d)),candidates=candidates)
 print(i,len(d),max(0,delta),bestKind,flush=True)
result=dict(sourceSHA256=sha(full),sourceBytes=len(full),rows=rows,totalPNGBytesSavedRaw=sum(x['pngSavings'] for x in rows),dataViewsRelocationNotPerformed=True,allTestedPixelsAndNonIDATChunksAndMetadataEqual=True,compressionCPUWallSeconds=round(time.monotonic()-start,2))
result['offlineHttpGzipLevel6Bytes']=dict(V3=len(gzip.compress(full,compresslevel=6)),V4=len(gzip.compress(legacy,compresslevel=6)))
out.write_text(json.dumps(result,indent=2)+'\n')
print({k:v for k,v in result.items() if k!='rows'})
