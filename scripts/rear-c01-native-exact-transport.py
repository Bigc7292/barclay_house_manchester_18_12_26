#!/usr/bin/env python3
"""Exact native byte contract for C01 review, based on 3366313 / 24178fc.

One already-proved PNG IDAT stream is recompressed using zlib9-filtered.
No decoded color, roughness, metallic or other channel changes. The existing
filtered scanline bytes and all non-IDAT PNG chunks are preserved exactly.
No serving/manifest changes; write only a new detached local proof directory.
"""
import argparse
from collections import Counter
from copy import deepcopy
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import struct
import zlib
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
TARGET=22511836
LIVE_SHA='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
C01_SHA='1ddb93e1e391361d8979c791e608b913dca8b705a3b51e06c8c1fe9e58c64aa2'
IMAGE_SHA='a51ea7018c2816e500cf8b2d6f191d2575e6c873a95735efe403d76db24da0e8'
SAMPLES_SHA='8f99db4d7aade78df3c8cc659792daa52e09f28cb93110782606bde9fb4a7c59'
VIEW=51
LOCKS={
    'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4',
    'stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde',
    'stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415',
    'hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80',
    'hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806',
}
def digest(b):return sha256(b).hexdigest()
def check_locks():
    for p,h in LOCKS.items(): assert digest((ROOT/'public'/p).read_bytes())==h

def load(raw):
    magic,ver,total,jlen,tag=struct.unpack_from('<4sIII4s',raw);assert (magic,ver,total,tag)==(b'glTF',2,len(raw),b'JSON')
    doc=json.loads(raw[20:20+jlen]); bl,btag=struct.unpack_from('<I4s',raw,20+jlen);assert btag==b'BIN\0' and bl+jlen+28==len(raw)
    data=raw[28+jlen:];assert len(doc['buffers'])==1 and doc['buffers'][0]['byteLength']==len(data)
    return doc,data,jlen+28

def chunk(tag,b):return struct.pack('>I',len(b))+tag+b+struct.pack('>I',zlib.crc32(tag+b))
def pieces(data):
    assert data[:8]==b'\x89PNG\r\n\x1a\n'; out=[]; pos=8
    while pos<len(data):
        n,t=struct.unpack_from('>I4s',data,pos); payload=data[pos+8:pos+8+n]; end=pos+n+12
        assert chunk(t,payload)==data[pos:end];out.append((t,payload));pos=end
    assert pos==len(data) and out[0][0]==b'IHDR' and out[-1][0]==b'IEND'
    return out

def png_repack(raw):
    assert digest(raw)==IMAGE_SHA and len(raw)==934542
    original=pieces(raw); filtered=zlib.decompress(b''.join(x for t,x in original if t==b'IDAT'))
    co=zlib.compressobj(9,zlib.DEFLATED,15,9,zlib.Z_FILTERED); encoded=co.compress(filtered)+co.flush()
    out=bytearray(raw[:8]);written=False
    for t,p in original:
        if t!=b'IDAT':out+=chunk(t,p)
        elif not written:out+=chunk(t,encoded);written=True
    product=bytes(out);assert len(product)==701343
    repacked=pieces(product);assert [(t,x)for t,x in original if t!=b'IDAT']==[(t,x)for t,x in repacked if t!=b'IDAT']
    assert zlib.decompress(b''.join(x for t,x in repacked if t==b'IDAT'))==filtered
    a,b=Image.open(BytesIO(raw)),Image.open(BytesIO(product));assert (a.mode,a.size,a.info,a.tobytes())==(b.mode,b.size,b.info,b.tobytes())
    assert digest(a.tobytes())==SAMPLES_SHA
    return product,{'sourceSha256':digest(raw),'outputSha256':digest(product),'sourceBytes':len(raw),'outputBytes':len(product),'decodedSamplesSHA256':SAMPLES_SHA,'filteredScanlinesSHA256':digest(filtered),'allNonIDATChunksExact':True,'allFilteredScanlinesExact':True,'allDecodedSamplesAndMetadataExact':True,'mode':a.mode,'dimensions':list(a.size)}

def view(j,b,i):
    v=j['bufferViews'][i]; start=v.get('byteOffset',0); return b[start:start+v['byteLength']]
def encode(j,b):
    meta=json.dumps(j,separators=(',',':')).encode();meta+=b' '*(-len(meta)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(b),len(meta),b'JSON')+meta+struct.pack('<I4s',len(b),b'BIN\0')+b

def build(orig,oldbin,product):
    doc=deepcopy(orig);stream=bytearray();last=0
    for i,v in sorted(enumerate(orig['bufferViews']),key=lambda iv:iv[1]['byteOffset']):
        off=v['byteOffset'];size=v['byteLength'];assert off>=last and not any(oldbin[last:off]);stream.extend(oldbin[last:off]);stream.extend(b'\0'*(-len(stream)%4))
        content=product if i==VIEW else view(orig,oldbin,i);doc['bufferViews'][i]['byteOffset']=len(stream);doc['bufferViews'][i]['byteLength']=len(content);stream.extend(content);last=off+size
    assert not any(oldbin[last:]);stream.extend(oldbin[last:]);stream.extend(b'\0'*(-len(stream)%4));doc['buffers'][0]['byteLength']=len(stream)
    before=len(encode(doc,bytes(stream)))
    for _ in range(4):
        missing=TARGET-len(encode(doc,bytes(stream)))
        if not missing:break
        assert missing>=0 and missing%4==0;stream.extend(b'\0'*missing);doc['buffers'][0]['byteLength']=len(stream)
    raw=encode(doc,bytes(stream));assert len(raw)==TARGET
    return raw,before

def index_triangles(doc,data,p):
    a=doc['accessors'][p['indices']];v=doc['bufferViews'][a['bufferView']];assert a['type']=='SCALAR' and a['count']%3==0
    fmt={5121:'B',5123:'H',5125:'I'}[a['componentType']];rec=struct.Struct('<'+fmt); off=v.get('byteOffset',0)+a.get('byteOffset',0); numbers=[rec.unpack_from(data,off+i*v.get('byteStride',rec.size))[0]for i in range(a['count'])];return [tuple(numbers[i:i+3])for i in range(0,len(numbers),3)]

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--source',required=True,type=Path);ap.add_argument('--output',required=True,type=Path);args=ap.parse_args()
    out=args.output.resolve();assert not out.is_relative_to(ROOT) and out.name.startswith('c01-exact-');out.mkdir(parents=True,exist_ok=False)
    check_locks();live=(ROOT/'public/hybrid/canonical-review/native-scene-v3-packed.glb').read_bytes();candidate=args.source.read_bytes();assert digest(live)==LIVE_SHA and digest(candidate)==C01_SHA
    baseline,bd,bh=load(live);src,sd,sh=load(candidate)
    accessor_views={a['bufferView']for a in src['accessors']};image_views={i['bufferView']for i in src['images']};assert image_views.isdisjoint(accessor_views) and VIEW in image_views
    # View 51 from the deployed source and C01 candidates is the same physical image.
    assert view(baseline,bd,VIEW)==view(src,sd,VIEW)
    affected_images=[i for i,m in enumerate(src['images'])if m['bufferView']==VIEW];assert affected_images==[8,28,37,45]
    # Exactly one physical image is enough. The prior study established 233,199 B
    # savings via the filtered stream, not alteration of numerical ORM channels.
    product,imgproof=png_repack(view(src,sd,VIEW)); assert len(view(src,sd,VIEW))-len(product)==233199
    raw,unpadded=build(src,sd,product);assert raw==build(src,sd,png_repack(view(src,sd,VIEW))[0])[0]
    result,rd,rh=load(raw);assert len(raw)==TARGET and rh<=196608
    normalized=deepcopy(result);normalized['bufferViews']=src['bufferViews'];normalized['buffers']=src['buffers'];assert normalized==src
    for i,v in enumerate(result['bufferViews']):
        assert v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=len(rd)
        restored=deepcopy(v);restored['byteOffset']=src['bufferViews'][i]['byteOffset'];restored['byteLength']=src['bufferViews'][i]['byteLength'];assert restored==src['bufferViews'][i]
        assert view(result,rd,i)==(product if i==VIEW else view(src,sd,i))
    assert all(view(result,rd,i)==view(src,sd,i)for i in accessor_views)
    assert all(view(result,rd,i)==view(baseline,bd,i)for i in range(len(baseline['bufferViews']))if i!=VIEW)
    assert all(result['accessors'][i]==a for i,a in enumerate(baseline['accessors']))
    assert all(result['meshes'][i]==m for i,m in enumerate(baseline['meshes'])if i not in (62,74))
    triangle_count=0; baseline_count=0
    for i,m in enumerate(baseline['meshes']):
        before=[t for p in m['primitives']for t in index_triangles(baseline,bd,p)]
        after=[t for p in result['meshes'][i]['primitives']for t in index_triangles(result,rd,p)];assert Counter(before)==Counter(after)
        baseline_count+=len(before);triangle_count+=len(after)
        if i in (62,74):
            old=m['primitives'][0];unchanged,changed=result['meshes'][i]['primitives'];assert all(old['attributes'][k]==p['attributes'][k]for p in (unchanged,changed)for k in ('POSITION','NORMAL','TEXCOORD_0'))
            assert unchanged['attributes']['TEXCOORD_1']==old['attributes']['TEXCOORD_1']!=changed['attributes']['TEXCOORD_1']
    assert triangle_count==baseline_count==157633
    max_end=max(v['byteOffset']+v['byteLength']for v in result['bufferViews']);tail=rd[max_end:];assert not any(tail)
    assert args.source.read_bytes()==candidate and (ROOT/'public/hybrid/canonical-review/native-scene-v3-packed.glb').read_bytes()==live;check_locks()
    new=out/'native-c01-exact-review.glb';new.write_bytes(raw);assert new.read_bytes()==raw
    report={'scope':'offline exact-size transport proof only; no runtime or production change','liveV3SHA256':LIVE_SHA,'inputC01SHA256':C01_SHA,'outputSHA256':digest(raw),'inputBytes':len(candidate),'outputBytes':len(raw),'unpaddedBytes':unpadded,'requiredPrefixBytes':rh,'maximumNativeRangePrefixBytes':196608,'legalUnreferencedZeroTailBytes':len(tail),'changedPhysicalImageCount':1,'physicalView':VIEW,'imageObjectAliases':affected_images,'imageRole':'metallicRoughness texture for dark steel/mullions; filtered and decoded bytes exact, no roughness/metallic values changed','png':imgproof,'inputViewCount':len(src['bufferViews']),'exactOtherPhysicalViews':len(src['bufferViews'])-1,'exactAccessorViews':len(accessor_views),'originalLiveGeometryTriangles':triangle_count,'allLiveOrientedTriangleMultisetsExact':True,'allOriginalLiveAccessorsExact':True,'allOriginalLiveNonTargetMeshesExact':True,'allC01DescriptorsExceptOffsetsAndBufferSizeExact':True,'protectedLocksExact':LOCKS,'deterministicReencodeAndRepack':True}
    (out/'exact-transport-report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
