"""Merge disjoint-heading, same train-only centres' validated 4cm voxel representatives.
Local only, no test rays, original initializer preserved. No fitting or new geometry inference."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(base,alt,base_capture,alt_capture,prior,plan,out):
    pb=base/'geometry-derived-initializer.npz';pa=alt/'geometry-derived-initializer.npz'
    mb=json.loads((base/'depth-validation.json').read_text());ma=json.loads((alt/'depth-validation.json').read_text())
    assert mb['initializer_sha256']==sha(pb) and ma['initializer_sha256']==sha(pa)
    assert mb['frames']==ma['frames']==12 and mb['rgb_exact_previous']==ma['rgb_exact_previous']==12
    captures=[json.loads(p.read_text()) for p in (base_capture,alt_capture,prior)]
    ids=[{f['pose']['id'] for f in m['frames'][:-1]} for m in captures]
    assert len(ids[0])==len(ids[1])==12 and not ids[0]&ids[1] and (ids[0]|ids[1])<=ids[2]
    old={f['pose']['id']:f for f in captures[2]['frames'][:-1]}
    requested=json.loads(plan.read_text())
    assert ids[1]=={f['id'] for f in requested['phase1_exact_rgb_matched_depth_only']}
    assert requested['source_pose_plan_sha256']==captures[0]['planSha256']==captures[1]['planSha256']==captures[2]['planSha256']
    for cap in captures[:2]:
        for f in cap['frames'][:-1]:
            p=f['pose'];o=old[p['id']];assert p['split']=='train' and p['centerId'] in requested['original_train_centres'] and f['sha256']==o['sha256'] and f['c2wOpenCV']==o['c2wOpenCV']
    assert not ({f['pose']['centerId'] for cap in captures[:2] for f in cap['frames'][:-1]}&set(requested['longitudinal_holdout_centres']+requested['unused_reserved_holdout_centres']))
    b=np.load(pb,allow_pickle=False);a=np.load(pa,allow_pickle=False)
    xyz=np.concatenate([b['means'],a['means']]);rgb=np.concatenate([b['rgb'],a['rgb']]);norm=np.concatenate([b['normals'],a['normals']]);count=np.concatenate([b['sample_counts'],a['sample_counts']])
    # Previous validation used float64 world positions prior to serializing means float32. 4cm
    # keys can differ by one cell for exact-boundary samples. Recompute explicit float32-derived
    # keys for both sources consistently; report rather than hide any within-source collision.
    keys=np.floor(xyz.astype(np.float64)/.04).astype(np.int32)
    _,idx,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True)
    # Prior a0 first gives deterministic preference for existing samples where both share voxel.
    counts=np.zeros(len(idx),np.int64);np.add.at(counts,inv,count)
    bkeys=np.unique(keys[:len(b['means'])],axis=0);akeys=np.unique(keys[len(b['means']):],axis=0)
    new=len(idx)-len(bkeys);common=len(bkeys)+len(akeys)-len(idx)
    assert new>0
    out.mkdir(exist_ok=False)
    p=out/'geometry-derived-initializer.npz'
    np.savez_compressed(p,means=xyz[idx],rgb=rgb[idx],normals=norm[idx],sample_counts=counts)
    result={'status':'LOCAL_PROVISIONAL_UNION_NOT_LEARNED','frames':24,'all_train_centres':True,'rgb_exact_previous':24,'original_raw_samples':mb['raw_samples'],'alternate_raw_samples':ma['raw_samples'],'raw_samples':int(counts.sum()),'base_input_representatives':len(b['means']),'alternate_input_representatives':len(a['means']),'base_float32_key_count':len(bkeys),'alternate_float32_key_count':len(akeys),'shared_voxels':common,'new_voxels':new,'unique_voxels':len(idx),'coverage_increase_vs_base_percent':100*new/len(bkeys),'voxel_representative_rule':'first a0 representative preferentially; counts summed, no color mixing; float32 serialized position keys may merge exact-boundary representatives','initializer_sha256':sha(p),'initializer_bytes':p.stat().st_size,'input_base_sha256':sha(pb),'input_alt_sha256':sha(pa),'base_capture_metadata_sha256':sha(base_capture),'alternate_capture_metadata_sha256':sha(alt_capture),'prior_capture_metadata_sha256':sha(prior),'plan_sha256':sha(plan),'scope':'24 exact existing train RGB headings only, no holdout seed, local-only. Known plane validation, arbitrary-surface raycast HOLD. No trained splats or production claim.'}
    (out/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('base','alt','base_capture','alt_capture','prior','plan','output'):p.add_argument(name,type=Path)
    a=p.parse_args();run(a.base,a.alt,a.base_capture,a.alt_capture,a.prior,a.plan,a.output)
