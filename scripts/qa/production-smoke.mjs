import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
const base=new URL(process.argv[2] || 'http://127.0.0.1:5368/');
if(base.hostname!=='barclayhousemanchestergf.vercel.app'||base.protocol!=='https:')throw Error('Only current authorized production host allowed');
const prefix=process.argv[3] || 'candidate';
const out=path.join(import.meta.dirname,prefix+'-'+new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(out,{recursive:true});
const port=Number(process.env.BH_GATE_CDP_PORT||9337);
const chrome=process.env.BH_GATE_CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const log=fs.openSync(path.join(out,'chrome.stderr.log'),'a');
const c=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(out,'profile'),'--window-size=1360,850','about:blank'],{stdio:['ignore',log,log],windowsHide:true});
let childError;
c.on('error',e=>childError=e.message);
const sleep=t=>new Promise(r=>setTimeout(r,t));
async function getJson(endpoint){
 for(let i=0;i<100;i++){
  if(childError)throw Error(childError);
  try{const r=await fetch('http://127.0.0.1:'+port+endpoint); if(r.ok)return r.json();}catch{}
  await sleep(150);
 }
 throw Error('Chrome CDP did not start.');
}
let ws,id=0,pending=new Map(),events=[],reports=[];
function call(method,params={}){
 return new Promise((resolve,reject)=>{
  const n=++id;
  const t=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method))},25000);
  pending.set(n,{resolve,reject,t});
  ws.send(JSON.stringify({id:n,method,params}));
 });
}
async function evaluate(expression,awaitPromise=false){
 const r=await call('Runtime.evaluate',{expression,awaitPromise,returnByValue:true,userGesture:true});
 if(r.exceptionDetails) throw Error('page eval: '+JSON.stringify(r.exceptionDetails));
 return r.result.value;
}
const screenshots=[];
async function screenshot(name,clip){
 const r=await call('Page.captureScreenshot',{format:'png',fromSurface:true,...(clip?{clip}: {})});
 const b=Buffer.from(r.data,'base64');const file=path.join(out,name+'.png');fs.writeFileSync(file,b);
 screenshots.push({name,file,sha256:crypto.createHash('sha256').update(b).digest('hex')});
 return screenshots.at(-1).sha256;
}
function pageUrl(q){let u=new URL(base);let p=new URLSearchParams(u.search);for(const [k,v] of new URLSearchParams(q))p.set(k,v);u.search=p.toString();return u.href}
async function ready(timeout=40000){
 const start=Date.now();
 while(Date.now()-start<timeout) {
  try{if(await evaluate("Boolean(document.querySelector('[data-scene-ready=\"true\"] canvas') || (document.querySelector('[data-scene-ready=\"true\"]') && document.querySelector('canvas')))"))return true;}catch{}
  await sleep(150);
 }
 return false;
}
async function navigate(label,q){
 events=[];let start=Date.now(),url=/^https?:/.test(q)?q:pageUrl(q);
 const nav=await call('Page.navigate',{url});
 const sceneReady=!nav.errorText&&await ready();const sceneReadyMs=Date.now()-start;
 // Let the compositor present the first frame and optional local detail fetches finish.
 await sleep(sceneReady?Number(process.env.BH_GATE_SETTLE_MS||1200):200);
 const page=await evaluate(`JSON.stringify({url:location.href,title:document.title,sceneMarkerMs:window.__bhSceneMarkerMs??null,postMarker2RafMs:window.__bhPostMarker2RafMs??null,externalReview:document.querySelector("canvas[data-external-review]")?.dataset.externalReview||null,loadMode:document.querySelector("canvas[data-external-load]")?.dataset.externalLoad||null,canvas:Array.from(document.querySelectorAll('canvas')).map(c=>({w:c.width,h:c.height,rect:(()=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()})),body:document.body.innerText.slice(0,2000),resources:performance.getEntriesByType('resource').map(e=>({name:e.name,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize,duration:e.duration,responseStatus:e.responseStatus}))})`);
 const data=JSON.parse(page);
 const resourcePattern=/\.(?:glb|bin|ao\.json|hdr|webp|png)(?:\?|$)/i;
 const responses=events.filter(e=>e.method==='Network.responseReceived'&&resourcePattern.test(e.params.response.url)).map(e=>({requestId:e.params.requestId,url:e.params.response.url,status:e.params.response.status,fromDiskCache:!!e.params.response.fromDiskCache,fromServiceWorker:!!e.params.response.fromServiceWorker,protocol:e.params.response.protocol}));
 const completed=new Map(events.filter(e=>e.method==='Network.loadingFinished').map(e=>[e.params.requestId,e.params.encodedDataLength]));
 const cached=new Set(events.filter(e=>e.method==='Network.requestServedFromCache').map(e=>e.params.requestId));
 const extraHeaders=new Map(events.filter(e=>e.method==='Network.responseReceivedExtraInfo').map(e=>[e.params.requestId,e.params.statusCode]));
 for(const r of responses){r.encodedDataLength=completed.get(r.requestId);r.requestServedFromCache=cached.has(r.requestId);r.networkStatus=extraHeaders.get(r.requestId)}
 const warnings=events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Log.entryAdded'&&['error','warning'].includes(e.params.entry.level)).map(e=>e.method==='Runtime.exceptionThrown'?{type:'exception',text:JSON.stringify(e.params.exceptionDetails).slice(0,1800)}:{type:e.params.entry.level,text:e.params.entry.text,url:e.params.entry.url});
 const failed=events.filter(e=>e.method==='Network.loadingFailed').map(e=>({errorText:e.params.errorText,blockedReason:e.params.blockedReason,type:e.params.type}));
 let report={label,sceneReady,sceneReadyMs,elapsedMs:Date.now()-start,navError:nav.errorText||null,data,responses,warnings,failed};
 reports.push(report);if(process.env.BH_GATE_BENCH!=='1'&&process.env.BH_GATE_SERIAL_COMPARE!=='1')await screenshot(label);
 console.log(label,'sceneReady=',sceneReady,'review=',data.externalReview,'elapsedMs=',report.elapsedMs,'modelResources=',responses.length);
 return report;
}
async function click(x,y){await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1})}
async function shareCheck(){
 const r=await navigate('g13-original','space=lowergf&preset=g13_lounge&tod=noon&model=project&unit=g13&walk=1');
 if(!r.sceneReady) return {status:'FAIL',reason:'Interior scene not ready'};
 const rect=await evaluate(`(()=>{const el=document.querySelector('button[title="Copy link to this preset and settings"]');if(!el)return null;const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);
 if(!rect) return {status:'FAIL',reason:'Share button missing'};
 let permissionError=null; try{await call('Browser.grantPermissions',{origin:base.origin,permissions:['clipboardReadWrite','clipboardSanitizedWrite']})}catch(e){permissionError=e.message}
 await click(rect.x,rect.y); await sleep(400);
 let copied;try{copied=await evaluate('navigator.clipboard.readText()',true)}catch(e){return {status:'HOLD',reason:'Clipboard unavailable: '+e.message,permissionError}};
 if(!copied||!copied.startsWith(base.origin)) return {status:'FAIL',reason:'Invalid copied URL',copied};
 const rr=await navigate('g13-roundtrip',copied);const p=new URL(rr.data.url).searchParams;
 const checks={space:p.get('space')==='lowergf',preset:p.get('preset')==='g13_lounge',unit:p.get('unit')==='g13',tod:p.get('tod')==='noon',walk:p.get('walk')==='1',model:p.get('model')==='project'};
 return {status:rr.sceneReady&&Object.values(checks).every(Boolean)?'PASS':'FAIL',copied,roundtrip:rr.data.url,checks};
}
async function orbit(report){
 if(!report.sceneReady || !report.data.canvas.length) return {status:'FAIL',reason:'Scene/canvas missing'};
 const c=report.data.canvas[0].rect;
 const x=Math.round(c.x+c.width*.5),y=Math.round(c.y+c.height*.5);
 const clip={x:Math.max(0,Math.round(c.x+c.width*.2)),y:Math.max(0,Math.round(c.y+c.height*.2)),width:Math.round(c.width*.6),height:Math.round(c.height*.6),scale:1};
 const before=await screenshot('orbit-before',clip);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
 let fpsPromise=evaluate("new Promise(r=>{let n=0,start=performance.now();function f(){n++;if(performance.now()-start>=1200)r(n/((performance.now()-start)/1000));else requestAnimationFrame(f)}requestAnimationFrame(f)})",true);
 for(let i=1;i<=24;i++){await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+i*5,y:y+i,button:'left',buttons:1});await sleep(40)}
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+120,y:y+24,button:'left',buttons:0,clickCount:1});const fps=await fpsPromise;await sleep(400);
 const after=await screenshot('orbit-after',clip);
 const renderer=await evaluate(`(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return null;const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'unavailable';})()`);
 return {status:before!==after?'PASS':'HOLD',before,after,rafFps:fps,renderer,method:'desktop CDP drag + 1.2s requestAnimationFrame sample, not physical touch/cellular'};
}
async function eastOblique() {
 const r=await navigate('east-orbit-start','space=building&preset=front&tod=noon&model=project');
 if(!r.sceneReady||!r.data.canvas.length)return {status:'FAIL'};
 const c=r.data.canvas[0].rect,x=Math.round(c.x+c.width*.5),y=Math.round(c.y+c.height*.5),dx=-Math.round(c.height*.25);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
 for(let i=1;i<=24;i++){await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+Math.round(dx*i/24),y:y-Math.round(80*i/24),button:'left',buttons:1});await sleep(25)}
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+dx,y:y-80,button:'left',buttons:0,clickCount:1});
 await sleep(600);let image=await screenshot('east-oblique-noon');
 return {status:'CAPTURED',sha256:image,sceneFlag:r.data.externalReview,method:'orbit from fixed Front via quarter-height horizontal drag and vertical 80px'};
}
async function pinch(){
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 const r=await navigate('pinch-mobile-g13','space=lowergf&preset=g13_lounge&tod=noon&model=project&unit=g13&walk=0');
 if(!r.sceneReady||!r.data.canvas.length) return {status:'FAIL',reason:'Mobile scene not ready'};
 const rr=r.data.canvas[0].rect,x=Math.round(rr.x+rr.width*.5),y=Math.round(rr.y+rr.height*.45);
 const clip={x:Math.max(0,Math.round(rr.x+rr.width*.08)),y:Math.max(0,Math.round(rr.y+rr.height*.15)),width:Math.round(rr.width*.84),height:Math.round(rr.height*.58),scale:1};
 const before=await screenshot('pinch-before',clip);
 const pts=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(35)});
 for(let i=1;i<=12;i++){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pts(35+i*6)});await sleep(35)}
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await sleep(500);
 const after=await screenshot('pinch-after',clip);const url=await evaluate('location.href');
 await call('Emulation.setTouchEmulationEnabled',{enabled:false});
 await call('Emulation.setDeviceMetricsOverride',{width:1360,height:850,deviceScaleFactor:1,mobile:false});
 return {status:before!==after&&url===r.data.url?'PASS':'HOLD',before,after,urlStable:url===r.data.url,method:'Chrome CDP 390x844 2-contact simulated pinch; NOT physical phone/cellular'};
}
let report={base:base.href,prefix,out,startedUtc:new Date().toISOString(),scope:'read-only current production explicit Building and Interiors; map tile/Maps JS requests blocked deliberately to avoid duplicate costly map smoke; fresh private Chrome; no archive downloads',physicalPhone:'UNTESTED',maps3d:'NOT RUN - quota/key restricted separately'};
try{
 const target=(await getJson('/json/list')).find(x=>x.type==='page'); if(!target)throw Error('No CDP page target');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.t);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method)events.push(m)};
 for(const method of ['Page.enable','Runtime.enable','Log.enable','Network.enable'])await call(method);
 await call('Network.setCacheDisabled',{cacheDisabled:false});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"(()=>{const mark=()=>{if(window.__bhSceneMarkerMs==null&&document.querySelector(\"[data-scene-ready=true]\")&&document.querySelector(\"canvas\")){window.__bhSceneMarkerMs=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__bhPostMarker2RafMs=performance.now()}));}};new MutationObserver(mark).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:[\"data-scene-ready\"]});mark();})()"});
 await call('Network.setBlockedURLs',{urls:['*tile.googleapis.com*','*maps.googleapis.com/maps/api/js*']});
 await call('Emulation.setDeviceMetricsOverride',{width:1360,height:850,deviceScaleFactor:1,mobile:false});
 async function button(label,matcher){const rect=await evaluate(`(()=>{const re=new RegExp(${JSON.stringify(matcher)},'i');const b=[...document.querySelectorAll('button')].find(x=>re.test(x.innerText+' '+(x.getAttribute('aria-label')||''))&&x.getBoundingClientRect().width>0);if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,text:b.innerText}})()`);if(!rect)return {label,status:'NOT_PRESENT'};const before=await screenshot('before-'+label);await click(rect.x,rect.y);await sleep(650);const after=await screenshot('after-'+label);return {label,status:before===after?'NO_VISIBLE_CHANGE':'VISIBLE_CHANGE',text:rect.text,before,after,url:await evaluate('location.href')};}
 async function inventory(label){return {label,buttons:await evaluate(`Array.from(document.querySelectorAll('button')).filter(b=>b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0).map(b=>({text:b.innerText,aria:b.getAttribute('aria-label'),title:b.title,disabled:b.disabled}))`)}};
 const front=await navigate('production-building-front','space=building&preset=front&tod=noon&model=project');report.buildingInventory=await inventory('building');if(front.sceneReady){report.buildingOrbit=await orbit(front);report.buildingActions=[];for(const [label,match] of [['front','^Front '],['night','^Night '],['noon','^Noon '],['entrance','^Entrance '],['roof','^Roof '],['canal','^Canal ']])report.buildingActions.push(await button('building-'+label,match));}
 const g=await navigate('production-g13-lounge-walk','space=lowergf&preset=g13_lounge&tod=noon&model=project&unit=g13&walk=1');report.interiorInventory=await inventory('g13 walk');report.interactionChecks=[];if(g.sceneReady){for(const [label,match] of [['main-light','^Main Light'],['lamp','^Lamp'],['tv','^TV'],['curtains','^Curtains'],['turn-left','Turn left'],['turn-right','Turn right'],['door','Toggle Door']]){report.interactionChecks.push(await button('g13-'+label,match));if(['main-light','lamp','tv','curtains'].includes(label))await button('g13-restore-'+label,match);}
 const before=await screenshot('walk-before');await call('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});await sleep(500);await call('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW',windowsVirtualKeyCode:87});await sleep(300);const after=await screenshot('walk-after');report.walkW={status:before===after?'NO_VISIBLE_CHANGE':'VISIBLE_CHANGE',before,after};
 report.interactionChecks.push(await button('g13-exit-walk','Exit Walk'));report.orbitInventory=await inventory('g13 orbit');report.interactionChecks.push(await button('g13-reenter-walk','Enter Walk|Walk Mode|^Walk '));}
 report.pinch=await pinch();report.share=await shareCheck();
 // Typical apartment is compared without using Google Maps, mobile hardware not implied.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});const apt=await navigate('production-mobile-typical','space=typical&preset=overview&tod=noon&model=project&walk=0');report.typicalInventory=await inventory('typical mobile');
 if(false){
 if(process.env.BH_GATE_SERIAL_COMPARE==='1'){
  const comparisons=[];
  const q=(tod,mode)=>'space=building&preset=front&tod='+tod+'&model=project'+(mode==='serial'?'&externalLoad=serial':'');
  await navigate('compare-prime-noon-parallel2',q('noon','parallel2'));
  for(const tod of ['noon','night']){
   // Prime route & shader permutations before timing either mode.
   if(tod==='night')await navigate('compare-prime-night-parallel2',q('night','parallel2'));
   for(let i=0;i<Number(process.env.BH_GATE_PAIRS||2);i++){
    for(const mode of i%2===0?['serial','parallel2']:['parallel2','serial']){
     await call('Page.navigate',{url:'about:blank'});await sleep(200);
     const r=await navigate('compare-'+tod+'-'+mode+'-'+i,q(tod,mode));
     const params=new URL(r.data.url).searchParams;
     comparisons.push({tod,repeat:i+1,mode,status:r.sceneReady&&r.data.externalReview==='ready',flag:r.data.externalReview,control:params.get('externalLoad'),url:r.data.url,sceneReadyMs:r.sceneReadyMs,sceneMarkerMs:r.data.sceneMarkerMs,postMarker2RafMs:r.data.postMarker2RafMs,loadMode:r.data.loadMode,modelResponses:r.responses.filter(x=>/\/(stage|hybrid|review-external-first)\//i.test(x.url)),errors:r.warnings.filter(w=>w.type==='exception'||(w.type==='error'&&!String(w.url).endsWith('/favicon.ico')))});
    }
   }
  }
  report.serialParallelWarm=comparisons;
 }else if(process.env.BH_GATE_BENCH==='1'){
  const pairs=[];
  for(const tod of ['noon','night']) for(let i=0;i<Number(process.env.BH_GATE_PAIRS||3);i++){
   await call('Page.navigate',{url:'about:blank'});await sleep(200);
   await call('Network.clearBrowserCache');
   const q='space=building&preset=front&tod='+tod+'&model=project';
   const cold=await navigate('bench-'+tod+'-cold-'+i,q);
   await call('Page.navigate',{url:'about:blank'});await sleep(200);
   const warm=await navigate('bench-'+tod+'-warm-'+i,q);
   const summarize=r=>({label:r.label,ready:r.sceneReady,flag:r.data.externalReview,sceneReadyMs:r.sceneReadyMs,sceneMarkerMs:r.data.sceneMarkerMs,postMarker2RafMs:r.data.postMarker2RafMs,errors:r.warnings.filter(w=>w.type==='exception'||(w.type==='error'&&!String(w.url).endsWith('/favicon.ico'))),modelResponses:r.responses.filter(x=>/\/(stage|hybrid|review-external-first)\//i.test(x.url))});
   pairs.push({tod,repeat:i+1,cold:summarize(cold),warm:summarize(warm)});
  }
  report.benchPairs=pairs;
  if(process.env.BH_GATE_BENCH_VISUAL==='1'){process.env.BH_GATE_BENCH='0';for(const tod of ['noon','night'])await navigate('canal-'+tod,'space=building&preset=canal&tod='+tod+'&model=project');}
 }else{
 for(const preset of (process.env.BH_GATE_PRESETS?.split(',')||(process.env.BH_GATE_QUICK==='1'?['front','entrance']:['front','entrance','canal'])))for(const tod of ['noon','night']) await navigate(preset+'-'+tod,'space=building&preset='+preset+'&tod='+tod+'&model=project');
 if(process.env.BH_GATE_QUICK!=='1'&&!process.env.BH_GATE_VISUAL_ONLY){
 const front=await navigate('orbit-front','space=building&preset=front&tod=noon&model=project');
 report.orbit=await orbit(front);
 if(process.env.BH_GATE_EAST==='1')report.eastOblique=await eastOblique();
 report.pinch=await pinch();
 report.share=await shareCheck();
 // True repeat in the same persistent profile. No hard reload / cache disable.
 const warm=[];
 if(process.env.BH_GATE_SKIP_WARM!=='1'){
 for(let i=0;i<3;i++) {
  await navigate('repeat-navigate-away-'+i,'space=building&preset=canal&tod=night&model=project');
  let r=await navigate('warm-front-'+i,'space=building&preset=front&tod=noon&model=project');
  let resources=r.data.resources.filter(x=>/\/(stage|hybrid|review-wave\w*|review-external-first|review)\/.*\.(glb|bin|json)(?:\?|$)/i.test(x.name));
  warm.push({label:r.label,sceneReady:r.sceneReady,resources:resources.map(x=>({name:x.name,transferSize:x.transferSize,encodedBodySize:x.encodedBodySize,responseStatus:x.responseStatus})),responses:r.responses.filter(x=>/\/(stage|hybrid|review-wave\w*|review-external-first|review)\//i.test(x.url))});
 }
 }
 report.warmCache=warm;
 }
 }
} }catch(error){report.fatal=error.stack||error.message;console.error(report.fatal)}
finally{
 report.runs=reports;report.screenshots=screenshots;report.finishedUtc=new Date().toISOString();
 fs.writeFileSync(path.join(out,'qa-report.json'),JSON.stringify(report,null,2));
 console.log('REPORT',path.join(out,'qa-report.json'));
 if(ws?.readyState===WebSocket.OPEN){try{await call('Browser.close')}catch{}ws.close()}
 if(!c.killed && c.exitCode===null)c.kill();
 fs.closeSync(log);
}
if(report.fatal)process.exitCode=1;
