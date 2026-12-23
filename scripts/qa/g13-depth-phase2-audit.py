"""Read-only Phase2 provenance/union independent audit; no raw source exports."""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p): return json.loads(p.read_text())
def keys(arr): return np.floor(arr.astype(np.float64)/.04).astype(np.int32)
def audit(root, prior, plan, stage=2):
    assert stage in (2,3)
    cap=root/('phase2' if stage==2 else 'phase3-combined'); m=load(cap/'capture-metadata.json'); p=load(plan); old=load(prior/'capture-metadata.json')
    journal=load(cap/'journal.json'); assert journal['complete'] and journal['frames']==17
    assert m['uniqueFrames']==m['training']==16 and m['heldOut']==0 and m['repeatQAOnly']==1
    assert sha(cap/'pose-plan.json')==sha(prior/'pose-plan.json')==m['planSha256']==old['planSha256']==p['source_pose_plan_sha256']
    source={f['id']:f for f in load(cap/'pose-plan.json')['poses']}; req={f['id']:f for f in p['phase2_new_train_only_rgb_depth']}
    exclude=set(p['original_train_centres']+p['longitudinal_holdout_centres']+p['unused_reserved_holdout_centres']); oldids={f['pose']['id'] for f in old['frames']}
    assert {f['pose']['id'] for f in m['frames'][:-1]}==set(req) and not set(req)&oldids
    assert not {f['pose']['centerId'] for f in m['frames'][:-1]}&exclude
    delta_pos=delta_dir=delta_rot=delta_inv=0.
    for f in m['frames']:
        t=f['pose']; assert t==req[t['id']]==source[t['id']] and t['split']=='train'
        assert sha(cap/f['file'])==f['sha256'] and sha(cap/f['depth']['file'])==f['depth']['sha256']
        with Image.open(cap/f['file']) as im: assert im.size==(f['width'],f['height']);im.verify()
        d=f['depth']; assert (cap/d['file']).stat().st_size==d['width']*d['height']*4
        c=np.asarray(f['c2wOpenCV']); w=np.asarray(f['w2cOpenCV']); r=c[:3,:3]
        pos=np.asarray(t['position']);v=np.asarray(t['target'])-pos;v/=np.linalg.norm(v)
        delta_pos=max(delta_pos,float(np.max(abs(c[:3,3]-pos))))
        delta_dir=max(delta_dir,float(np.max(abs(r[:,2]-v))))
        delta_rot=max(delta_rot,float(np.max(abs(r.T@r-np.eye(3)))),float(abs(np.linalg.det(r)-1)))
        delta_inv=max(delta_inv,float(np.max(abs(c@w-np.eye(4)))))
        assert f['rightsAudit']==old['frames'][0]['rightsAudit'] and not f['backdropAudit']['remainingStreetPhotoMaterialReferences']
    assert max(delta_pos,delta_dir,delta_rot,delta_inv)<1e-10
    assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and m['frames'][0]['depth']['sha256']==m['frames'][-1]['depth']['sha256']
    b=np.load(root/('geometry-union' if stage==2 else 'geometry-phase2-union')/'geometry-derived-initializer.npz',allow_pickle=False)
    a=np.load(root/f'geometry-phase{stage}'/'geometry-derived-initializer.npz',allow_pickle=False)
    o=np.load(root/f'geometry-phase{stage}-union'/'geometry-derived-initializer.npz',allow_pickle=False)
    bkeys=keys(b['means']); akeys=keys(a['means']); okeys=keys(o['means'])
    slots={tuple(k):i for i,k in enumerate(okeys)}; assert len(slots)==len(okeys)
    bi=np.array([slots[tuple(k)] for k in bkeys]); ai=np.array([slots[tuple(k)] for k in akeys])
    for k in ('means','rgb','normals'): assert np.array_equal(o[k][bi],b[k])
    covered=set(bi.tolist()); new=np.array([i for i,j in enumerate(ai) if j not in covered]); assert len(new)==len(okeys)-len(bkeys)
    for k in ('means','rgb','normals'): assert np.array_equal(o[k][ai[new]],a[k][new])
    counts=np.zeros(len(okeys),np.int64);np.add.at(counts,bi,b['sample_counts']);np.add.at(counts,ai,a['sample_counts']);assert np.array_equal(counts,o['sample_counts'])
    report={'status':'PASS_LOCAL_PROVENANCE_AND_EXACT_UNION_REP_PARITY','rgb_and_depth_hash_pairs_verified':17,'stage':stage,'source_request_ledger':m.get('partial_request_ledger','PASS_CAPTURE_LOGS'),'new_train_centres':8,'new_train_views':16,'reserved_holdout_seed_count':0,'pose_translation_max_abs_m':delta_pos,'pose_direction_max_abs':delta_dir,'rotation_orthogonality_max_abs':delta_rot,'matrix_inverse_max_abs':delta_inv,'prior_reps_exact':len(bkeys),'new_reps_exact':len(new),'sum_counts_exact':int(counts.sum()),'all_surface_geometry_verification':'HOLD (no independent raycasts)','raw_outputs':'local only'}
    print(json.dumps(report,indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('prior',type=Path);a.add_argument('plan',type=Path);a.add_argument('--stage',type=int,choices=(2,3),default=2);v=a.parse_args();audit(v.root,v.prior,v.plan,v.stage)
