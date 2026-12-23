"""Independent candidate-file verifier. Does not import the generator or write assets."""
import hashlib, io, json, struct, sys
from pathlib import Path
from PIL import Image
sha=lambda x:hashlib.sha256(x).hexdigest()
def parse(path):
    raw=Path(path).read_bytes();magic,version,total=struct.unpack_from('<4sII',raw,0)
    assert (magic,version,total)==(b'glTF',2,len(raw));n,kind=struct.unpack_from('<I4s',raw,12);assert kind==b'JSON' and n%4==0
    d=json.loads(raw[20:20+n]);m,k=struct.unpack_from('<I4s',raw,20+n);assert k==b'BIN\x00' and m%4==0 and 28+n+m==len(raw)
    return raw,d,raw[28+n:]
base,old,ob=parse(sys.argv[1]);new,c,nb=parse(sys.argv[2]);assert sha(base)=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
assert ob==nb
assert len(old['bufferViews'])==619 and len(old['accessors'])==749
for k in old:
    if k not in ('materials','images','samplers','textures'):assert old[k]==c[k],k
assert set(old)==set(c)
def reachable(d):
    pending=list(d['scenes'][d.get('scene',0)]['nodes']);nodes=set();meshes=set()
    while pending:
        i=pending.pop()
        if i in nodes:continue
        nodes.add(i);n=d['nodes'][i];pending.extend(n.get('children',[]))
        if 'mesh' in n:meshes.add(n['mesh'])
    return nodes,meshes,{p['material'] for i in meshes for p in d['meshes'][i]['primitives']}
assert reachable(old)==reachable(c)

def resolve(d,blob,mi):
    """Recursively resolve every textureInfo, keeping role paths and all other material values."""
    image_cache={}
    def image(idx):
        if idx not in image_cache:
            im=d['images'][idx];v=d['bufferViews'][im['bufferView']];o=v['byteOffset'];payload=blob[o:o+v['byteLength']]
            with Image.open(io.BytesIO(payload)) as p:
                p.load();pix=sha(p.tobytes());decoded=(p.size,p.mode,pix)
            image_cache[idx]=(im['mimeType'],sha(payload),decoded)
        return image_cache[idx]
    def walk(value,path=()):
        if isinstance(value,dict):
            out={k:walk(v,path+(k,)) for k,v in value.items()}
            if path and path[-1].endswith('Texture') and 'index' in value:
                t=d['textures'][value['index']];s=d['samplers'][t['sampler']];assert set(s)<= {'magFilter','minFilter','wrapS','wrapT'}
                out['index']=(image(t['source']),tuple(s.get(k,10497 if k.startswith('wrap') else None) for k in ['magFilter','minFilter','wrapS','wrapT']))
            return out
        if isinstance(value,list):return [walk(v,path) for v in value]
        return value
    return [walk(m) for m in d['materials']],image_cache
# Decode each descriptor just once; all material names/extras/role paths, texCoord, scale and any transform retained recursively.
a,ai=resolve(old,ob,0);z,zi=resolve(c,nb,0);assert a==z
assert {(x['bufferView'],x['name']) for x in old['images'] if x.get('name')}=={(x['bufferView'],x['name']) for x in c['images'] if x.get('name')}
# Compare every view bytes and every accessor descriptor (full attributes including min/max, normalization, UVs, indices).
for i,v in enumerate(old['bufferViews']):
    w=c['bufferViews'][i]; assert v==w
    p=v['byteOffset'];n=v['byteLength'];assert ob[p:p+n]==nb[p:p+n]
primitives=[p for m in old['meshes'] for p in m['primitives']]
report={'oldSha256':sha(base),'candidateSha256':sha(new),'bytesSaved':len(base)-len(new),'binarySha256':sha(ob),'allBufferViewsByteExact':len(old['bufferViews']),'allAccessorsExact':len(old['accessors']),'primitivesExact':len(primitives),'trianglesExact':sum(old['accessors'][p['indices']]['count']//3 for p in primitives),'nodesExact':len(old['nodes']),'meshesExact':len(old['meshes']),'reachableNodes':len(reachable(old)[0]),'reachableMeshes':len(reachable(old)[1]),'reachableMaterials':len(reachable(old)[2]),'materialDescriptorsResolvedPixelAndSamplerExact':len(a),'oldDecodedReferencedImageDescriptors':len(ai),'candidateDecodedReferencedImageDescriptors':len(zi),'namedImageLabelsExact':True,'result':'PASS_SOURCE_EQUIVALENCE_ONLY'}
print(json.dumps(report,indent=2))
