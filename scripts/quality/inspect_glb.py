"""CPU-only GLB inspection. This is not a substitute for Khronos validation or a render."""
import argparse, base64, hashlib, json, struct
from pathlib import Path

def digest(b):
    return hashlib.sha256(b).hexdigest()

def image_size(b):
    if b[:8] == b'\x89PNG\r\n\x1a\n' and len(b) >= 24:
        return struct.unpack_from('>II', b, 16)
    if b[:12] == b'\xabKTX 20\xbb\r\n\x1a\n' and len(b) >= 28:
        return struct.unpack_from('<II', b, 20)
    if b[:2] == b'\xff\xd8':
        i = 2
        while i + 4 <= len(b):
            if b[i] != 255: break
            marker = b[i+1]; i += 2
            if marker == 255: i -= 1; continue
            if marker in (0xD8,0xD9,0x01) or 0xD0 <= marker <= 0xD7: continue
            ln = int.from_bytes(b[i:i+2],'big')
            if ln < 2 or i+ln > len(b): break
            if marker in (0xC0,0xC1,0xC2,0xC3,0xC5,0xC6,0xC7,0xC9,0xCA,0xCB,0xCD,0xCE,0xCF):
                h,w = struct.unpack_from('>HH',b,i+3); return w,h
            i += ln
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP' and len(b) >= 30:
        if b[12:16] == b'VP8X': return 1+int.from_bytes(b[24:27],'little'),1+int.from_bytes(b[27:30],'little')
        if b[12:16] == b'VP8L' and b[20]==0x2f:
            v=int.from_bytes(b[21:25],'little'); return (v & 0x3fff)+1,((v>>14)&0x3fff)+1
        if b[12:16] == b'VP8 ' and b[23:26]==b'\x9d\x01\x2a':
            w,h=struct.unpack_from('<HH',b,26); return w&0x3fff,h&0x3fff
    raise ValueError('unknown or malformed image header')

def inspect(path):
    raw=Path(path).read_bytes()
    if len(raw)<20 or raw[:4]!=b'glTF' or struct.unpack_from('<II',raw,4)!=(2,len(raw)):
        raise ValueError('invalid GLB header/length')
    i=12; chunks={}
    while i<len(raw):
        n,t=struct.unpack_from('<II',raw,i); i+=8
        if n%4 or i+n>len(raw) or t in chunks: raise ValueError('invalid GLB chunk')
        chunks[t]=raw[i:i+n]; i+=n
    j=json.loads(chunks[0x4e4f534a]); binary=chunks.get(0x004e4942,b'')
    issues=[]; used_materials=set(); tris=0; draws=0
    def visit(ni, ancestors):
        nonlocal tris,draws
        if ni in ancestors: raise ValueError('node cycle')
        node=j['nodes'][ni]
        if 'EXT_mesh_gpu_instancing' in node.get('extensions',{}): issues.append('GPU instancing requires expanded measured primitive budget')
        if 'mesh' in node:
            for p in j['meshes'][node['mesh']]['primitives']:
                draws+=1
                mode=p.get('mode',4)
                if mode!=4: issues.append('non-triangle primitive, unsupported draw budget')
                else:
                    index=p.get('indices',p['attributes']['POSITION'])
                    n=j['accessors'][index]['count']
                    if n%3: issues.append('triangle accessor count not divisible by 3')
                    tris+=n//3
                used_materials.add(p.get('material',-1))
        for c in node.get('children',[]): visit(c,ancestors|{ni})
    if j.get('scenes'):
        for n in j['scenes'][j.get('scene',0)].get('nodes',[]): visit(n,set())
    else: issues.append('no active scene')
    materials=[]; image_ids=set()
    def roles(m):
        p=m.get('pbrMetallicRoughness',{})
        e=m.get('extensions',{})
        mr=p.get('metallicRoughnessTexture')
        s=e.get('KHR_materials_sheen',{}); t=e.get('KHR_materials_transmission',{}); cc=e.get('KHR_materials_clearcoat',{})
        return dict(baseColor=p.get('baseColorTexture'),roughness=mr,metallic=mr,normal=m.get('normalTexture'),
            occlusion=m.get('occlusionTexture'),emissive=m.get('emissiveTexture'),sheenColor=s.get('sheenColorTexture'),
            sheenRoughness=s.get('sheenRoughnessTexture'),transmission=t.get('transmissionTexture'),clearcoat=cc.get('clearcoatTexture'))
    for mi in sorted(used_materials):
        if mi<0: issues.append('active primitive has implicit default material'); continue
        m=j['materials'][mi]; r={}
        for role,v in roles(m).items():
            if v is None: continue
            tx=j['textures'][v['index']]; ids={tx.get('source')}
            for ext in ('KHR_texture_basisu','EXT_texture_webp','MSFT_texture_dds'):
                if ext in tx.get('extensions',{}): ids.add(tx['extensions'][ext].get('source'))
            ids.discard(None)
            if not ids: issues.append(f'material {mi} role {role} has no image source')
            r[role]=sorted(ids); image_ids.update(ids)
        p=m.get('pbrMetallicRoughness',{})
        materials.append(dict(index=mi,name=m.get('name',''),roles=r,roughnessFactor=p.get('roughnessFactor',1),
            metallicFactor=p.get('metallicFactor',1),alphaMode=m.get('alphaMode','OPAQUE'),
            extensions=sorted(m.get('extensions',{}))))
    images=[]; bytes_rgba=0
    for idx in sorted(image_ids):
        im=j['images'][idx]
        try:
            if 'bufferView' in im:
                bv=j['bufferViews'][im['bufferView']]
                if bv['buffer']!=0: raise ValueError('nonembedded buffer')
                start=bv.get('byteOffset',0); end=start+bv['byteLength']
                if start<0 or end>len(binary): raise ValueError('bufferView out of range')
                b=binary[start:end]
            elif im.get('uri','').startswith('data:') and ';base64,' in im['uri']:
                b=base64.b64decode(im['uri'].split(',',1)[1],validate=True)
            else: raise ValueError('external image; inspect packaged artifact instead')
            w,h=image_size(b)
            if not w or not h: raise ValueError('invalid image dimensions')
            bytes_rgba+=w*h*4
            images.append(dict(index=idx,sha256=digest(b),width=w,height=h,storedBytes=len(b)))
        except (KeyError,ValueError,IndexError,struct.error) as ex:
            issues.append(f'image {idx}: {ex}')
    return dict(schemaVersion=1,artifactSha256=digest(raw),fileBytes=len(raw),drawTriangles=tris,primitiveInstances=draws,
        maxTextureDimension=max((max(x['width'],x['height']) for x in images),default=0),
        decodedRGBABytes=bytes_rgba,activeMaterials=materials,activeImages=images,issues=issues,
        note='Texture pixel RGBA base-level estimate, not actual GPU residency, mipmaps or compressed bytes; primitive instances are not measured browser draw calls.')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('glb');args=p.parse_args()
    try: print(json.dumps(inspect(args.glb),indent=2))
    except (OSError,ValueError,KeyError,IndexError,struct.error,TypeError) as ex:
        print(json.dumps({'status':'HOLD','error':str(ex)}));raise SystemExit(2)
