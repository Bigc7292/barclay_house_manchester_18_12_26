"""Bake the standalone Night window hue mask into a core glTF emissive texture."""
import io
import json
from pathlib import Path
import struct

from PIL import Image

root = Path(__file__).resolve().parent.parent
data = (root / "public/stage/plain.glb").read_bytes()
end = 20 + struct.unpack_from("<I", data, 12)[0]
doc = json.loads(data[20:end])
glass = next(m for m in doc["materials"] if m["name"] == "Glass_dark")
tex = doc["textures"][glass["pbrMetallicRoughness"]["baseColorTexture"]["index"]]
view = doc["bufferViews"][doc["images"][tex["source"]]["bufferView"]]
offset = end + 8 + view.get("byteOffset", 0)
image = Image.open(io.BytesIO(data[offset:offset + view["byteLength"]])).convert("RGB")


def linear(x):
    x = x / 255
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4


def srgb(x):
    x = min(1, max(0, x))
    return round(255 * (x * 12.92 if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055))


lookup = [linear(v) for v in range(256)]
gray = bytearray()
for red, green, blue in image.getdata():
    r, g, b = lookup[red], lookup[green], lookup[blue]
    t = min(1, max(0, (r - b - .015) / (.19 - .015)))
    warm = t * t * (3 - 2 * t)
    luminance = .2126 * r + .7152 * g + .0722 * b
    gray.append(srgb(1.65 * (.075 + .925 * warm) * luminance ** .5))

Image.frombytes("L", image.size, bytes(gray)).convert("RGB").save(
    root / "scripts/assets/native-window-warm-mask.png", optimize=True
)
