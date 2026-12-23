"""Bound local-only 3cm re-unprojection/pooling of the exact validated 56 G13 train views.
Four original captures read only; original float64-derived integer keys preserved during stage union.
No holdout/reserve pixels, new capture, fitting, renderer, or raw transfer. Full count retained; no auto-cap.
"""
import argparse, hashlib, json, os, subprocess, sys, time, ctypes
from pathlib import Path
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'):os.environ[k]='1'
try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
except Exception:pass
import numpy as np

CAPTURES=(('depth','2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52',12,380540),
 ('alternate','5d71a1b05e2d11af4e85abe1a29ae2def57e8dec5eee5ad0f64a5f2bd8634e24',12,382560),
 ('phase2','c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0',16,451532),
 ('phase3-combined','1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e',16,406338))
PRIOR='4915215f4a4ad0f93fb43fa451a1889dcea872fbc78a38cb568b14d3f865df46'
PLAN2='1a50e5ca30b766a01fed00e2dc7fcc7367add7e228068794666e793c248f76c2'
PLAN3='7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8'
BASE='c6c4ebfd44b14ff25604e88e2b28a690720b47bace836f33c2c077b96469c373'
SCENE='88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9'

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
def run(root,prior,plan2,plan3,out):
    start=time.monotonic(); assert not out.exists() and sha(prior/'capture-metadata.json')==PRIOR and sha(plan2)==PLAN2 and sha(plan3)==PLAN3
    assert sha(Path('src/three/buildLowerGfScene.ts'))==SCENE
    old=load(prior/'capture-metadata.json');p2=load(plan2);p3=load(plan3);assert p2['source_pose_plan_sha256']==p3['source_pose_plan_sha256']==old['planSha256']
    excluded=set(p2['longitudinal_holdout_centres']+p2['unused_reserved_holdout_centres']);assert excluded==set(p3['longitudinal_holdout_centres']+p3['unused_reserved_holdout_centres'])
    assert sha(root/'geometry-phase3-union'/'geometry-derived-initializer.npz')==BASE
    ids=set();centres=set();pair_count=0
    for i,(name,expected,n,raw) in enumerate(CAPTURES):
        cap=root/name;cf=cap/'capture-metadata.json';assert sha(cf)==expected;m=load(cf)
        assert m['uniqueFrames']==m['training']==n and m['heldOut']==0 and len(m['frames'])==n+1 and m['sceneSha256']==SCENE and m['planSha256']==old['planSha256']
        frames=m['frames'];stageids={f['pose']['id'] for f in frames[:-1]};stagecentres={f['pose']['centerId'] for f in frames[:-1]}
        assert len(stageids)==n and not (stageids&ids) and not stagecentres&excluded;ids|=stageids;centres|=stagecentres
        if i==0:assert stageids=={m+'-a0' for m in p2['original_train_centres']}
        elif i==1:assert stageids=={m+'-a2' for m in p2['original_train_centres']}
        elif i==2:assert stageids=={f['id'] for f in p2['phase2_new_train_only_rgb_depth']}
        else:assert stageids=={f['id'] for f in p3['phase2_new_train_only_rgb_depth']}
        assert frames[0]['sha256']==frames[-1]['sha256'] and frames[0]['depth']['sha256']==frames[-1]['depth']['sha256']
        for f in frames:
            assert f['pose']['split']=='train' and f['pose']['centerId'] not in excluded
            assert sha(cap/f['file'])==f['sha256'] and sha(cap/f['depth']['file'])==f['depth']['sha256'];pair_count+=1
    assert len(ids)==56 and len(centres)==28 and pair_count==60
    out.mkdir(exist_ok=False);reports=[];arrays=[]
    script=Path(__file__).with_name('g13-depth-init-validate.py')
    for i,(name,expected,n,raw) in enumerate(CAPTURES):
        target=out/('stage'+str(i+1));cmd=[sys.executable,str(script),str(root/name),str(prior),str(target),'--voxel-m','0.03']
        if i==2:cmd+=['--new-plan',str(plan2)]
        if i==3:cmd+=['--new-plan',str(plan3),'--phase3-source-plane-validation']
        budget=240-(time.monotonic()-start);assert budget>0,'bounded CPU deadline'
        flags=getattr(subprocess,'CREATE_NO_WINDOW',0)
        r=subprocess.run(cmd,capture_output=True,text=True,timeout=min(90,budget),creationflags=flags)
        (out/('stage'+str(i+1)+'-run.txt')).write_text(r.stdout+'\n'+r.stderr)
        assert r.returncode==0,(name,'validation failed; preserve partial outputs')
        m=load(target/'depth-validation.json');f=target/'geometry-derived-initializer.npz';assert m['initializer_sha256']==sha(f) and m['capture_metadata_sha256']==expected and m['voxel_m']==.03 and m['retained_integer_keys'] and m['raw_samples']==raw
        if i<2:assert m['rgb_exact_previous']==12
        if i==3:assert m['source_aware_plane_proof']['status']=='SOURCE_AWARE_DATUM_PASS_LEGACY_COMBINED_FAIL' and m['source_aware_plane_proof']['original_thresholds_unchanged']
        with np.load(f,allow_pickle=False) as a:d={k:a[k] for k in ('means','rgb','normals','sample_counts','voxel_keys')}
        assert len(d['means'])==m['unique_voxels'] and d['voxel_keys'].dtype==np.int32 and d['voxel_keys'].shape==d['means'].shape and int(d['sample_counts'].sum())==raw and len(np.unique(d['voxel_keys'],axis=0))==len(d['means'])
        arrays.append(d);st={'capture':name,'frames':n,'accepted_samples':raw,'unique_3cm_keys':len(d['means']),'initializer_sha256':m['initializer_sha256'],'serialized_geometry_bytes':f.stat().st_size,'legacy_plane_p95_m':m['known_plane_p95_error_m'],'source_request_ledger':m['source_request_ledger']};reports.append(st);print(json.dumps(st),flush=True)
    keys=np.concatenate([a['voxel_keys'] for a in arrays]);xyz=np.concatenate([a['means'] for a in arrays]);rgb=np.concatenate([a['rgb'] for a in arrays]);norm=np.concatenate([a['normals'] for a in arrays]);count=np.concatenate([a['sample_counts'] for a in arrays]);uk,idx,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True)
    sums=np.zeros(len(idx),np.int64);np.add.at(sums,inv,count);assert int(sums.sum())==1620970
    # Independent dictionary count and global first source index; no float32 rekeying or fabricated samples.
    check={};first={}
    for i,k in enumerate(keys):
        key=tuple(k);check[key]=check.get(key,0)+int(count[i]);first.setdefault(key,i)
    assert len(check)==len(uk) and all(check[tuple(k)]==sums[i] and first[tuple(k)]==idx[i] for i,k in enumerate(uk))
    target=out/'geometry3cm-union';target.mkdir(exist_ok=False);f=target/'geometry-derived-initializer.npz'
    merged=dict(means=xyz[idx],rgb=rgb[idx],normals=norm[idx],sample_counts=sums,voxel_keys=uk); np.savez_compressed(f,**merged)
    with np.load(f,allow_pickle=False) as q:assert all(np.array_equal(q[k],v) for k,v in merged.items())
    # Quantized float32 coordinates retained only for downstream Gaussian; stored original keys authoritative.
    rekey=np.floor(merged['means'].astype(np.float64)/.03).astype(np.int32);change=int(np.count_nonzero(np.any(rekey!=uk,axis=1)))
    result={'status':'LOCAL_FULL_3CM_GEOMETRY_SEED_NOT_TRAINED','frames':56,'distinct_train_centres':28,'rgb_depth_pairs_verified_including_4_repeats':pair_count,'reserved_seed_count':0,'raw_samples':int(sums.sum()),'voxel_m':.03,'point_count':len(idx),'previous_4cm_points':76916,'point_increase_pct':100*(len(idx)-76916)/76916,'cap_150k_exceeded':len(idx)>150000,'no_cap_applied':True,'original_float64_voxel_keys_retained':True,'float32_rekey_coordinate_boundary_changes_not_used':change,'uncompressed_geometry_array_bytes':sum(v.nbytes for v in merged.values()),'initializer_bytes':f.stat().st_size,'initializer_sha256':sha(f),'predicted_full_gaussian_f32_bytes':len(idx)*56,'predicted_full_ply_vertex_payload_bytes':len(idx)*68,'source_4cm_geometry_sha256':BASE,'exact_first_rep_count_and_per_voxel_count_verified':len(uk),'stages':reports,'source_request_ledger':'HOLD first Phase3 partial did not serialize complete request ledger; no external transfer','all_surface_geometry':'HOLD independent raycasts unavailable','scope':'local only; no new capture, no heldout/reserve seed, no training, no renderer; full local result retained','elapsed_s':time.monotonic()-start}
    (target/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2),flush=True)
    assert sha(root/'geometry-phase3-union'/'geometry-derived-initializer.npz')==BASE
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('prior',type=Path);a.add_argument('plan2',type=Path);a.add_argument('plan3',type=Path);a.add_argument('out',type=Path);r=a.parse_args();run(r.root,r.prior,r.plan2,r.plan3,r.out)
