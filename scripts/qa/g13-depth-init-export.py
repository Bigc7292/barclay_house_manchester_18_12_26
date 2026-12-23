"""Local provisional Gaussian initializer: observed RGB surface points, no optimization."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(source,metadata,out,max_points=60000,tangent_sigma=.027):
    assert tangent_sigma in (.027,.02025)
    p=np.load(source,allow_pickle=False);m=json.loads(metadata.read_text());assert m['initializer_sha256']==sha(source)
    xyz=p['means'];rgb=p['rgb'].astype(np.float32)/255.;n=p['normals'];counts=p['sample_counts']
    assert np.isfinite(xyz).all() and np.max(abs(np.linalg.norm(n,axis=1)-1))<1e-5
    # Prefer voxels with more observed samples; counts are not distinct cameras.
    assert 1<=max_points<=200000
    order=np.argsort(-counts,kind='stable')[:max_points];xyz,rgb,n=xyz[order],rgb[order],n[order]
    scales=np.tile(np.array([tangent_sigma,tangent_sigma,.008],np.float32),(len(xyz),1));alpha=np.full(len(xyz),.85,np.float32)
    # Rotate local ellipsoid z axis onto measured local surface normal.
    w=np.sqrt(np.maximum(0,(1+n[:,2])/2));q=np.zeros((len(n),4),np.float32);good=w>1e-5
    q[good,0]=w[good];q[good,1]=-n[good,1]/(2*w[good]);q[good,2]=n[good,0]/(2*w[good])
    q[~good,1]=1.;q/=np.linalg.norm(q,axis=1,keepdims=True)
    # Independent quaternion rotation z -> original normal.
    rotated=np.column_stack((2*(q[:,1]*q[:,3]+q[:,0]*q[:,2]),2*(q[:,2]*q[:,3]-q[:,0]*q[:,1]),1-2*(q[:,1]**2+q[:,2]**2)))
    angle_error=float(np.max(np.linalg.norm(rotated-n,axis=1)));assert angle_error<.001
    out.mkdir(exist_ok=False)
    fields=['x','y','z','nx','ny','nz','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3']
    a=np.column_stack([xyz,n,(rgb-.5)/.28209479177387814,np.log(alpha/(1-alpha)),np.log(scales),q]).astype('<f4')
    assert np.isfinite(a).all()
    header='ply\nformat binary_little_endian 1.0\nelement vertex '+str(len(xyz))+'\n'+''.join('property float '+f+'\n' for f in fields)+'end_header\n'
    ply=out/'g13-geometry-initializer.ply';ply.write_bytes(header.encode()+a.tobytes())
    np.savez_compressed(out/'gaussians-initial.npz',means=xyz,scales=scales,quats=q,opacities=alpha,colors=rgb)
    raw=np.column_stack([xyz,scales,q,alpha,rgb]).astype('<f4');(out/'gaussians.f32').write_bytes(raw.tobytes())
    read=np.frombuffer(ply.read_bytes()[len(header.encode()):],dtype='<f4').reshape(-1,17);assert np.array_equal(read,a)
    errors={'rgb':float(np.max(abs(read[:,6:9]*.28209479177387814+.5-rgb))),'scale':float(np.max(abs(np.exp(read[:,10:13])-scales))),'alpha':float(np.max(abs(1/(1+np.exp(-read[:,9]))-alpha))),'rotatedNormal':angle_error}
    assert max(errors.values())<.001
    result={'status':'PROVISIONAL_GEOMETRY_INITIALIZER_NOT_LEARNED','count':len(xyz),'source_sha256':sha(source),'ply_sha256':sha(ply),'ply_bytes':ply.stat().st_size,'raw_f32_sha256':sha(out/'gaussians.f32'),'npz_sha256':sha(out/'gaussians-initial.npz'),'scale_m':[tangent_sigma,tangent_sigma,.008],'source_point_count':len(p['means']),'deterministic_cap_applied':len(p['means'])>max_points,'opacity':.85,'sh_degree':0,'colors':'observed display RGB, first voxel representative not learned','normal_orientation':'WXYZ quaternion rotates z to estimated depth normal','roundtrip_errors':errors,'coordinate_system':'G13 original world metres Y up, OpenCV camera metadata retained separately','quality_gate':'Geometry plane validation PASS; arbitrary-surface raycast HOLD due clipping guards; no trained gsplat, no live/production quality claim'}
    (out/'export.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('source',type=Path);a.add_argument('metadata',type=Path);a.add_argument('output',type=Path);a.add_argument('--max-points',type=int,default=60000);a.add_argument('--tangent-sigma',type=float,choices=(.027,.02025),default=.027);r=a.parse_args();run(r.source,r.metadata,r.output,r.max_points,r.tangent_sigma)
