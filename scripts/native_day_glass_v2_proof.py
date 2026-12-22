"""Generate an offline-only native DAY glazing proof from the exact packed pair."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import struct

CANONICAL = "506ae9fc193d41ab931308013da118b4b33d45f4fdb7a509c08d8f783c71dece"
NATIVE = "14d9dde36f0815a13ab9ef4ae02cc51bcc958b178c6322079234d3157e29354a"
TARGETS = {7: 34, 11: 35, 14: 33, 18: 34, 23: 35}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unpack(data):
    magic, version, size, jlen, jtype = struct.unpack_from("<4sIIII", data)
    require((magic, version, size, jtype) == (b"glTF", 2, len(data), 0x4E4F534A), "Invalid GLB header")
    end = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, end)
    require((blen, btype) == (len(data) - end - 8, 0x004E4942), "Invalid BIN chunk")
    raw = data[20:end]
    return raw, json.loads(raw), data[end+8:]


def view(j, binary, index):
    v = j["bufferViews"][index]
    require(v["buffer"] == 0, "Unexpected external buffer")
    off = v.get("byteOffset", 0)
    return {k: val for k, val in v.items() if k != "byteOffset"}, binary[off:off+v["byteLength"]]


def accessor(j, binary, index):
    a = j["accessors"][index]
    return {k: val for k, val in a.items() if k != "bufferView"}, view(j, binary, a["bufferView"])


def primitive(j, i):
    node = j["nodes"][i]
    require(node["name"].endswith("_glass"), "Unexpected node")
    p = j["meshes"][node["mesh"]]["primitives"]
    require(len(p) == 1, "Unexpected mesh")
    return p[0]


def generate(canonical, native):
    require(sha(canonical) == CANONICAL, "Canonical digest mismatch")
    require(sha(native) == NATIVE, "Native digest mismatch")
    _, c, cb = unpack(canonical)
    raw, n, nb = unpack(native)
    require(c["materials"][9] == n["materials"][9], "Material 9 mismatch")
    require(not any(k.startswith("emissive") for k in c["materials"][9]), "Unexpected emissive")
    require(c["textures"][9] == n["textures"][9], "Texture descriptor mismatch")
    require(c["samplers"][0] == n["samplers"][0], "Sampler mismatch")
    ci, ni = c["images"][9], n["images"][9]
    require({k:v for k,v in ci.items() if k != "bufferView"} == {k:v for k,v in ni.items() if k != "bufferView"}, "Image descriptor mismatch")
    require(view(c, cb, ci["bufferView"]) == view(n, nb, ni["bufferView"]), "Image bytes mismatch")
    expected = copy.deepcopy(n)
    changes = []
    restored = []
    for i, previous in TARGETS.items():
        cp, np = primitive(c, i), primitive(n, i)
        require(cp["material"] == 9 and np["material"] == previous, "Unexpected material index")
        require(c["nodes"][i]["name"] == n["nodes"][i]["name"], "Node name mismatch")
        require(cp["attributes"].keys() == np["attributes"].keys(), "Attribute mismatch")
        for key in np["attributes"]:
            require(accessor(c, cb, cp["attributes"][key]) == accessor(n, nb, np["attributes"][key]), "Attribute bytes differ: " + key)
        require(accessor(c, cb, cp["indices"]) == accessor(n, nb, np["indices"]), "Index bytes differ")
        p = primitive(expected, i)
        p["material"] = 9
        old = json.dumps(np, separators=(",", ":")).encode()
        new = json.dumps(p, separators=(",", ":")).encode()
        require(raw.count(old) == 1, "Nonunique primitive JSON")
        raw = raw.replace(old, new, 1)
        restored.append((old,new))
        changes.append({"node": i, "name": n["nodes"][i]["name"], "oldMaterial": previous, "newMaterial": 9, "attributesAndIndicesMatchCanonical": True})
    raw = raw.rstrip(b" ") + b" " * (-len(raw.rstrip(b" ")) % 4)
    out = struct.pack("<4sIIII", b"glTF", 2, 28 + len(raw) + len(nb), len(raw), 0x4E4F534A) + raw + struct.pack("<II", len(nb), 0x004E4942) + nb
    _, actual, actual_bin = unpack(out)
    require(actual == expected and actual_bin == nb, "Unexpected modification")
    check = raw.rstrip(b" ")
    for old,new in reversed(restored):
        require(check.count(new) == 1, "Nonunique reverse patch")
        check = check.replace(new, old, 1)
    require(check == unpack(native)[0].rstrip(b" "), "Unrelated JSON bytes changed")
    report = {"canonicalSHA256": CANONICAL, "nativeSHA256": NATIVE, "candidateSHA256": sha(out), "bytes": len(out), "binSHA256": sha(nb), "material9ImageSHA256": sha(view(n, nb, ni["bufferView"])[1]), "changes": changes, "allOtherJSONBytesAndBINIdentical": True, "scope": "v2 offline daytime diagnostic only; not a replacement for night-banked native asset"}
    return out, report


def main():
    p = argparse.ArgumentParser()
    p.add_argument("canonical", type=Path)
    p.add_argument("native", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("report", type=Path)
    a = p.parse_args()
    require(len({x.resolve() for x in (a.canonical,a.native,a.output,a.report)}) == 4, "Paths must be distinct")
    require(not a.output.exists() and not a.report.exists(), "Refuse overwrite")
    data, report = generate(a.canonical.read_bytes(), a.native.read_bytes())
    with a.output.open("xb") as f:
        f.write(data)
    with a.report.open("x",encoding="utf8") as f:
        json.dump(report,f,indent=2)
    print(json.dumps(report,indent=2))


if __name__ == "__main__":
    main()
