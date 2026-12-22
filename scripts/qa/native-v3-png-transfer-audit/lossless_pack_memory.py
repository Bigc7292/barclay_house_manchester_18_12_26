"""Repack V3 lossless candidate in memory; write only detached verification JSON."""
from pathlib import Path as P
from PIL import Image
import io,struct,zlib,hashlib,json,sys,time,copy,gzip
src,result,out=map(P,sys.argv[1:4])
data=src.read_bytes(); sha=lambda d:hashlib.sha256(d).hexdigest(); e=20+struct.unpack_from('<I',data,12)[0]; doc=json.loads(data[20:e]); bindata=data[e+8:]
study=json.loads(result.read_text());assert study['sourceSHA256']==sha(data)
by={x['view']:x for x in study['rows'] if x['pngSavings']>0}; saved=0
new=copy.deepcopy(doc); stream=bytearray(); previous=0; changed=[]
def chunk(t,c):return struct.pack('>I',len(c))+t+c+struct.pack('>I',zlib.crc32(t+c))
def pieces(c):
 assert c[:8]==b'\x89PNG\r\n\x1a\n';out=[]; p=8
 while p<len(c):
  n,t=struct.unpack_from('>I4s',c,p);d=c[p+8:p+8+n];end=p+n+12
  assert c[p:end]==chunk(t,d)
  out.append((t,d));p=end
 return out
def transcode(d,row):
 old=pieces(d);method=row['bestKind']
 if method=='Pillow-refilter9':
  temp=io.BytesIO();Image.open(io.BytesIO(d)).save(temp,format='PNG',optimize=True)
  pp=pieces(temp.getvalue());assert pp[0]==old[0]
  ids=b''.join(x for t,x in pp if t==b'IDAT')
 else:
  raw=zlib.decompress(b''.join(x for t,x in old if t==b'IDAT'))
  algo=zlib.Z_FILTERED if method=='zlib9-filtered' else zlib.Z_DEFAULT_STRATEGY
  comp=zlib.compressobj(9,zlib.DEFLATED,15,9,algo);ids=comp.compress(raw)+comp.flush()
 fake=bytearray(d[:8]);done=False
 for t,x in old:
  if t!=b'IDAT':fake.extend(chunk(t,x))
  elif not done:fake.extend(chunk(t,ids));done=True
 assert len(fake)==row['bestBytes'] and [(t,b) for t,b in pieces(fake)if t!=b'IDAT']==[(t,b)for t,b in old if t!=b'IDAT']
 px=Image.open(io.BytesIO(fake)); prior=Image.open(io.BytesIO(d))
 assert (px.mode,px.size,px.info,px.tobytes())==(prior.mode,prior.size,prior.info,prior.tobytes())
 return bytes(fake)
accessor_views={x['bufferView']for x in doc['accessors']}
assert set(by).isdisjoint(accessor_views)
for i,v in sorted(enumerate(doc['bufferViews']),key=lambda iv:iv[1].get('byteOffset',0)):
 off=v.get('byteOffset',0); length=v['byteLength'];assert off>=previous
 gap=bindata[previous:off];assert not any(gap); stream.extend(gap)
 stream.extend(b'\0'*((off-len(stream))%4))
 payload=bindata[off:off+length]; assert len(payload)==length
 product=transcode(payload,by[i]) if i in by else payload
 if i in by: changed.append(i)
 new['bufferViews'][i]['byteOffset']=len(stream)
 new['bufferViews'][i]['byteLength']=len(product)
 stream.extend(product)
 previous=off+length
stream.extend(bindata[previous:]);stream.extend(b'\x00'*((-len(stream))%4))
assert len(new['buffers'])==1
new['buffers'][0]['byteLength']=len(stream)
meta=json.dumps(new,separators=(',',':'),ensure_ascii=False).encode();meta+=b' '*((-len(meta))%4)
new_data=struct.pack('<III',0x46546c67,2,28+len(meta)+len(stream))+struct.pack('<II',len(meta),0x4e4f534a)+meta+struct.pack('<II',len(stream),0x004e4942)+bytes(stream)
for i,(a,c) in enumerate(zip(doc['bufferViews'],new['bufferViews'])):
 r=bindata[a.get('byteOffset',0):a.get('byteOffset',0)+a['byteLength']]
 s=stream[c['byteOffset']:c['byteOffset']+c['byteLength']]
 if i not in by:assert r==s,(i,len(r),len(s))
 else:assert len(s)<len(r)
 # Existing layout/target/stride fields identical.
 c=copy.deepcopy(c);c['byteOffset']=a.get('byteOffset',0);c['byteLength']=a['byteLength']
 if 'byteOffset' not in a:c.pop('byteOffset')
 assert c==a
comparison=copy.deepcopy(new);comparison['bufferViews']=doc['bufferViews'];comparison['buffers']=doc['buffers']
assert comparison==doc
assert len(meta)+28<=196608
report=dict(sourceBytes=len(data),sourceSha256=sha(data),proposedInMemoryBytes=len(new_data),proposedInMemorySha256=sha(new_data),totalByteDelta=len(data)-len(new_data),pngOnlyBytes=sum(by[i]['pngSavings']for i in by),prefixBytes=len(meta)+28,changedImageViews=changed,exactAccessorViews=len(accessor_views),allOtherContentAndDescriptorFieldsEqual=True,noCacheHeaderOrModelWritten=True,materialsJSONHashBeforeAfter=sha(json.dumps(doc['materials'],separators=(',',':')).encode()),accessorsJSONHashBeforeAfter=sha(json.dumps(doc['accessors'],separators=(',',':')).encode()),gzipLevel6BytesProposed=len(gzip.compress(new_data,compresslevel=6)))
out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
