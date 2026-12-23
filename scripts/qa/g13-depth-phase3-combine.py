"""Assemble Phase3 logical training input from preserved 14-view partial + exact overlap/missing continuation.
Never mutates either source. Partial session request ledger was not serialized, so explicitly retain HOLD.
"""
import argparse,hashlib,json,shutil
from pathlib import Path

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
PARTIAL='65944f8425bc81ac3e8ec65c7bac4134962220a0c4393144c6287dc969419858'
JOURNAL='9312b5fdc6ff7f8db5730b74e42faf2335c1a895fde387cfc011b6e33678e85f'
PLAN='7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8'
KEYS=['pose','K','c2wOpenCV','w2cOpenCV','c2wOpenGL','w2cOpenGL','projection','lights','shaderInfo','rightsAudit','backdropAudit','near','far','timeOfDay','preset']
def assemble(root,plan,out):
    partial=root/'phase3';cont=root/'phase3-continuation';pm=partial/'failed-metadata.json';pj=partial/'journal.json';cm=cont/'capture-metadata.json'
    assert sha(pm)==PARTIAL and sha(pj)==JOURNAL and sha(plan)==PLAN
    p=load(pm);j=load(pj);c=load(cm);q=load(plan);prior=load(root/'phase2'/'capture-metadata.json');r=load(cont/'journal.json')
    assert not p['complete'] and not j['complete'] and p['frames']==j['frames'] and len(p['frames'])==14 and not p['errors']
    assert r['complete'] and c['uniqueFrames']==c['training']==3 and c['heldOut']==0 and c['repeatQAOnly']==1 and len(c['frames'])==r['frames']==4
    assert not c['errors'] and not c['assets'] and not c['deniedLocalRequests']
    assert c['sceneSha256']==prior['sceneSha256'] and c['planSha256']==prior['planSha256']==q['source_pose_plan_sha256']
    assert sha(partial/'pose-plan.json')==sha(cont/'pose-plan.json')==c['planSha256']
    link=c['continuation'];assert link['partialMetadataSha256']==PARTIAL and link['partialJournalSha256']==JOURNAL and link['crossSessionOverlapExact']
    req={f['id']:f for f in q['phase2_new_train_only_rgb_depth']};pp=p['frames'];cc=c['frames'];overlap=pp[0]
    assert [f['pose']['id'] for f in cc]==['c08-a1','c39-a2','c39-a3','c08-a1'] and link['missing']==['c39-a2','c39-a3']
    assert overlap['pose']['id']==link['overlapId']=='c08-a1' and link['overlapRgbSha256']==overlap['sha256'] and link['overlapDepthSha256']==overlap['depth']['sha256']
    assert all(f['sha256']==overlap['sha256'] and f['depth']['sha256']==overlap['depth']['sha256'] and all(f[k]==overlap[k] for k in KEYS) for f in (cc[0],cc[-1]))
    chosen=[(partial,f) for f in pp]+[(cont,f) for f in cc[1:]];assert len(chosen)==17 and len({f['pose']['id'] for _,f in chosen[:-1]})==16 and {f['pose']['id'] for _,f in chosen[:-1]}==set(req)
    excluded=set(q['original_train_centres']+q['longitudinal_holdout_centres']+q['unused_reserved_holdout_centres']);assert not {f['pose']['centerId'] for _,f in chosen}&excluded
    for origin,f in chosen:
        assert f['pose']==req[f['pose']['id']] and f['pose']['split']=='train' and not f['rightsAudit']['rejected'] and f['rightsAudit']==overlap['rightsAudit'] and f['backdropAudit']==overlap['backdropAudit'] and f['lights']==overlap['lights'] and f['shaderInfo']==overlap['shaderInfo']
        assert sha(origin/f['file'])==f['sha256'] and sha(origin/f['depth']['file'])==f['depth']['sha256']
    out.mkdir(exist_ok=False)
    for origin,f in chosen:
        for name,hash_ in [(f['file'],f['sha256']),(f['depth']['file'],f['depth']['sha256'])]:
            shutil.copyfile(origin/name,out/name);assert sha(out/name)==hash_
    shutil.copyfile(cont/'pose-plan.json',out/'pose-plan.json')
    # Neither full session ledger can be retroactively manufactured nor partial marked clean.
    # Continuation and overlap are proven; partial source-denied render policy/per-frame rights audit passed.
    m=dict(c);m.update(uniqueFrames=16,training=16,heldOut=0,repeatQAOnly=1,frames=[f for _,f in chosen],elapsedMs=p['elapsedMs']+c['elapsedMs'],
       assembledFromPartial=True,assets=None,deniedLocalRequests=None,errors=[],blockedExternalOrigins=sorted(set(p['blockedExternalOrigins']+c['blockedExternalOrigins'])),
       continuationRequestLedger={'assets':c['assets'],'deniedLocalRequests':c['deniedLocalRequests'],'errors':c['errors']},
       partial_request_ledger='HOLD_UNSERIALIZED_ASSET_AND_DENIED_LOCAL_REQUEST_ARRAYS; source-deny policy and per-frame rights audit; do not claim zero imports across entire partial session',
       assemblyProvenance={'partialMetadataSha256':PARTIAL,'partialJournalSha256':JOURNAL,'continuationMetadataSha256':sha(cm),'planSha256':PLAN,'partialFrames':14,'newContinuationFrames':2,'overlapExact':True,'repeatExact':True,'noPriorMutation':True})
    (out/'capture-metadata.json').write_text(json.dumps(m,indent=2)+'\n');(out/'journal.json').write_text(json.dumps({'complete':True,'frames':17,'assembledFromPartial':True,'elapsedMs':m['elapsedMs']},indent=2)+'\n')
    assert sha(pm)==PARTIAL and sha(pj)==JOURNAL
    print(json.dumps({'status':'LOCAL_LOGICAL_CAPTURE_COMPLETE_WITH_PARTIAL_REQUEST_LEDGER_HOLD','train_views':16,'repeat_and_overlap_sha_exact':True,'aggregate_metadata_sha256':sha(out/'capture-metadata.json'),'partial_metadata_sha256':PARTIAL,'continuation_metadata_sha256':sha(cm)},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('plan',type=Path);a.add_argument('out',type=Path);r=a.parse_args();assemble(r.root,r.plan,r.out)
