"""Independent private atlas PNG codec/geometry equivalence, no SDK claim."""
import argparse,collections,copy,hashlib,io,json,pathlib,struct,zlib
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
def glb(p):
 raw=p.read_bytes();magic,ver,total,jlen,tag=struct.unpack_from('<4sIII4s',raw,0);assert (magic,ver,total,tag)==(b'glTF',2,len(raw),b'JSON');d=json.loads(raw[20:20+jlen]);bl,bt=struct.unpack_from('<I4s',raw,20+jlen);assert bt==b'BIN\0'and bl+28+jlen==len(raw);b=raw[28+jlen:];assert d['buffers'][0]['byteLength']==len(b) and not any(x.get('uri')for x in d['buffers']+d['images'])and not d.get('extensionsRequired')and not d.get('extensionsUsed');return raw,d,b,28+jlen

def image_bytes(d,b,i):
 v=d['bufferViews'][d['images'][i]['bufferView']];start=v.get('byteOffset',0);return b[start:start+v['byteLength']]

def decodepng(raw):
 assert raw[:8]==b'\x89PNG\r\n\x1a\n';p=8;parts=[];ct=[];w=h=None
 while p<len(raw):
  n,t=struct.unpack_from('>I4s',raw,p);data=raw[p+8:p+8+n];crc=struct.unpack_from('>I',raw,p+8+n)[0];assert zlib.crc32(t+data)&0xffffffff==crc;p+=12+n;ct.append(t.decode());
  if t==b'IHDR':w,h,depth,col,comp,flt,interlace=struct.unpack('>IIBBBBB',data);assert (depth,col,comp,flt,interlace)==(8,2,0,0,0)
  elif t==b'IDAT':parts.append(data)
  elif t==b'IEND':assert n==0 and p==len(raw);break
  else:raise AssertionError('Unexpected metadata/chunk '+str(t))
 b=zlib.decompress(b''.join(parts));stride=w*3;assert len(b)==h*(stride+1);prev=bytearray(stride);out=bytearray()
 def paeth(a,b,c):
  p=a+b-c;aa=abs(p-a);bb=abs(p-b);cc=abs(p-c);return a if aa<=bb and aa<=cc else b if bb<=cc else c
 for y in range(h):
  f=b[y*(stride+1)];r=bytearray(b[y*(stride+1)+1:(y+1)*(stride+1)]);assert f<=4
  for x in range(stride):
   a=r[x-3]if x>=3 else 0;up=prev[x];c=prev[x-3]if x>=3 else 0;predict=(0,a,up,(a+up)//2,paeth(a,up,c))[f];r[x]=(r[x]+predict)&255
  out.extend(r);prev=r
 return bytes(out),w,h,ct

def idx(d,b,p):
 a=d['accessors'][p['indices']];v=d['bufferViews'][a['bufferView']];k={5121:1,5123:2,5125:4}[a['componentType']];s=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',k);vals=tuple(int.from_bytes(b[s+stride*i:s+stride*i+k],'little')for i in range(a['count']));assert len(vals)%3==0;return tuple(zip(vals[::3],vals[1::3],vals[2::3]))

def active(d):
 def walk(i):
  n=d['nodes'][i]
  if 'mesh'in n:yield n['mesh']
  for c in n.get('children',[]):yield from walk(c)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--neutral',type=pathlib.Path,required=True);ap.add_argument('--candidate',type=pathlib.Path,required=True);ap.add_argument('--manifest',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);a=ap.parse_args();n,nd,nb,np=glb(a.neutral);c,cd,cb,cp=glb(a.candidate);m=json.loads(a.manifest.read_text());assert sha(n)==m['neutralInputSHA']=='b05c66e0167a4ebd0d0a167373c2d6829dee8cc3bbca0f466a40266b26252f67' and sha(c)==m['candidateSHA'] and len(c)==m['candidateBytes'] and cp==m['candidatePrefix'];assert cb[:len(nb)]==nb;assert nd.keys()==cd.keys();assert all(nd[k]==cd[k]for k in nd if k not in ['buffers','materials','bufferViews','images','textures']);assert len(cd['bufferViews'])==len(nd['bufferViews'])+1 and cd['bufferViews'][:-1]==nd['bufferViews'];assert len(cd['images'])==len(nd['images'])+1 and cd['images'][:-1]==nd['images'];assert len(cd['textures'])==len(nd['textures'])+1 and cd['textures'][:-1]==nd['textures'];assert len(cd['materials'])==len(nd['materials'])==74 and cd['materials'][:73]==nd['materials'][:73];r=copy.deepcopy(cd['materials'][73]);r['pbrMetallicRoughness']['baseColorTexture']['index']=38;assert r==nd['materials'][73] and cd['materials'][73]['pbrMetallicRoughness']['baseColorTexture']=={'index':64};assert nd['textures'][38]=={'sampler':1,'source':20}and cd['textures'][64]=={'sampler':1,'source':46} and nd['samplers'][1]==cd['samplers'][1]==m['effectiveSampler'];assert cd['images'][46]=={'bufferView':635,'mimeType':'image/png'};v=cd['bufferViews'][635];assert v['byteOffset']>=len(nb) and v['byteOffset']%4==0 and v['byteLength']==m['newPrivatePNGBytes']
 jpg=image_bytes(nd,nb,20);png=image_bytes(cd,cb,46);assert sha(jpg)==m['sourceAtlasSHA']and sha(png)==m['newPrivateImageSHA'];ref=Image.open(io.BytesIO(jpg));ref.load();assert ref.mode=='RGB'and ref.size==(2048,1024) and set(ref.info)=={'jfif','jfif_version','jfif_unit','jfif_density'};pixels,w,h,ch=decodepng(png);assert bytes(ref.tobytes())==pixels and sha(pixels)==m['decodedRGBPixelSHA'] and (w,h)==ref.size
 # Independent geometry tuple parity with only candidate p1 image reference normalized by verified exact decoded RGB+sampler semantics.
 o=collections.Counter();q=collections.Counter();uses=[];trianglelist=[]
 for i,(sm,cm) in enumerate(zip(nd['meshes'],cd['meshes'])):
  assert sm==cm;count=0
  for pi,(p,z) in enumerate(zip(sm['primitives'],cm['primitives'])):
   old=idx(nd,nb,p);new=idx(cd,cb,z);assert old==new;count+=len(old);ma=p['material'];assert ma==z['material'];aa=tuple(sorted(p['attributes'].items()));o.update((i,pi,ma,aa,*x)for x in old);q.update((i,pi,ma,aa,*x)for x in new)
   if ma==73:uses.append((i,pi,len(old)))
  trianglelist.append(count)
 assert o==q and uses==[(9,7,27)] and len(o)==157633 and sum(trianglelist)==157633 and sum(trianglelist[i]for i in active(nd))==155053
 note={'status':'PASS_NEUTRAL_PRIVATE_ATLAS_CORE_DECODED_PIXELS_ONLY_NATIVE_SDK_APPEARANCE_HOLD','candidateSHA':sha(c),'candidateBytes':len(c),'candidatePrefix':cp,'remainingPrefixMargin':196608-cp,'unchangedNeutralBinPrefix':True,'allMeshGeometryTupleDescriptorsExact':len(o),'allActiveTrianglesExact':155053,'allOriginalProtectedMaterialsImagesTexturesSamplersExact':True,'onlySelectedP1Material73NewTextureRef':True,'privateTexture64OnlySelectedP1':uses,'independentPNGRawDecodeCRCAndFilterProof':True,'JPEGReferencePillowDecoderRGB_SHA':sha(ref.tobytes()),'privatePNGRGB_SHA':sha(pixels),'pixelDiffMax':0,'pixelCount':w*h,'PNGChunks':list(collections.Counter(ch).items()),'sourceJPEGMetadataKeys':list(ref.info),'colorProfileParityCoreGltfSemantic':True,'effectiveSamplerExact':True,'actualNativeSDKDecodeVisualParityNotProved':True,'noMaskOrGainApplied':True,'noWestOrRouteChanges':True};assert not a.out.exists();a.out.write_text(json.dumps(note,indent=2)+'\n');print(json.dumps(note,indent=2))
if __name__=='__main__':main()
