"""Local guard/launcher. DOES NOT RUN without independently verified cap record.
No G13/project mount; explicit 26 generic files + original tiny worker only.
One attempt lock is irreversible by design; no automatic retry or alternate job.
"""
import argparse, hashlib, io, json, os, subprocess, threading, time, zipfile
from datetime import datetime,timezone
from decimal import Decimal
from pathlib import Path
import modal
PROFILE='jlwdavis89'
MAX_LIFETIME=600
ALLOWED_DOMAINS=['pypi.org','files.pythonhosted.org','download.pytorch.org','download-r2.pytorch.org','docs.gsplat.studio','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com']
INSTALL='''set -eu
python -c 'import sys; assert sys.version_info[:2]==(3,10)'
python -m pip install --disable-pip-version-check --retries 0 --timeout 30 --only-binary=:all: --index-url https://pypi.org/simple numpy==1.26.4 pillow==10.4.0 ninja==1.11.1.1 jaxtyping==0.2.34 rich==13.9.4
python -m pip install --disable-pip-version-check --retries 0 --timeout 30 --only-binary=:all: --index-url https://download.pytorch.org/whl/cu124 torch==2.4.0
python -m pip install --disable-pip-version-check --retries 0 --timeout 30 --only-binary=:all: --no-deps --index-url https://docs.gsplat.studio/whl gsplat==1.5.3+pt24cu124
python -c 'import torch,gsplat; import gsplat.csrc; assert torch.cuda.is_available(); assert torch.version.cuda=="12.4"; print(torch.__version__,gsplat.__version__,torch.cuda.get_device_name())'
'''
def sha(x):return hashlib.sha256(x).hexdigest()
def verify_cap(p):
    x=json.loads(p.read_text(encoding='utf-8-sig'))
    assert x.get('verified_workspace')==PROFILE
    assert x.get('provider_all_in_usage_cap_confirmed') is True and x.get('net_spend_limit_confirmed') is True
    assert Decimal(str(x['usage_cap_usd']))<=Decimal('5') and Decimal(str(x['net_spend_limit_usd']))==0
    assert Decimal(str(x['usable_credit_usd']))>=Decimal('5')
    stamp=datetime.fromisoformat(x['verified_utc'].replace('Z','+00:00'))
    assert 0<=(datetime.now(timezone.utc)-stamp).total_seconds()<900
    return x

def billing():
    result=subprocess.run(['modal','billing','summary','--profile',PROFILE,'--json'],capture_output=True,text=True,timeout=60,check=True)
    raw=json.loads(result.stdout);return {k:raw[k] for k in ['metered_cost','billed_cost','adjustments','metered_cost_breakdown']}
def inputs(root,worker):
    manifest=(root/'manifest.json').read_bytes(); transforms=(root/'transforms.json').read_bytes();assert sha(manifest)=='15bfb6725a0e4640fb80faf8b02a1233ff3e3778a08ae16cfef7eeb1333f6530'; assert sha(transforms)=='670c2fee3fd252c5625ff95e98122ac8dfcd1ea352a70cad0eec88abc14687ee'
    m=json.loads(manifest); assert len(m['frames'])==24
    names={'manifest.json':manifest,'transforms.json':transforms}
    for r in m['frames']:
        name=r['file']; assert name in {f'images/c{i:02d}-view{j}.png' for i in range(12) for j in (0,1)}; data=(root/name).read_bytes();assert sha(data)==r['sha256'] and len(data)==r['bytes'];names[name]=data
    assert len(names)==26 and sum(map(len,names.values()))==430912
    worker_data=worker.read_bytes();assert sha(worker_data)=='4c203ef17d8d9cb45f41691c95424d31553f38e9845c64006be33fd0817dd432'
    z=io.BytesIO()
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as f:
        for name,data in sorted(names.items()):f.writestr('dataset/'+name,data)
        f.writestr('worker.py',worker_data)
    assert z.tell()<600_000
    return z.getvalue()

def run(root,worker,cap,out):
    verify_cap(cap); data=inputs(root,worker)
    os.environ['MODAL_PROFILE']=PROFILE
    before=billing(); assert Decimal(before['metered_cost'])==0 and Decimal(before['billed_cost'])==0
    # Only a new evidence dir, and a single local attempt lock in this dedicated folder.
    lock=Path(__file__).resolve().parent/'ONE_ATTEMPT.lock'
    with lock.open('x',encoding='utf8') as f:f.write(datetime.now(timezone.utc).isoformat())
    out.mkdir(exist_ok=False)
    def save(name,obj): (out/name).write_text(json.dumps(obj,indent=2)+'\n',encoding='utf8')
    save('billing-before.json',before)
    app=modal.App('generic-gsplat-one-shot',include_source=False)
    image=modal.Image.from_registry('python:3.10-bookworm') # official Python base, no custom build recipe
    policy=modal.OutboundPolicy(routes=[modal.OutboundRoute.tls(domains=ALLOWED_DOMAINS),modal.OutboundRoute.any().block()])
    started=time.monotonic(); sb=None; timer=None; stop_ok=False
    try:
        with app.run(detach=False):
            sb=modal.Sandbox.create('sleep','600',app=app,image=image,name='generic-gsplat-one-shot',gpu='T4',cpu=(1,2),memory=(4096,8192),timeout=MAX_LIFETIME,idle_timeout=120,outbound_policy=policy,secrets=[],volumes={},include_oidc_identity_token=False)
            print('single worker allocated; id saved locally',flush=True)
            save('worker-id.json',{'sandbox_id':sb.object_id,'created_utc':datetime.now(timezone.utc).isoformat()})
            def watchdog():
                try:sb.terminate(wait=False)
                except Exception:pass
            timer=threading.Timer(550,watchdog);timer.daemon=True;timer.start()
            try:
                sb.wait_until_ready(timeout=60)
                def command(args,timeout,logname):
                    proc=sb.exec(*args,timeout=timeout)
                    # Install logs are public package status; never record environment or credentials.
                    stdout=proc.stdout.read();stderr=proc.stderr.read();rc=proc.wait()
                    (out/logname).write_text((stdout+'\n'+stderr)[-100_000:],encoding='utf8')
                    if rc!=0:raise RuntimeError(f'{logname}: exit {rc}')
                command(['bash','-lc',INSTALL],330,'install.log')
                # Deny all external network BEFORE uploading any data.
                sb.set_outbound_policy(modal.OutboundPolicy(routes=[modal.OutboundRoute.any().block()]))
                sb.filesystem.make_directory('/tmp/generic-smoke')
                sb.filesystem.write_bytes(data,'/tmp/generic-smoke/input.zip')
                command(['bash','-lc','cd /tmp/generic-smoke && python -m zipfile -e input.zip . && python worker.py dataset result'],200,'training.log')
                names=['metrics.json','learned-gaussians.npz']+[f'c{i:02d}-view{j}-{kind}.png' for i in (5,11) for j in (0,1) for kind in ('truth','pred')]
                total=0
                for name in names:
                    remote='/tmp/generic-smoke/result/'+name; size=sb.filesystem.stat(remote).size;total+=size
                    assert total<5_000_000 and 0<size<5_000_000
                    blob=sb.filesystem.read_bytes(remote);assert len(blob)==size;(out/name).write_bytes(blob)
            finally:
                if timer:timer.cancel()
                if sb is not None:
                    sb.terminate(wait=True);stop_ok=sb.poll() is not None
                    save('stop-confirmation.json',{'stopped':stop_ok,'elapsed_local_seconds':time.monotonic()-started,'utc':datetime.now(timezone.utc).isoformat()})
    finally:
        save('billing-after.json',billing())
    assert stop_ok
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('dataset',type=Path);a.add_argument('worker',type=Path);a.add_argument('verified_cap',type=Path);a.add_argument('output',type=Path);args=a.parse_args();run(args.dataset,args.worker,args.verified_cap,args.output)
