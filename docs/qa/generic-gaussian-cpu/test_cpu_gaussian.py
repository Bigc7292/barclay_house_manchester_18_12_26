"""Lightweight independent checks of the analytic renderer RGB Jacobian."""
import numpy as np
from cpu_gaussian import SparseRaster,metrics,W,H,PIX
xyz=np.array([[0,0,2.],[.1,.1,2.4]])
n=np.array([[0,0,-1.],[0,0,-1.]])
f={'c2wOpenCV':np.eye(4).tolist(),'w2cOpenCV':np.eye(4).tolist(),'K':[[175,0,160],[0,175,120],[0,0,1]]}
r=SparseRaster(xyz,n,f); rng=np.random.default_rng(14); c=rng.random((2,3)); target=rng.random((PIX,3)); pred=r.render(c); grad=r.grad(pred-target); fd=np.zeros_like(c); eps=1e-5
for i in range(2):
    for j in range(3):
        a=c.copy(); b=c.copy(); a[i,j]+=eps;b[i,j]-=eps
        fd[i,j]=(.5*np.sum((r.render(a)-target)**2)-.5*np.sum((r.render(b)-target)**2))/(2*eps)
assert np.max(abs(fd-grad))<1e-6
assert np.all(r.bg>=0) and np.all(r.bg<=1)
assert np.allclose(r.render(np.full((2,3),.5)),.5)
assert abs(metrics(pred,pred)['ssim_7x7_uniform_valid_rgb']-1)<1e-12
print('PASS 4 checks: analytic RGB gradient, transmittance bounds, neutral render, identical SSIM')
