"""Build the front-only rain/patina mask for native Maps. No photos embedded."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

w, h = 2048, 1024
rng = np.random.default_rng(3501914)
x = np.linspace(-.85, 38.35, w)[None, :]
y = np.linspace(20.45, -.5, h)[:, None]

def field(cols, rows, blur=0):
    src = Image.fromarray(rng.integers(0, 256, size=(rows, cols), dtype=np.uint8))
    out = src.resize((w, h), Image.Resampling.BICUBIC)
    if blur:
        out = out.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(out, dtype=np.float32)/255

fine = field(860, 425)
clouds = field(111, 52)
broad = field(28, 14)
run = field(290, 15, 1)
start = field(170, 7, 1)
tone = .973 - .070*clouds - .040*broad - .035*fine
stain = np.zeros((h, w), dtype=np.float32)
# Existing building ledges and sill courses (model-local metres). Fade down
# from those levels only; leave the main faces cream, not globally darkened.
for lip, reach, strength in [
    (19.91,.28,.19), (17.15,.43,.23), (13.76,.60,.17),
    (10.08,.59,.20), (6.41,.49,.27),
]:
    d = lip - y
    tooth = np.clip((run-.42)*2.05, 0, 1)
    drip = np.exp(-np.maximum(d, 0)/(reach*(.35+.85*start)))
    edge = .19*np.exp(-np.abs(d-.035)/.082)
    stain += strength*((.30+.70*tooth)*drip*(d>=0)+edge)
# Small mottles group where water gets trapped. No moss plants or fake block seams.
tone -= stain * (.77 + .35*clouds)
tone -= .085*np.maximum((clouds-.73)*3.1, 0)*(.4+.6*broad)
rgb = np.stack([tone-.071*stain, tone-.034*stain, tone-.092*stain], axis=-1)
im = Image.fromarray(np.round(255*np.clip(rgb, 0, 1)).astype(np.uint8))
im.save(Path(__file__).with_name('assets')/'native-front-patina.jpg', quality=90, subsampling=0, optimize=True)
