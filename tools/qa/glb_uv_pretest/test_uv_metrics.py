import math,struct,zlib,json,tempfile,unittest
from pathlib import Path
import uv_metrics as m

def png(w,h):
    def c(k,b):return struct.pack(">I",len(b))+k+b+struct.pack(">I",zlib.crc32(k+b))
    # Valid complete greyscale PNG, not an image quality test.
    return b"\x89PNG\r\n\x1a\n"+c(b"IHDR",struct.pack(">IIBBBBB",w,h,8,0,0,0,0))+c(b"IDAT",zlib.compress((b"\0"*(w+1))*h))+c(b"IEND",b"")
def fixture(w=1024,h=1024,uv0=((0,0),(1,0),(1,1),(0,1)),uv1=None,pos=((0,0,0),(1,0,0),(1,1,0),(0,1,0)),normalized=False,mat=None,node=None,wrap=(10497,10497),image=None):
    b=bytearray();v=[];acc=[]
    def bv(data,stride=None):
        while len(b)%4:b.append(0)
        z={"buffer":0,"byteOffset":len(b),"byteLength":len(data)}
        if stride:z["byteStride"]=stride
        v.append(z);b.extend(data);return len(v)-1
    def ac(data,fmt,typ,ct,norm=False,stride=None):
        bs=b"".join(struct.pack("<"+fmt,*a) for a in data);a={"bufferView":bv(bs,stride),"componentType":ct,"count":len(data),"type":typ}
        if norm:a["normalized"]=True
        acc.append(a);return len(acc)-1
    p=ac(pos,"fff","VEC3",5126);u=ac(uv0,"HH" if normalized else "ff","VEC2",5123 if normalized else 5126,normalized)
    attrs={"POSITION":p,"TEXCOORD_0":u}
    if uv1 is not None:attrs["TEXCOORD_1"]=ac(uv1,"ff","VEC2",5126)
    ind=ac([(i,) for i in (0,1,2,0,2,3)],"H","SCALAR",5123)
    iv=bv(image if image is not None else png(w,h))
    d={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0,**(node or {})}],"meshes":[{"primitives":[{"attributes":attrs,"indices":ind,"material":0}]}],"materials":[mat if mat is not None else {"pbrMetallicRoughness":{"baseColorTexture":{"index":0}}}],"textures":[{"source":0,"sampler":0}],"samplers":[{"wrapS":wrap[0],"wrapT":wrap[1]}],"images":[{"bufferView":iv,"mimeType":"image/png"}],"buffers":[{"byteLength":len(b)}],"bufferViews":v,"accessors":acc}
    return d,bytes(b)
def makeglb(d,b):
    j=json.dumps(d).encode();j+=b" "*((-len(j))%4);b+=b"\0"*((-len(b))%4)
    return struct.pack("<4sII",b"glTF",2,12+8+len(j)+8+len(b))+struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(b),b"BIN\0")+b
class TestMetrics(unittest.TestCase):
    def runf(self,*args,**kw):return m.evaluate(*fixture(*args,**kw),triangles=True)
    def density(self,r,x,y,area=None,slot=0):
        self.assertEqual(r["status"],"PASS");s=r["slots"][slot]["summary"];self.assertEqual(s["valid"],2)
        self.assertAlmostEqual(s["minimum_directional_density_px_per_m"],min(x,y),places=6)
        self.assertAlmostEqual(s["maximum_directional_density_px_per_m"],max(x,y),places=6)
        self.assertAlmostEqual(s["area_weighted_density_px_per_m"],math.sqrt(x*y),places=6)
        if area is not None:self.assertAlmostEqual(s["valid_world_area_m2"],area)
    def test_1m_atlas(self):
        d,b=fixture()
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/"fixture.glb";p.write_bytes(makeglb(d,b));r=m.evaluate(*m.read_glb(p),triangles=True)
        self.density(r,1024,1024,1)
    def test_rectangular(self):self.density(self.runf(w=1024,h=512),1024,512,1)
    def test_nonuniform_world_scale(self):self.density(self.runf(node={"scale":[2,4,1]}),512,256,8)
    def test_matrix_col_major_nested_trs(self):
        d,b=fixture(w=1024,h=512,node={"matrix":[2,0,0,0,0,3,0,0,0,0,1,0,4,5,6,1]})
        d["nodes"].append({"children":[0],"rotation":[0,0,math.sin(math.pi/4),math.cos(math.pi/4)],"translation":[3,-7,1]});d["scenes"][0]["nodes"]=[1]
        self.density(m.evaluate(d,b),512,512/3,6)
    def test_matrix_shear(self):
        # x'=x+y, y'=y. J=[[1024,-1024],[0,1024]]. Singular values golden ratio pair.
        r=self.runf(node={"matrix":[1,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1]});phi=(1+math.sqrt(5))/2;self.density(r,1024*phi,1024/phi,1)
    def test_tile_repeat(self):
        r=self.runf(uv0=((0,0),(2,0),(2,3),(0,3)));self.density(r,2048,3072,1)
    def test_negative_uv_mirror(self):
        r=self.runf(uv0=((1,0),(0,0),(0,1),(1,1)),wrap=(33648,10497));self.density(r,1024,1024,1);self.assertEqual(r["slots"][0]["summary"]["mirror_triangles"],2);self.assertEqual(r["slots"][0]["wrap"],[33648,10497])
    def test_khr_scale_rotation_and_texcoord_override(self):
        mat={"pbrMetallicRoughness":{"baseColorTexture":{"index":0,"texCoord":0,"extensions":{"KHR_texture_transform":{"texCoord":1,"scale":[2,3],"rotation":math.pi/2,"offset":[.3,-.2]}}}}}
        r=self.runf(w=1024,h=512,uv1=((0,0),(1,0),(1,1),(0,1)),mat=mat)
        self.density(r,2*512,3*1024,1);self.assertEqual(r["slots"][0]["texCoord"],1)
    def test_slot_specific_texcoord(self):
        mat={"pbrMetallicRoughness":{"baseColorTexture":{"index":0}},"normalTexture":{"index":0,"texCoord":1},"extensions":{"KHR_materials_sheen":{"sheenColorTexture":{"index":0,"texCoord":0,"extensions":{"KHR_texture_transform":{"scale":[.5,.5]}}}}}}
        r=self.runf(uv1=((0,0),(4,0),(4,2),(0,2)),mat=mat)
        self.density(r,1024,1024,1,0);self.density(r,4096,2048,1,1);self.density(r,512,512,1,2)
    def test_different_map_sizes_per_slot(self):
        d,b=fixture(mat={"pbrMetallicRoughness":{"baseColorTexture":{"index":0}},"occlusionTexture":{"index":1}})
        second=png(512,2048); pad=b"\0"*((-len(b))%4);o=len(b)+len(pad);b=b+pad+second
        d["buffers"][0]["byteLength"]=len(b);d["bufferViews"].append({"buffer":0,"byteOffset":o,"byteLength":len(second)});d["images"].append({"bufferView":len(d["bufferViews"])-1,"mimeType":"image/png"});d["textures"].append({"source":1})
        r=m.evaluate(d,b);self.density(r,1024,1024,1,0);self.density(r,512,2048,1,1)
    def test_normalized_unsigned_uv(self):self.density(self.runf(uv0=((0,0),(65535,0),(65535,65535),(0,65535)),normalized=True),1024,1024,1)
    def test_degenerate_uv(self):
        r=self.runf(uv0=((0,0),(1,0),(1,0),(0,0)));self.assertEqual(r["status"],"HOLD");self.assertEqual(r["slots"][0]["summary"]["degenerate_uv"],2)
    def test_degenerate_world(self):
        r=self.runf(pos=((0,0,0),(1,0,0),(2,0,0),(3,0,0)));self.assertEqual(r["status"],"HOLD");self.assertEqual(r["slots"][0]["summary"]["degenerate_world"],2)
    def test_clamp_outside(self):
        r=self.runf(uv0=((0,0),(2,0),(2,1),(0,1)),wrap=(33071,10497));self.assertEqual(r["status"],"HOLD");self.assertEqual(r["slots"][0]["summary"]["clamp_outside_triangles"],2)
    def test_compressed_fail(self):
        for ext in ("KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_mesh_quantization","KHR_texture_basisu","EXT_texture_webp"):
            d,b=fixture();d["extensionsUsed"]=[ext]
            with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_unknown_slot_extension_fails(self):
        d,b=fixture(mat={"extensions":{"EXAMPLE_unknown":{"xTexture":{"index":0}}}})
        with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_missing_texcoord_fails(self):
        d,b=fixture(mat={"normalTexture":{"index":0,"texCoord":1}})
        with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_sparse_fail(self):
        d,b=fixture();d["accessors"][0]["sparse"]={}
        with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_untextured_not_a_pass(self):
        r=self.runf(mat={});self.assertEqual(r["status"],"NO_TEXTURED_TRIANGLES");self.assertEqual(len(r["untextured_primitives"]),1)
    def test_invalid_glb_length(self):
        d,b=fixture()
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/"bad.glb";p.write_bytes(makeglb(d,b)[:-1])
            with self.assertRaises(m.Hold):m.read_glb(p)
    def test_jpeg_sof_dimensions(self):
        # Minimal dimension-only SOF structural test; not a JPEG decode validation.
        jpg=b"\xff\xd8\xff\xc0"+struct.pack(">HBHHB",11,8,600,800,1)+b"\x01\x11\x00"+b"\xff\xd9"
        self.assertEqual(m.image_dims(jpg,"image/jpeg"),(800,600))
    def test_unsupported_image(self):
        d,b=fixture();d["images"][0]["mimeType"]="image/ktx2"
        with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_nontriangle_and_skin_fail(self):
        d,b=fixture();d["meshes"][0]["primitives"][0]["mode"]=1
        with self.assertRaises(m.Hold):m.evaluate(d,b)
        d,b=fixture();d["nodes"][0]["skin"]=0
        with self.assertRaises(m.Hold):m.evaluate(d,b)
    def test_cycle_and_shared_fail(self):
        d,b=fixture();d["nodes"][0]["children"]=[0]
        with self.assertRaises(m.Hold):m.evaluate(d,b)
if __name__=="__main__":unittest.main(verbosity=2)
