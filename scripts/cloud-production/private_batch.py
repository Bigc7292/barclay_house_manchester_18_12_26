"""Single-frame private cloud batch executor. OFFLINE dry-run by default.
Paid execution requires an explicit receipt SHA and cap plus operator --execute.
Never publishes or shares. Session/job IDs saved privately for recovery.
"""
import argparse, hashlib, json, math, pathlib, re, shutil, subprocess, time, uuid
from datetime import datetime, timezone
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def now():return datetime.now(timezone.utc).isoformat()
def call(args,timeout):
    # Invoke PowerShell script directly on Windows if npm shim is .ps1; no shell interpolation.
    cmd=["pch",*args,"--json"]
    if pathlib.Path().anchor.startswith("\\") or __import__("os").name=="nt":
        shim=shutil.which("pch.ps1")
        if not shim:
            q=pathlib.Path.home()/"AppData/Roaming/npm/pch.ps1";shim=str(q) if q.is_file() else None
        if shim:cmd=["powershell.exe","-NoProfile","-File",shim,*args,"--json"]
    proc=subprocess.run(cmd,capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=timeout)
    try: result=json.loads(proc.stdout)
    except Exception:raise RuntimeError(f"Patch response unavailable ({proc.returncode}); inspect exact job/session before retry")
    if proc.returncode not in (0,7):raise RuntimeError(json.dumps({"exitCode":proc.returncode,"response":result}))
    return result
def prepare(prepared):
    receipt=read(prepared/"prepared-receipt.json")
    if receipt.get("schemaVersion")!="private-cloud-render-prepared-v1" or receipt.get("publicPublish") is not False:raise ValueError("invalid private receipt")
    for i in receipt["inputs"]:
        if not re.fullmatch("[a-z0-9-]+[.]glb",i["name"]) or sha(prepared/i["name"])!=i["preparedSha256"]:raise ValueError("prepared file integrity failed")
    r=receipt["render"];minutes=r["maxSessionSeconds"]/60;cap=math.ceil(minutes*0.833333)+r["maxRenderCredits"]
    if cap>15 or cap<1:raise ValueError("proof exceeds 15 credit bound")
    return receipt,cap
def save(state,p):
    p.write_text(json.dumps(state,indent=2))
def execution(prepared,output,approval,approved_cap):
    receipt,cap=prepare(prepared);dig=sha(prepared/"prepared-receipt.json")
    if dig!=approval or approved_cap<cap or approved_cap>15:raise ValueError("approval does not bind exact receipt and cap")
    output.mkdir(parents=True,exist_ok=False);p=output/"private-cloud-run-receipt.json";unique=uuid.uuid4().hex[:14];name="Private layout proof "+unique; state={"receiptSha256":dig,"executionCapCredits":cap,"startedAt":now(),"status":"starting","session":None,"job":None,"name":name,"publicPublish":False};save(state,p)
    session=None
    # Session start wait is bounded; never retry blindly. If a start result itself is lost, report unique name for exact recovery.
    try:
        state["creditsBefore"]=call(["credits","--limit","1"],20)
        session_result=call(["blender","session","start","--size","small","--name",name,"--wait","45","--idempotency-key",unique+"-session"],65)
        session=session_result.get("id");state["sessionStart"]=session_result;state["session"]=session;save(state,p)
        if not session or session_result["state"]!="running":raise RuntimeError("session not ready; stop identified session only")
        deadline=time.monotonic()+receipt["render"]["maxSessionSeconds"]
        def bounded(cmd):
            left=deadline-time.monotonic()
            if left<4:raise TimeoutError("session time cap")
            return call(cmd,min(left,60))
        state["upload"]=bounded(["blender","files","upload",session,*[str(prepared/i["name"]) for i in receipt["inputs"]]])
        worker=str(pathlib.Path(__file__).with_name("private_blender_worker.py"))
        remaining=int(deadline-time.monotonic())-10
        if remaining<5:raise TimeoutError("insufficient prep budget")
        state["prep"]=bounded(["blender","run",session,worker,"--args","@"+str(prepared/"prepared-receipt.json"),"--timeout-s",str(min(remaining,60)),"--wait",str(min(remaining,45))])
        if state["prep"].get("status")!="ok":raise RuntimeError("prep did not complete")
        state["downloadBlend"]=bounded(["blender","files","download",session,"private-render.blend","-o",str(output)])
        state["blendSha256"]=sha(output/"private-render.blend")
        state["status"]="prepared";save(state,p)
    finally:
        if session:
            state["sessionStop"]=call(["blender","session","stop",session],30);save(state,p)
    # Actual render runs only once, with provider hard cost cap. Wait timeout must be handled by exact job ID.
    result=call(["blender","render",f"sessions/{session}/private-render.blend","--frames","1","--gpu","l40s","--engine","cycles","--max-cost",str(receipt["render"]["maxRenderCredits"]),"--name",name,"--idempotency-key",unique+"-render","--wait","100"],120)
    state["job"]=result.get("id");state["render"]=result;save(state,p)
    if result.get("state")!="succeeded":
        # Do not reissue any render. Inspect/cancel only exact identified own job.
        if state["job"] and result.get("state") in ("queued","running","estimating"):
            state["cancel"]=call(["jobs","cancel",state["job"]],20);save(state,p)
        raise RuntimeError("render not succeeded; retained exact job ID for inspection")
    state["download"]=call(["jobs","outputs",state["job"],"--download",str(output)],40)
    state["previewSha256"]=sha(output/"frame_0001.png");state["creditsAfter"]=call(["credits","--limit","4"],20);state["status"]="downloaded-unreviewed";state["finishedAt"]=now();save(state,p)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("prepared",type=pathlib.Path);p.add_argument("output",type=pathlib.Path);p.add_argument("--execute",action="store_true");p.add_argument("--approved-receipt-sha");p.add_argument("--approved-cap-credits",type=int,default=0);a=p.parse_args()
    r,cap=prepare(a.prepared)
    if not a.execute:print(json.dumps({"mode":"dry-run/no-cost","preparedReceiptSha256":sha(a.prepared/"prepared-receipt.json"),"inputCount":len(r["inputs"]),"maxEstimatedSessionPlusRenderCredits":cap,"maxSessionSeconds":r["render"]["maxSessionSeconds"],"maxRenderCost":r["render"]["maxRenderCredits"],"publicPublish":False},indent=2))
    else:execution(a.prepared,a.output,a.approved_receipt_sha,a.approved_cap_credits)
