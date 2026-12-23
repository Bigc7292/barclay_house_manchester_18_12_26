"""Local union of prior validated 24 headings and 16 new exact preregistered train-only views."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(base,phase2,newcap,oldcap,plan,out):
    bfile=base/'geometry-derived-initializer.npz';afile=phase2/'geometry-derived-initializer.npz'
    bm=json.loads((base/'depth-validation.json').read_text());am=json.loads((phase2/'depth-validation.json').read_text())
    assert bm['initializer_sha256']==sha(bfile) and am['initializer_sha256']==sha(afile)
    assert bm['frames']==24 and bm['rgb_exact_previous']==24 and am['frames']==16 and am['rgb_exact_previous'] is None and am['new_train_only_views']==16
    assert bm['prior_capture_metadata_sha256']==sha(oldcap) and bm['plan_sha256']==sha(plan)
    m=json.loads(newcap.read_text());p=json.loads(plan.read_text());old=json.loads(oldcap.read_text())
    assert m['planSha256']==p['source_pose_plan_sha256']==old['planSha256']
    assert m['sceneSha256']==old['sceneSha256'] and m['uniqueFrames']==16
    rows={f['id']:f for f in p['phase2_new_train_only_rgb_depth']}
    excluded=set(p['original_train_centres']+p['longitudinal_holdout_centres']+p['unused_reserved_holdout_centres'])
    assert {f['pose']['id'] for f in m['frames'][:-1]}==set(rows)
    assert all(f['pose']==rows[f['pose']['id']] and f['pose']['split']=='train' and f['pose']['centerId'] not in excluded for f in m['frames'][:-1])
    assert len({f['pose']['centerId'] for f in m['frames'][:-1]})==8
    assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and m['frames'][0]['depth']['sha256']==m['frames'][-1]['depth']['sha256']
    b=np.load(bfile,allow_pickle=False);a=np.load(afile,allow_pickle=False)
    xyz=np.concatenate([b['means'],a['means']]);rgb=np.concatenate([b['rgb'],a['rgb']]);norm=np.concatenate([b['normals'],a['normals']]);count=np.concatenate([b['sample_counts'],a['sample_counts']])
    keys=np.floor(xyz.astype(np.float64)/.04).astype(np.int32)
    _,idx,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True)
    counts=np.zeros(len(idx),np.int64);np.add.at(counts,inv,count)
    bkeys=np.unique(keys[:len(b['means'])],axis=0);akeys=np.unique(keys[len(b['means']):],axis=0)
    new=len(idx)-len(bkeys);common=len(bkeys)+len(akeys)-len(idx);assert new>0
    out.mkdir(exist_ok=False);f=out/'geometry-derived-initializer.npz'
    np.savez_compressed(f,means=xyz[idx],rgb=rgb[idx],normals=norm[idx],sample_counts=counts)
    result={'status':'LOCAL_PROVISIONAL_PHASE2_UNION_NOT_LEARNED','frames':40,'all_train_centres':True,'distinct_train_centres':20,'prior_exact_rgb_matches':24,'new_train_only_views':16,'raw_samples':int(counts.sum()),'base_raw_samples':int(bm['raw_samples']),'phase2_raw_samples':int(am['raw_samples']),'base_input_representatives':len(b['means']),'phase2_input_representatives':len(a['means']),'base_float32_key_count':len(bkeys),'phase2_float32_key_count':len(akeys),'shared_voxels':common,'new_voxels':new,'unique_voxels':len(idx),'coverage_increase_vs_base_percent':100*new/len(bkeys),'initializer_sha256':sha(f),'initializer_bytes':f.stat().st_size,'input_base_sha256':sha(bfile),'input_phase2_sha256':sha(afile),'phase2_capture_metadata_sha256':sha(newcap),'prior_capture_metadata_sha256':sha(oldcap),'plan_sha256':sha(plan),'scope':'40 train headings only; Phase2 8 new preregistered centres, no longitudinal/reserved holdout seed; prior representatives preferred in union, counts summed; no learning, local-only'}
    (out/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ('base','phase2','newcap','oldcap','plan','output'):p.add_argument(key,type=Path)
    a=p.parse_args();run(a.base,a.phase2,a.newcap,a.oldcap,a.plan,a.output)
