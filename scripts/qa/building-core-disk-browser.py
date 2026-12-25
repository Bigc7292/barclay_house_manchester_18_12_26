"""Private disposable browser proof for Building raw core disk review.
python scripts/qa/building-core-disk-browser.py DIST OUT --chrome PATH [--pairs 2]
No actual user browser cache touched, no Google calls. Starts a local server.
"""
import argparse,hashlib,http.server,json,mimetypes,pathlib,threading,time
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
ap=argparse.ArgumentParser();ap.add_argument('dist',type=pathlib.Path);ap.add_argument('out',type=pathlib.Path);ap.add_argument('--chrome',required=True);ap.add_argument('--pairs',type=int,choices=[1,2],default=1)
a=ap.parse_args();root=a.dist.resolve();assert(root/'index.html').is_file();assert not a.out.exists();a.out.mkdir(parents=True)
requests=[];mutex=threading.Lock()
class Handler(http.server.BaseHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def log_message(self,*args):pass
 def do_GET(self):
  path=unquote(urlsplit(self.path).path);f=(root/(path.lstrip('/') or 'index.html')).resolve()
  if root not in f.parents or not f.is_file():self.send_response(404);self.send_header('Content-Length','0');self.end_headers();return
  s=f.stat();etag='"'+hashlib.sha256(f'{path}:{s.st_size}:{s.st_mtime_ns}'.encode()).hexdigest()+'"';status=304 if self.headers.get('If-None-Match')==etag else 200
  self.send_response(status);self.send_header('ETag',etag);self.send_header('Cache-Control','public, max-age=0, must-revalidate');self.send_header('Content-Length',str(s.st_size if status==200 else 0))
  self.send_header('Content-Type',{'.glb':'model/gltf-binary','.js':'application/javascript','.bin':'application/octet-stream','.css':'text/css'}.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream'));self.end_headers()
  if path.endswith(('.glb','.ao.bin','.ao.json')):
   with mutex:requests.append({'path':path,'status':status,'bodyBytes':s.st_size if status==200 else 0})
  if status==200:
   try:
    with f.open('rb') as q:
     while b:=q.read(262144):self.wfile.write(b)
   except (BrokenPipeError,ConnectionResetError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}';base=origin+'/?space=building&preset=front&tod=noon&model=project&exteriorPerf=1'
report={'viewport':[1280,720],'phases':[],'comparisons':[],'outcome':'HOLD'}
expected='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'
def save():(a.out/'report.json').write_text(json.dumps(report,indent=2))
storage_probe="""async()=>{const estimate=await navigator.storage.estimate();const name='barclay-building-core-disk-review-v1', key=location.origin+'/stage/plain.glb?bh-core-disk-entry=1';if(!await caches.has(name))return {estimate,entries:0};const c=await caches.open(name),keys=await c.keys(),r=await c.match(key);if(!r)return {estimate,entries:keys.length};const bytes=await r.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');return {estimate,entries:keys.length,ownKey:keys.every(k=>k.url===key),bytes:bytes.byteLength,hash,metadata:{sha:r.headers.get('x-bh-core-sha256'),size:r.headers.get('x-bh-core-bytes'),born:r.headers.get('x-bh-core-written-ms')}}}"""
def assert_entry(v):
 assert v['entries']==1 and v['ownKey'] and v['bytes']==17149972 and v['hash']==expected
 assert v['metadata']['sha']==expected and v['metadata']['size']=='17149972'
 assert v['estimate']['quota']-v['estimate']['usage']>=128*1024*1024
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--enable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
  for pair in range(1,a.pairs+1):
   for flag in ([0,1] if pair==1 else [1,0]):
    c=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);p=c.new_page();current=None
    p.on('pageerror',lambda e:current['errors'].append(str(e)[:250]) if current else None)
    p.on('console',lambda m:current['shaderErrors'].append(m.text[:250]) if current and m.type=='error' and 'shader' in m.text.lower() else None)
    try:
     for temp in (['cold','warm','expiry'] if flag and pair==1 else ['cold','warm']):
      if temp=='expiry':
       # Test only: replace the one app-owned synthetic entry in this isolated
       # context with a tiny expired fixture; no other cache or user data.
       p.evaluate("""async()=>{const name='barclay-building-core-disk-review-v1',key=location.origin+'/stage/plain.glb?bh-core-disk-entry=1';const c=await caches.open(name);await c.put(key,new Response(new Uint8Array([0]),{headers:{'x-bh-core-sha256':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','x-bh-core-bytes':'17149972','x-bh-core-written-ms':'0'}}))}""")
      if temp!='cold':p.goto('about:blank',wait_until='domcontentloaded')
      with mutex:start=len(requests)
      current={'pair':pair,'flag':flag,'temp':temp,'errors':[],'shaderErrors':[]};report['phases'].append(current)
      label=f'p{pair}-flag{flag}-{temp}'
      p.goto(base+'&buildingCoreDiskReview='+str(flag),wait_until='domcontentloaded',timeout=60000)
      p.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
      p.wait_for_function('performance.getEntriesByName("bh-exterior:building:first-model-post-two-raf").length>0',timeout=90000)
      canvas=p.locator('.exterior-viewport canvas')
      d=canvas.evaluate('(c)=>({...c.dataset})');current['datasetAtDraw']=d
      assert d.get('sideRearPaletteTriangles')=='473' and d.get('westCornerReview')=='ready'
      if flag:
       assert d.get('buildingCoreDiskReview')=='active',d
       if temp=='warm':assert d.get('buildingCoreDiskState')=='hit',d
       else:p.wait_for_function('document.querySelector(".exterior-viewport canvas")?.dataset.buildingCoreDiskState==="stored"',timeout=12000)
      else:assert d.get('buildingCoreDiskReview') is None
      current['marks']=p.evaluate('performance.getEntriesByType("mark").filter(m=>m.name.startsWith("bh-exterior:building:")).map(m=>({name:m.name,t:m.startTime,detail:m.detail}))')
      current['firstFrameMs']=next(m['t'] for m in current['marks'] if m['name'].endswith('first-model-post-two-raf'))
      with mutex:current['serverRequests']=requests[start:]
      current['bodyBytes']=sum(r['bodyBytes'] for r in current['serverRequests']);current['coreNetworkRequests']=sum(r['path']=='/stage/plain.glb' for r in current['serverRequests'])
      current['storage']=p.evaluate(storage_probe)
      if flag:assert_entry(current['storage'])
      else:assert current['storage']['entries']==0
      if flag and temp=='warm':assert current['coreNetworkRequests']==0
      p.screenshot(path=str(a.out/(label+'.png')),timeout=20000);assert not current['errors'] and not current['shaderErrors'];save()
      print(label,current['firstFrameMs'],current['coreNetworkRequests'],current['bodyBytes'],current['storage']['entries'],flush=True)
    finally:c.close()
   for temp in ['cold','warm']:
    v=[Image.open(a.out/f'p{pair}-flag{flag}-{temp}.png').convert('RGB') for flag in [0,1]]
    report['comparisons'].append({'pair':pair,'temp':temp,'bbox':ImageChops.difference(*v).getbbox()})
  browser.close()
 report['outcome']='CAPTURED_PENDING_REVIEW'
except Exception as e:report['failure']=str(e);raise
finally:server.shutdown();server.server_close();save()

