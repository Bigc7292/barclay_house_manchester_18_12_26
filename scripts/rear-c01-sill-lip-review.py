#!/usr/bin/env python3
"""Offline C01 rear sill-lip proof. No runtime integration, no source overwrite.

The original lowest six sill groups are two 12-triangle boxes each. The outward
face and upper horizontal face of the second box are isolated. Their existing
projected UV1 atlas is cropped (with ample padding), with a neutral bounded
linear-light multiply. Remaining faces, all geometry and other channels stay
identical. Exact approved source hashes gate both independent GLB derivatives.
"""
import argparse
from collections import Counter
from copy import deepcopy
from hashlib import sha256
from io import BytesIO
import json
import math
from pathlib import Path
import struct
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LOCKS = {
    'stage/plain.glb': 'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4',
    'stage/plain.ao.bin': 'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde',
    'stage/plain.ao.json': 'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415',
    'hybrid/project-side-rear-geometry-v4.glb': 'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80',
    'hybrid/side-rear-geometry-overlay.glb': 'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806',
}
SOURCES = {
    'standalone': ('review-geometry-v3/upper-registration-e1-v3.glb', 'eb9cce673aa2963101d8bc6ef834627ef1951264636134410f9c5811366944a9', (2, 14)),
    'native': ('hybrid/canonical-review/native-scene-v3-packed.glb', '6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03', (62, 74)),
}
CROP_Y, CROP_H = 1408, 64  # aligned padded strip in the existing atlas, not geometry dimensions
MAX_MASK = 22 / 255

def digest(data): return sha256(data).hexdigest()
def read_glb(raw):
    magic, version, total, n, tag = struct.unpack_from('<4sIII4s', raw)
    assert (magic, version, total, tag) == (b'glTF', 2, len(raw), b'JSON')
    doc = json.loads(raw[20:20+n]); size, tag = struct.unpack_from('<I4s', raw, 20+n)
    assert tag == b'BIN\0' and 28+n+size == len(raw)
    payload = raw[28+n:28+n+size]; assert len(doc['buffers']) == 1
    return doc, payload

def unpack(doc, payload, index):
    a = doc['accessors'][index]; v = doc['bufferViews'][a['bufferView']]
    fmt = {5126:'f', 5125:'I', 5123:'H'}[a['componentType']]
    count = {'SCALAR':1, 'VEC2':2, 'VEC3':3}[a['type']]
    st = struct.Struct('<' + fmt*count); start = v.get('byteOffset',0) + a.get('byteOffset',0)
    return [st.unpack_from(payload, start+i*v.get('byteStride', st.size)) for i in range(a['count'])]

def view_bytes(doc, payload, index):
    v = doc['bufferViews'][index]; off = v.get('byteOffset',0)
    return payload[off:off+v['byteLength']]

def append_view(doc, payload, raw, target=None):
    payload.extend(b'\0' * (-len(payload)%4)); desc = {'buffer':0,'byteOffset':len(payload),'byteLength':len(raw)}
    if target: desc['target'] = target
    doc['bufferViews'].append(desc); payload.extend(raw)
    return len(doc['bufferViews'])-1

def append_accessor(doc, payload, raw, component, typ, count, target):
    doc['accessors'].append({'bufferView':append_view(doc,payload,raw,target),'componentType':component,'count':count,'type':typ})
    return len(doc['accessors'])-1

def indices(doc, payload, flat):
    return append_accessor(doc,payload,struct.pack('<'+'I'*len(flat),*flat),5125,'SCALAR',len(flat),34963)

def srgb_to_lin(x):
    s=x/255; return s/12.92 if s<=0.04045 else ((s+0.055)/1.055)**2.4

def lin_to_srgb(l):
    return round(255*(12.92*l if l<=0.0031308 else 1.055*l**(1/2.4)-0.055))

def texture_strip(raw, minimum, maximum, tier):
    source = Image.open(BytesIO(raw)); source.load()
    assert source.mode == 'RGB' and source.size == (1024,1536) and not source.info
    crop=source.crop((0,CROP_Y,source.width,CROP_Y+CROP_H)); initial = crop.copy()
    # No photo colors are used: neutral inferred mask, max 22/255 linear
    # attenuation. Pad by 4px around sampled y to preserve bilinear footprint.
    pix=crop.load(); lo=minimum*source.height-CROP_Y; hi=maximum*source.height-CROP_Y
    assert 8 < lo <= hi < CROP_H-8
    affected=0; reduction=0; max_att=0; deltas=[]
    for y in range(CROP_H):
        distance=max(lo-(y+0.5),(y+0.5)-hi,0)
        gate=max(0.0,1.0-distance/4.0)
        if not gate: continue
        for x in range(source.width):
            # Aperiodic broad patches + finer variation. No random seed state.
            v=(0.48 + 0.22*math.sin(x*0.043+tier) + 0.13*math.sin(x*0.119+1.6*tier) + 0.10*math.sin(x*0.351+y*0.67))
            atten=MAX_MASK*max(0,min(1,v))*gate; max_att=max(max_att,atten)
            old=pix[x,y]; new=tuple(lin_to_srgb(srgb_to_lin(c)*(1-atten)) for c in old)
            assert all(n<=o for n,o in zip(new,old))
            if new!=old:
                affected+=1; reduction=max(reduction,max(o-n for n,o in zip(new,old))); deltas.extend(o-n for n,o in zip(new,old))
            pix[x,y]=new
    assert affected and max_att<=MAX_MASK
    for y in range(CROP_H):
        if max(lo-(y+0.5),(y+0.5)-hi,0)>=4:
            assert crop.crop((0,y,1024,y+1)).tobytes()==initial.crop((0,y,1024,y+1)).tobytes()
    png=BytesIO();crop.save(png,format='PNG',optimize=True)
    decoded=Image.open(BytesIO(png.getvalue())); assert decoded.tobytes()==crop.tobytes()
    return png.getvalue(), {'size':[1024,CROP_H], 'sourceImageSHA256':digest(raw), 'derivedImageSHA256':digest(png.getvalue()), 'sourcePixelRows':[CROP_Y,CROP_Y+CROP_H], 'maskNonidenticalPixels':affected, 'maxSRGBReduction8bit':reduction, 'meanSRGBReductionOfModifiedPixels':sum(deltas)/len(deltas), 'maxLinearAttenuation':max_att, 'uv1YSourceSampleRange':[minimum,maximum]}

def build(mode, source_path, output, mesh_ids, sha):
    raw=source_path.read_bytes(); assert digest(raw)==sha
    orig, oldbin=read_glb(raw); doc=deepcopy(orig); payload=bytearray(oldbin)
    records=[]; geometry_signatures=[]
    for lane, (mi,bays) in enumerate(zip(mesh_ids,(2,4))):
        mesh=doc['meshes'][mi]; assert mesh['name']==f'Rear E{9+lane} sill profiles'
        assert len(mesh['primitives'])==1
        old=deepcopy(mesh['primitives'][0]); attr=old['attributes']
        p=unpack(orig,oldbin,attr['POSITION']); n=unpack(orig,oldbin,attr['NORMAL']); uv0=unpack(orig,oldbin,attr['TEXCOORD_0']); uv1=unpack(orig,oldbin,attr['TEXCOORD_1'])
        ix=[v[0] for v in unpack(orig,oldbin,old['indices'])]; tris=[tuple(ix[i:i+3]) for i in range(0,len(ix),3)]
        assert len(tris)==bays*4*24
        select={24*g+t for g in range(bays) for t in (14,15,22,23)}
        kept=[t for i,t in enumerate(tris) if i not in select]; chosen=[t for i,t in enumerate(tris) if i in select]
        for g in range(bays):
            outward=tris[24*g+14:24*g+16]; top=tris[24*g+22:24*g+24]
            assert all(n[k][2]<-.95 and abs(n[k][1])<1e-6 for tri in outward for k in tri)
            assert all(n[k][1]>.99 for tri in top for k in tri)
            assert all(6.63<p[k][1]<6.67 for tri in outward+top for k in tri)
            lower=tris[24*g:24*g+12]; assert all(i not in select for i in range(24*g,24*g+12))
        # Source texture is shared with the pale wall. Clone neither the normal nor
        # roughness: the distinct new image changes only albedo of selected faces.
        mat=deepcopy(doc['materials'][old['material']]); bc=mat['pbrMetallicRoughness']['baseColorTexture']; assert bc['texCoord']==1
        assert mat['normalTexture'].get('texCoord',0)==0 and mat['pbrMetallicRoughness']['metallicRoughnessTexture'].get('texCoord',0)==0
        assert mat.get('occlusionTexture',{}).get('texCoord',0)==0 and all(k=='baseColorTexture' or not isinstance(v,dict) or v.get('texCoord',0)==0 for k,v in mat['pbrMetallicRoughness'].items())
        used={k for tri in chosen for k in tri}; minimum=min(uv1[k][1] for k in used); maximum=max(uv1[k][1] for k in used)
        tex=deepcopy(doc['textures'][bc['index']]); src_img=doc['images'][tex['source']]; assert src_img['mimeType']=='image/png'
        strip, texproof=texture_strip(view_bytes(orig,oldbin,src_img['bufferView']),minimum,maximum,9+lane)
        doc['images'].append({'bufferView':append_view(doc,payload,strip),'mimeType':'image/png','name':f'C01 E{9+lane} inferred sill-lip review'}); tex['source']=len(doc['images'])-1
        doc['textures'].append(tex); bc['index']=len(doc['textures'])-1; mat['name'] += ' C01 reviewed prototype (inferred)'; doc['materials'].append(mat)
        remapped=[(u,(v*1536-CROP_Y)/CROP_H) if k in used else (0.,0.) for k,(u,v) in enumerate(uv1)]
        uvraw=b''.join(struct.pack('<ff',*xy) for xy in remapped); newuv=append_accessor(doc,payload,uvraw,5126,'VEC2',len(uv1),34962)
        uvnew=unpack(doc,payload,newuv); residual=max(max(abs(uvnew[k][0]-uv1[k][0]),abs((uvnew[k][1]*CROP_H+CROP_Y)/1536-uv1[k][1])) for k in used);assert residual<1e-7
        assert all(0<=uvnew[k][0]<=1 and 0<=uvnew[k][1]<=1 for k in used)
        unchanged=deepcopy(old); unchanged['indices']=indices(doc,payload,[k for tri in kept for k in tri]); changed=deepcopy(old); changed['attributes']['TEXCOORD_1']=newuv; changed['material']=len(doc['materials'])-1; changed['indices']=indices(doc,payload,[k for tri in chosen for k in tri]); mesh['primitives']=[unchanged,changed]
        # No topology/position/normal/UV0 edits; oriented indices are exactly partitioned.
        got=[]
        for prim in mesh['primitives']:
            gotflat=[v[0] for v in unpack(doc,payload,prim['indices'])]; got += [tuple(gotflat[i:i+3]) for i in range(0,len(gotflat),3)]; assert all(prim['attributes'][x]==attr[x] for x in ('POSITION','NORMAL','TEXCOORD_0'))
        assert Counter(got)==Counter(tris)
        oldmat=deepcopy(orig['materials'][old['material']]); newmat=deepcopy(doc['materials'][changed['material']]); newmat['name']=oldmat['name']; newmat['pbrMetallicRoughness']['baseColorTexture']=oldmat['pbrMetallicRoughness']['baseColorTexture']; assert newmat==oldmat
        geometry_signatures.append(digest(repr((p,n,uv0,uv1,tris)).encode()))
        records.append({'mesh':mi,'name':mesh['name'],'sourceTriangles':len(tris),'unchangedTriangles':len(kept),'C01Triangles':len(chosen),'lowestSillGroups':bays,'C01OrientedOrdinals':sorted(select),'sourceUV1ReprojectionMaxAbs':residual,'baseColorOnly':True,'texture':texproof})
    # Exact prior BIN prefix, original accessors/views/materials/images and all other meshes.
    assert payload[:len(oldbin)]==oldbin
    for k in ('accessors','bufferViews','materials','images','textures','samplers'):
        assert doc[k][:len(orig[k])]==orig[k]
    assert all(doc['meshes'][i]==m for i,m in enumerate(orig['meshes']) if i not in mesh_ids)
    for k in orig:
        if k not in ('buffers','meshes','accessors','bufferViews','materials','images','textures','samplers'): assert doc[k]==orig[k]
    payload.extend(b'\0'*(-len(payload)%4)); doc['buffers'][0]['byteLength']=len(payload)
    header=json.dumps(doc,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
    result=struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(payload),len(header),b'JSON')+header+struct.pack('<I4s',len(payload),b'BIN\0')+payload
    assert read_glb(result)==(doc,bytes(payload)); assert source_path.read_bytes()==raw
    new=output/f'{mode}-c01-review.glb'; new.write_bytes(result)
    return {'source':str(source_path.relative_to(ROOT)), 'sourceSHA256':sha,'candidateSHA256':digest(result),'sourceBytes':len(raw),'candidateBytes':len(result),'byteDelta':len(result)-len(raw),'newPrimitives':2,'originalBinaryPrefixExact':True,'allSourceDescriptorsPreserved':True,'nonTargetMeshesExact':True,'targetGeometrySignatures':geometry_signatures,'targets':records}

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--output',required=True,type=Path); args=ap.parse_args()
    out=args.output.resolve(); assert not out.is_relative_to(ROOT) and out.name.startswith('c01-'), 'Use a new sibling proof directory named c01-*; never overwrite repo assets'
    out.mkdir(parents=True,exist_ok=False)
    def check():
        for path,sha in LOCKS.items(): assert digest((ROOT/'public'/path).read_bytes())==sha
    check(); result={mode:build(mode,ROOT/'public'/path,out,mi,h) for mode,(path,h,mi) in SOURCES.items()};check()
    assert result['standalone']['targetGeometrySignatures']==result['native']['targetGeometrySignatures']
    for a,b in zip(result['standalone']['targets'],result['native']['targets']): assert a['texture']==b['texture']
    report={'scope':'offline candidate only; inferred strength; no live/runtime/as-built claim','protectedLocksExact':LOCKS,'pairedNativeStandaloneTargetGeometryAndTextureExact':True,'results':result}
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8'); print(json.dumps(report,indent=2))
if __name__=='__main__': main()
