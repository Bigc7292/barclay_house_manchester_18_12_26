"""Optional isolated, actual Chrome/Playwright QA for the exact compiled Building cache review.

Usage: python scripts/qa/building-verified-cache-browser.py DIST OUT --chrome PATH [--pairs 2]
Uses Vercel-observed max-age=0,must-revalidate and ETag conditional behavior,
not Vercel/CDN or physical-network timings. Zero Google/external requests.
Requires installed Python Playwright and Pillow; no installation performed.
"""
import argparse, hashlib, http.server, json, mimetypes, os, pathlib, threading, time
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

ap=argparse.ArgumentParser()
ap.add_argument('dist',type=pathlib.Path);ap.add_argument('out',type=pathlib.Path)
ap.add_argument('--chrome',required=True);ap.add_argument('--pairs',type=int,choices=[1,2],default=1)
ap.add_argument('--latency-ms',type=int,default=0)
arg=ap.parse_args();root=arg.dist.resolve();out=arg.out.resolve()
assert (root/'index.html').is_file()
assert not out.exists(), 'Use a fresh evidence output directory'
out.mkdir(parents=True)
lock=threading.Lock();reqs=[]
def model_path(path): return path.endswith(('.glb','.ao.bin','.ao.json'))
class Server(http.server.BaseHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def log_message(self,*args): pass
 def do_GET(self):
  path=unquote(urlsplit(self.path).path)
  rel='index.html' if path=='/' else path.lstrip('/')
  dest=(root/rel).resolve()
  if root not in dest.parents or not dest.is_file():
   self.send_response(404);self.send_header('Content-Length','0');self.end_headers();return
  stat=dest.stat();length=stat.st_size
  tag='"'+hashlib.sha256(f'{rel}:{length}:{stat.st_mtime_ns}'.encode()).hexdigest()+'"'
  status=304 if self.headers.get('If-None-Match')==tag else 200
  if arg.latency_ms:time.sleep(arg.latency_ms/1000)
  mapping={'.glb':'model/gltf-binary','.js':'application/javascript','.css':'text/css','.bin':'application/octet-stream','.json':'application/json'}
  self.send_response(status);self.send_header('Content-Type',mapping.get(dest.suffix,mimetypes.guess_type(dest.name)[0] or 'application/octet-stream'))
  self.send_header('Cache-Control','public, max-age=0, must-revalidate')
  self.send_header('ETag',tag);self.send_header('Content-Length',str(length if status==200 else 0));self.end_headers()
  if model_path(path):
   with lock:reqs.append({'path':path,'status':status,'bodyBytes':length if status==200 else 0,'conditional':self.headers.get('If-None-Match') is not None})
  if status==200:
   try:
    with dest.open('rb') as f:
     while chunk:=f.read(262144):self.wfile.write(chunk)
   except (BrokenPipeError,ConnectionResetError):pass
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server);threading.Thread(target=httpd.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(httpd.server_port)
base=origin+'/?space=building&preset=front&tod=noon&model=project&exteriorPerf=1'
report={'source':str(root),'viewport':[1280,720],'latencyMs':arg.latency_ms,'cacheControl':'public, max-age=0, must-revalidate','phases':[],'comparisons':[],'outcome':'HOLD'}
def save():(out/'report.json').write_text(json.dumps(report,indent=2))
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=arg.chrome,headless=True,args=['--enable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
  for pair in range(arg.pairs):
   for flag in ([0,1] if pair==0 else [1,0]):
    context=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=context.new_page()
    # Playwright route interception disables HTTP cache: do NOT use it in a cache benchmark.
    current=None
    page.on('pageerror',lambda e:current['errors'].append(str(e)[:300]) if current else None)
    page.on('console',lambda m:current['shaderErrors'].append(m.text[:300]) if current and m.type=='error' and 'shader' in m.text.lower() else None)
    try:
     for temp in ['cold','warm']:
      if temp=='warm':page.goto('about:blank',wait_until='domcontentloaded')
      with lock:start_req=len(reqs)
      current={'pair':pair+1,'flag':flag,'temp':temp,'errors':[],'shaderErrors':[]};report['phases'].append(current)
      label=f'pair{pair+1}-flag{flag}-{temp}'
      page.goto(base+'&buildingVerifiedCache='+str(flag),wait_until='domcontentloaded',timeout=60000)
      page.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
      page.wait_for_function('performance.getEntriesByName("bh-exterior:building:first-model-post-two-raf").length > 0',timeout=90000)
      current['dataset']=page.locator('.exterior-viewport canvas').evaluate('(c)=>({...c.dataset})')
      assert current['dataset'].get('westCornerReview')=='ready' and current['dataset'].get('westUpperGfReview')=='ready'
      assert current['dataset'].get('sideRearPaletteTriangles')=='473'
      assert (current['dataset'].get('buildingVerifiedCache')=='review')==bool(flag)
      current['marks']=page.evaluate('performance.getEntriesByType("mark").filter(m=>m.name.startsWith("bh-exterior:building:")).map(m=>({name:m.name,t:m.startTime,detail:m.detail}))')
      current['resources']=page.evaluate('performance.getEntriesByType("resource").filter(e=>/\\.(glb|ao\\.bin|ao\\.json)$/.test(new URL(e.name).pathname)).map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,duration:e.duration,end:e.responseEnd}))')
      with lock:current['serverRequests']=reqs[start_req:]
      current['firstFrameMs']=next(m['t'] for m in current['marks'] if m['name'].endswith('first-model-post-two-raf'))
      current['bodyBytes']=sum(r['bodyBytes'] for r in current['serverRequests'])
      current['networkRequests']=len(current['serverRequests'])
      current['actualTransferBytes']=sum(r['transfer'] for r in current['resources'])
      page.screenshot(path=str(out/(label+'.png')),timeout=20000)
      assert not current['errors'] and not current['shaderErrors'];save()
      print(label,current['firstFrameMs'],current['networkRequests'],current['bodyBytes'],flush=True)
    finally:context.close()
   for temp in ['cold','warm']:
    a=Image.open(out/f'pair{pair+1}-flag0-{temp}.png').convert('RGB')
    z=Image.open(out/f'pair{pair+1}-flag1-{temp}.png').convert('RGB')
    report['comparisons'].append({'pair':pair+1,'temp':temp,'bbox':ImageChops.difference(a,z).getbbox()})
  browser.close()
 report['outcome']='CAPTURED_PENDING_EVIDENCE_REVIEW'
except Exception as e:report['failure']=str(e);raise
finally:httpd.shutdown();httpd.server_close();save()

