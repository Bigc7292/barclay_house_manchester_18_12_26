"""Guarded-default release sanity on disposable local Chrome only.
Run: python scripts/qa/building-core-disk-default-browser.py DIST OUT --chrome PATH
Actual device gate (no overrides), one verified cache entry only with ordinary
Building URL; explicit =0 separate fresh context no entry; fixed actual Front.
"""
import argparse,hashlib,http.server,json,mimetypes,pathlib,threading
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
ap=argparse.ArgumentParser();ap.add_argument('dist',type=pathlib.Path);ap.add_argument('out',type=pathlib.Path);ap.add_argument('--chrome',required=True)
a=ap.parse_args();root=a.dist.resolve();assert(root/'index.html').is_file();assert not a.out.exists();a.out.mkdir(parents=True)
class Handler(http.server.BaseHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def log_message(self,*args):pass
 def do_GET(self):
  path=unquote(urlsplit(self.path).path);f=(root/(path.lstrip('/') or 'index.html')).resolve()
  if root not in f.parents or not f.is_file():self.send_response(404);self.send_header('Content-Length','0');self.end_headers();return
  s=f.stat();tag='"'+hashlib.sha256(f'{path}:{s.st_size}:{s.st_mtime_ns}'.encode()).hexdigest()+'"';status=304 if self.headers.get('If-None-Match')==tag else 200
  self.send_response(status);self.send_header('ETag',tag);self.send_header('Cache-Control','public, max-age=0, must-revalidate');self.send_header('Content-Length',str(s.st_size if status==200 else 0))
  self.send_header('Content-Type',{'.glb':'model/gltf-binary','.js':'application/javascript','.bin':'application/octet-stream','.css':'text/css'}.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream'));self.end_headers()
  if status==200:
   try:
    with f.open('rb') as q:
     while b:=q.read(262144):self.wfile.write(b)
   except (BrokenPipeError,ConnectionResetError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}';base=origin+'/?space=building&preset=front&tod=noon&model=project&exteriorPerf=1'
report={'viewport':[1280,720],'phases':[],'outcome':'HOLD'}
expected='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'
def save():(a.out/'report.json').write_text(json.dumps(report,indent=2))
storage_probe="""async()=>{const estimate=await navigator.storage.estimate();const name='barclay-building-core-disk-review-v1', key=location.origin+'/stage/plain.glb?bh-core-disk-entry=1';if(!await caches.has(name))return {estimate,entries:0};const c=await caches.open(name),keys=await c.keys(),r=await c.match(key);if(!r)return {estimate,entries:keys.length};const bytes=await r.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');return {estimate,entries:keys.length,ownKey:keys.every(k=>k.url===key),bytes:bytes.byteLength,hash,metadata:{sha:r.headers.get('x-bh-core-sha256'),size:r.headers.get('x-bh-core-bytes'),born:r.headers.get('x-bh-core-written-ms')}}}"""
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--enable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
  for label,query in [('default',''),('rollback','&buildingCoreDiskReview=0')]:
   c=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);p=c.new_page()
   current={'label':label,'errors':[],'shaderErrors':[]};report['phases'].append(current)
   p.on('pageerror',lambda e:current['errors'].append(str(e)[:250]))
   p.on('console',lambda m:current['shaderErrors'].append(m.text[:250]) if m.type=='error' and 'shader' in m.text.lower() else None)
   try:
    p.goto(base+query,wait_until='domcontentloaded',timeout=60000)
    p.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
    p.wait_for_function('performance.getEntriesByName("bh-exterior:building:first-model-post-two-raf").length>0',timeout=90000)
    current['device']=p.evaluate('({secure:isSecureContext,visible:!document.hidden,width:innerWidth,coarse:matchMedia("(pointer: coarse)").matches,mobile:/Android|iPhone|iPad|iPod|Mobi|Samsung|Windows Phone/i.test(navigator.userAgent),memoryGiB:navigator.deviceMemory,saveData:!!navigator.connection?.saveData,storageSupported:!!(navigator.storage?.estimate&&window.caches),idleSupported:!!(window.requestIdleCallback&&window.cancelIdleCallback)})')
    current['dataset']=p.locator('.exterior-viewport canvas').evaluate('(c)=>({...c.dataset})');save()
    d=current['dataset'];assert d.get('westCornerReview')=='ready' and d.get('westUpperGfReview')=='ready' and d.get('sideRearPaletteTriangles')=='473'
    if label=='default':
     assert d.get('buildingCoreDiskReview')=='active',(current['device'],d)
     p.wait_for_function('document.querySelector(".exterior-viewport canvas")?.dataset.buildingCoreDiskState==="stored"',timeout=12000)
    else:assert d.get('buildingCoreDiskReview') is None
    current['storage']=p.evaluate(storage_probe)
    if label=='default':
     v=current['storage'];assert v['entries']==1 and v['ownKey'] and v['bytes']==17149972 and v['hash']==expected and v['metadata']['sha']==expected
    else:assert current['storage']['entries']==0
    current['firstFrameMs']=p.evaluate('performance.getEntriesByName("bh-exterior:building:first-model-post-two-raf").at(-1).startTime')
    p.screenshot(path=str(a.out/(label+'.png')),timeout=20000)
    assert not current['errors'] and not current['shaderErrors'];save();print(label,current['device'],current['storage']['entries'],flush=True)
   finally:c.close()
  browser.close()
 report['bbox']=ImageChops.difference(Image.open(a.out/'default.png').convert('RGB'),Image.open(a.out/'rollback.png').convert('RGB')).getbbox()
 report['outcome']='CAPTURED'
except Exception as e:report['failure']=str(e);raise
finally:server.shutdown();server.server_close();save()

