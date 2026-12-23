"""Local only: encode trained color/opacity into exact original phase2 PLY geometry."""
import json,hashlib
from pathlib import Path
import numpy as np
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
root=Path(__file__).resolve().parent
fit=root/'phase2-fit-001'
seed_dir=Path.home()/'bh-g13-depth-proof'/'export-phase2-union'
seed=seed_dir/'g13-geometry-initializer.ply'
assert sha(seed)=='48a959c04e650464580dad7a39944263bbc266a558cdcd581e38ff0742b69955'
assert sha(seed_dir/'gaussians-initial.npz')=='04d664c99e897438a0cae12e175c3767ea93c5ba55ed910bc26b07e31612f45e'
report=json.loads((fit/'summary.json').read_text())
with np.load(fit/'learned-color-opacity.npz',allow_pickle=False) as opt,np.load(seed_dir/'gaussians-initial.npz',allow_pickle=False) as old:
    assert sha(fit/'learned-color-opacity.npz')==report['output_sha']
    for k in ('means','scales','quats'):assert np.array_equal(opt[k],old[k])
    colors=opt['colors'];alpha=opt['opacities']
    assert colors.shape==(74958,3) and alpha.shape==(74958,) and np.isfinite(colors).all() and np.all((colors>=0)&(colors<=1)) and np.all((alpha>0)&(alpha<1))
b=seed.read_bytes();end=b.index(b'end_header\n')+11
a=np.frombuffer(b[end:],dtype='<f4').reshape(74958,17);opt=a.copy()
opt[:,6:9]=(colors-.5)/.28209479177387814;opt[:,9]=np.log(alpha/(1-alpha))
assert np.array_equal(opt[:,:6],a[:,:6]) and np.array_equal(opt[:,10:],a[:,10:])
assert np.max(abs(opt[:,6:9]*.28209479177387814+.5-colors))<1e-6 and np.max(abs(1/(1+np.exp(-opt[:,9]))-alpha))<1e-6
out=fit/'learned-color-opacity.ply'
with out.open('xb') as f:f.write(b[:end]+opt.tobytes())
assert out.stat().st_size==seed.stat().st_size and np.isfinite(opt).all()
print(json.dumps(dict(status='FIXED_GEOMETRY_FITTED_COLOR_OPACITY_LOCAL_ONLY',sha=sha(out),bytes=out.stat().st_size,count=len(opt),geometry_byte_exact=True)))
