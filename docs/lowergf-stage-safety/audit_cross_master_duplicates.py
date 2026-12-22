import pathlib,json,struct,hashlib,collections,base64,io,urllib.parse,sys
from PIL import Image
if len(sys.argv) != 3: raise SystemExit('usage: audit_cross_master_duplicates.py PUBLIC_DIR ASSET_BURDEN_JSON')
root=pathlib.Path(sys.argv[1])
audit=pathlib.Path(sys.argv[2])
rows=json.loads(audit.read_text())["rows"]
groups=collections.defaultdict(list)
def refs(obj,p=''):
    if isinstance(obj,dict):
        if 'index' in obj and (p.endswith('Texture') or 'Texture.' in p):
            yield p,obj
        for k,v in obj.items(): yield from refs(v, p+'.'+k)
    elif isinstance(obj,list):
        for i,v in enumerate(obj): yield from refs(v,p+f'[{i}]')
for r in rows:
    path=root/r['url'].lstrip('/')
    b=path.read_bytes()
    if path.suffix.lower()=='.glb':
        jl=struct.unpack_from('<I',b,12)[0]
        d=json.loads(b[20:20+jl]); binary=b[20+jl+8:]
    else:
        d=json.loads(b); binary=None
    for ti,t in enumerate(d.get('textures',[])):
        if 'source' not in t: continue
        im=d['images'][t['source']]
        if 'uri' in im:
            uri=im['uri']
            if uri.startswith('data:'): raw=base64.b64decode(uri.split(',',1)[1])
            else: raw=(path.parent/urllib.parse.unquote(uri)).read_bytes()
        else:
            bv=d['bufferViews'][im['bufferView']]
            off=bv.get('byteOffset',0)
            raw=binary[off:off+bv['byteLength']]
        h=hashlib.sha256(raw).hexdigest()
        w,ht=Image.open(io.BytesIO(raw)).size
        sampler=d.get('samplers',[])[t['sampler']] if 'sampler' in t else {}
        sampler={**dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497),**sampler}
        roles=[]
        for role,ref in refs(d.get('materials',[]),'materials'):
            if ref['index']==ti:
                typ=role.rsplit('.',1)[-1]
                # GLTFLoader assigns source color space on base/emissive/color maps; other channels linear
                colorspace='srgb' if typ in ['baseColorTexture','emissiveTexture','sheenColorTexture','specularColorTexture','diffuseTexture'] else 'linear'
                roles.append(dict(role=typ,colorspace=colorspace,texCoord=ref.get('texCoord',0),transform=ref.get('extensions',{}).get('KHR_texture_transform',{}),scale=ref.get('scale'),strength=ref.get('strength')))
        groups[h].append(dict(masterKey=r['masterKey'],key=r['key'],url=r['url'],texture=ti,image=t['source'],uri=im.get('uri','bufferView:'+str(im.get('bufferView'))),width=w,height=ht,encodedBytes=len(raw),sampler=sampler,flipY=False,roles=roles))
cross=[dict(sha256=h,entries=e) for h,e in groups.items() if len({v['masterKey'] for v in e})>1]
crossurl=[g for g in cross if len({v['url'] for v in g['entries']})>1]
print('masters',len(rows),'textures',sum(map(len,groups.values())),'unique SHA',len(groups),'cross normalized masters',len(cross),'cross URLs',len(crossurl))
for g in cross: 
    print(g['sha256'][:10],[(e['key'],e['texture'],e['width'],e['roles']) for e in g['entries']])
out=dict(masters=len(rows),urls=len({r['url'] for r in rows}),textureRows=sum(map(len,groups.values())),uniqueSHA=len(groups),crossMasterGroups=len(cross),crossDistinctURLGroups=len(crossurl),crossMasterDuplicates=cross)
pathlib.Path(__file__).with_name('cross-master-duplicates.json').write_text(json.dumps(out,indent=2))
