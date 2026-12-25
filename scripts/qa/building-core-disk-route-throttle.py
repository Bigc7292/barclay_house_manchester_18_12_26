"""Reversed-order actual warm Building route-return with simulated connection.
Use disposable local browser only; Maps no-key placeholder proves Building
unmount/remount, not native Map performance. No external DNS or Google API.
Run: python scripts/qa/building-core-disk-route-throttle.py DIST OUT --chrome PATH
"""
import argparse,hashlib,http.server,json,mimetypes,pathlib,threading
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
ap=argparse.ArgumentParser();ap.add_argument('dist',type=pathlib.Path);ap.add_argument('out',type=pathlib.Path);ap.add_argument('--chrome',required=True)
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
network={'offline':False,'latency':50,'downloadThroughput':2500000,'uploadThroughput':1250000,'connectionType':'wifi'}
report={'viewport':[1280,720],'order':[1,0],'networkSimulation':network,'phases':[],'comparisons':[],'outcome':'HOLD'}
expected='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'
def save():(a.out/'report.json').write_text(json.dumps(report,indent=2))
storage_probe="""async()=>{const estimate=await navigator.storage.estimate();const name='barclay-building-core-disk-review-v1', key=location.origin+'/stage/plain.glb?bh-core-disk-entry=1';if(!await caches.has(name))return {estimate,entries:0};const c=await caches.open(name),keys=await c.keys(),r=await c.match(key);if(!r)return {estimate,entries:keys.length};const bytes=await r.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');return {estimate,entries:keys.length,ownKey:keys.every(k=>k.url===key),bytes:bytes.byteLength,hash,metadata:{sha:r.headers.get('x-bh-core-sha256'),size:r.headers.get('x-bh-core-bytes'),born:r.headers.get('x-bh-core-written-ms')}}}"""
def assert_entry(v):
 assert v['entries']==1 and v['ownKey'] and v['bytes']==17149972 and v['hash']==expected
 assert v['metadata']['sha']==expected and v['metadata']['size']=='17149972'
 assert v['estimate']['quota']-v['estimate']['usage']>=128*1024*1024
marker='bh-exterior:building:first-model-post-two-raf'
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--enable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
  for flag in [1,0]:
   c=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);p=c.new_page();current=None
   p.on('pageerror',lambda e:current['errors'].append(str(e)[:250]) if current else None)
   p.on('console',lambda m:current['shaderErrors'].append(m.text[:250]) if current and m.type=='error' and 'shader' in m.text.lower() else None)
   try:
    current={'flag':flag,'temp':'prime-unthrottled','errors':[],'shaderErrors':[]};report['phases'].append(current)
    p.goto(base+'&buildingCoreDiskReview='+str(flag),wait_until='domcontentloaded',timeout=60000)
    p.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
    p.wait_for_function(f'performance.getEntriesByName("{marker}").length>0',timeout=90000)
    canvas=p.locator('.exterior-viewport canvas');d=canvas.evaluate('(c)=>({...c.dataset})');current['dataset']=d
    assert d.get('sideRearPaletteTriangles')=='473' and d.get('westCornerReview')=='ready'
    if flag:
     assert d.get('buildingCoreDiskReview')=='active',d
     p.wait_for_function('document.querySelector(".exterior-viewport canvas")?.dataset.buildingCoreDiskState==="stored"',timeout=12000)
    else:assert d.get('buildingCoreDiskReview') is None
    current['storage']=p.evaluate(storage_probe)
    if flag:assert_entry(current['storage'])
    else:assert current['storage']['entries']==0
    current['firstFrameMs']=p.evaluate(f'performance.getEntriesByName("{marker}").at(-1).startTime')
    p.screenshot(path=str(a.out/f'flag{flag}-prime.png'),timeout=20000)
    assert not current['errors'] and not current['shaderErrors'];save();print('prime',flag,current['firstFrameMs'],flush=True)
    # Real UI navigation, deliberately local missing key so the SDK is never mounted.
    p.get_by_role('button',name='Maps 3D',exact=True).click(timeout=10000)
    p.get_by_text('Google Maps key missing',exact=True).wait_for(timeout=20000)
    p.locator('.exterior-viewport canvas').wait_for(state='detached',timeout=10000)
    assert 'space=map3d' in p.url and f'buildingCoreDiskReview={flag}' in p.url,p.url
    cdp=c.new_cdp_session(p);cdp.send('Network.enable');cdp.send('Network.emulateNetworkConditions',network)
    old_count=p.evaluate(f'performance.getEntriesByName("{marker}").length')
    with mutex:request_start=len(requests)
    current={'flag':flag,'temp':'warm-throttled-route-return','errors':[],'shaderErrors':[]};report['phases'].append(current)
    start=p.evaluate('performance.now()')
    p.get_by_role('button',name='Building',exact=True).click(timeout=15000)
    p.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
    p.wait_for_function(f'performance.getEntriesByName("{marker}").length>{old_count}',timeout=90000)
    current['route']=p.url;current['dataset']=p.locator('.exterior-viewport canvas').evaluate('(c)=>({...c.dataset})')
    assert current['dataset'].get('sideRearPaletteTriangles')=='473' and 'space=building' in p.url,p.url
    if flag:assert current['dataset'].get('buildingCoreDiskState')=='hit',current['dataset']
    else:assert current['dataset'].get('buildingCoreDiskReview') is None
    current['firstFrameMs']=p.evaluate(f'performance.getEntriesByName("{marker}").at(-1).startTime')-start
    current['marks']=p.evaluate('(start)=>performance.getEntriesByType("mark").filter(m=>m.name.startsWith("bh-exterior:building:")&&m.startTime>=start).map(m=>({name:m.name,t:m.startTime-start,detail:m.detail}))',start)
    current['resources']=p.evaluate('(start)=>performance.getEntriesByType("resource").filter(e=>e.startTime>=start && /\\.(glb|ao\\.bin|ao\\.json)$/.test(new URL(e.name).pathname)).map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,duration:e.duration,end:e.responseEnd-start}))',start)
    with mutex:current['serverRequests']=requests[request_start:]
    current['bodyBytes']=sum(r['bodyBytes'] for r in current['serverRequests']);current['coreNetworkRequests']=sum(r['path']=='/stage/plain.glb' for r in current['serverRequests'])
    current['storage']=p.evaluate(storage_probe)
    if flag:assert_entry(current['storage']);assert current['coreNetworkRequests']==0
    else:assert current['storage']['entries']==0
    p.screenshot(path=str(a.out/f'flag{flag}-warm-route.png'),timeout=20000)
    assert not current['errors'] and not current['shaderErrors'];save()
    print('warm route',flag,current['firstFrameMs'],current['coreNetworkRequests'],current['bodyBytes'],flush=True)
   finally:c.close()
  browser.close()
 for kind in ['prime','warm-route']:
  imgs=[Image.open(a.out/f'flag{flag}-{kind}.png').convert('RGB') for flag in [0,1]]
  report['comparisons'].append({'phase':kind,'bbox':ImageChops.difference(*imgs).getbbox()})
 report['outcome']='CAPTURED_PENDING_REVIEW'
except Exception as e:report['failure']=str(e);raise
finally:server.shutdown();server.server_close();save()

