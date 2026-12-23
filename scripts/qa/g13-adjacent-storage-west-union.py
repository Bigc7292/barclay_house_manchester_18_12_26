"""Bounded existing-train-depth reprocess of only g13_st_west solid pre-door inward face; preserve original 3cm geometry."""
import argparse,hashlib,json,os,subprocess,sys,time,ctypes
from pathlib import Path
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'):os.environ[k]='1'
os.environ['PYTHONDONTWRITEBYTECODE']='1'
try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
except Exception:pass
import numpy as np

BASE='b2a104f00d849b04e334e5bba42e4992b304da391e0ff22f299b9395685f95fa'
CAPS=(('depth','2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52',12,380540),('alternate','5d71a1b05e2d11af4e85abe1a29ae2def57e8dec5eee5ad0f64a5f2bd8634e24',12,382560),('phase2','c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0',16,451532),('phase3-combined','1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e',16,406338))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
def run(root,prior,plan2,plan3,out):
    start=time.monotonic();assert not out.exists();bp=root/'adjacent-bath-north'/'geometry-union'/'geometry-derived-initializer.npz';assert sha(bp)==BASE
    assert sha(prior/'capture-metadata.json')=='4915215f4a4ad0f93fb43fa451a1889dcea872fbc78a38cb568b14d3f865df46' and sha(plan2)=='1a50e5ca30b766a01fed00e2dc7fcc7367add7e228068794666e793c248f76c2' and sha(plan3)=='7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8'
    reserved=set(load(plan2)['longitudinal_holdout_centres']+load(plan2)['unused_reserved_holdout_centres']);ids=set();pairs=0
    for name,h,n,raw in CAPS:
        cap=root/name;m=load(cap/'capture-metadata.json');assert sha(cap/'capture-metadata.json')==h and m['training']==m['uniqueFrames']==n and m['heldOut']==0
        q={f['pose']['id'] for f in m['frames'][:-1]};assert len(q)==n and not q&ids;ids|=q
        for f in m['frames']:
            assert f['pose']['split']=='train' and f['pose']['centerId'] not in reserved and sha(cap/f['file'])==f['sha256'] and sha(cap/f['depth']['file'])==f['depth']['sha256'];pairs+=1
    assert len(ids)==56 and pairs==60;out.mkdir(exist_ok=False);reports=[];arr=[]
    script=Path(__file__).with_name('g13-depth-init-validate.py')
    for i,(name,h,n,raw) in enumerate(CAPS):
        target=out/('stage'+str(i+1));cmd=[sys.executable,str(script),str(root/name),str(prior),str(target),'--voxel-m','0.03','--adjacent-storage-west-only']
        if i==2:cmd+=['--new-plan',str(plan2)]
        if i==3:cmd+=['--new-plan',str(plan3),'--phase3-source-plane-validation']
        budget=180-(time.monotonic()-start);assert budget>0,'bounded CPU deadline';res=subprocess.run(cmd,capture_output=True,text=True,timeout=min(60,budget),creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        (out/('stage'+str(i+1)+'-run.txt')).write_text(res.stdout+'\n'+res.stderr);assert res.returncode==0,(name,'validator failed, retain evidence')
        q=load(target/'depth-validation.json');assert q['baseline_raw_samples']==raw
        if q['status']=='NO_ADJACENT_OBSERVED_SAMPLES':st={'capture':name,'baseline_raw_samples':raw,'adjacent_observations':0,'adjacent_keys':0}
        else:
            p=target/'geometry-derived-initializer.npz';assert q['adjacent_storage_west_only'] and q['initializer_sha256']==sha(p) and q['capture_metadata_sha256']==h and q['voxel_m']==.03 and q['retained_integer_keys']
            with np.load(p,allow_pickle=False) as z:a={k:z[k] for k in ('means','rgb','normals','sample_counts','voxel_keys')}
            assert len(a['means'])==q['unique_voxels'] and int(a['sample_counts'].sum())==q['raw_samples'] and np.all(np.abs(a['means'][:,0]+2.816)<=.010001) and np.all(-a['normals'][:,0]>=.989999)
            arr.append(a);st={'capture':name,'baseline_raw_samples':raw,'adjacent_observations':q['raw_samples'],'adjacent_keys':len(a['means']),'views_with_samples':sum(r['adjacent_observed_samples']>0 for r in q['rows']),'per_view_counts':{r['id']:r['adjacent_observed_samples'] for r in q['rows']},'initializer_sha256':sha(p)}
        reports.append(st);print(json.dumps(st),flush=True)
    if not arr:
        result={'status':'HOLD_NO_OBSERVED_ADJACENT_SAMPLES','stages':reports,'baseline_raw_samples':1620970};(out/'result.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));return
    with np.load(bp,allow_pickle=False) as z:base={k:z[k] for k in ('means','rgb','normals','sample_counts','voxel_keys')}
    assert len(base['means'])==140339 and int(base['sample_counts'].sum())==1730405
    keys=np.concatenate([a['voxel_keys'] for a in [base,*arr]]);xyz=np.concatenate([a['means'] for a in [base,*arr]]);rgb=np.concatenate([a['rgb'] for a in [base,*arr]]);norm=np.concatenate([a['normals'] for a in [base,*arr]]);counts=np.concatenate([a['sample_counts'] for a in [base,*arr]]);uk,idx,inv=np.unique(keys,axis=0,return_index=True,return_inverse=True);sc=np.zeros(len(idx),np.int64);np.add.at(sc,inv,counts)
    # Existing reps always first; exact key lookup verifies complete original values and counts.
    pos={tuple(k):i for i,k in enumerate(uk)};bi=np.array([pos[tuple(k)] for k in base['voxel_keys']]);assert np.array_equal(xyz[idx][bi],base['means']) and np.array_equal(rgb[idx][bi],base['rgb']) and np.array_equal(norm[idx][bi],base['normals']) and np.array_equal(sc[bi],base['sample_counts'])
    add=sum(s['adjacent_observations'] for s in reports);assert int(sc.sum())==1730405+add;delta=len(uk)-140339
    target=out/'geometry-union';target.mkdir(exist_ok=False);dest=target/'geometry-derived-initializer.npz';merged=dict(means=xyz[idx],rgb=rgb[idx],normals=norm[idx],sample_counts=sc,voxel_keys=uk);np.savez_compressed(dest,**merged)
    with np.load(dest,allow_pickle=False) as q:assert all(np.array_equal(q[k],v) for k,v in merged.items())
    # Report actual world surface extent / cell coverage, not projected ROI proof.
    adj=np.concatenate([a['means'] for a in arr]);adjkeys=np.unique(np.concatenate([a['voxel_keys'] for a in arr]),axis=0);newkeys=uk[np.setdiff1d(np.arange(len(uk)),bi)];assert len(newkeys)==len(adjkeys)==delta
    result={'status':'PROVISIONAL_ADJACENT_OBSERVED_SEED_ONLY','frames':56,'verified_train_pairs_including_repeats':pairs,'heldout_or_reserved_seed_count':0,'baseline_raw_samples':1730405,'original_room_raw_samples':1620970,'adjacent_observations':add,'adjacent_unique_keys':len(adjkeys),'new_keys':delta,'existing_reps_exact':len(bi),'raw_samples':int(sc.sum()),'points':len(uk),'cap_150k_exceeded':len(uk)>150000,'no_cap_applied':True,'adjacent_face_sample_xyz_min':adj.min(axis=0).tolist(),'adjacent_face_sample_xyz_max':adj.max(axis=0).tolist(),'new_keys_z_y_bounds':[newkeys.min(axis=0)[[2,1]].tolist(),newkeys.max(axis=0)[[2,1]].tolist()] if len(newkeys) else None,'initializer_sha256':sha(dest),'initializer_bytes':dest.stat().st_size,'stages':reports,'source_request_ledger':'HOLD preserved Phase3 partial request ledger','all_surface_geometry':'HOLD; analytic registered face and observed depth normals only','image_roi_quality':'NOT TESTED; no render in this task','scope':'local only, no synthetic depth/heldout/recapture/GPU/fit','elapsed_s':time.monotonic()-start}
    (target/'depth-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));assert sha(bp)==BASE
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('prior',type=Path);a.add_argument('plan2',type=Path);a.add_argument('plan3',type=Path);a.add_argument('out',type=Path);r=a.parse_args();run(r.root,r.prior,r.plan2,r.plan3,r.out)
