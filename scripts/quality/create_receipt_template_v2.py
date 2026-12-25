"""HOLD-only supplemental v2 receipt skeleton. Never produces scores or acceptance."""
import argparse,json
from pathlib import Path
from validate_realism_v2 import WEIGHTS,CLOSEUPS,ACTIONS,HARD_CHECKS,PLATFORMS,METRICS
from inspect_glb import digest

def template(glb,v1_receipt=None):
    glb=Path(glb);old=v1_receipt or {}
    return {"schemaVersion":2,"artifactSha256":digest(glb.read_bytes()),"baselineSha256":"","baselineArtifact":None,
        "layoutId":old.get("layoutId",""),"revision":old.get("revision",""),"author":old.get("author",""),
        "v1Receipt":None,"scopeLedger":None,"captures":[],
        "reviewers":[{"reviewerId":"","artifactSha256":digest(glb.read_bytes()),"baselineSha256":"","scopeLedgerSha256":"",
            "independentFromAuthor":None,"independentFromOthers":None,"sourceScopeCompleteReviewed":None,"rawMatchedReviewed":None,"nativeEvidenceReviewed":None,
            "reviewPacketEvidence":None,"scores":{k:{"points":None,"reason":"","evidence":None} for k in WEIGHTS},
            "hardDefectChecks":{k:{"status":"HOLD","evidence":None} for k in HARD_CHECKS},"noSubstituteProxy":None,"defects":[]} for _ in range(2)],
        "nativeWalks":[],"platforms":{k:{"artifactSha256":"","baselineSha256":"","deviceId":"","baselineDeviceId":"","actualPhysicalDevice":None,
            "rendererMode":"","baselineRendererMode":"","visualParity":None,"retractableControls":None,"nativeControlsPass":None,"qualityPreserved":None,"nonRegressing":None,
            "metrics":{m:None for m in METRICS},"baselineMetrics":{m:None for m in METRICS},"evidence":None,"baselineEvidence":None,"visualEvidence":None} for k in PLATFORMS},
        "recovery":{"artifactSha256":"","previousArtifactSha256":"","gitBranch":"","gitCommit":"","sourceRetained":None,
            "reverseTested":None,"privateArchive":None,"reverseEvidence":None},
        "ownerReview":{"status":"pending","artifactSha256":digest(glb.read_bytes())}}

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("glb");p.add_argument("--v1-receipt");a=p.parse_args()
    old=json.loads(Path(a.v1_receipt).read_text(encoding="utf-8-sig")) if a.v1_receipt else None
    print(json.dumps(template(a.glb,old),indent=2))
