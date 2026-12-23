"""Local only: verify captured depth and generate geometry-derived RGB initializer, not learned splats."""
import argparse,hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(root,prior,out,new_plan=None):
    m=json.loads((root/'capture-metadata.json').read_text()); old=json.loads((prior/'capture-metadata.json').read_text())
    requested=json.loads(new_plan.read_text()) if new_plan else None
    expected_count=16 if requested else 12
    assert m['mode']=='depth' and m['uniqueFrames']==expected_count and len(m['frames'])==expected_count+1
    assert m['source']==old['source'] and m['sceneSha256']==old['sceneSha256'] and m['planSha256']==old['planSha256']
    if requested:
        assert m['planSha256']==requested['source_pose_plan_sha256']
        assert {f['pose']['id'] for f in m['frames'][:-1]}=={r['id'] for r in requested['phase2_new_train_only_rgb_depth']}
        excluded=set(requested['original_train_centres']+requested['longitudinal_holdout_centres']+requested['unused_reserved_holdout_centres'])
        assert len({f['pose']['centerId'] for f in m['frames'][:-1]})==8 and not {f['pose']['centerId'] for f in m['frames'][:-1]}&excluded
    assert not m['errors'] and not m['assets'] and not m['deniedLocalRequests']
    assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and m['frames'][0]['depth']['sha256']==m['frames'][-1]['depth']['sha256']
    oldframes={f['pose']['id']:f for f in old['frames'][:-1]}
    X=[];C=[];NN=[];rows=[];checks=[];rgbmatches=[];reprojection=0.;plane_errors=[];plane_support={'floor':0,'ceiling':0}
    for f in m['frames'][:-1]:
        assert f['pose']['split']=='train'
        if requested:
            assert f['pose']['id'] not in oldframes
            assert f['pose']==next(r for r in requested['phase2_new_train_only_rgb_depth'] if r['id']==f['pose']['id'])
            assert f['K']==old['frames'][0]['K'] and (f['width'],f['height'])==(old['frames'][0]['width'],old['frames'][0]['height'])
        else:
            assert f['pose']['id'] in oldframes
            oldf=oldframes[f['pose']['id']];assert f['c2wOpenCV']==oldf['c2wOpenCV'] and f['K']==oldf['K']
        assert not f['rightsAudit']['rejected'] and not f['backdropAudit']['remainingStreetPhotoMaterialReferences']
        assert f['rightsAudit']==old['frames'][0]['rightsAudit']
        assert sha(root/f['file'])==f['sha256'];rgbmatches.append(None if requested else f['sha256']==oldf['sha256'])
        d=f['depth'];p=root/d['file'];assert sha(p)==d['sha256'];w,h=d['width'],d['height']
        a=np.frombuffer(p.read_bytes(),dtype=np.uint8).reshape(h,w,4)[::-1].copy()
        valid=~np.all(a==255,axis=-1)
        z=a.astype(np.float64)@np.array([1/256,1/65536,1/16777216,1/(255*16777216)])
        near,far=f['near'],f['far'];z=near*far/(far-z*(far-near))
        valid &= np.isfinite(z)&(z>=near)&(z<8.0)
        yy,xx=np.mgrid[:h,:w];u=(xx+.5)*f['width']/w;v=(yy+.5)*f['height']/h;k=f['K']
        cv=np.stack(((u-k['cx'])/k['fx']*z,(v-k['cy'])/k['fy']*z,z),axis=-1)
        mat=np.array(f['c2wOpenCV']);world=cv@mat[:3,:3].T+mat[:3,3]
        # Verify metric unprojection by independent camera inverse.
        cam=world@np.array(f['w2cOpenCV'])[:3,:3].T+np.array(f['w2cOpenCV'])[:3,3]
        pu=k['fx']*cam[...,0]/cam[...,2]+k['cx'];pv=k['fy']*cam[...,1]/cam[...,2]+k['cy']
        reprojection=max(reprojection,float(np.max(abs(pu[valid]-u[valid]))),float(np.max(abs(pv[valid]-v[valid]))))
        # G13 known camera room polygon, allow near-surface wall margin .14m; exclude visible exterior and adjacent rooms.
        px,py,pz=world.transpose(2,0,1)
        poly=np.array([[-10.2,-2],[-4.75,-2-.270053*5.45],[-4.12,.55],[-4.25,1.85],[-10.2,1.85]])
        inside=np.zeros((h,w),bool);mind=np.full((h,w),np.inf)
        for A,B in zip(poly,np.roll(poly,-1,axis=0)):
            ax,az=A;bx,bz=B;dx,dz=B-A
            if abs(dz)>1e-12:inside ^= ((az>pz)!=(bz>pz)) & (px < (bx-ax)*(pz-az)/(bz-az)+ax)
            t=np.clip(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz),0,1)
            mind=np.minimum(mind,np.hypot(px-ax-t*dx,pz-az-t*dz))
        room=valid&(inside|(mind<.14))&(py>=-.78)&(py<=2.53)
        # Depth discontinuity rejection for spatially mixed samples; 5-neighbour surface normal.
        smooth=room[1:-1,1:-1].copy();z0=z[1:-1,1:-1]
        for d2,mask in [(z[1:-1,:-2],room[1:-1,:-2]),(z[1:-1,2:],room[1:-1,2:]),(z[:-2,1:-1],room[:-2,1:-1]),(z[2:,1:-1],room[2:,1:-1])]:
            smooth &= mask & (abs(d2-z0)<.08+.018*z0)
        dx=world[1:-1,2:]-world[1:-1,:-2];dy=world[2:,1:-1]-world[:-2,1:-1]
        normal=np.cross(dx,dy);mag=np.linalg.norm(normal,axis=-1);smooth &= mag>1e-7
        normal/=np.maximum(mag[...,None],1e-12)
        xyz=world[1:-1,1:-1];toCam=mat[:3,3]-xyz
        # Dominant horizontal patches falling within 5 cm of the exact source floor/ceiling planes.
        # This is independent known-plane consistency, not independent all-surface raycast proof.
        for label,height in [('floor',-.7),('ceiling',2.45)]:
            err=abs(xyz[...,1]-height)
            plane_mask=smooth&(abs(normal[...,1])>.99)&(err<.05)
            plane_support[label]+=int(plane_mask.sum());plane_errors.extend(err[plane_mask].tolist())
        normal=np.where((normal*toCam).sum(-1,keepdims=True)<0,-normal,normal)
        # RGB source is identical projection; original raster pixel nearest to depth pixel centre.
        rgb=np.array(Image.open(root/f['file']).convert('RGB'))
        colors=rgb[np.clip(v.astype(int),0,f['height']-1), np.clip(u.astype(int),0,f['width']-1)][1:-1,1:-1]
        X.append(xyz[smooth]);C.append(colors[smooth]);NN.append(normal[smooth])
        for c in d['checks']:checks.append(c['errorM'])
        rows.append({'id':f['pose']['id'],'validDepthPixels':int(valid.sum()),'roomPixels':int(room.sum()),'surfaceSamples':int(smooth.sum()),'depthMinM':float(z[valid].min()),'depthMaxM':float(z[valid].max()),'rgbExactPrevious':rgbmatches[-1],'raycastChecks':d['checks']})
    assert reprojection<1e-8 and min(plane_support.values())>1000
    # Independent geometric comparison gate: report statistics; fail if large discrepancy.
    errors=np.asarray(checks);good=errors<.025
    if len(errors)>=8: assert good.mean()>=.8 and np.median(errors)<.005,(len(errors),float(good.mean()),float(np.median(errors)))
    plane=np.array(plane_errors);assert np.median(plane)<.005 and np.percentile(plane,95)<.01,(float(np.median(plane)),float(np.percentile(plane,95)))
    xyz=np.concatenate(X);rgb=np.concatenate(C);nrm=np.concatenate(NN)
    assert len(xyz)>10000
    # Deterministic voxel pooling; 4cm grid, choose first representative (not invented color).
    _,indices,counts=np.unique(np.floor(xyz/.04).astype(np.int32),axis=0,return_index=True,return_counts=True)
    out.mkdir(exist_ok=False)
    np.savez_compressed(out/'geometry-derived-initializer.npz',means=xyz[indices].astype(np.float32),rgb=rgb[indices],normals=nrm[indices].astype(np.float32),sample_counts=counts)
    npz=out/'geometry-derived-initializer.npz'
    result={'status':'LOCAL_DEPTH_GEOMETRY_ONLY','method':'opaque depth render, calibrated unprojection and 4cm voxel pooling; no training or Gaussian optimization','frames':expected_count,'all_train_centres':True,'raw_samples':len(xyz),'unique_voxels':len(indices),'voxels_seen_multiple_samples':int((counts>1).sum()),'max_reprojection_px':reprojection,'raycast_checks':len(errors),'raycast_median_error_m':float(np.median(errors)) if len(errors) else None,'raycast_p95_error_m':float(np.percentile(errors,95)) if len(errors) else None,'raycast_max_error_m':float(errors.max()) if len(errors) else None,'raycast_within_25mm':float(good.mean()) if len(errors) else None,'known_plane_support':plane_support,'known_plane_median_error_m':float(np.median(plane)),'known_plane_p95_error_m':float(np.percentile(plane,95)),'independent_all_surface_validation':'HOLD if raycast checks unavailable due clipping planes; known horizontal plane consistency only','rgb_exact_previous':None if requested else sum(rgbmatches),'new_train_only_views':expected_count if requested else 0,'initializer_sha256':sha(npz),'initializer_bytes':npz.stat().st_size,'rows':rows,'scope':'local only; geometry-derived initializer; no training, no photorealism, possible depth ambiguity at clipping/transparency and occlusions'}
    (out/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='rows'},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('capture',type=Path);a.add_argument('prior',type=Path);a.add_argument('output',type=Path);a.add_argument('--new-plan',type=Path);r=a.parse_args();run(r.capture,r.prior,r.output,r.new_plan)
