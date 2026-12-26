"""Static GLB UV/texel metric diagnostic; no geometry modifications or quality verdict."""
import argparse, json, math, struct, sys
from pathlib import Path

class Hold(Exception): pass
def require(ok, message):
    if not ok: raise Hold(message)
def number(x):
    require(type(x) in (int,float) and math.isfinite(x), "nonfinite/not a number")
    return float(x)
def integer(x, minval=0):
    require(type(x) is int and x >= minval, "invalid integer")
    return x
def idx(seq, i, label):
    i=integer(i); require(i<len(seq),f"{label} out of range");return seq[i]
def arr(a,n):
    require(isinstance(a,list) and len(a)==n,f"expected array length {n}");return tuple(number(x) for x in a)
I=tuple(tuple(float(i==j) for j in range(4)) for i in range(4))
def matmul(a,b):return tuple(tuple(sum(a[i][k]*b[k][j] for k in range(4)) for j in range(4)) for i in range(4))
def localmat(n):
    if "matrix" in n:
        require(not any(k in n for k in ("translation","rotation","scale")),"matrix plus TRS")
        a=arr(n["matrix"],16);m=tuple(tuple(a[j*4+i] for j in range(4)) for i in range(4))
        require(m[3]==(0.,0.,0.,1.),"non-affine matrix"); return m
    x,y,z,w=arr(n.get("rotation",[0,0,0,1]),4); q=x*x+y*y+z*z+w*w
    require(abs(q-1)<1e-5,"non-unit quaternion")
    # glTF quaternions are unit; guard against tiny serialized norm error.
    x,y,z,w=(v/math.sqrt(q) for v in (x,y,z,w))
    sx,sy,sz=arr(n.get("scale",[1,1,1]),3);tx,ty,tz=arr(n.get("translation",[0,0,0]),3)
    r=((1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)),(2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)),(2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)))
    return tuple(tuple(r[i][j]*(sx,sy,sz)[j] for j in range(3))+((tx,ty,tz)[i],) for i in range(3))+((0.,0.,0.,1.),)
def transform(m,p):
    out=tuple(sum(m[i][j]*p[j] for j in range(3))+m[i][3] for i in range(3));require(all(math.isfinite(x) for x in out),"nonfinite world transform");return out
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def norm(a):return math.hypot(*a)
def det2(a,b):return a[0]*b[1]-a[1]*b[0]
def metric(p,uv,w,h):
    p1,p2=sub(p[1],p[0]),sub(p[2],p[0]);a=norm(p1)
    if a==0:return {"status":"DEGENERATE_WORLD"}
    e1=tuple(x/a for x in p1);b=dot(p2,e1);c=norm(sub(p2,tuple(x*b for x in e1)))
    if c==0 or c<=max(a,norm(p2))*1e-12:return {"status":"DEGENERATE_WORLD"}
    t1,t2=sub(uv[1],uv[0]),sub(uv[2],uv[0])
    # P=[a b;0 c]; U consists of transformed UV edge pixels, not UVs wrapped modulo 1.
    j00=t1[0]*w/a;j10=t1[1]*h/a
    j01=(t2[0]*w-j00*b)/c;j11=(t2[1]*h-j10*b)/c
    require(all(math.isfinite(x) for x in (j00,j01,j10,j11)),"nonfinite texel Jacobian")
    d=j00*j11-j01*j10;world_area=a*c/2
    # Stable singular values of 2x2 J: smax=(hypot(a+d,c-b)+hypot(a-d,c+b))/2.
    smax=(math.hypot(j00+j11,j10-j01)+math.hypot(j00-j11,j10+j01))/2
    smin=abs(d)/smax if smax else 0
    require(all(math.isfinite(x) for x in (d,world_area,smax,smin)),"nonfinite metric")
    status="DEGENERATE_UV" if smax==0 or smin<=smax*1e-12 else "PASS"
    return {"status":status,"world_area_m2":world_area,"signed_uv_orientation":-1 if d<0 else (1 if d>0 else 0),"jacobian_px_per_m":[[j00,j01],[j10,j11]],"sigma_max_px_per_m":smax,"sigma_min_px_per_m":smin,"area_equivalent_px_per_m":math.sqrt(abs(d)),"pixel_area":world_area*abs(d)}
def read_glb(path):
    raw=Path(path).read_bytes()
    require(len(raw)>=20,"short GLB"); mg,ver,size=struct.unpack_from("<4sII",raw)
    require(mg==b"glTF" and ver==2 and size==len(raw),"invalid GLB")
    pos=12;chunks=[]
    while pos<len(raw):
        require(pos+8<=len(raw),"short chunk header");n,t=struct.unpack_from("<I4s",raw,pos);pos+=8
        require(n%4==0 and pos+n<=len(raw),"invalid chunk extent");chunks.append((t,raw[pos:pos+n]));pos+=n
    require(len(chunks)==2 and [x[0] for x in chunks]==[b"JSON",b"BIN\0"],"expected exactly JSON + BIN")
    doc=json.loads(chunks[0][1].decode("utf-8"));bin=chunks[1][1];require(doc.get("asset",{}).get("version")=="2.0","unsupported asset version")
    bufs=doc.get("buffers",[]);require(len(bufs)==1 and "uri" not in bufs[0],"external/multiple buffer unsupported")
    expected=integer(bufs[0]["byteLength"]);require(expected<=len(bin)<=expected+3,"BIN byteLength mismatch")
    return doc,bin[:expected]
def view(doc,bin,i):
    v=idx(doc.get("bufferViews",[]),i,"bufferView")
    require(not v.get("extensions"),"compressed/extended bufferView unsupported")
    require(v.get("buffer")==0,"nonlocal buffer")
    o=integer(v.get("byteOffset",0));l=integer(v["byteLength"]);require(o+l<=len(bin),"bufferView out of bounds")
    return v,bin[o:o+l]
def accessor(doc,bin,i,kind):
    a=idx(doc.get("accessors",[]),i,"accessor");require("sparse" not in a and not a.get("extensions"),"sparse/extended accessor unsupported")
    ct=a["componentType"];typ=a["type"];normalized=a.get("normalized",False);require(type(normalized) is bool,"bad normalization")
    if kind=="position":require(typ=="VEC3" and ct==5126 and not normalized,"POSITION must be uncompressed float VEC3")
    elif kind=="uv":require(typ=="VEC2" and ((ct==5126 and not normalized) or (ct in (5121,5123) and normalized)),"TEXCOORD must be float or normalized unsigned integer VEC2")
    elif kind=="index":require(typ=="SCALAR" and ct in (5121,5123,5125) and not normalized,"indices must be unsigned scalar")
    fmt={5121:"B",5123:"H",5125:"I",5126:"f"}[ct];num={"SCALAR":1,"VEC2":2,"VEC3":3}[typ];sz=struct.calcsize("<"+fmt);elem=sz*num
    v,b=view(doc,bin,a["bufferView"]);stride=integer(v.get("byteStride",elem));off=integer(a.get("byteOffset",0));n=integer(a["count"],1)
    require(stride>=elem and stride%sz==0 and off%sz==0 and (v.get("byteOffset",0)+off)%sz==0 and off+(n-1)*stride+elem<=len(b),"invalid accessor layout")
    if kind=="index":require("byteStride" not in v,"strided indices unsupported")
    out=[]
    for j in range(n):
        vals=struct.unpack_from("<"+fmt*num,b,off+j*stride)
        if kind=="index":out.append(vals[0]);continue
        require(all(math.isfinite(x) for x in vals),"nonfinite accessor")
        if normalized:vals=tuple(x/({5121:255,5123:65535}[ct]) for x in vals)
        out.append(tuple(vals))
    return out
def image_dims(b,mime):
    if mime=="image/png":
        require(len(b)>=33 and b[:8]==b"\x89PNG\r\n\x1a\n" and b[8:16]==b"\0\0\0\rIHDR","invalid PNG header")
        w,h=struct.unpack_from(">II",b,16)
    elif mime=="image/jpeg":
        require(len(b)>=4 and b[:2]==b"\xff\xd8","invalid JPEG header")
        p=2;w=h=0
        while p<len(b):
            require(b[p]==255,"invalid JPEG marker");p+=1
            while p<len(b) and b[p]==255:p+=1
            require(p<len(b),"truncated JPEG marker");m=b[p];p+=1
            if m in (0xd9,0xda):break
            if m==1 or 0xd0<=m<=0xd7:continue
            require(p+2<=len(b),"truncated JPEG segment");l=struct.unpack_from(">H",b,p)[0];require(l>=2 and p+l<=len(b),"invalid JPEG segment")
            if m in (0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf):
                require(l>=8,"short JPEG SOF");h,w=struct.unpack_from(">HH",b,p+3);break
            p+=l
    else:raise Hold("unsupported texture encoding "+str(mime))
    require(w>0 and h>0,"invalid image dimensions");return w,h
CORE_SLOTS=(("pbrMetallicRoughness","baseColorTexture"),("pbrMetallicRoughness","metallicRoughnessTexture"),("","normalTexture"),("","occlusionTexture"),("","emissiveTexture"))
EXT_SLOTS={"KHR_materials_clearcoat":("clearcoatTexture","clearcoatRoughnessTexture","clearcoatNormalTexture"),"KHR_materials_sheen":("sheenColorTexture","sheenRoughnessTexture"),"KHR_materials_transmission":("transmissionTexture",),"KHR_materials_volume":("thicknessTexture",),"KHR_materials_specular":("specularTexture","specularColorTexture"),"KHR_materials_iridescence":("iridescenceTexture","iridescenceThicknessTexture"),"KHR_materials_anisotropy":("anisotropyTexture",),"KHR_materials_diffuse_transmission":("diffuseTransmissionTexture","diffuseTransmissionColorTexture")}
NON_TEXTURE_EXT={"KHR_materials_ior","KHR_materials_emissive_strength","KHR_materials_unlit","KHR_materials_dispersion"}
def slots(mat):
    for parent,name in CORE_SLOTS:
        owner=mat[parent] if parent and parent in mat else ({} if parent else mat)
        if name in owner:yield (parent+"." if parent else "")+name,owner[name]
    for ext,content in mat.get("extensions",{}).items():
        require(ext in EXT_SLOTS or ext in NON_TEXTURE_EXT,"unsupported material extension "+ext)
        for name in EXT_SLOTS.get(ext,()):
            if name in content:yield ext+"."+name,content[name]
def texture(doc,bin,info):
    tex=idx(doc.get("textures",[]),info["index"],"texture")
    require(not tex.get("extensions"),"extended/compressed texture source unsupported")
    img=idx(doc.get("images",[]),tex["source"],"image");require("uri" not in img and not img.get("extensions"),"external/extended image unsupported")
    _,data=view(doc,bin,img["bufferView"]);w,h=image_dims(data,img["mimeType"])
    extensions=info.get("extensions",{});require(set(extensions)<= {"KHR_texture_transform"},"unsupported textureInfo extension")
    tr=extensions.get("KHR_texture_transform",{});require(set(tr)<= {"offset","scale","rotation","texCoord"},"unsupported texture transform")
    tc=integer(tr.get("texCoord",info.get("texCoord",0)));off=arr(tr.get("offset",[0,0]),2);sc=arr(tr.get("scale",[1,1]),2);r=number(tr.get("rotation",0))
    # glTF extension formula: offset + rotation * diag(scale) * uv.
    co,si=math.cos(r),math.sin(r)
    def xf(uv):return (off[0]+co*sc[0]*uv[0]-si*sc[1]*uv[1],off[1]+si*sc[0]*uv[0]+co*sc[1]*uv[1])
    samp=idx(doc.get("samplers",[]),tex["sampler"],"sampler") if "sampler" in tex else {};wrap=[samp.get(k,10497) for k in ("wrapS","wrapT")];require(all(x in (33071,33648,10497) for x in wrap),"unsupported sampler wrap")
    return w,h,tc,xf,wrap,tex["source"],info["index"]
def summarize(rows):
    valid=[r for r in rows if r["status"]=="PASS"]; A=sum(r["world_area_m2"] for r in valid)
    return {"triangles":len(rows),"valid":len(valid),"degenerate_world":sum(r["status"]=="DEGENERATE_WORLD" for r in rows),"degenerate_uv":sum(r["status"]=="DEGENERATE_UV" for r in rows),"mirror_triangles":sum(r.get("signed_uv_orientation")==-1 for r in valid),"clamp_outside_triangles":sum(r.get("clamp_outside",False) for r in rows),"valid_world_area_m2":A,"area_weighted_density_px_per_m":math.sqrt(sum(r["pixel_area"] for r in valid)/A) if A else None,"minimum_directional_density_px_per_m":min((r["sigma_min_px_per_m"] for r in valid),default=None),"maximum_directional_density_px_per_m":max((r["sigma_max_px_per_m"] for r in valid),default=None)}
def evaluate(doc,bin,scene=None,triangles=False):
    require(not doc.get("animations"),"animated transforms unsupported; static scene only")
    known={"KHR_texture_transform"}|set(EXT_SLOTS)|NON_TEXTURE_EXT
    require(set(doc.get("extensionsRequired",[]))<=known,"unknown/unsupported required extension")
    # Even nonrequired compression/fallback may differ; don't silently use the fallback.
    blocked={"KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_mesh_quantization","EXT_mesh_gpu_instancing","KHR_texture_basisu","EXT_texture_webp","MSFT_texture_dds","KHR_materials_variants"}
    require(not set(doc.get("extensionsUsed",[]))&blocked,"compressed/variant/instanced asset unsupported")
    scene=integer(doc.get("scene",0) if scene is None else scene);nodes=doc.get("nodes",[]);ss=idx(doc.get("scenes",[]),scene,"scene")
    seen=set();result=[];untextured=[];hold=False
    def walk(i,parent):
        nonlocal hold
        n=idx(nodes,i,"node");require(i not in seen,"node cycle/shared occurrence");seen.add(i)
        require(not n.get("extensions") and "skin" not in n and "weights" not in n,"extended/skinned/morphed node unsupported")
        m=matmul(parent,localmat(n))
        if "mesh" in n:
            mesh=idx(doc.get("meshes",[]),n["mesh"],"mesh");require("weights" not in mesh and not mesh.get("extensions"),"morphed/extended mesh unsupported")
            for pi,p in enumerate(mesh["primitives"]):
                require(p.get("mode",4)==4 and not p.get("extensions") and "targets" not in p,"non-triangle/extended/morph primitive unsupported")
                at=p["attributes"];pos=accessor(doc,bin,at["POSITION"],"position");world=[transform(m,x) for x in pos]
                indices=accessor(doc,bin,p["indices"],"index") if "indices" in p else list(range(len(pos)))
                require(len(indices)%3==0 and all(x<len(pos) for x in indices),"invalid triangle indices")
                mat=idx(doc.get("materials",[]),p["material"],"material") if "material" in p else {}
                slotlist=list(slots(mat))
                if not slotlist:untextured.append({"node":i,"mesh":n["mesh"],"primitive":pi});continue
                for name,info in slotlist:
                    w,h,tc,xf,wrap,im,ti=texture(doc,bin,info);key="TEXCOORD_"+str(tc);require(key in at,"missing slot "+key)
                    uv=accessor(doc,bin,at[key],"uv");require(len(uv)==len(pos),"TEXCOORD/POSITION count mismatch")
                    uv=[xf(x) for x in uv];require(all(math.isfinite(v) for p in uv for v in p),"nonfinite transformed UV");rows=[]
                    for k in range(0,len(indices),3):
                        a,b,c=indices[k:k+3];t=(uv[a],uv[b],uv[c]);r=metric((world[a],world[b],world[c]),t,w,h)
                        r["triangle"]=k//3;r["clamp_outside"]=any(wrap[d]==33071 and any(not 0<=q[d]<=1 for q in t) for d in (0,1));rows.append(r)
                    eq=summarize(rows);hold|=(eq["valid"]!=eq["triangles"] or eq["clamp_outside_triangles"]>0)
                    rec={"node":i,"mesh":n["mesh"],"primitive":pi,"material":p.get("material"),"slot":name,"texture":ti,"image":im,"texCoord":tc,"dimensions_px":[w,h],"wrap":[*wrap],"summary":eq}
                    if triangles:rec["triangles"]=rows
                    result.append(rec)
        for child in n.get("children",[]):walk(child,m)
    for i in ss.get("nodes",[]):walk(i,I)
    return {"status":"HOLD" if hold else ("PASS" if result else "NO_TEXTURED_TRIANGLES"),"scene":scene,"scope":"Static raw world-space triangles; pre-sampler transformed UV derivative only, no pixel decode/quality verdict. Dynamic pose/skin/morph/unknown compression not supported. No thresholds. Clamp outside HOLD. Overlap/mirror/repeat do not establish unique texels.","slots":result,"untextured_primitives":untextured}
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("glb");ap.add_argument("--scene",type=int);ap.add_argument("--triangles",action="store_true");ap.add_argument("--out")
    a=ap.parse_args()
    try:r=evaluate(*read_glb(a.glb),scene=a.scene,triangles=a.triangles)
    except (Hold,KeyError,ValueError,TypeError,IndexError,OSError,struct.error,OverflowError,RecursionError) as e:r={"status":"HOLD","error":str(e)}
    s=json.dumps(r,indent=2,allow_nan=False)+"\n"
    if a.out:Path(a.out).write_text(s)
    else:print(s,end="")
    return 0 if r["status"]=="PASS" else 2
if __name__=="__main__":sys.exit(main())
