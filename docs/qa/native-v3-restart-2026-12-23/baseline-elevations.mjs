import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';import {Gate,find,safePath,networkFailure,compileGate} from './gate-core.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
if(args['run-approved']!=='yes'||!/^([a-f0-9]{40})$/.test(args.commit??'')||!/^dpl_[a-zA-Z0-9]+$/.test(args.deployment??'')||!['desktop','mobile'].includes(args.mode)||!args.out)throw Error('PREPARED ONLY. Requires explicit approved exact production deployment, --run-approved=yes --commit=<40hex> --deployment=dpl_... --mode=desktop|mobile --out=<new directory>. Confirm public alias separately.');
const baseline=args.baseline==='yes';if(baseline)throw Error('Native all-elevation candidate only, not baseline trial');if(baseline&&(args.commit!=='252c4517e5b141bf3dd29cc6f89ca5688635904f'||args.deployment!=='dpl_17tied8YjVM15ppHXdiWiNR5QTn4'))throw Error('Baseline identity mismatch');const mobile=args.mode==='mobile',w=mobile?390:1360,h=mobile?844:850,origin='https://barclayhousemanchestergf.vercel.app/',host=new URL(origin).hostname,port=mobile?9532:9531,out=path.resolve(args.out);
await fs.mkdir(out,{recursive:false}); // unique directory, refuse reuse
const g=new Gate(), start=Date.now(), deadline=start+165000, stats={deployment:args.deployment,commit:args.commit,mode:args.mode,baseline,viewport:[w,h],epochUtc:new Date(start).toISOString(),responses:{},assetRequests:[],errors:[],steps:[],shots:[],outcome:'HOLD'};
let browser,ws,seq=0,stage='startup',reqs=new Map(),pending=new Map(),closing=false;
const left=()=>Math.max(0,deadline-Date.now()),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const write=async()=>{stats.elapsedMs=Date.now()-start;stats.events=g.events;await fs.writeFile(path.join(out,'sanitized-qa.json'),JSON.stringify(stats,null,2));};
function stop(reason){g.fail(reason);for(const p of pending.values())p.reject(Error(reason));pending.clear();}
const operatorWatch=setInterval(async()=>{try{await fs.access(path.join(out,'STOP'));stop('OPERATOR_VISUAL_STOP');ws?.close();browser?.kill()}catch{}},500);operatorWatch.unref();
const watchdog=setTimeout(()=>{stop('HARD_165S_MODE_DEADLINE');ws?.close();browser?.kill();},165000);
function call(method,params={},maxMs=35000){if(g.fatal)throw Error(g.fatal);return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP_TIMEOUT '+method))},Math.max(1,Math.min(maxMs,left())));pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expr){const r=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:false},35000);if(r.exceptionDetails)throw Error('HARNESS_EVAL_EXCEPTION');return r.result?.value;}
async function shot(label,maxMs=30000){const s=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},maxMs);await fs.writeFile(path.join(out,label+'.png'),Buffer.from(s.data,'base64'));stats.shots.push({label,elapsedMs:Date.now()-start,eventSerial:g.serial});await write();console.log('SAMPLE',label,'ms',Date.now()-start);}
const step=(label,from,to,detail={})=>{stats.steps.push({label,wallMs:to.observedMs-from.observedMs,from:from.n,to:to.n,...detail});};
const latest=(es,kind,after=0,p=()=>true)=>es.slice().reverse().find(e=>e.kind===kind&&e.n>after&&p(e));
const awaitEvent=(kind,after,p,label,ms=55000)=>g.wait(es=>find(es,kind,after,p),Math.min(left(),ms),label);
// This function runs in the app document. No full DOM dumps, no request URLs or secrets.
function pageObserver(){
 const send=(kind,data={})=>{try{window.__bhqa(JSON.stringify({kind,t:performance.now(),...data}));}catch{}};
 let currentMap=null,scheduled=false,lastState='',prevReady=false,lastFrame=performance.now(),lastGapEmit=0;
 function rf(t){const dt=t-lastFrame;lastFrame=t;if(dt>250&&t-lastGapEmit>500){lastGapEmit=t;send('raf-gap',{duration:dt})}requestAnimationFrame(rf)};requestAnimationFrame(rf);
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.name.startsWith('bh-exterior:'))send('mark',{name:e.name,ms:e.startTime,detail:e.detail})}}).observe({type:'mark',buffered:true})}catch{}
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>=100)send('longtask',{duration:e.duration,start:e.startTime})}).observe({type:'longtask',buffered:true})}catch{}
 function scan(){
  scheduled=false;const m=document.querySelector('#barclay-map-3d');if(m&&m!==currentMap){currentMap=m;send('map-mount');m.addEventListener('gmp-steadychange',e=>send('steady',{steady:e.isSteady===true}));m.addEventListener('gmp-error',()=>send('map-error'));m.addEventListener('gmp-load',()=>send('map-load'))}
  if(!m)currentMap=null;
  const q=new URLSearchParams(location.search),canvas=Array.from(document.querySelectorAll('canvas')).some(c=>c.getBoundingClientRect().width>0&&c.getBoundingClientRect().height>0);
  const guard=!!document.querySelector('[data-testid="maps-project-startup"]');
  const statuses=Array.from(document.querySelectorAll('[role=status]')).map(e=>e.innerText??'');
  const bad=statuses.some(t=>/could not load|3d unavailable|failed|error/i.test(t));
  const statusLoading=statuses.some(t=>/preparing|loading/i.test(t));
  const ready=!!document.querySelector('[data-scene-ready="true"]')&&q.get('space')==='building'&&canvas;if(ready&&!prevReady){requestAnimationFrame(()=>requestAnimationFrame(()=>send('baseline-ready-two-raf')))}prevReady=ready;const pose=m?{heading:Math.round(m.heading??0),tilt:Math.round(m.tilt??0),range:Math.round(m.range??0)}:null;const marker=Array.from(document.querySelectorAll('canvas')).find(c=>c.getBoundingClientRect().width>0)?.dataset;const value={marker:{externalLoad:marker?.externalLoad,externalReview:marker?.externalReview,reviewSpeed:marker?.reviewSpeed},pose,ready,space:q.get('space'),model:q.get('model'),preset:q.get('preset'),tod:q.get('tod'),map:!!m,canvas,guard,bad,statusLoading,width:innerWidth,coarse:matchMedia('(pointer:coarse)').matches,memory:navigator.deviceMemory??null};
  const st=JSON.stringify(value);if(st!==lastState){lastState=st;send('state',value)}
 }
 function schedule(){if(!scheduled){scheduled=true;setTimeout(scan,80)}}
 new MutationObserver(schedule).observe(document,{childList:true,subtree:true});setInterval(schedule,350);schedule();
}
try{
 browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(out,'PRIVATE_PROFILE_NOT_ARCHIVED'),'--window-size='+w+','+h,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let target;for(let i=0;i<60&&left()>0;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1500)})).json()).find(t=>t.type==='page');if(target)break}catch{}await sleep(200)}if(!target)throw Error('HARNESS_CDP_STARTUP_FAILED');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{const m=JSON.parse(e.data),p=m.params??{};if(m.id){const q=pending.get(m.id);pending.delete(m.id);if(q)m.error?q.reject(Error('CDP_METHOD_ERROR')):q.resolve(m.result);return;}
 if(m.method==='Runtime.bindingCalled'&&p.name==='__bhqa'){try{const item=JSON.parse(p.payload);g.add(item);if(item.kind==='map-error'||(item.kind==='state'&&item.bad))stop('APP_REPORTED_ERROR');}catch{}}
 if(m.method==='Network.requestWillBeSent'){const u=new URL(p.request.url);reqs.set(p.requestId,{host:u.hostname,path:safePath(p.request.url,host),stage,start:p.timestamp});}
 if(m.method==='Network.responseReceived'){const q=reqs.get(p.requestId),u=new URL(p.response.url),k=u.hostname+' '+p.response.status,counts=stats.responses[q?.stage??stage]??={};counts[k]=(counts[k]??0)+1;if(u.hostname==='keyhole-pa.googleapis.com'&&p.response.status===200&&[1,100,300,600].includes(counts[k]))g.add({kind:'tile-milestone',stage:q?.stage??stage,count:counts[k]});const bad=networkFailure(p.response.status,u.hostname,host);if(bad)stop(bad);if(q&&/\.(glb|bin|json)$/.test(q.path)&&q.host===host)stats.assetRequests.push({stage:q.stage,path:q.path,status:p.response.status,contentLength:Number(p.response.headers?.['content-length']??p.response.headers?.['Content-Length'])||null,contentRange:String(p.response.headers?.['content-range']??p.response.headers?.['Content-Range']??'').replace(/[^0-9a-z /-]/g,'')});}
 if(m.method==='Network.loadingFinished'){const q=reqs.get(p.requestId);if(q&&q.host===host&&/\.(glb|bin|json)$/.test(q.path))stats.assetRequests.push({stage:q.stage,path:q.path,transferMs:(p.timestamp-q.start)*1000,encodedBytes:p.encodedDataLength});}
 if(m.method==='Runtime.exceptionThrown')stats.errors.push({stage,kind:'runtime-exception'});
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error'){const summary=p.args?.map(a=>String(a.value??a.description??'')).join(' ')??'';if(/quota exceeded|REQUEST_DENIED|ApiNotActivatedMapError|RefererNotAllowedMapError/i.test(summary))stop('GOOGLE_APP_AUTH_OR_QUOTA_ERROR');else stats.errors.push({stage,kind:'console-error'});}
 if(m.method==='Page.loadEventFired')g.add({kind:'document-load'});
 };
 for(const m of ['Page.enable','Runtime.enable','Network.enable'])await call(m);
 await call('Runtime.addBinding',{name:'__bhqa'});await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+pageObserver.toString()+')()'});
 await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 async function click(label,texts){
  stage=label;const pick=await evaluate('(()=>{const texts='+JSON.stringify(texts)+';const e=Array.from(document.querySelectorAll("button")).find(e=>texts.includes(e.innerText.trim())&&e.getBoundingClientRect().width>0);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');
  if(!pick)throw Error('CONTROL_NOT_FOUND '+label);
  const from=g.add({kind:'click',label});if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pick.x,y:pick.y,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:pick.x,y:pick.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:pick.x,y:pick.y,button:'left',clickCount:1})}return from;
 }
 stage='bare-default';const nav=g.add({kind:'navigate-bare'});await call('Page.navigate',{url:origin});
 const state=await awaitEvent('state',nav.n,e=>e.map&&e.model==='project','bare project state',70000);
 if(mobile){ const sample=await g.wait(es=>find(es,'steady',nav.n,e=>e.steady)||find(es,'tile-milestone',nav.n,e=>e.count>=100),Math.min(left(),50000),'first mobile streaming/steady signal'); if(sample.kind==='tile-milestone'){try{await shot('00-mobile-streaming-sample',12000)}catch(err){stats.errors.push({stage,kind:'early-mobile-compositor-unavailable'});if(g.fatal)throw err}} }
 const steady=await awaitEvent('steady',nav.n,e=>e.steady,'initial native steady',70000);step('cold-bare-project-steady',nav,steady);await g.wait(es=>latest(es,'state',nav.n,e=>e.map&&e.model==='project'&&!e.guard),Math.min(left(),12000),'native startup guard released');const pk='/hybrid/canonical-review/native-scene-v3-packed.glb';if(!stats.assetRequests.some(a=>a.stage==='bare-default'&&a.path===pk&&a.status===200)||stats.assetRequests.some(a=>a.stage==='bare-default'&&a.path==='/hybrid/project-side-rear-geometry-v4.glb'))throw Error('NATIVE_V3_ASSET_MISSING_OR_OLD_FALLBACK');await shot('01-bare-project');
 // Only now add tracing to same document and same hostname; no model override and no second navigation.
 if(!baseline){const trace=await evaluate("(()=>{const u=new URL(location.href);u.searchParams.set('exteriorPerf','1');history.replaceState(history.state,'',u);return true})()");if(trace!==true)throw Error('HARNESS_TRACE_NOT_SET');}
 
 // Native default sample verifies packed V3 before interaction. No camera property setters.
 async function preset(label,key,shotLabel){
  const can=await evaluate('(()=>Array.from(document.querySelectorAll("button")).some(e=>e.innerText.trim()==='+JSON.stringify(label)+'&&e.getBoundingClientRect().width>0))()');if(!can){await click('expand-controls',['Controls']);await sleep(200)}const a=await click(key,[label]);const r=await awaitEvent('state',a.n,e=>e.map&&e.preset===key,'native preset '+key,6000);step(key+'-ui',a,r);const st=await awaitEvent('steady',a.n,e=>e.steady,key+' steady',18000);step(key+'-steady',a,st);await shot(shotLabel);
 }
 async function selectorClick(selector,label){stage=label;const p=await evaluate('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');if(!el)return null;const r=el.getBoundingClientRect();if(!r.width||!r.height)return null;return{x:r.x+r.width/2,y:r.y+r.height/2}})()');if(!p)throw Error('CONTROL_NOT_FOUND '+label);const a=g.add({kind:'click',label});if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1})}return a}
 async function dockOpen(){const p=await evaluate('(()=>{const e=document.querySelector("[aria-label=\\\"Expand full map controls\\\"]");return e&&e.getBoundingClientRect().width>0})()');if(p)await selectorClick('[aria-label="Expand full map controls"]','expand-map-controls');}
 // Mobile controls dock may be collapsed; use its visible Controls toggle, not hidden controls.
 

 // Close facade/Entrance/Canal buttons in custom mode intentionally route to standalone.
 // Native viewing uses only existing Look pad, zoom, and Street/Aerial presets.
 async function posSelector(selector,xFrac=.5,yFrac=.5){return evaluate('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');const r=e?.getBoundingClientRect();return r&&r.width>0?{x:r.x+r.width*'+xFrac+',y:r.y+r.height*'+yFrac+'}:null})()')}
 async function hold(selector,xf,yf,ms,label){stage=label;const p=await posSelector(selector,xf,yf);if(!p)throw Error('CONTROL_NOT_FOUND '+label);const a=g.add({kind:'gesture',label});if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y,id:1}]});await sleep(ms);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await sleep(ms);await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1})}return a}
 async function sampled(a,label){let steady=null;try{steady=await awaitEvent('steady',a.n,e=>e.steady,label+' steady',8500)}catch(err){if(g.fatal)throw err;stats.errors.push({stage:label,kind:'steady-not-observed-before-sample'})}if(steady)step(label+'-steady',a,steady);await sleep(300);const stateNow=latest(g.events,'state',a.n,e=>e.pose);stats.steps.push({label:label+'-actual-pose',pose:stateNow?.pose??null});await shot(label)}
 if(mobile){stats.outcome='PENDING_VISUAL_REVIEW';}else{
 await selectorClick('[aria-label="Expand Look controls (drag to move)"]','open-look-for-sides');await sleep(200);
 const turnSelector='[aria-label="One-finger look and tilt pad"]';
 async function turnTarget(label,target){
   const pose=await evaluate('(()=>{const m=document.querySelector("#barclay-map-3d");return {heading:m?.heading,range:m?.range}})()');
   if(!pose||!Number.isFinite(pose.heading))throw Error('NATIVE_POSE_UNAVAILABLE');
   const delta=((target-pose.heading+540)%360)-180;
   const a=await hold(turnSelector,delta>=0?.96:.04,.5,Math.max(130,Math.min(2100,Math.abs(delta)/87.4*1000)),label);
   await sampled(a,label);
   const observed=await evaluate('(()=>{const m=document.querySelector("#barclay-map-3d");return {heading:m?.heading,range:m?.range,tilt:m?.tilt}})()');
   stats.steps.push({label:label+'-verified-final',target,observed,headingError:Math.abs(((target-observed.heading+540)%360)-180)});
 }
 await turnTarget('02-native-west-oblique',100);
 await turnTarget('03-native-rear',190);
 await turnTarget('04-native-east-oblique',280);
 await selectorClick('[aria-label="Retract Look controls"]','retract-look-after-sides');await preset('Aerial','aerial','05-native-roof');
 // Original toggle at current same camera; no reset or external query.
 const togg=await click('google-original',['Show Google original']);const orig=await awaitEvent('state',togg.n,e=>e.map&&e.model==='google','original same-camera',8000);step('original-current-camera',togg,orig);await sleep(800);await shot('10-original-same-camera');
 const re=await click('project-reselect',['Show project model']);const proj=await awaitEvent('state',re.n,e=>e.map&&e.model==='project','project same-camera',8000);step('project-current-camera',re,proj);await sleep(1700);await shot('11-project-same-camera');
 const c=await click('building',['Building']);const ack=await awaitEvent('state',c.n,e=>e.space==='building'&&e.canvas,'building canvas',30000);step('building-canvas',c,ack);
 const two=await awaitEvent('mark',c.n,e=>e.name.endsWith('first-model-post-two-raf'),'actual Building submission',35000);step('building-first-model-post-two-raf',c,two,{markMs:two.ms});
 const cg=compileGate(g.events,c.n,mobile);if(!cg)throw Error('COMPILE_GATE_UNEXPECTED');stats.compile=cg;await g.wait(es=>latest(es,'state',c.n,e=>e.marker?.externalLoad==='2'&&e.marker?.externalReview==='ready'&&e.marker?.reviewSpeed==='ready'),Math.min(left(),6000),'canonical add-on ready markers');await shot('12-building');
 // Canonical markers independently recorded by ready state if present and framework model verification from exact asset requests.
 stats.outcome='PENDING_VISUAL_REVIEW'; // no claim automatic screenshot equals valid actual image
 }
}catch(error){stats.outcome='HOLD';stats.failure=String(error.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,160);process.exitCode=1}
finally{clearInterval(operatorWatch);clearTimeout(watchdog);closing=true;try{ws?.close()}catch{}browser?.kill();await write();console.log(JSON.stringify({outcome:stats.outcome,failure:stats.failure,elapsedMs:stats.elapsedMs,steps:stats.steps,shots:stats.shots.map(x=>x.label)}));setTimeout(()=>process.exit(process.exitCode??0),2000).unref();}




















