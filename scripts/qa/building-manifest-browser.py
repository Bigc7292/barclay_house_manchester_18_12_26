"""Isolated actual browser QA for route-selective Exterior manifest chunks.
Run: python scripts/qa/building-manifest-browser.py BEFORE_DIST AFTER_DIST OUT --chrome PATH [--pairs 2] [--fallback]
Local static compiled source, external DNS blocked; warm cache intact. No Google APIs.
"""
import argparse, hashlib, http.server, json, mimetypes, pathlib, threading
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
ap=argparse.ArgumentParser()
ap.add_argument('before',type=pathlib.Path);ap.add_argument('after',type=pathlib.Path);ap.add_argument('out',type=pathlib.Path)
ap.add_argument('--chrome',required=True);ap.add_argument('--pairs',type=int,choices=[1,2],default=1)
ap.add_argument('--fallback',action='store_true')
a=ap.parse_args();assert not a.out.exists();a.out.mkdir(parents=True)
def static_server(root):
 root=root.resolve();assert(root/'index.html').is_file()
 class Handler(http.server.BaseHTTPRequestHandler):
  protocol_version='HTTP/1.1'
  def log_message(self,*args):pass
  def do_GET(self):
   rel=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html';f=(root/rel).resolve()
   if root not in f.parents or not f.is_file():self.send_response(404);self.send_header('Content-Length','0');self.end_headers();return
   s=f.stat();tag='"'+hashlib.sha256(f'{rel}:{s.st_size}:{s.st_mtime_ns}'.encode()).hexdigest()+'"';status=304 if self.headers.get('If-None-Match')==tag else 200
   mime={'.glb':'model/gltf-binary','.bin':'application/octet-stream','.js':'application/javascript','.css':'text/css'}
   self.send_response(status);self.send_header('Cache-Control','public, max-age=0, must-revalidate');self.send_header('ETag',tag)
   self.send_header('Content-Type',mime.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream'));self.send_header('Content-Length',str(s.st_size if status==200 else 0));self.end_headers()
   if status==200:
    try:
     with f.open('rb') as data:
      while c:=data.read(262144):self.wfile.write(c)
    except (BrokenPipeError,ConnectionResetError):pass
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 return srv
servers={'before':static_server(a.before),'after':static_server(a.after)}
report={'viewport':[1280,720],'phases':[],'comparisons':[],'outcome':'HOLD'}
def save():(a.out/'report.json').write_text(json.dumps(report,indent=2))
def compare(pair,temp,mode):
 labels=[f'p{pair}-{side}-{mode}-{temp}' for side in ['before','after']]
 for view in ['front','orbit']:
  files=[a.out/(label+'-'+view+'.png') for label in labels]
  bbox=ImageChops.difference(*[Image.open(p).convert('RGB') for p in files]).getbbox()
  report['comparisons'].append({'pair':pair,'mode':mode,'temp':temp,'view':view,'bbox':bbox})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--enable-gpu','--disable-extensions','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
  for pair in range(1,a.pairs+1):
   for side in (['before','after'] if pair==1 else ['after','before']):
    for mode in (['default','prior'] if a.fallback and pair==1 else ['default']):
     c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);p=c.new_page();current=None
     p.on('pageerror',lambda e:current['errors'].append(str(e)[:200]) if current else None)
     p.on('console',lambda m:current['shaderErrors'].append(m.text[:200]) if current and m.type=='error' and 'shader' in m.text.lower() else None)
     try:
      for temp in (['cold','warm'] if mode=='default' else ['cold']):
       if temp=='warm':p.goto('about:blank',wait_until='domcontentloaded')
       current={'pair':pair,'side':side,'mode':mode,'temp':temp,'errors':[],'shaderErrors':[]};report['phases'].append(current)
       label=f'p{pair}-{side}-{mode}-{temp}'
       url=f'http://127.0.0.1:{servers[side].server_port}/?space=building&preset=front&tod=noon&model=project&exteriorPerf=1'
       if mode=='prior':url+='&westCornerReview=0'
       p.goto(url,wait_until='domcontentloaded',timeout=60000)
       p.wait_for_selector('[data-scene-ready="true"]',timeout=90000)
       p.wait_for_function('performance.getEntriesByName("bh-exterior:building:first-model-post-two-raf").length > 0',timeout=90000)
       current['dataset']=p.locator('.exterior-viewport canvas').evaluate('(c)=>({...c.dataset})')
       d=current['dataset'];assert d.get('externalReview')=='ready' and d.get('reviewSpeed')=='ready'
       if mode=='default':assert d.get('westCornerReview')=='ready' and d.get('westUpperGfReview')=='ready' and d.get('sideRearPaletteTriangles')=='473'
       else:assert d.get('sideRearPaletteTriangles') is None and d.get('westCornerReview') is None
       current['marks']=p.evaluate('performance.getEntriesByType("mark").filter(m=>m.name.startsWith("bh-exterior:building:")).map(m=>({name:m.name,t:m.startTime,detail:m.detail}))')
       current['resources']=p.evaluate('performance.getEntriesByType("resource").filter(e=>new URL(e.name).origin===location.origin).map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,end:e.responseEnd}))')
       js=[r for r in current['resources'] if r['path'].endswith('.js')]
       current['jsBodyBytes']=sum(r['encoded'] for r in js);current['jsTransferBytes']=sum(r['transfer'] for r in js)
       current['jsPaths']=[r['path'] for r in js]
       if side=='after':
        if mode=='default':assert not any('externalGeometryV3Manifest-' in s for s in current['jsPaths']) and any('westCornerReviewManifest-' in s for s in current['jsPaths'])
        else:assert any('externalGeometryV3Manifest-' in s for s in current['jsPaths']) and not any('westCornerReviewManifest-' in s for s in current['jsPaths'])
       current['firstFrameMs']=next(m['t'] for m in current['marks'] if m['name'].endswith('first-model-post-two-raf'))
       p.screenshot(path=str(a.out/(label+'-front.png')),timeout=20000)
       p.mouse.move(640,367);p.mouse.down();p.mouse.move(795,367,steps=10);p.mouse.up();p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
       p.screenshot(path=str(a.out/(label+'-orbit.png')),timeout=20000)
       assert not current['errors'] and not current['shaderErrors'];save()
       print(label,current['firstFrameMs'],current['jsBodyBytes'],current['jsTransferBytes'],flush=True)
     finally:c.close()
   for temp in ['cold','warm']:compare(pair,temp,'default')
   if a.fallback and pair==1:compare(pair,'cold','prior')
  b.close()
 report['outcome']='CAPTURED_PENDING_REVIEW'
except Exception as e:report['failure']=str(e);raise
finally:
 for s in servers.values():s.shutdown();s.server_close()
 save()

