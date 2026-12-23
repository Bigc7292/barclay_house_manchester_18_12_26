"""Local only: verify captured depth and generate geometry-derived RGB initializer, not learned splats."""
import argparse,hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(root,prior,out,new_plan=None,diagnostic_only=False,phase3_source_plane_validation=False,voxel_m=.04,adjacent_bath_north_only=False,adjacent_storage_west_only=False):
    assert not (adjacent_bath_north_only and adjacent_storage_west_only)
    adjacent_mode=adjacent_bath_north_only or adjacent_storage_west_only
    assert voxel_m in (.04,.03), "Only existing 4cm or approved 3cm proof"
    assert not (diagnostic_only and phase3_source_plane_validation)
    classify=diagnostic_only or phase3_source_plane_validation
    if adjacent_mode:
        if adjacent_bath_north_only:from g13_adjacent_face import face_candidates,face_normals
        else:from g13_storage_west_face import face_candidates,face_normals
        assert not diagnostic_only and voxel_m==.03
        assert sha(Path('src/three/buildLowerGfScene.ts'))=='88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9'
        assert sha(Path('src/data/lowerGfPlan.ts'))=='7e57d0bc79d65c9a1474f2092597f8cf4e76127258ae74f838aa795314b31f91'
        assert sha(root/'capture-metadata.json') in {'2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52','5d71a1b05e2d11af4e85abe1a29ae2def57e8dec5eee5ad0f64a5f2bd8634e24','c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0','1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e'}
        assert sha(prior/'capture-metadata.json')=='4915215f4a4ad0f93fb43fa451a1889dcea872fbc78a38cb568b14d3f865df46'
        AX=[];AC=[];AN=[]

    if phase3_source_plane_validation:
        assert new_plan and sha(new_plan)=='7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8'
        assert sha(Path('src/three/buildLowerGfScene.ts'))=='88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9'
        assert sha(Path('src/data/lowerGfPlan.ts'))=='7e57d0bc79d65c9a1474f2092597f8cf4e76127258ae74f838aa795314b31f91'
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
    if phase3_source_plane_validation: assert m.get('assembledFromPartial') and m['assemblyProvenance']['overlapExact']
    if m.get('assembledFromPartial'):
        assert m['assets'] is None and m['deniedLocalRequests'] is None and not m['errors'] and m['partial_request_ledger'].startswith('HOLD_UNSERIALIZED_')
        assert m['assemblyProvenance']['overlapExact'] and m['assemblyProvenance']['repeatExact'] and m['assemblyProvenance']['noPriorMutation']
        assert all(not v for v in m['continuationRequestLedger'].values())
    else: assert not m['errors'] and not m['assets'] and not m['deniedLocalRequests']
    assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and m['frames'][0]['depth']['sha256']==m['frames'][-1]['depth']['sha256']
    oldframes={f['pose']['id']:f for f in old['frames'][:-1]}
    X=[];C=[];NN=[];rows=[];checks=[];rgbmatches=[];reprojection=0.;plane_errors=[];plane_support={'floor':0,'ceiling':0};diag_rows=[];diag_groups={k:[] for k in ('floor_all','floor_bare','floor_rug','rug_inner_top','ceiling_all','ceiling_bare','ceiling_fixture','fixture_source_datum')}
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
        if adjacent_mode:
            adjacent=face_candidates(world,valid,mat[:3,3]) & ~room
            adj_smooth=adjacent[1:-1,1:-1].copy()
            for d2,mask in [(z[1:-1,:-2],adjacent[1:-1,:-2]),(z[1:-1,2:],adjacent[1:-1,2:]),(z[:-2,1:-1],adjacent[:-2,1:-1]),(z[2:,1:-1],adjacent[2:,1:-1])]:adj_smooth &= mask & (abs(d2-z0)<.08+.018*z0)
        for d2,mask in [(z[1:-1,:-2],room[1:-1,:-2]),(z[1:-1,2:],room[1:-1,2:]),(z[:-2,1:-1],room[:-2,1:-1]),(z[2:,1:-1],room[2:,1:-1])]:
            smooth &= mask & (abs(d2-z0)<.08+.018*z0)
        dx=world[1:-1,2:]-world[1:-1,:-2];dy=world[2:,1:-1]-world[:-2,1:-1]
        normal=np.cross(dx,dy);mag=np.linalg.norm(normal,axis=-1);smooth &= mag>1e-7
        normal/=np.maximum(mag[...,None],1e-12)
        xyz=world[1:-1,1:-1];toCam=mat[:3,3]-xyz
        # Dominant horizontal patches falling within 5 cm of the exact source floor/ceiling planes.
        # This is independent known-plane consistency, not independent all-surface raycast proof.
        # Diagnostic classification from pinned model source geometry, not fitted residuals or evaluation images.
        # G13 rug at (-8.65,-.7,-.55), +atan(.270053) Y rotation and 1.85 x 1.45 scale.
        # Bevel-box h=.014 centered local Y=.008 -> nominal visible top -0.685.
        if classify:
            yaw=math.atan(.270053); dxr=xyz[...,0]+8.65; dzr=xyz[...,2]+.55
            lx=math.cos(yaw)*dxr-math.sin(yaw)*dzr;lz=math.sin(yaw)*dxr+math.cos(yaw)*dzr
            rug_bbox=(abs(lx)<=.925)&(abs(lz)<=.725);rug_inner=(abs(lx)<=.925-1.85*.03)&(abs(lz)<=.725-1.45*.03)
            # Source exact downlight bezel radius=.085 and pendant canopy radius=.06; mask bounds only, not by Y residual.
            fixture=np.zeros(rug_bbox.shape,bool);fixture_y=np.zeros(rug_bbox.shape,float)
            for xx,zz in [(-8.2,-.4),(-5.2,-.7)]:
                radius_sq=(xyz[...,0]-xx)**2+(xyz[...,2]-zz)**2;mask=radius_sq<=.085**2;fixture|=mask;fixture_y[mask]=2.4375;fixture_y[radius_sq<=.062**2]=2.433
            canopy=(xyz[...,0]+6.35)**2+(xyz[...,2]+.45)**2<=.06**2;fixture|=canopy;fixture_y[canopy]=2.4225
            diag_view={'id':f['pose']['id']}
        for label,height in [('floor',-.7),('ceiling',2.45)]:
            err=abs(xyz[...,1]-height)
            plane_mask=smooth&(abs(normal[...,1])>.99)&(err<.05)
            plane_support[label]+=int(plane_mask.sum());plane_errors.extend(err[plane_mask].tolist())
            if classify:
                cls=rug_bbox if label=='floor' else fixture
                groups={label+'_all':err[plane_mask],label+'_bare':err[plane_mask&~cls],label+('_rug' if label=='floor' else '_fixture'):err[plane_mask&cls]}
                if label=='floor':groups['rug_inner_top']=abs(xyz[...,1]+.685)[plane_mask&rug_inner]
                if label=='ceiling':groups['fixture_source_datum']=abs(xyz[...,1]-fixture_y)[plane_mask&fixture]
                for k,vals in groups.items():
                    diag_groups[k].extend(vals.tolist());diag_view[k]={'n':len(vals),'p95_mm':float(1000*np.percentile(vals,95)) if len(vals) else None,'over_10mm':int((vals>.01).sum())}
        if classify:diag_rows.append(diag_view)
        normal=np.where((normal*toCam).sum(-1,keepdims=True)<0,-normal,normal)
        # RGB source is identical projection; original raster pixel nearest to depth pixel centre.
        rgb=np.array(Image.open(root/f['file']).convert('RGB'))
        colors=rgb[np.clip(v.astype(int),0,f['height']-1), np.clip(u.astype(int),0,f['width']-1)][1:-1,1:-1]
        X.append(xyz[smooth]);C.append(colors[smooth]);NN.append(normal[smooth])
        if adjacent_mode:
            adj_smooth=face_normals(adj_smooth & (mag>1e-7),normal)
            assert not np.any(adj_smooth & smooth)
            AX.append(xyz[adj_smooth]);AC.append(colors[adj_smooth]);AN.append(normal[adj_smooth])
        for c in d['checks']:checks.append(c['errorM'])
        rows.append({'id':f['pose']['id'],'validDepthPixels':int(valid.sum()),'roomPixels':int(room.sum()),'surfaceSamples':int(smooth.sum()),'depthMinM':float(z[valid].min()),'depthMaxM':float(z[valid].max()),'rgbExactPrevious':rgbmatches[-1],'raycastChecks':d['checks'],'adjacent_observed_samples':int(adj_smooth.sum()) if adjacent_mode else 0})
    assert reprojection<1e-8 and min(plane_support.values())>1000
    # Independent geometric comparison gate: report statistics; fail if large discrepancy.
    errors=np.asarray(checks);good=errors<.025
    if len(errors)>=8: assert good.mean()>=.8 and np.median(errors)<.005,(len(errors),float(good.mean()),float(np.median(errors)))
    plane=np.array(plane_errors)
    source_plane_proof=None
    if classify:
        stat=lambda v:{'n':len(v),'median_mm':float(1000*np.median(v)) if len(v) else None,'p95_mm':float(1000*np.percentile(v,95)) if len(v) else None,'over_10mm':int((np.array(v)>.01).sum())}
        result={'status':'DIAGNOSTIC_ONLY_NO_INITIALIZER_OR_GATE_CHANGE','legacy_combined':stat(plane),'groups':{k:stat(v) for k,v in diag_groups.items()},'bare_floor_ceiling_combined':stat(diag_groups['floor_bare']+diag_groups['ceiling_bare']),'views':diag_rows,'raycast_checks':len(errors),'diagnostic_masks':'source rug bounding rect and exact downlight/canopy circles, residual-independent, no views removed'}
        if diagnostic_only:
            with out.open('x') as stream:json.dump(result,stream,indent=2)
            print(json.dumps({k:v for k,v in result.items() if k!='views'},indent=2));return
        # Same original tolerances, all 16 views retained. Source geometry footprint categorization applies
        # ONLY to the accuracy checks, never to accepted depth samples/initializer XYZ/RGB/normals.
        groups=result['groups'];bare=result['bare_floor_ceiling_combined'];assert groups['floor_bare']['n']>1000 and groups['ceiling_bare']['n']>1000 and groups['rug_inner_top']['n']>1000 and groups['fixture_source_datum']['n']>0
        for g in (bare,groups['floor_bare'],groups['ceiling_bare'],groups['rug_inner_top'],groups['fixture_source_datum']):
            assert g['median_mm']<5 and g['p95_mm']<10,g
        source_plane_proof=dict(result);source_plane_proof['status']='SOURCE_AWARE_DATUM_PASS_LEGACY_COMBINED_FAIL';source_plane_proof['original_thresholds_unchanged']=True
    else: assert np.median(plane)<.005 and np.percentile(plane,95)<.01,(float(np.median(plane)),float(np.percentile(plane,95)))
    xyz=np.concatenate(X);rgb=np.concatenate(C);nrm=np.concatenate(NN)
    assert len(xyz)>10000
    baseline_raw_samples=len(xyz)
    if adjacent_mode:
        xyz=np.concatenate(AX);rgb=np.concatenate(AC);nrm=np.concatenate(AN)
        if not len(xyz):
            out.mkdir(exist_ok=False);(out/'depth-validation.json').write_text(json.dumps({'status':'NO_ADJACENT_OBSERVED_SAMPLES','baseline_raw_samples':baseline_raw_samples,'adjacent_observed_samples':0},indent=2));return
    # Deterministic voxel pooling, choose first exact observed position and color. For 3cm proof retain
    # original float64-derived integer keys so later stage union is exactly global key pooling (not rekeying float32).
    voxel_keys,indices,counts=np.unique(np.floor(xyz/voxel_m).astype(np.int32),axis=0,return_index=True,return_counts=True)
    out.mkdir(exist_ok=False)
    arrays=dict(means=xyz[indices].astype(np.float32),rgb=rgb[indices],normals=nrm[indices].astype(np.float32),sample_counts=counts)
    if voxel_m==.03:arrays['voxel_keys']=voxel_keys
    np.savez_compressed(out/'geometry-derived-initializer.npz',**arrays)
    npz=out/'geometry-derived-initializer.npz'
    result={'status':'LOCAL_DEPTH_GEOMETRY_ONLY','method':f'opaque depth render, calibrated unprojection and {voxel_m*100:g}cm voxel pooling; no training or Gaussian optimization','voxel_m':voxel_m,'retained_integer_keys':voxel_m==.03,'capture_metadata_sha256':sha(root/'capture-metadata.json'),'frames':expected_count,'all_train_centres':True,'raw_samples':len(xyz),'baseline_raw_samples':baseline_raw_samples,'adjacent_bath_north_only':adjacent_bath_north_only,'adjacent_storage_west_only':adjacent_storage_west_only,'unique_voxels':len(indices),'voxels_seen_multiple_samples':int((counts>1).sum()),'max_reprojection_px':reprojection,'raycast_checks':len(errors),'raycast_median_error_m':float(np.median(errors)) if len(errors) else None,'raycast_p95_error_m':float(np.percentile(errors,95)) if len(errors) else None,'raycast_max_error_m':float(errors.max()) if len(errors) else None,'raycast_within_25mm':float(good.mean()) if len(errors) else None,'known_plane_support':plane_support,'known_plane_median_error_m':float(np.median(plane)),'known_plane_p95_error_m':float(np.percentile(plane,95)),'source_aware_plane_proof':source_plane_proof,'independent_all_surface_validation':'HOLD if raycast checks unavailable due clipping planes; known horizontal plane consistency only','rgb_exact_previous':None if requested else sum(rgbmatches),'new_train_only_views':expected_count if requested else 0,'source_request_ledger':m.get('partial_request_ledger','PASS_CAPTURE_LOGS'),'initializer_sha256':sha(npz),'initializer_bytes':npz.stat().st_size,'rows':rows,'scope':'local only; geometry-derived initializer; no training, no photorealism, possible depth ambiguity at clipping/transparency and occlusions'}
    (out/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='rows'},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('capture',type=Path);a.add_argument('prior',type=Path);a.add_argument('output',type=Path);a.add_argument('--new-plan',type=Path);a.add_argument('--diagnostic-only',action='store_true');a.add_argument('--phase3-source-plane-validation',action='store_true');a.add_argument('--voxel-m',type=float,choices=(.04,.03),default=.04);a.add_argument('--adjacent-bath-north-only',action='store_true');a.add_argument('--adjacent-storage-west-only',action='store_true');r=a.parse_args();run(r.capture,r.prior,r.output,r.new_plan,r.diagnostic_only,r.phase3_source_plane_validation,r.voxel_m,r.adjacent_bath_north_only,r.adjacent_storage_west_only)
