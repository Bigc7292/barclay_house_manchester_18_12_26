"""Read-only exact V3 inventory; in-memory metadata equivalence, no derivative write."""
from pathlib import Path
from collections import Counter, defaultdict
import argparse, copy, hashlib, io, json, struct
from PIL import Image

p=Path('public/hybrid/canonical-review/native-scene-v3-packed.glb')
b=p.read_bytes(); sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(b)=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'
json_len=struct.unpack_from('<I',b,12)[0]; doc=json.loads(b[20:20+json_len]); binary=b[28+json_len:]; views=doc['bufferViews']
assert not doc.get('extensionsUsed') and not doc.get('extensionsRequired')
view=lambda i:binary[views[i]['byteOffset']:views[i]['byteOffset']+views[i]['byteLength']]
primitive=[p for m in doc['meshes'] for p in m['primitives']]
all_mesh_materials={p['material'] for p in primitive}
pending=list(doc['scenes'][doc.get('scene',0)]['nodes']);reachable_nodes=set();reachable_meshes=set()
while pending:
    idx=pending.pop()
    if idx in reachable_nodes:continue
    reachable_nodes.add(idx);node=doc['nodes'][idx];pending.extend(node.get('children',[]))
    if 'mesh' in node:reachable_meshes.add(node['mesh'])
active_materials={p['material'] for i in reachable_meshes for p in doc['meshes'][i]['primitives']}
def texrefs(d, materials):
    for mi in sorted(materials):
        m=d['materials'][mi]
        for scope,obj in [('root',m),('pbr',m['pbrMetallicRoughness'])]:
            for role,v in obj.items():
                if role.endswith('Texture') and isinstance(v,dict):yield mi,scope,role,v

def sampler(d,i):
    s=d['samplers'][i]
    return {**{'wrapS':10497,'wrapT':10497},**s}
def image_view(d,ti):return d['images'][d['textures'][ti]['source']]['bufferView']
def texture_key(d,ti):
    t=d['textures'][ti]
    assert set(t)=={'source','sampler'}
    im=d['images'][t['source']]
    assert set(im)<= {'bufferView','mimeType','name'}
    return (im['bufferView'],im['mimeType'],json.dumps(sampler(d,t['sampler']),sort_keys=True))

def semantic_refs(d):
    result={}
    for mi,scope,role,info in texrefs(d,range(len(d['materials']))):
        tex=d['textures'][info['index']]; im=d['images'][tex['source']]; v=im['bufferView']
        # Independent dereference, not the canonicalizer's key. Retain all usage flags, material names and extras independently.
        result[(mi,scope,role)]={'payloadSha256':sha(view(v)),'payloadBytes':len(view(v)),
            'imageMimeType':im['mimeType'],'sampler':sampler(d,tex['sampler']),
            'info':{k:x for k,x in info.items() if k!='index'}}
    return result

def material_nonindex(d):
    c=copy.deepcopy(d)
    for _,_,_,info in texrefs(c,range(len(c['materials']))):info['index']=0
    return c['materials']

assert all('indices' in p for p in primitive)
triangles=sum(doc['accessors'][p['indices']]['count']//3 for p in primitive)
binary_groups=defaultdict(list)
for i,v in enumerate(views):binary_groups[(sha(view(i)),v.get('target'),v.get('byteStride'))].append(i)
accessor_groups=defaultdict(list)
for i,a in enumerate(doc['accessors']):accessor_groups[(sha(view(a['bufferView'])),json.dumps({k:v for k,v in a.items() if k!='bufferView'},sort_keys=True))].append(i)
roles=defaultdict(set); active_refs=defaultdict(list)
for mi,scope,role,info in texrefs(doc,active_materials):
    ti=info['index']; roles[ti].add('sRGB' if role in ['baseColorTexture','emissiveTexture'] else 'linear');active_refs[ti].append({'material':mi,'scope':scope,'role':role,'textureInfo':info})
active_texture_ids=set(active_refs); active_image_ids={doc['textures'][i]['source'] for i in active_texture_ids}; active_view_ids={image_view(doc,i) for i in active_texture_ids}
physical_views={i['bufferView'] for i in doc['images']}; dims={}
for v in sorted(physical_views):
    with Image.open(io.BytesIO(view(v))) as im:dims[v]=[im.width,im.height,im.mode]
# Exact theoretical full RGBA8 mip chain, not an SDK memory measurement.
def mip(v):
    w,h,_=dims[v];total=0
    while True:
        total+=w*h*4
        if w==1 and h==1:return total
        w=max(1,w//2);h=max(1,h//2)
before_keys={(ti,r) for ti in active_texture_ids for r in roles[ti]};after_keys={(texture_key(doc,ti),r) for ti in active_texture_ids for r in roles[ti]}
active_groups=defaultdict(list)
for ti in sorted(active_texture_ids):active_groups[texture_key(doc,ti)].append(ti)

# In-memory descriptor canonicalization only; retain every material, geometry, view, binary payload, node and scene.
# Choose first source descriptor for each identical physical buffer view and MIME; sampler defaults explicit semantically.
hyp=copy.deepcopy(doc); imgs={}; samps={}; texs={}; canonical_images=[]; canonical_samplers=[]; canonical_textures=[]; remap={}
for ti,t in enumerate(doc['textures']):
    v,mime,sm=texture_key(doc,ti); ik=(v,mime)
    if ik not in imgs:imgs[ik]=len(canonical_images);canonical_images.append(copy.deepcopy(doc['images'][t['source']]))
    if sm not in samps:samps[sm]=len(canonical_samplers);canonical_samplers.append(copy.deepcopy(doc['samplers'][t['sampler']]))
    key=(v,mime,sm)
    if key not in texs:texs[key]=len(canonical_textures);canonical_textures.append({'source':imgs[ik],'sampler':samps[sm]})
    remap[ti]=texs[key]
for _,_,_,info in texrefs(hyp,range(len(hyp['materials']))):info['index']=remap[info['index']]
hyp['images']=canonical_images;hyp['samplers']=canonical_samplers;hyp['textures']=canonical_textures
assert semantic_refs(hyp)==semantic_refs(doc)
assert material_nonindex(hyp)==material_nonindex(doc)
assert {k:v for k,v in hyp.items() if k not in ['images','samplers','textures','materials']}=={k:v for k,v in doc.items() if k not in ['images','samplers','textures','materials']}
compact=lambda d:len(json.dumps(d,separators=(',',':'),ensure_ascii=False).encode('utf8'))
report={'sourceSha256':sha(b),'assetBytes':len(b),'jsonBytes':json_len,'binaryBytes':len(binary),'primitives':len(primitive),'triangles':triangles,
 'counts':{k:len(doc[k]) for k in ['nodes','meshes','materials','accessors','bufferViews','images','textures','samplers']},
 'active':{'reachableNodes':len(reachable_nodes),'reachableMeshes':len(reachable_meshes),'materialsUsedByAnyMesh':len(all_mesh_materials),'materials':len(active_materials),'textures':len(active_texture_ids),'imageDescriptors':len(active_image_ids),'physicalImageViews':len(active_view_ids),'samplerStateKeys':len({texture_key(doc,i)[2] for i in active_texture_ids}),'textureSamplerColorRoleKeys':len(after_keys)},
 'binary':{'uniquePhysicalImageViews':len(physical_views),'physicalImageBytes':sum(len(view(i)) for i in physical_views),'duplicateViewPayloadGroups':sum(len(g)>1 for g in binary_groups.values()),'duplicateViewPayloadBytes':sum(sum(len(view(i)) for i in g[1:]) for g in binary_groups.values()),'duplicateAccessorDescriptors':sum(len(g)-1 for g in accessor_groups.values()),'unreachablePhysicalImageViews':sorted(physical_views-active_view_ids),'unreachablePhysicalImageBytes':sum(len(view(i)) for i in physical_views-active_view_ids)},
 'activeDescriptorDuplication':[{ 'view':k[0],'dimensions':dims[k[0]],'textureIds':ids,'imageIds':[doc['textures'][i]['source'] for i in ids],'refs':[active_refs[i] for i in ids]} for k,ids in sorted(active_groups.items()) if len(ids)>1],
 'hypotheticalRGBA8MipBytes':{'beforePerTextureRole':sum(mip(image_view(doc,ti)) for ti,r in before_keys),'afterCanonicalViewSamplerRole':sum(mip(k[0]) for k,r in after_keys),'differenceNotMeasured':sum(mip(image_view(doc,ti)) for ti,r in before_keys)-sum(mip(k[0]) for k,r in after_keys)},
 'inMemoryOnly':{'textures':len(hyp['textures']),'images':len(hyp['images']),'samplers':len(hyp['samplers']),'compactJsonBefore':compact(doc),'compactJsonAfter':compact(hyp),'compactJsonSavings':compact(doc)-compact(hyp),'materialTextureReferencesCompared':len(semantic_refs(doc)),'allMaterialNonindexDescriptorsEqual':True,'allGeometryAndNonTextureTopLevelDescriptorsEqual':True,'allTexturePayloadMimeSamplerInfoEqual':True,'binaryUntouched':True,'noDerivativeWritten':True}}
# All nonempty image names survive; unnamed descriptor aliases are documented.
assert {(i['bufferView'],i['name']) for i in doc['images'] if i.get('name')}=={(i['bufferView'],i['name']) for i in hyp['images'] if i.get('name')}
report['aliasRemap']={'textureIndices':remap,'images':[{'original':i,'canonical':imgs[(im['bufferView'],im['mimeType'])],'oldName':im.get('name'),'canonicalName':canonical_images[imgs[(im['bufferView'],im['mimeType'])]].get('name')} for i,im in enumerate(doc['images'])], 'samplers':[{'original':i,'canonical':samps[json.dumps(sampler(doc,i),sort_keys=True)]} for i in range(len(doc['samplers']))]}
parser=argparse.ArgumentParser();parser.add_argument('--candidate',type=Path);parser.add_argument('--verify-existing',action='store_true');args=parser.parse_args()
if args.candidate:
    # Existing binary chunk and header exactly preserved (including all image bytes and padding).
    assert args.candidate.name=='native-scene-v3-descriptor-dedup-review.glb'
    encoded=json.dumps(hyp,separators=(',',':'),ensure_ascii=False).encode('utf8');encoded+=b' '*((-len(encoded))%4)
    tail=b[20+json_len:]
    candidate=b[:8]+struct.pack('<I',20+len(encoded)+len(tail))+struct.pack('<I',len(encoded))+b'JSON'+encoded+tail
    assert candidate[20+len(encoded):]==tail
    args.candidate.parent.mkdir(parents=True,exist_ok=True)
    if args.verify_existing:assert args.candidate.read_bytes()==candidate
    else:
        with args.candidate.open('xb') as out:out.write(candidate)
    report['candidate']={'sha256':sha(candidate),'bytes':len(candidate),'bytesSaved':len(b)-len(candidate),'binSha256':sha(binary),'binaryBytesUnchanged':True}
    report['inMemoryOnly']['noDerivativeWritten']=False
print(json.dumps(report,indent=2))



