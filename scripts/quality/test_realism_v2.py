"""Synthetic unit tests only: no project candidate is scored or approved."""
import copy,json,unittest
from pathlib import Path
import test_realism as v1test
from validate_realism_v2 import validate_v2, WEIGHTS, CLOSEUPS, ACTIONS, HARD_CHECKS, PLATFORMS, METRICS, ENGINES, digest

class StrictGate(unittest.TestCase):
    def setUp(self):
        self.base=v1test.Gate();self.base.setUp();self.root=self.base.root;self.glb=self.base.glb
        self.old=self.base.r
        self.old["review"].update(ownerDecision="HOLD",ownerApprovalScope="",ownerEvidence=None)
        self.candidate=digest(self.glb.read_bytes())
        # Byte-identical synthetic previous file is permitted for regression testing only.
        self.baseline=self.put("previous.glb",self.glb.read_bytes())
        self.source=self.put("source-rights.txt",b"synthetic source and rights, not real")
        self.rules=self.put("rules.json",{"wallRadiusM":.36,"furnitureRadiusM":.34,"synthetic":True})
        self.presentation=self.put("native-raw.mov",b"synthetic raw runtime file placeholder for unit test")
        self.r=self.packet()
    def tearDown(self):self.base.tearDown()
    def put(self,name,data):
        p=self.root/name
        if isinstance(data,dict):data=json.dumps(data,sort_keys=True).encode()
        p.write_bytes(data)
        return {"path":name,"sha256":digest(data)}
    def v1ref(self):
        return self.put("v1.json",self.old)
    def scope(self,rooms):
        def room(name,app,targets):
            return {"id":name,
                "closeups":{k:"required" if k in ("plaster","contactShadows") else {"notApplicableReason":"synthetic absent"} for k in CLOSEUPS},
                "actions":{k:"required" if k in app else {"notApplicableReason":"synthetic absent"} for k in ACTIONS},
                "approachTargets":targets}
        return {"artifactSha256":self.candidate,"baselineSha256":self.baseline["sha256"],"layoutId":self.old["layoutId"],"revision":self.old["revision"],
            "representation":"illustrative","referenceKind":"category-style","referenceExplanation":"Synthetic category example",
            "sourceRightsCleared":True,"privateReferenceUseAuthorized":True,"referencePixelsRedistributed":False,
            "sourceEvidence":self.source,"referenceEvidence":self.source,"unsupportedSourceInterpretation":False,"dimensionUncertainties":["Synthetic geometry not surveyed"],
            "featureManifestEvidence":self.source,"expectedActions":["seatStand","tvAudio","door","cupboard"],
            "collisionRules":{"sha256":self.rules["sha256"],"baselineSha256":self.rules["sha256"],"rulesEvidence":self.rules,"baselineRulesEvidence":self.rules,"wallRadiusM":.36,"baselineWallRadiusM":.36,"furnitureRadiusM":.34,"baselineFurnitureRadiusM":.34},
            "supportedSpaces":[room("entry",["door"],["entry-door"]),room("lounge",["seatStand","tvAudio","cupboard"],["sofa","tv","wardrobe"])]}
    def packet(self):
        scope=self.scope(2);scope_ref=self.put("scope.json",scope)
        c,b=self.candidate,self.baseline["sha256"];captures=[];walks=[]
        for i_space,sp in enumerate(scope["supportedSpaces"]):
            room=sp["id"]
            for i_view,view in enumerate(["overview","eyeLevel"]+[k for k,v in sp["closeups"].items() if v=="required"]):
                cp=self.put(room+"-"+view+"-cam.json",{"spaceId":room,"view":view,"projection":"perspective","positionXYZ":[1+i_space,2,3+i_view],"targetXYZ":[2,1,0],"fieldOfViewOrOrthoM":50})
                for mode in ENGINES:
                    st=self.put(room+"-"+view+"-"+mode+"-settings.json",{"rendererVersion":"synthetic","whiteBalance":"neutral","lightState":"noon","colorTransform":"test","exposure":0,"width":1280,"height":720})
                    captures.append({"spaceId":room,"view":view,"engine":mode,"artifactSha256":c,"baselineSha256":b,
                      "actualRawGeometry":True,"raw":True,"retouched":False,"imageGenerated":False,
                      "cameraHash":cp["sha256"],"baselineCameraHash":cp["sha256"],"settingsHash":st["sha256"],"baselineSettingsHash":st["sha256"],
                      "cameraEvidence":cp,"settingsEvidence":st,"referenceEvidence":self.source,"rendererVersion":"synthetic",
                      "whiteBalance":"neutral","lightState":"noon","colorTransform":"test","exposure":0,"width":1280,"height":720,
                      "candidateImage":self.base.image,"baselineImage":self.base.image})
            trace=self.put(room+"-trace.json",{"artifactSha256":c,"spaceId":room,"mode":"trusted-native-browser","controlInputOrigin":"trusted","trustedInputCount":10,"nativePoseCount":20,"teleportCount":0,"returnedToEntry":True,"fromEntry":True,"reachedSpace":True,"ordinaryControls":True,"collisionRulesSha256":self.rules["sha256"],"wallRadiusM":.36,"furnitureRadiusM":.34})
            actions={k:{"pass":True,"stateRestored":True,"initialStateHash":"a"*64,"restoredStateHash":"a"*64,"evidence":self.source,**({"userGesture":True,"audible":True} if k=="tvAudio" else {})} for k,v in sp["actions"].items() if v=="required"}
            walks.append({"spaceId":room,"artifactSha256":c,"captureMode":"trusted-native-browser","actualBrowser":True,"ordinaryControls":True,"teleportUsed":False,
                "fromEntry":True,"reachedSpace":True,"returnedToEntry":True,"collisionRulesSha256":self.rules["sha256"],"wallRadiusM":.36,"furnitureRadiusM":.34,
                "traceEvidence":trace,"rawCapture":self.presentation,"approaches":{k:{"reached":True,"observable":True,"evidence":self.source} for k in sp["approachTargets"]},"actions":actions})
        reviewers=[]
        for i in (1,2):
            reviewers.append({"reviewerId":"independent-"+str(i),"artifactSha256":c,"baselineSha256":b,"scopeLedgerSha256":scope_ref["sha256"],
                "independentFromAuthor":True,"independentFromOthers":True,"sourceScopeCompleteReviewed":True,"rawMatchedReviewed":True,"nativeEvidenceReviewed":True,
                "reviewPacketEvidence":self.put("review-"+str(i)+".txt",("synthetic independent review "+str(i)).encode()),
                "scores":{k:{"points":w,"reason":"synthetic unit test","evidence":self.source} for k,w in WEIGHTS.items()},
                "hardDefectChecks":{k:{"status":"clear","evidence":self.source} for k in HARD_CHECKS},"noSubstituteProxy":True,"defects":[]})
        platforms={k:{"artifactSha256":c,"baselineSha256":b,"deviceId":"test-"+k,"baselineDeviceId":"test-"+k,
            "actualPhysicalDevice":True,"rendererMode":"hardware-accelerated-browser","baselineRendererMode":"hardware-accelerated-browser",
            "visualParity":True,"retractableControls":True,"nativeControlsPass":True,"qualityPreserved":True,"nonRegressing":True,
            "evidence":self.source,"baselineEvidence":self.source,"visualEvidence":self.source,
            "metrics":{m:1 for m in METRICS},"baselineMetrics":{m:2 for m in METRICS}} for k in PLATFORMS}
        return {"schemaVersion":2,"artifactSha256":c,"baselineSha256":b,"baselineArtifact":self.baseline,
            "layoutId":self.old["layoutId"],"revision":self.old["revision"],"author":self.old["author"],"v1Receipt":self.v1ref(),
            "scopeLedger":scope_ref,"captures":captures,"reviewers":reviewers,"nativeWalks":walks,"platforms":platforms,
            "recovery":{"artifactSha256":c,"previousArtifactSha256":b,"gitBranch":"test/branch","gitCommit":"f"*40,"sourceRetained":True,
                        "reverseTested":True,"privateArchive":self.source,"reverseEvidence":self.source},
            "ownerReview":{"status":"pending","artifactSha256":c}}
    def check(self):return validate_v2(self.r,self.glb,self.root)
    def hold(self,fragment=None):
        q=self.check();self.assertEqual(q["status"],"HOLD",q);self.assertFalse(q["releaseAuthorized"])
        if fragment:self.assertTrue(any(fragment in x for x in q["issues"]),q["issues"])
    def test_pending_pre_owner_eligible_no_release(self):
        q=self.check();self.assertEqual(q["issues"],[],q);self.assertEqual(q["status"],"ELIGIBLE_FOR_OWNER_REVIEW");self.assertEqual(q["v1Status"],"HOLD");self.assertFalse(q["releaseAuthorized"])
    def test_95_exact_passes(self):
        for k in WEIGHTS:self.r["reviewers"][0]["scores"][k]["points"]-=1
        q=self.check();self.assertEqual(q["status"],"ELIGIBLE_FOR_OWNER_REVIEW",q);self.assertEqual(q["individualReviewerPoints"]["independent-1"],95)
    def test_94_9_rejects_even_when_second_100(self):
        for k in WEIGHTS:self.r["reviewers"][0]["scores"][k]["points"]-=1.02
        self.hold("total below 95")
    def test_one_low_category_even_high_total(self):
        k=min(WEIGHTS,key=WEIGHTS.get);self.r["reviewers"][0]["scores"][k]["points"]=WEIGHTS[k]*.89
        self.hold("category below 90%")
    def test_missing_second_reviewer(self):
        self.r["reviewers"].pop();self.hold("two independent")
    def test_author_as_reviewer(self):
        self.r["reviewers"][1]["reviewerId"]=self.old["author"].upper();self.hold("identity not independent")
    def test_duplicate_reviewer_report(self):
        self.r["reviewers"][1]["reviewPacketEvidence"]=copy.deepcopy(self.r["reviewers"][0]["reviewPacketEvidence"]);self.hold("duplicate reviewer report")
    def test_missing_camera_closeup(self):
        self.r["captures"].pop();self.hold("missing room overview")
    def test_reused_hero_for_other_space(self):
        room=[c for c in self.r["captures"] if c["spaceId"]=="entry" and c["view"]=="overview"][0]
        for c in self.r["captures"]:
            if c["spaceId"]=="lounge" and c["view"]=="overview":
                for k in ("cameraHash","baselineCameraHash","cameraEvidence"):c[k]=room[k]
        self.hold("fixed cameras reused")
    def test_camera_baseline_mismatch(self):
        self.r["captures"][0]["baselineCameraHash"]="a"*64;self.hold("baseline mismatch")
    def test_retouched_image(self):
        self.r["captures"][0]["retouched"]=True;self.hold("not an actual raw")
    def test_dirty_mottle_hard_fail(self):
        self.r["reviewers"][0]["hardDefectChecks"]["dirtyMottledPaint"]["status"]="major";self.hold("dirtyMottledPaint")
    def test_weathering_requires_source_proof(self):
        self.r["reviewers"][0]["hardDefectChecks"]["dirtyMottledPaint"]={"status":"source-required-weathering"};self.hold("weathering")
    def test_actual_weathering_with_provenance_allowed(self):
        self.r["reviewers"][0]["hardDefectChecks"]["dirtyMottledPaint"]={"status":"source-required-weathering","sourceReason":"synthetic preserved historic stone weathering","evidence":self.source}
        self.assertEqual(self.check()["status"],"ELIGIBLE_FOR_OWNER_REVIEW")
    def test_unresolved_major(self):
        self.r["reviewers"][0]["defects"]=[{"severity":"major","status":"open","defectCode":"blockySoftFurnishing","roomFixture":"sofa","description":"synthetic blocky","evidence":self.source}];self.hold("unresolved major")
    def test_proxy_rejected(self):
        self.r["reviewers"][1]["noSubstituteProxy"]=False;self.hold("placeholder/proxy")
    def test_original_v1_proxy_still_rejects(self):
        self.old["assets"][0]["status"]="proxy";self.r["v1Receipt"]=self.v1ref();self.hold("v1:")
    def test_missing_native_room(self):
        self.r["nativeWalks"].pop();self.hold("missing real native")
    def test_analytic_cpu_not_native(self):
        self.r["nativeWalks"][0]["captureMode"]="analytic-cpu";self.hold("ordinary-control")
    def test_teleport_rejected(self):
        self.r["nativeWalks"][0]["teleportUsed"]=True;self.hold("ordinary-control")
    def test_smaller_collision_radius_rejects(self):
        self.r["nativeWalks"][0]["wallRadiusM"]=.25;self.hold("collision safety mismatch")
    def test_no_tv_gesture(self):
        self.r["nativeWalks"][1]["actions"]["tvAudio"]["userGesture"]=False;self.hold("TV gesture/audio")
    def test_restore_mismatch(self):
        self.r["nativeWalks"][0]["actions"]["door"]["restoredStateHash"]="c"*64;self.hold("interaction/restore")
    def test_wrong_trace_kind(self):
        self.r["nativeWalks"][0]["traceEvidence"]=self.put("fake.json",{"mode":"analytic-cpu"});self.hold("parsed trusted native trace")
    def test_swiftshader_not_physical_performance(self):
        self.r["platforms"]["mobile"]["rendererMode"]="swiftshader";self.hold("hardware/native")
    def test_performance_regression(self):
        self.r["platforms"]["desktop"]["metrics"]["worstFrameMs"]=3;self.hold("performance/budget regression")
    def test_missing_recovery(self):
        self.r["recovery"]["reverseTested"]=False;self.hold("reverse-switch")
    def test_owner_approved_exact_scope_no_release(self):
        self.old["review"].update(ownerDecision="yes",ownerApprovalScope="clean paint only",ownerEvidence=self.source)
        self.r["v1Receipt"]=self.v1ref();self.r["ownerReview"]={"status":"approved-scope","artifactSha256":self.candidate,"scopeKind":"aspect","scope":"clean paint only","evidence":self.source,"scopeRecord":self.put("owner-scope.json",{"artifactSha256":self.candidate,"scopeKind":"aspect","scope":"clean paint only","ownerApproved":True,"ownerEvidenceSha256":self.source["sha256"],"fullCandidateApproved":False,"approvedAspectIds":["cleanPaint"]})}
        q=self.check();self.assertEqual(q["status"],"OWNER_APPROVED_SCOPE",q);self.assertFalse(q["releaseAuthorized"])
    def test_owner_scope_widening_rejected(self):
        self.old["review"].update(ownerDecision="yes",ownerApprovalScope="clean paint only",ownerEvidence=self.source)
        self.r["v1Receipt"]=self.v1ref();self.r["ownerReview"]={"status":"approved-scope","artifactSha256":self.candidate,"scopeKind":"full-candidate","scope":"everything","evidence":self.source}
        self.hold("exact owner scope")
    def test_bad_evidence_digest(self):
        self.r["reviewers"][0]["scores"][next(iter(WEIGHTS))]["evidence"]={"path":"source-rights.txt","sha256":"0"*64};self.hold("digest mismatch")
    def test_path_escape(self):
        self.r["recovery"]["privateArchive"]={"path":"../outside.zip","sha256":"a"*64};self.hold("escapes root")
    def test_same_pose_relabeled_as_new_room(self):
        for c in self.r["captures"]:
            if c["spaceId"]=="lounge" and c["view"]=="overview":
                cp=self.put("fake-new-pose.json",{"spaceId":"lounge","view":"overview","projection":"perspective","positionXYZ":[1,2,3],"targetXYZ":[2,1,0],"fieldOfViewOrOrthoM":50})
                c["cameraEvidence"]=cp;c["cameraHash"]=cp["sha256"];c["baselineCameraHash"]=cp["sha256"]
        self.hold("same numerical camera pose")
    def test_hard_defect_mislabeled_minor_still_fails(self):
        self.r["reviewers"][0]["defects"]=[{"severity":"minor","status":"open","defectCode":"dirtyMottledPaint","roomFixture":"wall","description":"synthetic dirty paint","evidence":self.source}]
        self.hold("unresolved hard-defect")
    def test_collision_shrink_both_baselines_still_rejects(self):
        scope=json.loads((self.root/"scope.json").read_text());scope["collisionRules"].update(wallRadiusM=.25,baselineWallRadiusM=.25)
        self.r["scopeLedger"]=self.put("scope.json",scope)
        for rev in self.r["reviewers"]:rev["scopeLedgerSha256"]=self.r["scopeLedger"]["sha256"]
        self.hold("collision safety radius changed")
    def test_template_remains_hold(self):
        from create_receipt_template_v2 import template
        self.r=template(self.glb,self.old);self.hold()
    def test_malformed_receipt_fail_closed(self):
        self.r["scopeLedger"]=None;self.hold()
if __name__=="__main__":unittest.main()
