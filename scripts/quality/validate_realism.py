"""Fail-closed photorealism receipts. PASS means evidence packet eligible for independent release review, not automatic publication."""
import argparse, json, math, re
from pathlib import Path
from inspect_glb import inspect,digest,image_size

HERE=Path(__file__).resolve().parent
REGISTRY=json.loads((HERE/'realism-presets-v1.json').read_text(encoding='utf-8-sig'))
SHA=re.compile(r'^[0-9a-f]{64}$')
CHECKS=('silhouette','seamsJoinery','softCloth','contactGrounding','aperturesDaylight','reflectionsGlazing',
        'whiteBalanceContrast','referenceStyling','noWalkObstruction','nativeInteractions','mobileTouch','rollback')
ENGINES=('workbench','eevee','cycles','runtime')
SCORE_KEYS=REGISTRY['thresholds']['weightedRubric']
def nonempty(x):return isinstance(x,str) and bool(x.strip())
def number(x):return type(x) in (float,int) and math.isfinite(x)
def sha(x):return isinstance(x,str) and bool(SHA.fullmatch(x))

def validate(r, glb, evidence_root):
    errors=[]; warnings=[]; evidence_root=Path(evidence_root).resolve()
    def need(ok, label):
        if not ok: errors.append(label)
    def proof(ref,label):
        if not isinstance(ref,dict) or not nonempty(ref.get('path')) or not sha(ref.get('sha256')):
            errors.append(label+': missing artifact reference');return
        p=(evidence_root/ref['path']).resolve()
        if Path(ref['path']).is_absolute() or not p.is_relative_to(evidence_root):
            errors.append(label+': proof must be inside private evidence root');return
        try:
            if p.is_file() and digest(p.read_bytes())==ref['sha256']: return p
            errors.append(label+': missing or digest mismatch')
        except OSError: errors.append(label+': unreadable proof')
    observed=inspect(glb)
    need(r.get('schemaVersion')==1,'unsupported receipt version')
    need(r.get('artifactSha256')==observed['artifactSha256'],'GLB digest mismatch')
    need(nonempty(r.get('layoutId')) and nonempty(r.get('revision')) and sha(r.get('parentDigest')),'missing layout and provenance revision')
    need(r.get('representation') in ('illustrative','survey-verified'),'representation missing')
    need(nonempty(r.get('representationBasis')),'representation basis missing')
    need(r.get('sourcePhotoRedistributed') is False,'source photo distribution not ruled out')
    proof(r.get('sourceRightsLedger'),'source rights ledger')
    for issue in observed['issues']: errors.append('GLB: '+issue)
    need(bool(observed['activeMaterials']) and observed['drawTriangles']>0,'no active material geometry')
    checks=r.get('budgets',{})
    need(nonempty(checks.get('targetDevice')) and nonempty(checks.get('baselineRevision')),'budget target/baseline absent')
    for metric,maxkey in [('fileBytes','maxFileBytes'),('drawTriangles','maxDrawTriangles'),('primitiveInstances','maxPrimitiveInstances'),
                          ('maxTextureDimension','maxTextureDimension'),('decodedRGBABytes','maxDecodedRGBABytes')]:
        limit=checks.get(maxkey)
        need(number(limit) and limit>0 and observed[metric]<=limit,metric+': budget not set or exceeded')
    entries=r.get('materials',[])
    need(isinstance(entries,list),'materials must be list')
    entries=entries if isinstance(entries,list) else []
    actual={x['index']:x for x in observed['activeMaterials']}
    image_map={x['index']:x['sha256'] for x in observed['activeImages']}
    declared={}
    for entry in entries:
        if not isinstance(entry,dict): errors.append('malformed material');continue
        idx=entry.get('index')
        if type(idx)!=int or idx not in actual or idx in declared:
            errors.append('material index absent, inactive or duplicate');continue
        declared[idx]=entry
        tag='material '+str(idx)
        a=actual[idx]
        need(entry.get('status')=='final-candidate',tag+': placeholder/proxy/unsupported')
        need(entry.get('name')==a['name'],tag+': material name mismatch')
        preset=REGISTRY['materials'].get(entry.get('preset'))
        need(preset is not None,tag+': unknown recipe')
        need(nonempty(entry.get('scaleMethod')),tag+': missing physical scale method')
        need(entry.get('scaleBasis') in ('measured','dimensioned','calibrated','illustrative'),tag+': missing scale basis')
        proof(entry.get('uvEvidence'),tag+' UV evidence')
        need(entry.get('licenseStatus')=='cleared' and nonempty(entry.get('license')) and nonempty(entry.get('sourceId')) and nonempty(entry.get('attribution')),tag+': provenance/licence not resolved')
        need(entry.get('redistributionAllowed') is True and entry.get('commercialUseAllowed') is True,tag+': SaaS distribution/commercial rights unresolved')
        proof(entry.get('rightsEvidence'),tag+' license evidence')
        if preset:
            for k,field in [('roughnessRange','roughnessFactor'),('metallicRange','metallicFactor')]:
                # Factors multiply texture values; do not misinterpret packed texture factor as resulting surface roughness.
                if not (('roughness' if field.startswith('roughness') else 'metallic') in a['roles']):
                    lo,hi=preset[k]
                    if not lo<=a[field]<=hi:
                        warnings.append(tag+': factor outside illustrative '+k+'; visual review and justification required')
                        need(nonempty(entry.get('factorException')),tag+': factor exception not justified')
        maps=entry.get('maps',{})
        need(isinstance(maps,dict),tag+': map declaration malformed')
        maps=maps if isinstance(maps,dict) else {}
        need(set(maps)==set(a['roles']),tag+': declared map roles differ from actual GLB')
        exceptions=entry.get('roleExceptions',{})
        need(isinstance(exceptions,dict),tag+': role exceptions malformed')
        exceptions=exceptions if isinstance(exceptions,dict) else {}
        if preset:
            for role in preset['requiredRoles']:
                if role not in a['roles']:
                    exc=exceptions.get(role,{})
                    need(isinstance(exc,dict) and exc.get('status')=='reviewed-authored' and nonempty(exc.get('reason')),tag+': missing '+role+' without authored exception')
                    if isinstance(exc,dict):proof(exc.get('evidence'),tag+' authored '+role)
        for role,info in maps.items():
            if not isinstance(info,dict): errors.append(tag+': malformed map '+role);continue
            need(info.get('colorSpace')==REGISTRY['colorSpaces'].get(role),tag+': incorrect color space '+role)
            expected={image_map.get(ii) for ii in a['roles'].get(role,[])}
            declared_hashes=info.get('imageSha256',[])
            need(isinstance(declared_hashes,list) and bool(expected) and None not in expected and all(sha(h) for h in declared_hashes) and set(declared_hashes)==expected,tag+': map image hash/slot mismatch '+role)
            need(nonempty(info.get('sourceId')) and nonempty(info.get('license')) and info.get('redistributionAllowed') is True and info.get('commercialUseAllowed') is True,tag+': map rights unresolved '+role)
            proof(info.get('sourceEvidence'),tag+' map role/color space/metric UV '+role)
            if role=='normal':need(info.get('normalSpace')=='tangent',tag+': non-tangent normal')
    need(set(declared)==set(actual),'missing active material declarations')
    assets=r.get('assets',[])
    need(isinstance(assets,list) and bool(assets),'no asset-fit declarations')
    owners=set()
    for a in assets if isinstance(assets,list) else []:
        if not isinstance(a,dict):errors.append('malformed asset');continue
        owner=a.get('ownerId');need(nonempty(owner) and owner not in owners,'missing/duplicate owner')
        if nonempty(owner): owners.add(owner)
        need(a.get('status')=='final-candidate' and a.get('sourceType') in ('authored','licensed-donor','measured'),str(owner)+': proxy or unknown geometry')
        need(nonempty(a.get('sourceId')) and nonempty(a.get('license')) and a.get('redistributionAllowed') is True and a.get('commercialUseAllowed') is True,str(owner)+': geometry rights absent')
        proof(a.get('geometryEvidence'),str(owner)+' silhouette, support, fitted geometry')
        if a.get('softBody') is True:
            need(a.get('baked') is True and a.get('liveSolver') is False and nonempty(a.get('clothMethod')),str(owner)+': cloth support not baked')
            proof(a.get('clothEvidence'),str(owner)+' seam/cloth evidence')
        else:need(a.get('softBody') is False,str(owner)+': soft-body declaration absent')
    proof(r.get('assetFitLedger'),'all active asset owner mapping / fit ledger')
    report=proof(r.get('gltfValidation'),'Khronos validation report')
    if report is not None:
        try: need(json.loads(report.read_text(encoding='utf-8-sig'))['issues']['numErrors']==0,'actual validator report has no zero-error result')
        except (OSError, ValueError, KeyError, TypeError): errors.append('Khronos validation report unreadable/malformed')
    need(r.get('gltfErrors')==0,'gltf validation errors unknown/nonzero')
    review=r.get('review',{})
    need(nonempty(review.get('independentReviewer')) and review.get('independentReviewer')!=r.get('author'),'independent reviewer absent')
    need(nonempty(r.get('author')),'author absent')
    captures=review.get('captures',[])
    required_cameras=review.get('requiredCameras',[])
    need(isinstance(required_cameras,list) and len(set(required_cameras))>=2,'at least two fixed cameras required')
    camera_keys={}
    for c in captures if isinstance(captures,list) else []:
        if not isinstance(c,dict):errors.append('malformed capture');continue
        engine,cam=c.get('engine'),c.get('camera')
        need(engine in ENGINES and cam in required_cameras,'unexpected capture engine/camera')
        key=(engine,cam)
        need(key not in camera_keys,'duplicate engine/camera capture')
        camera_keys[key]=c.get('cameraHash')
        need(sha(c.get('cameraHash')) and c.get('raw') is True,'missing camera hash or raw capture')
        need(c.get('artifactSha256')==observed['artifactSha256'],'capture not bound to candidate digest')
        need(nonempty(c.get('rendererVersion')) and nonempty(c.get('colorTransform')) and number(c.get('exposure')) and nonempty(c.get('whiteBalance')),'capture settings missing')
        need(type(c.get('width'))==int and c['width']>0 and type(c.get('height'))==int and c['height']>0,'capture resolution missing')
        need(nonempty(c.get('lightState')),'capture light state missing')
        need(c.get('baselineCameraHash')==c.get('cameraHash'),'baseline camera mismatch')
        need(c.get('baselineSettings')=={k:c.get(k) for k in ('rendererVersion','colorTransform','exposure','whiteBalance','width','height','lightState')},'baseline render settings mismatch')
        for field in ('image','baselineImage'):
            image=proof(c.get(field),field+' '+str(engine)+' '+str(cam))
            if image is not None:
                try: need(image_size(image.read_bytes())==(c.get('width'),c.get('height')),field+': image dimensions do not match receipt')
                except (OSError, ValueError): errors.append(field+': raw image header unreadable')
    for cam in required_cameras if isinstance(required_cameras,list) else []:
        keys=[camera_keys.get((engine,cam)) for engine in ENGINES]
        need(all(sha(k) for k in keys) and len(set(keys))==1,'incomplete or mismatched fixed camera sequence '+str(cam))
    reviews=review.get('checks',{})
    for k in CHECKS:
        x=reviews.get(k,{})
        need(isinstance(x,dict) and x.get('status')=='pass','manual/native check HOLD: '+k)
        if isinstance(x,dict):proof(x.get('evidence'),k)
    need(review.get('criticalDefects')==0,'critical defects nonzero/unknown')
    perf=review.get('performance',{})
    for k in ('desktop','laptop','mobile'):
        x=perf.get(k,{})
        need(x.get('nonRegressing') is True and x.get('nativeControlsPass') is True,k+': performance/interaction HOLD')
        for n in ('firstMeaningfulFrameMs','worstFrameMs','interactionP95Ms'):
            need(number(x.get(n)) and x[n]>0,k+': missing '+n)
        proof(x.get('evidence'),k+' performance trace')
    scores=review.get('scores',{})
    score=0
    for k,weight in SCORE_KEYS.items():
        s=scores.get(k,{})
        value=s.get('points')
        need(number(value) and 0<=value<=weight,k+': invalid/missing score')
        if number(value) and 0<=value<=weight:score+=value
        proof(s.get('evidence'),k+' score evidence')
        need(nonempty(s.get('reason')),k+': rationale missing')
    need(score>=REGISTRY['thresholds']['minimum'],'weighted score below 90')
    need(review.get('ownerDecision')=='yes' and nonempty(review.get('ownerApprovalScope')),'owner visual YES absent')
    proof(review.get('ownerEvidence'),'owner scoped review')
    # Machine confirms packet completeness/digests. Independent reviewer still must verify truth/source/visual evidence.
    return {'status':'HOLD' if errors else 'EVIDENCE_PACKET_ELIGIBLE_FOR_REVIEW','weightedPoints':score if not errors else None,
            'reportedPointsCandidate':score,'issues':errors,'warnings':warnings,
            'observed':{k:v for k,v in observed.items() if k not in ('activeMaterials','activeImages')},
            'releaseAuthorized':False,'note':'Digest/slot/budget and evidence completeness gate only; a human must independently verify content, rights, native traces and approval.'}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('receipt');p.add_argument('--glb',required=True);p.add_argument('--evidence-root',required=True)
    a=p.parse_args()
    try: result=validate(json.loads(Path(a.receipt).read_text(encoding='utf-8-sig')),a.glb,a.evidence_root)
    except (OSError,ValueError,KeyError,IndexError,TypeError,AttributeError) as ex:
        result={'status':'HOLD','issues':['malformed or unreadable receipt/artifact: '+str(ex)],'releaseAuthorized':False}
    print(json.dumps(result,indent=2))
    raise SystemExit(0 if result['status']=='EVIDENCE_PACKET_ELIGIBLE_FOR_REVIEW' else 2)
