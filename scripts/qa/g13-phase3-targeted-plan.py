"""Prepare a LOCAL-ONLY Phase3 RGB/depth capture plan; never capture from this script."""
import argparse,hashlib,json
from pathlib import Path
TARGETS={
 'c08-a1':'west-window jambs and opaque mid-wall at eye level',
 'c08-a3':'west-window/reveal opposite oblique, downward',
 'c11-a1':'west-to-canal near corner, lower sill and wall foot',
 'c11-a2':'canal-facing window jamb/opaque surround at eye level',
 'c18-a3':'west-canal corner convergence, higher eye level',
 'c18-a2':'kitchen partition and lower worktop edges from centre',
 'c22-a2':'entry-side return and floor transition from higher eye level',
 'c22-a3':'canal window-side sill and opaque surround from east',
 'c25-a3':'entry return and floor edge from centre, downward',
 'c25-a2':'west window/opaque surround distant oblique',
 'c27-a3':'kitchen upper fronts/counter partition low-eye upward',
 'c27-a0':'TV/bedroom opening wall from kitchen side, lower view',
 'c38-a1':'entry-side return at middle eye height',
 'c38-a3':'bedroom opening approach on TV/door wall',
 'c39-a2':'kitchen partition lower-eye near frontal',
 'c39-a3':'TV and door wall from east low-eye upward'
}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def prepare(source,prior,out):
    p=json.loads(prior.read_text());q=json.loads(source.read_text());assert p['source_pose_plan_sha256']==sha(source)
    previous=set(p['original_train_centres'])|{v['centerId'] for v in p['phase2_new_train_only_rgb_depth']}
    excluded=previous|set(p['longitudinal_holdout_centres'])|set(p['unused_reserved_holdout_centres'])
    # Never select/retrieve any reserve pose. Exact existing clearance-tested train rows only.
    available={r['id']:r for r in q['poses'] if r['split']=='train' and r['centerId'] not in excluded}
    rows=[available[n] for n in TARGETS];centres={r['centerId'] for r in rows}
    assert len(rows)==len(TARGETS)==16 and len(centres)==8 and len(previous)==20 and not centres&excluded
    assert all(r['clearance']['inside'] and not r['clearance']['hits'] and r['clearance']['boundaryMarginM']>0 for r in rows)
    # Legacy QA_DEPTH_PHASE2_PLAN schema retained for existing bounded capture harness compatibility;
    # phase label and exclusions prevent accidental rerun of old Phase2 rows.
    result={'scope':'PHASE3_PROPOSED_NEW_TRAIN_ONLY_RGB_DEPTH_LOCAL_ONLY_NOT_RUN','source_pose_plan_sha256':sha(source),
       'prior_phase1_phase2_plan_sha256':sha(prior),'original_train_centres':sorted(previous),'longitudinal_holdout_centres':p['longitudinal_holdout_centres'],
       'unused_reserved_holdout_centres':p['unused_reserved_holdout_centres'],'phase2_new_train_only_rgb_depth':rows,
       'phase3_diagnostic_targets':TARGETS,'quality_notes':'Preregistered exact train-only coverage hypotheses based on prior longitudinal evidence and source-model central rays. No reserve outputs, raw transfer, exterior scene reconstruction through transparent glass or recapture. Requires root browser slot, Phase2 evaluation review, fresh output, unchanged source plan hash and exact repeat. No capture or training performed by this script.'}
    with out.open('x') as f:json.dump(result,f,indent=2)
    print(json.dumps({'phase':'PLAN_ONLY','new_centres':len(centres),'views':len(rows),'excluded_previous_centres':len(previous),'ids':list(TARGETS),'plan_sha256':sha(out)},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('source_pose_plan',type=Path);a.add_argument('prior_plan',type=Path);a.add_argument('local_output',type=Path);r=a.parse_args();prepare(r.source_pose_plan,r.prior_plan,r.local_output)
