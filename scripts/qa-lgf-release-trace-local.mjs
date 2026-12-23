// Loopback LowerGF development-only A/B. Run exclusively on the selected hardware,
// with no simultaneous browser capture/build. Outputs are local; do not publish captures.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5395/');
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('Loopback only');
const out = path.resolve(process.argv[3] ?? path.join(process.env.USERPROFILE, 'bh-lgf-shadow-qa-' + Date.now()));
if (fs.existsSync(out)) throw Error('Refuse to overwrite QA directory: ' + out);
fs.mkdirSync(out, { recursive: true });
const port = Number(process.env.BH_LGF_CDP_PORT ?? 9492);
const chrome = process.env.BH_GATE_CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const log = fs.openSync(path.join(out, 'chrome.stderr.log'), 'a');
const child = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions',
  '--disable-features=OptimizationHints,MediaRouter', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
  '--remote-debugging-port=' + port, '--remote-debugging-address=127.0.0.1', '--user-data-dir=' + path.join(out, 'profile'),
  '--window-size=1360,850', 'about:blank'], { stdio: ['ignore', log, log], windowsHide: true });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = { scope: 'Local development only; standalone LowerGF trace; physical phone untested', rounds: [], screenshots: [], errors: [] };
let socket, id = 0, childError, network = new Set(), lastAsset = Date.now(), warnings = [];
child.on('error', e => { childError = String(e); });
const pending = new Map();
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id;
    const timer = setTimeout(() => { pending.delete(n); reject(Error('CDP timeout: ' + method)); }, method === "Page.captureScreenshot" ? 8000 : 30000);
    pending.set(n, { resolve, reject, timer });
    socket.send(JSON.stringify({ id: n, method, params }));
  });
}
async function ev(expression) {
  const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw Error('Page evaluation failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result.value;
}

const markExpr = 'document.querySelector(\'svg[aria-label="Live interior floor plan mini-map"] g[transform^="translate("]\')?.getAttribute("transform")';
const knobExpr = 'document.querySelector(\'[aria-label="Walk joystick"]\')?.lastElementChild?.style.transform';
const visibleButton = text => `Array.from(document.querySelectorAll('button')).find(b=>{const r=b.getBoundingClientRect();return b.textContent.trim()===${JSON.stringify(text)}&&r.width>0&&r.height>0&&!b.disabled&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})`;
async function until(expression, timeout = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await ev(expression)) return Date.now() - start; } catch (e) { if (String(e).includes('CDP timeout')) throw e; }
    await sleep(150);
  }
  throw Error('Timed out: ' + expression);
}
async function quiet(timeout = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (network.size === 0 && Date.now() - lastAsset > 2300) return { settled: true, ms: Date.now() - start };
    await sleep(150);
  }
  return { settled: false, ms: Date.now() - start, remaining: network.size };
}
async function getRect(expression) {
  const r = await ev(`(()=>{const e=${expression};const r=e?.getBoundingClientRect();return r&&r.width>0&&r.height>0?{x:r.x,y:r.y,w:r.width,h:r.height}:null})()`);
  if (!r) throw Error('Missing visible element: ' + expression);
  return r;
}
async function click(expression) {
  const r = await getRect(expression);
  const x = r.x + r.w / 2, y = r.y + r.h / 2;
  const hit = await ev(`(()=>{const el=${expression};return !!el&&el.contains(document.elementFromPoint(${x},${y}))})()`);
  if (!hit) throw Error('Click center is not hit-testable: ' + expression);
  await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
}
async function shot(name) {
  const started = Date.now(); const result = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const data = Buffer.from(result.data, 'base64');
  fs.writeFileSync(path.join(out, name + '.png'), data);
  report.screenshots.push({ name, ms:Date.now()-started, bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex') });
}
async function round(mode,number) {
 const r={mode,phases:[]};report.rounds.push(r);
 const started=Date.now();
 const url=new URL(base);url.search='space=lowergf&preset=g13_lounge&tod=noon&model=project&unit=g13&walk=1&lgfTrace=1';
 if(process.env.BH_LGF_RENDER_ATTRIBUTION==='1')url.searchParams.set('lgfRenderTrace','1');
 const snap=async(name)=>{const a=await ev(`({t:performance.now(),marker:${markExpr},knob:${knobExpr},ready:!!document.querySelector('[data-scene-ready=true]'),trace:document.querySelector('canvas')?.__bhLowerGfTrace?.snapshot(),ext:window.__qaPerf})`);r.phases.push({name,elapsed:Date.now()-started,...a});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));return a;};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{if(window!==top)return;window.__qaPerf={raf:[],tasks:[]};let last;function frame(t){if(last!==undefined&&window.__qaPerf.raf.length<10000)window.__qaPerf.raf.push({t,dt:t-last});last=t;requestAnimationFrame(frame)}requestAnimationFrame(frame);try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(window.__qaPerf.tasks.length<1000)window.__qaPerf.tasks.push({t:e.startTime,dt:e.duration})}).observe({type:'longtask',buffered:true})}catch{}})()`});
 await call('Page.navigate',{url:url.href});
 await until(`Boolean(document.querySelector('[data-scene-ready=true]')&&document.querySelector('[aria-label="Walk joystick"]')&&String(${markExpr}).startsWith("translate(-6.30, 0.60)")&&document.querySelector('canvas')?.__bhLowerGfTrace)`,65000);
 await snap('initial-marker');
 await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 r.firstReadyMs=Date.now()-started;
 await snap('two-raf');
 await shot('initial');
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 const box=await getRect('document.querySelector(\'[aria-label="Walk joystick"]\')');
 const p={x:Math.round(box.x+box.w/2),y:Math.round(box.y+box.h/2-25),id:1};
 if(!await ev(`document.querySelector('[aria-label="Walk joystick"]').contains(document.elementFromPoint(${p.x},${p.y}))`))throw Error('joystick obstructed');
 await snap('before-touch');
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
 await sleep(450);
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await sleep(900);await snap('release-900');
 await sleep(600);await snap('release-1500');
 await sleep(1500);await snap('release-3000');
 await shot('after-normal-release');
 await call('Emulation.setTouchEmulationEnabled',{enabled:false});
 r.assetQuiet=await quiet(10000);
 await snap('before-exit');
 await click(visibleButton('Exit Walk'));
 await until(`Boolean(${visibleButton('Walk')})`,15000);
 await snap('exit-feedback');
 await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 await snap('exit-two-raf');
 await shot('exit');
}
try {
  let target;
  for (let i=0;i<120;i++) {
    if (childError) throw Error(childError);
    try { target=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t=>t.type==='page'); if(target)break; } catch {}
    await sleep(150);
  }
  if (!target) throw Error('Chrome CDP unavailable');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r,j) => { socket.onopen=r;socket.onerror=j; });
  socket.onmessage = event => {
    const m=JSON.parse(event.data);
    if (m.id && pending.has(m.id)) { const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);return; }
    if (m.method==='Network.requestWillBeSent' && /\.(?:glb|png|jpe?g|webp|hdr|ktx2)(?:\?|$)/i.test(m.params.request.url)) { network.add(m.params.requestId);lastAsset=Date.now(); }
    if (['Network.loadingFinished','Network.loadingFailed'].includes(m.method) && network.delete(m.params.requestId)) lastAsset=Date.now();
    if (m.method==='Runtime.exceptionThrown') warnings.push(JSON.stringify(m.params.exceptionDetails).slice(0,1000));
    if (m.method==='Log.entryAdded' && ['warning','error'].includes(m.params.entry.level)) warnings.push(m.params.entry.text.slice(0,1000));
  };
  for (const method of ['Page.enable','Runtime.enable','Log.enable','Network.enable']) await call(method);
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  await call('Network.setBlockedURLs',{urls:['https://*']});
  await call('Emulation.setDeviceMetricsOverride',{width:1360,height:850,deviceScaleFactor:1,mobile:false});
  const order = ['candidate'];
  for (let i=0;i<order.length;i++) { if(!['baseline','candidate'].includes(order[i]))throw Error('Invalid A/B mode'); await round(order[i],i+1); }
} catch (err) { report.errors.push(String(err)); console.error(err); process.exitCode=1; }
finally {
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
  try { if(socket?.readyState===WebSocket.OPEN){socket.send(JSON.stringify({id:++id,method:'Browser.close',params:{}}));await sleep(500);} } catch {}
  for(const p of pending.values())clearTimeout(p.timer);pending.clear();
  try { socket?.close(); } catch {}
  if (!child.killed) child.kill();
  console.log('Local evidence:',out);
}
