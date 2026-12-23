"""Phase3: exact 4cm representative union of validated Phase2 prior and new 16 training-only views; no fitting."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
BASE='89b68b581f7f568b17110431b9f3d42911273c38079f63c81dfb028f9fe7e4c7'
PLAN='7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8'
def run(root,prior,plan,out):
    base=root/'geometry-phase2-union'; stage=root/'geometry-phase3'; cap=root/'phase3-combined'/'capture-metadata.json'
    bp=base/'geometry-derived-initializer.npz';ap=stage/'geometry-derived-initializer.npz';bm=load(base/'depth-validation.json');am=load(stage/'depth-validation.json')
    assert sha(bp)==bm['initializer_sha256']==BASE and am['initializer_sha256']==sha(ap)
    assert bm['frames']==40 and bm['distinct_train_centres']==20 and bm['raw_samples']==1214632 and bm['unique_voxels']==74958
    assert am['frames']==am['new_train_only_views']==16 and am['rgb_exact_previous'] is None
    proof=am['source_aware_plane_proof'];assert proof['status']=='SOURCE_AWARE_DATUM_PASS_LEGACY_COMBINED_FAIL' and proof['original_thresholds_unchanged']
    for g in (proof['bare_floor_ceiling_combined'],*(proof['groups'][k] for k in ('floor_bare','ceiling_bare','rug_inner_top','fixture_source_datum'))):assert g['median_mm']<5 and g['p95_mm']<10
    assert sha(plan)==PLAN and bm['prior_capture_metadata_sha256']==sha(prior)
    m=load(cap);p=load(plan);old=load(prior);phase2=load(root/'phase2'/'capture-metadata.json')
    assert bm['plan_sha256']==p['prior_phase1_phase2_plan_sha256'] and bm['phase2_capture_metadata_sha256']==sha(root/'phase2'/'capture-metadata.json')
    assert m['planSha256']==p['source_pose_plan_sha256']==old['planSha256']==phase2['planSha256']
    assert m['sceneSha256']==old['sceneSha256']==phase2['sceneSha256'] and m['uniqueFrames']==m['training']==16 and m['heldOut']==0
    req={r['id']:r for r in p['phase2_new_train_only_rgb_depth']};excluded=set(p['original_train_centres']+p['longitudinal_holdout_centres']+p['unused_reserved_holdout_centres'])
    assert set(req)=={f['pose']['id'] for f in m['frames'][:-1]} and len({f['pose']['centerId'] for f in m['frames'][:-1]})==8
    for f in m['frames']:
        assert f['pose']==req[f['pose']['id']] and f['pose']['split']=='train' and f['pose']['centerId'] not in excluded
        assert sha(cap.parent/f['file'])==f['sha256'] and sha(cap.parent/f['depth']['file'])==f['depth']['sha256']
    assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and m['frames'][0]['depth']['sha256']==m['frames'][-1]['depth']['sha256']
    b=np.load(bp,allow_pickle=False);a=np.load(ap,allow_pickle=False);xyz=np.concatenate([b['means'],a['means']]);rgb=np.concatenate([b['rgb'],a['rgb']]);norm=np.concatenate([b['normals'],a['normals']]);count=np.concatenate([b['sample_counts'],a['sample_counts']])
    keys=np.floor(xyz.astype(np.float64)/.04).astype(np.int32);_,idx,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True);counts=np.zeros(len(idx),np.int64);np.add.at(counts,inv,count)
    bkeys=np.unique(keys[:len(b['means'])],axis=0);akeys=np.unique(keys[len(b['means']):],axis=0);new=len(idx)-len(bkeys);shared=len(bkeys)+len(akeys)-len(idx)
    assert len(bkeys)==74958 and int(counts.sum())==int(bm['raw_samples']+am['raw_samples']) and new>=0
    out.mkdir(exist_ok=False);f=out/'geometry-derived-initializer.npz';np.savez_compressed(f,means=xyz[idx],rgb=rgb[idx],normals=norm[idx],sample_counts=counts)
    result={'status':'LOCAL_PROVISIONAL_PHASE3_UNION_NOT_LEARNED' if new else 'HOLD_NO_NEW_VOXELS','frames':56,'all_train_centres':True,'distinct_train_centres':28,'new_train_only_views':16,'raw_samples':int(counts.sum()),'base_raw_samples':int(bm['raw_samples']),'phase3_raw_samples':int(am['raw_samples']),'base_input_representatives':len(b['means']),'phase3_input_representatives':len(a['means']),'base_float32_key_count':len(bkeys),'phase3_float32_key_count':len(akeys),'shared_voxels':shared,'new_voxels':new,'unique_voxels':len(idx),'coverage_increase_vs_base_percent':100*new/len(bkeys),'initializer_sha256':sha(f),'initializer_bytes':f.stat().st_size,'input_base_sha256':sha(bp),'input_phase3_sha256':sha(ap),'phase3_capture_metadata_sha256':sha(cap),'prior_capture_metadata_sha256':sha(prior),'plan_sha256':sha(plan),'source_request_ledger':m.get('partial_request_ledger','PASS_CAPTURE_LOGS'),'scope':'56 train headings; prior reps preserved; no holdout or reserved seed; no learned model; local only'}
    (out/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('prior_capture_metadata',type=Path);a.add_argument('phase3_plan',type=Path);a.add_argument('output',type=Path);r=a.parse_args();run(r.root,r.prior_capture_metadata,r.phase3_plan,r.output)
