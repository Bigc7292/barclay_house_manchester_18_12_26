"""Generate deliberately HOLD-only skeleton with real active GLB slots and map hashes; fill locally."""
import argparse,json
from inspect_glb import inspect
from validate_realism import REGISTRY, CHECKS, ENGINES, SCORE_KEYS

def template(glb):
    o=inspect(glb)
    im={i['index']:i['sha256'] for i in o['activeImages']}
    return {
        'schemaVersion':1,'layoutId':'','revision':'','parentDigest':'','artifactSha256':o['artifactSha256'],
        'representation':'illustrative','representationBasis':'','sourcePhotoRedistributed':None,
        'sourceRightsLedger':None,'author':'',
        'budgets':dict(targetDevice='',baselineRevision='',**{k:None for k in REGISTRY['budgetPolicy']['required']}),
        'materials':[dict(index=m['index'],name=m['name'],status='unreviewed',preset='',scaleMethod='',scaleBasis='',
            uvEvidence=None,licenseStatus='unknown',license='',sourceId='',attribution='',redistributionAllowed=None,
            commercialUseAllowed=None,rightsEvidence=None,roleExceptions={},
            maps={role:dict(colorSpace=REGISTRY['colorSpaces'][role],imageSha256=[im[i] for i in ids if i in im],
                       sourceId='',license='',redistributionAllowed=None,commercialUseAllowed=None,
                       sourceEvidence=None,**({'normalSpace':None} if role=='normal' else {}))
                  for role,ids in m['roles'].items()}) for m in o['activeMaterials']],
        'assets':[],'assetFitLedger':None,'gltfValidation':None,'gltfErrors':None,
        'review':dict(independentReviewer='',requiredCameras=['hero','reverse'],captures=[],
           checks={k:dict(status='HOLD',evidence=None) for k in CHECKS},criticalDefects=None,
           performance={k:dict(nonRegressing=None,nativeControlsPass=None,firstMeaningfulFrameMs=None,worstFrameMs=None,
                               interactionP95Ms=None,evidence=None) for k in ('desktop','laptop','mobile')},
           scores={k:dict(points=None,reason='',evidence=None) for k in SCORE_KEYS},ownerDecision='HOLD',
           ownerApprovalScope='',ownerEvidence=None),
        'observedPreflight':o}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('glb');a=p.parse_args()
    print(json.dumps(template(a.glb),indent=2))

