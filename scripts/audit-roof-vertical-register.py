"""Reproducible read-only historical roof section vs exact canonical V3 check.
Usage (from review worktree): python scripts/audit-roof-vertical-register.py
Manual raster picks are documented in the companion report; no source PDFs copied.
"""
import argparse
import collections
import hashlib
import json
import pathlib
import struct

ROOT = pathlib.Path(__file__).resolve().parents[1]
NATIVE = ROOT / "public/hybrid/canonical-review/native-scene-v3-packed.glb"
EXPECTED = "6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03"
LOCKS = {
    "stage/plain.glb": "bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4",
    "stage/plain.ao.bin": "ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde",
    "stage/plain.ao.json": "a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415",
    "hybrid/project-side-rear-geometry-v4.glb": "a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80",
    "hybrid/side-rear-geometry-overlay.glb": "e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806",
}
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

z = NATIVE.read_bytes()
assert hashlib.sha256(z).hexdigest() == EXPECTED
assert len(z) == 22511836
magic, version, size = struct.unpack_from("<4sII", z)
assert (magic, version, size) == (b"glTF", 2, len(z))
j, kind = struct.unpack_from("<I4s", z, 12)
assert kind == b"JSON"
g = json.loads(z[20:20+j])
nb, kind = struct.unpack_from("<I4s", z, 20+j)
assert kind == b"BIN\x00"
b = memoryview(z)[28+j:28+j+nb]

def read(i):
    a = g["accessors"][i]
    v = g["bufferViews"][a["bufferView"]]
    fmt = {5126:"f", 5125:"I", 5123:"H", 5121:"B"}[a["componentType"]]
    c = {"SCALAR":1, "VEC3":3}[a["type"]]
    item = struct.Struct("<" + fmt * c)
    stride = v.get("byteStride",item.size)
    offset=v.get("byteOffset",0)+a.get("byteOffset",0)
    return [item.unpack_from(b,offset+stride*i) for i in range(a["count"])]

def points(node):
    return [p for q in g["meshes"][g["nodes"][node]["mesh"]]["primitives"]
            for p in read(q["attributes"]["POSITION"])]

def level(node):
    return round(max(p[1] for p in points(node)),6)

# The nodes are local to parents with zero Y translation/unit Y scale and only
# a Y-axis rotation (if any). Confirm this before comparing vertical datums.
def y_safe(i):
    parents=[n for n in g["nodes"] if i in n.get("children",[])]
    for n in parents:
        assert n.get("translation",[0,0,0])[1] == 0
        assert n.get("scale",[1,1,1])[1] == 1
        q=n.get("rotation",[0,0,0,1]); assert q[0] == q[2] == 0
        assert "matrix" not in n
        y_safe(g["nodes"].index(n))
for i in [8,12,16,20,24,33,98,99,100,102,141]:
    y_safe(i)

# M18-A historic proposed cross section; printed existing slab dimensions.
floor_model=[level(i) for i in [8,12,16,20,24,102]]
floor_gap = [round(b-a,6) for a,b in zip(floor_model, floor_model[1:])]
floor_drawn=[3.663,3.925,3.290,3.323,3.480]
assert all(abs(a-b)<0.00001 for a,b in zip(floor_gap,floor_drawn))
assert [level(i) for i in [98,99,100]] == floor_model[2:5]

tower=33
assert g["nodes"][tower]["name"]=="HERO_roof_tower"
levels=sorted({round(p[1],6) for p in points(tower)})
areas=collections.defaultdict(float)
for q in g["meshes"][g["nodes"][tower]["mesh"]]["primitives"]:
    v=read(q["attributes"]["POSITION"])
    f=read(q["indices"])
    for i in range(0,len(f),3):
        p,r,s=[v[f[k][0]] for k in range(i,i+3)]
        if max(p[1],r[1],s[1])-min(p[1],r[1],s[1]) < 0.000001:
            areas[round(p[1],6)] += abs((r[0]-p[0])*(s[2]-p[2])-(r[2]-p[2])*(s[0]-p[0]))/2
assert len(levels)==2, levels
height=levels[-1]-levels[0]

raster=[]
for drawing, scale_m, x0,x1, deck, high,low in [
    ("12982-D08-A",2.5,58,201,699,436,536),
    ("12982-D09-A",5.0,57,260,882,696,767),
]:
    px_per_m=(x1-x0)/scale_m
    for feature, y in [("lift roof",high),("stair/riser roof",low)]:
        h=(deck-y)/px_per_m
        # ±2 source pixels on each independently picked line and scale endpoint.
        uncertainty_interval=((deck-y-4)*scale_m/(x1-x0+4),
                              (deck-y+4)*scale_m/(x1-x0-4))
        raster.append({"drawing":drawing,"feature":feature,
                       "rasterWidthPx":1700,"pixelScale":px_per_m,
                       "deckY":deck,"featureY":y,"graphicalHeightMetres":round(h,3),
                       "manualPickIntervalMetres":[round(k,3) for k in uncertainty_interval],
                       "modelMinusGraphicalHeightMetres":round(height-h,3)})
parser=argparse.ArgumentParser()
parser.add_argument("--legacy-public",type=pathlib.Path,help="read-only archived public path for two omitted legacy hybrid assets")
args=parser.parse_args()
locks={}
for k in LOCKS:
    path=ROOT/"public"/k
    if not path.exists() and k.startswith("hybrid/") and args.legacy_public:
        path=args.legacy_public/k
    locks[k]=sha(path)
assert locks==LOCKS
print(json.dumps({"nativeSHA256":EXPECTED,"nativeBytes":size,
                  "floorTopY_metres":floor_model,"floorGapsMetres":floor_gap,
                  "historicalPrintedGapsMetres":floor_drawn,
                  "towerNode":tower,"towerVertexY_metres":levels,
                  "towerHorizontalProjectionAreas_m2":dict(areas),
                  "towerHeightMetres":round(height,6),
                  "copingNode141TopYMetres":level(141),
                  "historicRasterPicks":raster,"fiveProtectedHashes":locks,
                  "decision":"HOLD current roof height / no mesh change"},indent=2))
