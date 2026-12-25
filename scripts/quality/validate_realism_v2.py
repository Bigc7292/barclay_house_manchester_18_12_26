"""Strict supplemental owner gate. V1 remains unmodified; no status authorizes release.

Machine checks identity, actual supplied file digests, evidence coverage and declared
scores/defects. Independent reviewers must verify truth, rights and visual quality.
"""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from inspect_glb import image_size
from validate_realism import validate as validate_v1

WEIGHTS = {"materials":25,"lighting":25,"geometry":15,"referenceFidelity":20,"browserPerformance":15}
# Existing v1 registry is checked explicitly below, not silently remapped.
from validate_realism import SCORE_KEYS
if set(SCORE_KEYS.values()) != {15,20,25} or sorted(SCORE_KEYS.values()) != sorted(WEIGHTS.values()):
    raise RuntimeError("v1 rubric unexpectedly changed")
WEIGHTS = dict(SCORE_KEYS)
CLOSEUPS = ("joinery","woodFloor","plaster","sofaFabric","beddingPillows","glazingReflections","fixtures","contactShadows")
ACTIONS = ("seatStand","tvAudio","mainLight","lamp","curtains","cupboard","fridge","freezer","shower","door")
HARD_CHECKS = ("blockySoftFurnishing","undersizedAdultSeats","rigidBedding","dirtyMottledPaint",
    "wrongAperture","floatingOrUnsupported","clippedGeometry","uvNormalSeams",
    "visibleTextureRepetition","incorrectPBR","darkUnusableCorridor","unrealisticHighlights",
    "fakeContactShadows","warpedReflection","sourceDisagreement","copiedLayout","proxy")
METRICS = ("firstMeaningfulFrameMs","worstFrameMs","interactionP95Ms","payloadBytes","decodedRGBABytes")
PLATFORMS = ("desktop","laptop","mobile")
ENGINES = ("renderer-raw","native-runtime")
OWNER_ONLY_ERRORS = {"owner visual YES absent","owner scoped review: missing artifact reference"}
SHA = re.compile(r"^[0-9a-f]{64}$")
GIT = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")
ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$")

def sha(x):return isinstance(x,str) and bool(SHA.fullmatch(x))
def text(x):return isinstance(x,str) and bool(x.strip())
def normal_id(x):return x.strip().casefold() if text(x) else ""
def num(x):return type(x) in (int,float) and math.isfinite(x)
def sid(x):return isinstance(x,str) and bool(ID.fullmatch(x))
def digest(b):return hashlib.sha256(b).hexdigest()
def eqset(a,b):return isinstance(a,list) and all(isinstance(x,str) for x in a) and len(a)==len(set(a)) and set(a)==set(b)

def validate_v2(receipt, glb, evidence_root):
    errors=[];warnings=[];reviewer_totals={};root=Path(evidence_root).resolve()
    def need(ok,label):
        if not ok:errors.append(label)
        return bool(ok)
    cache={}
    def proof(ref,label,expect=None):
        if not isinstance(ref,dict) or not text(ref.get("path")) or not sha(ref.get("sha256")):
            errors.append(label+": missing proof");return None
        p=(root/ref["path"]).resolve()
        if Path(ref["path"]).is_absolute() or not p.is_relative_to(root):
            errors.append(label+": private evidence path escapes root");return None
        if expect is not None and ref["sha256"]!=expect:
            errors.append(label+": proof digest not bound to expected identity");return None
        try:
            key=(p,ref["sha256"])
            if key not in cache:cache[key]=p.is_file() and digest(p.read_bytes())==ref["sha256"]
            if cache[key]:return p
            errors.append(label+": missing or digest mismatch")
        except OSError:errors.append(label+": unreadable proof")
        return None
    def load(ref,label):
        p=proof(ref,label)
        if p:
            try:
                val=json.loads(p.read_text(encoding="utf-8-sig"))
                if isinstance(val,dict):return val
            except (OSError,ValueError):pass
            errors.append(label+": malformed structured proof")
        return {}
    def result(status="HOLD",v1=None):
        return {"status":"HOLD" if errors else status,"issues":errors,"warnings":warnings,
            "individualReviewerPoints":reviewer_totals,"v1Status":v1.get("status") if isinstance(v1,dict) else None,
            "releaseAuthorized":False,
            "note":"Completeness and digest gate only; no automatic publication. Independent review must verify actual evidence and rights."}
    try:
        r=receipt
        need(isinstance(r,dict) and r.get("schemaVersion")==2,"unsupported supplemental receipt version")
        candidate=digest(Path(glb).read_bytes())
        need(r.get("artifactSha256")==candidate,"supplement candidate GLB digest mismatch")
        v1=load(r.get("v1Receipt"),"original v1 receipt")
        owner=r.get("ownerReview",{})
        need(isinstance(owner,dict) and owner.get("status") in ("pending","approved-scope"),"owner review status invalid")
        pending=owner.get("status")=="pending"
        # Do not change v1 or fake an approval. Pending-owner state may be eligible to
        # show, only if these two exact owner absence errors are its sole failures.
        v1_result=validate_v1(v1,glb,root)
        v1r=v1.get("review",{})
        v1_pending=(v1r.get("ownerDecision")=="HOLD" and not text(v1r.get("ownerApprovalScope"))
            and v1r.get("ownerEvidence") is None)
        ignorable=OWNER_ONLY_ERRORS if pending and v1_pending else set()
        for issue in v1_result.get("issues",[]):
            if issue not in ignorable:errors.append("v1: "+issue)
        if pending:
            need(v1_pending,"owner pending state not consistent with original v1")
        else:
            need(v1_result.get("status")=="EVIDENCE_PACKET_ELIGIBLE_FOR_REVIEW","v1 owner/release prerequisites HOLD")
        warnings.extend("v1: "+str(x) for x in v1_result.get("warnings",[]))
        for k in ("layoutId","revision","author","artifactSha256"):
            need(text(r.get(k)) and r.get(k)==v1.get(k),"v2/v1 identity mismatch: "+k)
        author=normal_id(r.get("author"))
        baseline=r.get("baselineSha256")
        need(sha(baseline),"previous baseline artifact SHA absent")
        proof(r.get("baselineArtifact"),"exact baseline GLB",baseline)
        scope=load(r.get("scopeLedger"),"source-derived scope ledger")
        scope_sha=r.get("scopeLedger",{}).get("sha256")
        for k in ("layoutId","revision","artifactSha256","baselineSha256"):
            need(scope.get(k)==r.get(k),"scope candidate identity mismatch: "+k)
        need(scope.get("representation")==v1.get("representation"),"scope representation mismatch")
        need(scope.get("referenceKind") in ("category-style","survey-verified","supplied-plan-illustrative"),
            "scope reference kind missing/unsupported")
        need(text(scope.get("referenceExplanation")) and scope.get("sourceRightsCleared") is True
            and scope.get("privateReferenceUseAuthorized") is True and scope.get("referencePixelsRedistributed") is False,"reference scope/rights unresolved")
        proof(scope.get("sourceEvidence"),"scope source/plan evidence")
        proof(scope.get("referenceEvidence"),"scope category/source reference evidence")
        proof(scope.get("featureManifestEvidence"),"source-bound supported feature manifest")
        if scope.get("representation")=="survey-verified":proof(scope.get("surveyEvidence"),"exact survey geometry verification")
        need(scope.get("unsupportedSourceInterpretation") is False,"unsupported source interpretation")
        uncertainty=scope.get("dimensionUncertainties")
        need(isinstance(uncertainty,list) and all(text(x) for x in uncertainty)
             and (scope.get("representation")!="illustrative" or bool(uncertainty)),
             "illustrative source dimension uncertainty not disclosed")
        collision=scope.get("collisionRules",{})
        need(sha(collision.get("sha256")) and collision.get("sha256")==collision.get("baselineSha256"),
             "collision rules identity changed or missing")
        proof(collision.get("rulesEvidence"),"candidate exact collision rules",collision.get("sha256"))
        proof(collision.get("baselineRulesEvidence"),"baseline exact collision rules",collision.get("baselineSha256"))
        for k,required_radius in (("wallRadiusM",.36),("furnitureRadiusM",.34)):
            need(num(collision.get(k)) and collision[k]==required_radius and collision[k]==collision.get("baseline"+k[0].upper()+k[1:]),
                 "collision safety radius changed or missing: "+k)
        spaces={}
        room_list=scope.get("supportedSpaces")
        need(isinstance(room_list,list) and bool(room_list),"no supported-room scope")
        for sp in room_list if isinstance(room_list,list) else []:
            if not isinstance(sp,dict) or not sid(sp.get("id")) or sp["id"] in spaces:
                errors.append("invalid/duplicate supported space");continue
            name=sp["id"];spaces[name]=sp
            for field,keys in (("closeups",CLOSEUPS),("actions",ACTIONS)):
                values=sp.get(field,{})
                need(isinstance(values,dict) and set(values)==set(keys),name+": explicit applicable/N/A "+field+" coverage absent")
                for k,val in values.items() if isinstance(values,dict) else []:
                    need(val=="required" or isinstance(val,dict) and text(val.get("notApplicableReason")),
                         name+": unsupported coverage declaration "+k)
            need(sp.get("closeups",{}).get("contactShadows")=="required",name+": contact-shadow closeup mandatory")
            targets=sp.get("approachTargets")
            need(isinstance(targets,list) and bool(targets) and all(sid(x) for x in targets)
                 and len(targets)==len(set(targets)),name+": exact approach-target scope missing")
        # Require every fixed overview, safe eye-level and applicable close-up in
        # both raw render and raw native runtime; matched previous candidate.
        expected=set()
        feature_union={k for sp in spaces.values() for k,v in sp.get("actions",{}).items() if v=="required"}
        need(eqset(scope.get("expectedActions"),feature_union),"supported feature manifest/action correspondence absent")
        for room,sp in spaces.items():
            views=["overview","eyeLevel"]+[k for k,v in sp.get("closeups",{}).items() if v=="required"]
            expected.update((room,v,e) for v in views for e in ENGINES)
        captures=r.get("captures",[]);seen={};poses={}
        need(isinstance(captures,list),"captures malformed")
        for c in captures if isinstance(captures,list) else []:
            if not isinstance(c,dict):errors.append("malformed capture");continue
            key=(c.get("spaceId"),c.get("view"),c.get("engine"));tag="capture "+str(key)
            if key not in expected or key in seen:errors.append(tag+": unexpected/duplicate");continue
            seen[key]=c
            need(c.get("artifactSha256")==candidate and c.get("baselineSha256")==baseline,tag+": identity mismatch")
            need(c.get("actualRawGeometry") is True and c.get("raw") is True and c.get("retouched") is False
                 and c.get("imageGenerated") is False,tag+": not an actual raw geometry capture")
            for k in ("cameraHash","settingsHash"):
                need(sha(c.get(k)) and c.get(k)==c.get("baseline"+k[0].upper()+k[1:]),tag+": fixed "+k+" baseline mismatch")
            proof(c.get("cameraEvidence"),tag+" camera",c.get("cameraHash"))
            camera=load(c.get("cameraEvidence"),tag+" structured fixed camera")
            need(camera.get("spaceId")==key[0] and camera.get("view")==key[1] and camera.get("projection") in ("perspective","orthographic")
                 and all(isinstance(camera.get(k),list) and len(camera[k])==3 and all(num(x) for x in camera[k]) for k in ("positionXYZ","targetXYZ"))
                 and camera.get("positionXYZ")!=camera.get("targetXYZ") and num(camera.get("fieldOfViewOrOrthoM")) and camera["fieldOfViewOrOrthoM"]>0,tag+": fixed camera coordinates/projection absent")
            if isinstance(camera.get("positionXYZ"),list) and isinstance(camera.get("targetXYZ"),list):
                poses[(key[0],key[1])]=(tuple(camera["positionXYZ"]),tuple(camera["targetXYZ"]),camera.get("projection"),camera.get("fieldOfViewOrOrthoM"))
            proof(c.get("settingsEvidence"),tag+" exposure/white-balance/light/camera settings",c.get("settingsHash"))
            settings=load(c.get("settingsEvidence"),tag+" structured capture settings")
            need(all(settings.get(k)==c.get(k) for k in ("rendererVersion","whiteBalance","lightState","colorTransform","exposure","width","height")),tag+": actual settings artifact differs from capture declaration")
            proof(c.get("referenceEvidence"),tag+" reference")
            need(all(text(c.get(k)) for k in ("rendererVersion","whiteBalance","lightState","colorTransform"))
                 and num(c.get("exposure")),tag+": capture settings absent")
            w,h=c.get("width"),c.get("height")
            need(type(w) is int and type(h) is int and w>0 and h>0,tag+": image dimensions unavailable")
            for k in ("candidateImage","baselineImage"):
                p=proof(c.get(k),tag+" "+k)
                if p:
                    try:need(image_size(p.read_bytes())==(w,h),tag+": image dimension mismatch")
                    except (OSError,ValueError,TypeError):errors.append(tag+": unreadable raw image header")
        need(set(seen)==expected,"missing room overview / eye-level / close-up matched render and runtime coverage")
        view_cameras={}
        for room,view,_ in expected:
            a=seen.get((room,view,"renderer-raw"),{});b=seen.get((room,view,"native-runtime"),{})
            if a and b:
                need(a.get("cameraHash")==b.get("cameraHash"),room+"/"+view+": render/runtime camera mismatch")
                view_cameras[(room,view)]=a.get("cameraHash")
        need(len(set(view_cameras.values()))==len(view_cameras),"fixed cameras reused across distinct room/view coverage")
        need(len(set(poses.values()))==len(poses),"same numerical camera pose reused across distinct room/view coverage")
        reviews=r.get("reviewers")
        need(isinstance(reviews,list) and len(reviews)>=2,"two independent non-author reviewers required")
        ids=set();reports=set()
        for rev in reviews if isinstance(reviews,list) else []:
            if not isinstance(rev,dict):errors.append("malformed reviewer");continue
            rid=normal_id(rev.get("reviewerId"));tag="reviewer "+rid
            need(bool(rid) and rid!=author and rid not in ids,tag+": identity not independent")
            if rid:ids.add(rid)
            need(rev.get("independentFromAuthor") is True and rev.get("independentFromOthers") is True
                 and rev.get("sourceScopeCompleteReviewed") is True and rev.get("rawMatchedReviewed") is True
                 and rev.get("nativeEvidenceReviewed") is True,tag+": independence/evidence review absent")
            need(rev.get("artifactSha256")==candidate and rev.get("baselineSha256")==baseline
                 and rev.get("scopeLedgerSha256")==scope_sha,tag+": evidence identity mismatch")
            rep=rev.get("reviewPacketEvidence")
            if proof(rep,tag+" independent report"):
                need(rep["sha256"] not in reports,tag+": duplicate reviewer report digest");reports.add(rep["sha256"])
            scores=rev.get("scores",{});total=0
            need(isinstance(scores,dict) and set(scores)==set(WEIGHTS),tag+": weighted rubric coverage mismatch")
            for k,w in WEIGHTS.items():
                q=scores.get(k,{}) if isinstance(scores,dict) else {};points=q.get("points") if isinstance(q,dict) else None
                need(num(points) and 0<=points<=w,tag+": invalid score "+k)
                if num(points) and 0<=points<=w:
                    total+=points;need(points>=w*.90,tag+": category below 90% "+k)
                if isinstance(q,dict):
                    need(text(q.get("reason")),tag+": score rationale absent "+k);proof(q.get("evidence"),tag+" score "+k)
            need(total>=95,tag+": total below 95/100");reviewer_totals[rid]=total
            flags=rev.get("hardDefectChecks",{})
            need(isinstance(flags,dict) and set(flags)==set(HARD_CHECKS),tag+": hard-defect coverage absent")
            for k,val in flags.items() if isinstance(flags,dict) else []:
                if k=="dirtyMottledPaint" and isinstance(val,dict) and val.get("status")=="source-required-weathering":
                    need(text(val.get("sourceReason")),tag+": genuine weathering provenance absent")
                    proof(val.get("evidence"),tag+" genuine weathering source")
                else:
                    need(isinstance(val,dict) and val.get("status")=="clear",tag+": hard visual rejection/HOLD "+k)
                    if isinstance(val,dict):proof(val.get("evidence"),tag+" hard check "+k)
            need(rev.get("noSubstituteProxy") is True,tag+": unresolved placeholder/proxy")
            defects=rev.get("defects")
            need(isinstance(defects,list),tag+": explicit findings ledger absent")
            for f in defects if isinstance(defects,list) else []:
                if not isinstance(f,dict):errors.append(tag+": malformed finding");continue
                need(f.get("severity") in ("critical","major","minor") and f.get("status") in ("open","resolved")
                     and f.get("defectCode") in (*HARD_CHECKS,"other") and text(f.get("roomFixture")) and text(f.get("description")),tag+": finding metadata absent")
                if f.get("defectCode") in HARD_CHECKS:need(f.get("status")=="resolved",tag+": unresolved hard-defect finding "+str(f.get("defectCode")))
                if f.get("severity") in ("major","critical"):need(f.get("status")=="resolved",tag+": unresolved major/critical defect")
                proof(f.get("evidence"),tag+" finding")
                if f.get("status")=="resolved":proof(f.get("resolutionEvidence"),tag+" resolved finding")
        # Separate native browser trace per supported space with normal controls,
        # exact source collision rules, interaction restore and declared targets.
        walks=r.get("nativeWalks",[]);visited=set()
        need(isinstance(walks,list),"native walking evidence malformed")
        for w in walks if isinstance(walks,list) else []:
            if not isinstance(w,dict):errors.append("malformed native walk");continue
            room=w.get("spaceId");tag="native "+str(room)
            if room not in spaces or room in visited:errors.append(tag+": unexpected/duplicate");continue
            visited.add(room);sp=spaces[room]
            need(w.get("artifactSha256")==candidate and w.get("captureMode")=="trusted-native-browser"
                 and w.get("actualBrowser") is True and w.get("ordinaryControls") is True and w.get("teleportUsed") is False
                 and w.get("fromEntry") is True and w.get("reachedSpace") is True and w.get("returnedToEntry") is True,
                 tag+": actual ordinary-control walkthrough/return missing")
            need(w.get("collisionRulesSha256")==collision.get("sha256")
                 and w.get("wallRadiusM")==collision.get("wallRadiusM") and w.get("furnitureRadiusM")==collision.get("furnitureRadiusM"),
                 tag+": native collision safety mismatch")
            trace=load(w.get("traceEvidence"),tag+" actual native pose/input trace")
            need(trace.get("artifactSha256")==candidate and trace.get("spaceId")==room
                 and trace.get("mode")=="trusted-native-browser" and trace.get("controlInputOrigin")=="trusted"
                 and type(trace.get("trustedInputCount")) is int and trace["trustedInputCount"]>0
                 and type(trace.get("nativePoseCount")) is int and trace["nativePoseCount"]>0
                 and type(trace.get("teleportCount")) is int and trace["teleportCount"]==0 and trace.get("returnedToEntry") is True
                 and trace.get("fromEntry") is True and trace.get("reachedSpace") is True and trace.get("ordinaryControls") is True
                 and trace.get("collisionRulesSha256")==collision.get("sha256") and trace.get("wallRadiusM")==collision.get("wallRadiusM")
                 and trace.get("furnitureRadiusM")==collision.get("furnitureRadiusM"),tag+": parsed trusted native trace incomplete")
            proof(w.get("rawCapture"),tag+" raw native runtime capture")
            approaches=w.get("approaches",{})
            need(isinstance(approaches,dict) and set(approaches)==set(sp.get("approachTargets",[])),tag+": approach coverage missing")
            for k,a in approaches.items() if isinstance(approaches,dict) else []:
                need(isinstance(a,dict) and a.get("reached") is True and a.get("observable") is True,tag+": approach/sightline HOLD "+k)
                if isinstance(a,dict):proof(a.get("evidence"),tag+" approach "+k)
            actions=w.get("actions",{});required={k for k,v in sp.get("actions",{}).items() if v=="required"}
            need(isinstance(actions,dict) and set(actions)==required,tag+": native action coverage missing")
            for k,a in actions.items() if isinstance(actions,dict) else []:
                need(isinstance(a,dict) and a.get("pass") is True and a.get("stateRestored") is True and sha(a.get("initialStateHash"))
                     and a.get("initialStateHash")==a.get("restoredStateHash"),tag+": interaction/restore HOLD "+k)
                if isinstance(a,dict):
                    proof(a.get("evidence"),tag+" action "+k)
                    if k=="tvAudio":need(a.get("userGesture") is True and a.get("audible") is True,tag+": TV gesture/audio missing")
        need(visited==set(spaces),"missing real native walkthrough for supported space")
        platforms=r.get("platforms",{})
        need(isinstance(platforms,dict) and set(platforms)==set(PLATFORMS),"desktop/laptop/mobile coverage missing")
        for k in PLATFORMS:
            p=platforms.get(k,{}) if isinstance(platforms,dict) else {};tag="performance "+k
            need(p.get("artifactSha256")==candidate and p.get("baselineSha256")==baseline
                 and text(p.get("deviceId")) and p.get("actualPhysicalDevice") is True
                 and p.get("rendererMode")=="hardware-accelerated-browser" and p.get("baselineRendererMode")==p.get("rendererMode")
                 and p.get("baselineDeviceId")==p.get("deviceId"),tag+": hardware/native physical device baseline evidence absent")
            need(all(p.get(x) is True for x in ("visualParity","retractableControls","nativeControlsPass","qualityPreserved","nonRegressing")),
                 tag+": visual quality/control/runtime regression")
            proof(p.get("evidence"),tag+" raw runtime/network/performance trace")
            proof(p.get("baselineEvidence"),tag+" baseline trace")
            proof(p.get("visualEvidence"),tag+" actual visual parity")
            a,b=p.get("metrics",{}),p.get("baselineMetrics",{})
            for m in METRICS:
                v,u=a.get(m),b.get(m)
                need(num(v) and num(u) and v>0 and u>0 and v<=u,tag+": performance/budget regression or missing metric "+m)
        recovery=r.get("recovery",{})
        need(recovery.get("artifactSha256")==candidate and recovery.get("previousArtifactSha256")==baseline
             and text(recovery.get("gitBranch")) and isinstance(recovery.get("gitCommit"),str) and bool(GIT.fullmatch(recovery["gitCommit"]))
             and recovery.get("sourceRetained") is True and recovery.get("reverseTested") is True,
             "exact source/backup/reverse-switch gate HOLD")
        proof(recovery.get("privateArchive"),"private recovery archive")
        proof(recovery.get("reverseEvidence"),"tested previous asset/deployment recovery")
        # Scope-specific confirmation, never automatic release.
        if pending:
            need(owner.get("artifactSha256")==candidate,"owner review candidate identity mismatch")
            return result("ELIGIBLE_FOR_OWNER_REVIEW",v1_result)
        need(owner.get("artifactSha256")==candidate and owner.get("scopeKind") in ("aspect","full-candidate")
             and text(owner.get("scope")) and owner.get("scope")==v1r.get("ownerApprovalScope"),
             "exact owner scope does not match v1/candidate")
        proof(owner.get("evidence"),"exact owner scoped evidence")
        approval=load(owner.get("scopeRecord"),"structured owner scope record")
        need(approval.get("artifactSha256")==candidate and approval.get("scopeKind")==owner.get("scopeKind")
             and approval.get("scope")==owner.get("scope") and approval.get("ownerApproved") is True
             and approval.get("ownerEvidenceSha256")==owner.get("evidence",{}).get("sha256"),"structured owner scope identity mismatch")
        if owner.get("scopeKind")=="full-candidate":
            need(owner.get("scope")=="full-candidate" and approval.get("fullCandidateApproved") is True,
                 "aspect approval cannot be widened to full candidate")
        else:
            need(approval.get("fullCandidateApproved") is False and isinstance(approval.get("approvedAspectIds"),list)
                 and bool(approval["approvedAspectIds"]) and all(sid(x) for x in approval["approvedAspectIds"]),
                 "exact approved aspect IDs missing or widened")
        need(isinstance(owner.get("evidence"),dict) and owner["evidence"].get("sha256")==v1r.get("ownerEvidence",{}).get("sha256"),
             "owner scoped v1/v2 evidence mismatch")
        return result("OWNER_APPROVED_SCOPE",v1_result)
    except (OSError,ValueError,KeyError,IndexError,TypeError,AttributeError,OverflowError) as ex:
        errors.append("malformed/unreadable strict receipt: "+str(ex));return result()

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("receipt");p.add_argument("--glb",required=True);p.add_argument("--evidence-root",required=True);a=p.parse_args()
    try:out=validate_v2(json.loads(Path(a.receipt).read_text(encoding="utf-8-sig")),a.glb,a.evidence_root)
    except (OSError,ValueError,TypeError) as ex:out={"status":"HOLD","issues":[str(ex)],"releaseAuthorized":False}
    print(json.dumps(out,indent=2));raise SystemExit(2 if out["status"]=="HOLD" else 0)
