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
const report = { scope: 'Local development only; one hardware renderer; physical phone untested', rounds: [], screenshots: [], errors: [] };
let socket, id = 0, childError, network = new Set(), lastAsset = Date.now(), warnings = [];
child.on('error', e => { childError = String(e); });
const pending = new Map();
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id;
    const timer = setTimeout(() => { pending.delete(n); reject(Error('CDP timeout: ' + method)); }, 55000);
    pending.set(n, { resolve, reject, timer });
    socket.send(JSON.stringify({ id: n, method, params }));
  });
}
async function ev(expression) {
  const r = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw Error('Page evaluation failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 800));
  return r.result.value;
}
const benchExpr = 'document.querySelector("canvas")?.__lgfShadowBench';
const markExpr = 'document.querySelector(\'svg[aria-label="Live interior floor plan mini-map"] g[transform^="translate("]\')?.getAttribute("transform")';
const knobExpr = 'document.querySelector(\'[aria-label="Walk joystick"]\')?.lastElementChild?.style.transform';
const visibleButton = text => `Array.from(document.querySelectorAll('button')).find(b=>{const r=b.getBoundingClientRect();return b.textContent.trim()===${JSON.stringify(text)}&&r.width>0&&r.height>0&&!b.disabled&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})`;
async function state() {
  return ev(`(()=>{const c=document.querySelector('canvas'),b=c?.__lgfShadowBench;return {url:location.href,ready:!!document.querySelector('[data-scene-ready=true]'),marker:${markExpr},joystick:!!document.querySelector('[aria-label="Walk joystick"]'),controls:Array.from(document.querySelectorAll('button')).filter(e=>/^(Walk|Exit Walk|Moving\\.|Preparing\\.|3D unavailable)$/.test(e.textContent.trim())).map(e=>{const r=e.getBoundingClientRect();return {label:e.textContent.trim(),disabled:e.disabled,busy:e.getAttribute('aria-busy'),rect:[r.x,r.y,r.width,r.height],hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}),draws:b?.frames.length,tail:b?.frames.slice(-5),warnings:document.body.innerText.includes('WebGL Unavailable')}})()`);
}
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
  const result = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const data = Buffer.from(result.data, 'base64');
  fs.writeFileSync(path.join(out, name + '.png'), data);
  report.screenshots.push({ name, bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex') });
}
async function frameIndex() { return ev(`${benchExpr}?.frames.length ?? 0`); }
function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : null;
}
async function stats(from) {
  const data = await ev(`(${benchExpr}).frames.slice(${from})`);
  const times = data.map(x => x.ms), gaps = data.slice(1).map((x, i) => x.at - data[i].at);
  return { draws: data.length, shadowPasses: data.reduce((a, x) => a + x.shadowPasses, 0),
    renderCpuMsP50: percentile(times, .5), renderCpuMsP95: percentile(times, .95),
    drawStartGapP50: percentile(gaps, .5), drawStartGapP95: percentile(gaps, .95),
    maxDrawStartGap: gaps.length ? Math.max(...gaps) : null, data };
}
async function transition(button, expected) {
  const from = await frameIndex(), start = Date.now();
  const before = await state();
  await click(visibleButton(button));
  try { await until(`Boolean(${visibleButton(expected)})`, 45000); }
  catch (error) {
    const transitionFailure = { before, error: String(error), after: await state().catch(e=>({error:String(e)})), partialStats: await stats(from).catch(e=>({error:String(e)})) };
    report.transitionFailure = transitionFailure;
    try { await shot('failed-transition-'+Date.now()); } catch {}
    throw error;
  }
  const settledMs = Date.now() - start;
  await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  return { settledMs, postTwoRafMs: Date.now() - start, before, after: await state(), ...(await stats(from)) };
}
async function drag() {
  const r = await getRect('document.querySelector("canvas")');
  const x = Math.round(r.x + r.w * .55), y = Math.round(r.y + r.h * .54);
  const from = await frameIndex(), start = Date.now(), markerBefore = await ev(markExpr);
  await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 18; i++) {
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x+i*4, y: y+i, button: 'left', buttons: 1 });
    await sleep(35);
  }
  await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x+72, y: y+18, button: 'left', buttons: 0, clickCount: 1 });
  await ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  return { elapsedMs: Date.now() - start, markerBefore, markerAfter: await ev(markExpr), ...(await stats(from)) };
}
async function touchOwnership() {
  await call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  const r = await getRect('document.querySelector(\'[aria-label="Walk joystick"]\')');
  const x = Math.round(r.x + r.w*.5), y = Math.round(r.y + r.h*.5);
  // Opposite vertical contacts: first attempts forward motion, second must not reverse it.
  const points = [{ x, y: y-25, id: 1 }, { x, y: y+25, id: 2 }];
  const hit = await ev(`(()=>{const ring=document.querySelector('[aria-label="Walk joystick"]');return [${JSON.stringify(points[0])},${JSON.stringify(points[1])}].every(p=>ring.contains(document.elementFromPoint(p.x,p.y)))})()`);
  if (!hit) throw Error('Joystick contact centers are obstructed');
  await ev(`(()=>{window.__lgfQaTouches=[];const ring=document.querySelector('[aria-label="Walk joystick"]'),ids=new Set();for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{if(type==='pointerdown'&&ring.contains(e.target))ids.add(e.pointerId);if(ids.has(e.pointerId)&&window.__lgfQaTouches.length<100)window.__lgfQaTouches.push({type:e.type,id:e.pointerId,pointerType:e.pointerType,trusted:e.isTrusted,inside:ring.contains(e.target),captured:ring.hasPointerCapture(e.pointerId)})},true);return true})()`);
  const get = () => ev(`({knob:${knobExpr},marker:${markExpr}})`);
  const before = await get();
  await call('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[points[0]] });
  await sleep(450);
  const first = await get();
  await call('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:points });
  await sleep(200);
  const afterSecond = await get();
  await call('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await sleep(900);
  const released = await get();
  await sleep(600);
  const later = await get();
  await ev('window.addEventListener("pointerdown",e=>{window.__lgfQaPointer=e.pointerId},{once:true,capture:true});true');
  await call('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[points[0]] });
  await sleep(200);
  const reheld = await get();
  const captureRelease = await ev(`(()=>{const e=document.querySelector('[aria-label="Walk joystick"]'),p=window.__lgfQaPointer,before=e.hasPointerCapture(p);if(before)e.releasePointerCapture(p);return {id:p,before,after:e.hasPointerCapture(p)}})()`);
  const captureReleased = captureRelease.before && !captureRelease.after;
  await call('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{...points[0],x:points[0].x+2}] });
  await sleep(500);
  const lost = await get();
  // Move outside after release to prove that the window fallback, not ring-only
  // pointer delivery, prevents stale ownership. This is still trusted touch.
  await call('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{...points[0],x:points[0].x+75}] });
  await sleep(400);
  const lostOutside = await get();
  await call('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await call('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[points[0]] });
  await sleep(200);
  const beforeBlur = await get();
  await ev('window.dispatchEvent(new Event("blur"));true');
  await sleep(450);
  const blurred = await get();
  await call('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  await call('Emulation.setTouchEmulationEnabled', { enabled:false });
  const trace = await ev('window.__lgfQaTouches');
  return { before, first, afterSecond, released, later, reheld, captureReleased, captureRelease, lost, lostOutside, beforeBlur, blurred,
    trace, trustedTouchDowns:trace.filter(e=>e.type==='pointerdown'&&e.trusted&&e.pointerType==='touch').length,
    firstContactHit:hit, firstAttemptMoved:before.marker!==first.marker,
    secondDidNotSteal: !!first.knob && first.knob !== 'translate(0px, 0px)' && first.knob === afterSecond.knob,
    releasedCentered: released.knob === 'translate(0px, 0px)', settledMarker: released.marker === later.marker,
    lostCentered: captureReleased && lost.knob === 'translate(0px, 0px)' && lostOutside.knob === 'translate(0px, 0px)', simulatedBlurCentered: blurred.knob === 'translate(0px, 0px)',
    note:'Trusted CDP touch contacts and actual capture release; blur deliberately dispatched in page; not physical phone.' };
}

// Short direct kitchen camera/standing comparison. No full quiet or transition gate.
async function kitchenWalk(label) {
  const before = await state();
  const tableResource = await ev(`performance.getEntriesByType('resource').filter(e=>e.name.includes('dining-table.glb')).map(e=>({duration:e.duration,responseStatus:e.responseStatus,encodedBodySize:e.encodedBodySize}))`);
  const r = await getRect('document.querySelector("canvas")');
  const x=Math.round(r.x+r.w*.55), y=Math.round(r.y+r.h*.55);
  if(!await ev(`document.elementFromPoint(${x},${y})===document.querySelector('canvas')`)) throw Error('Camera drag point obstructed');
  async function look(dy){
    await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    for(let i=1;i<=6;i++){
      await call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y:y+dy*i/6,button:'left',buttons:1});
      await sleep(30);
    }
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y:y+dy,button:'left',buttons:0,clickCount:1});
    await sleep(300);
  }
  await look(-130); await shot(label+'-look-down');
  await look(130);
  await ev(`(()=>{window.__lgfKeyTrace=[];for(const kind of ['keydown','keyup'])window.addEventListener(kind,e=>{if(['KeyW','KeyS'].includes(e.code))window.__lgfKeyTrace.push({type:e.type,code:e.code,trusted:e.isTrusted})},true);return true})()`);
  async function key(code,key,virtual){
    const start=await ev(markExpr);
    await call('Input.dispatchKeyEvent',{type:'keyDown',code,key,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual});
    await sleep(230);
    const held=await ev(markExpr);
    await call('Input.dispatchKeyEvent',{type:'keyUp',code,key,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual});
    await sleep(900);const released=await ev(markExpr);
    await sleep(500);const later=await ev(markExpr);
    return {start,held,released,later,moved:start!==released,stable:released===later};
  }
  const forward=await key('KeyW','w',87), backward=await key('KeyS','s',83);
  await shot(label+'-after-short-walk');
  return {before,tableResource,forward,backward,trace:await ev('window.__lgfKeyTrace'),after:await state(),
    note:'Actual trusted keyboard gestures and local screenshots only. Body-column collision established independently by CPU triangles; screenshot is not full scene collision proof.'};
}

async function round(mode, number) {
  const label = `${number}-${mode}`;
  network.clear(); lastAsset = Date.now(); warnings = [];
  const url = new URL(base);
  const pointerOnly = true;
  url.search = pointerOnly
    ? 'space=lowergf&preset=g13_kitchen&tod=noon&model=project&unit=g13&walk=1'
    : 'space=lowergf&preset=g13_overview&tod=noon&model=project&unit=g13&walk=0&lgfShadowBench=1';
  // The independent pointer comparison disables the cache and diagnostic counters
  // in BOTH source variants; the legacy baseline need not expose a shadow probe.
  if (mode === 'baseline' || pointerOnly) url.searchParams.set('lgfShadowCacheOff', '1');
  const r = { label, mode }; report.rounds.push(r);
  const started = Date.now();
  const nav = await call('Page.navigate', { url:url.href });
  if (nav.errorText) throw Error(nav.errorText);
  await until(`Boolean(document.querySelector('[data-scene-ready=true]') && ${pointerOnly ? 'document.querySelector(\'[aria-label="Walk joystick"]\')' : `${benchExpr} && ${visibleButton('Walk')}`})`, 85000);
  r.firstReadyMs = Date.now() - started;
  r.renderer = await ev(`(()=>{const canvas=document.querySelector('canvas'),b=canvas?.__lgfShadowBench,gl=canvas?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info'),gpu=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):null;return {software:b?.isSoftwareGl??(gpu?/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu):null),baseline:b?.baseline??null,gpu}})()`);
  if (pointerOnly) {
    r.directRoute = true; r.state = await state();
    await shot(label+'-direct-kitchen');
    r.cameraCheck = await kitchenWalk(label);
    r.warnings = [...warnings];
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
    console.log(label, JSON.stringify({firstReadyMs:r.firstReadyMs,renderer:r.renderer,cameraCheck:r.cameraCheck}));
    return;
  }
  r.assetQuiet = await quiet();
  await shot(label+'-overview');
  r.enter = await transition('Walk','Exit Walk');
  await shot(label+'-lounge');
  r.drag = await drag();
  await shot(label+'-look');
  r.exit = await transition('Exit Walk','Walk');
  r.reenter = await transition('Walk','Exit Walk');
  await shot(label+'-reenter-lounge');
  const from = await frameIndex();
  await click('document.querySelector(\'button[title^="Open or completely close curtains"]\')');
  await sleep(1200);
  r.curtain = await stats(from);
  await shot(label+'-curtains');
  if (mode === 'candidate' && process.env.BH_LGF_TOUCH !== '0') r.touch = await touchOwnership();
  r.warnings = [...warnings];
  fs.writeFileSync(path.join(out,'report.json'), JSON.stringify(report,null,2));
  console.log(label, JSON.stringify({firstReadyMs:r.firstReadyMs, quiet:r.assetQuiet, renderer:r.renderer,
    enterMs:r.enter.settledMs, exitMs:r.exit.settledMs, dragMs:r.drag.elapsedMs, dragDraws:r.drag.draws,
    dragShadowPasses:r.drag.shadowPasses, dragCPUP50:r.drag.renderCpuMsP50, touch:r.touch}));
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
  const order = (process.env.BH_LGF_ORDER ?? 'baseline,candidate').split(',');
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
