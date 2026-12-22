import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';import {Gate,find,safePath,networkFailure,compileGate} from './gate-core.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
if(args.commit!=='d1eba2b7eed58e73b688eaf526a6590a2f371bb9'||args.deployment!=='dpl_7gNKLfThJYCo5G1pYQsHwDxaGogz'||args['run-approved']!=='yes'||!/^([a-f0-9]{40})$/.test(args.commit??'')||!/^dpl_[a-zA-Z0-9]+$/.test(args.deployment??'')||!['desktop','mobile'].includes(args.mode)||!args.out)throw Error('PREPARED ONLY. Requires explicit approved exact production deployment, --run-approved=yes --commit=<40hex> --deployment=dpl_... --mode=desktop|mobile --out=<new directory>. Confirm public alias separately.');
const baseline=args.baseline==='yes';if(baseline&&(args.commit!=='252c4517e5b141bf3dd29cc6f89ca5688635904f'||args.deployment!=='dpl_17tied8YjVM15ppHXdiWiNR5QTn4'))throw Error('Baseline identity mismatch');const mobile=args.mode==='mobile',w=mobile?390:1360,h=mobile?844:850,origin='https://barclayhousemanchestergf.vercel.app/',host=new URL(origin).hostname,port=mobile?9551:9550,out=path.resolve(args.out);
await fs.mkdir(out,{recursive:false}); // unique directory, refuse reuse
const g=new Gate(), start=Date.now(), deadline=start+90000, stats={deployment:args.deployment,commit:args.commit,mode:args.mode,baseline,viewport:[w,h],epochUtc:new Date(start).toISOString(),responses:{},assetRequests:[],errors:[],steps:[],shots:[],outcome:'HOLD'};
let browser,ws,seq=0,stage='startup',reqs=new Map(),pending=new Map(),closing=false;
const left=()=>Math.max(0,deadline-Date.now()),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const write=async()=>{stats.elapsedMs=Date.now()-start;stats.events=g.events;await fs.writeFile(path.join(out,'sanitized-qa.json'),JSON.stringify(stats,null,2));};
function stop(reason){g.fail(reason);for(const p of pending.values())p.reject(Error(reason));pending.clear();}
const operatorWatch=setInterval(async()=>{try{await fs.access(path.join(out,'STOP'));stop('OPERATOR_VISUAL_STOP');ws?.close();browser?.kill()}catch{}},500);operatorWatch.unref();
const watchdog=setTimeout(()=>{stop('HARD_90S_MODE_DEADLINE');ws?.close();browser?.kill();},90000);
function call(method,params={},maxMs=35000){if(g.fatal)throw Error(g.fatal);return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP_TIMEOUT '+method))},Math.max(1,Math.min(maxMs,left())));pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expr){const r=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:false},35000);if(r.exceptionDetails)throw Error('HARNESS_EVAL_EXCEPTION');return r.result?.value;}
async function shot(label,maxMs=30000){const s=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},maxMs);await fs.writeFile(path.join(out,label+'.png'),Buffer.from(s.data,'base64'));stats.shots.push({label,elapsedMs:Date.now()-start,eventSerial:g.serial});await write();console.log('SAMPLE',label,'ms',Date.now()-start);}
const step=(label,from,to,detail={})=>{stats.steps.push({label,wallMs:to.observedMs-from.observedMs,from:from.n,to:to.n,...detail});};
const latest=(es,kind,after=0,p=()=>true)=>es.slice().reverse().find(e=>e.kind===kind&&e.n>after&&p(e));
const awaitEvent=(kind,after,p,label,ms=55000)=>g.wait(es=>find(es,kind,after,p),Math.min(left(),ms),label);
// This function runs in the app document. No full DOM dumps, no request URLs or secrets.
function pageObserver(){
 const send=(kind,data={})=>{try{window.__bhqa(JSON.stringify({kind,t:performance.now(),...data}));}catch{}};
 let currentMap=null,scheduled=false,lastState='',prevReady=false,lastFrame=performance.now(),lastGapEmit=0,lastStateFrame='',phaseFrames=[];window.__gfFrames=phaseFrames;
 function rf(t){const dt=t-lastFrame;lastFrame=t;phaseFrames.push({t,dt});if(phaseFrames.length>12000)phaseFrames.shift();if(dt>250&&t-lastGapEmit>500){lastGapEmit=t;send('raf-gap',{duration:dt})}requestAnimationFrame(rf)};requestAnimationFrame(rf);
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
  const ready=!!document.querySelector('[data-scene-ready="true"]')&&q.get('space')==='building'&&canvas;if(ready&&!prevReady){requestAnimationFrame(()=>requestAnimationFrame(()=>send('baseline-ready-two-raf')))}prevReady=ready;const isReady=!!document.querySelector('[data-scene-ready="true"]');const joystick=!!document.querySelector('[aria-label="Walk joystick"]');const value={ready:isReady,space:q.get('space'),unit:q.get('unit'),walk:q.get('walk'),joystick,model:q.get('model'),preset:q.get('preset'),tod:q.get('tod'),map:!!m,canvas,guard,bad,statusLoading,width:innerWidth,coarse:matchMedia('(pointer:coarse)').matches,memory:navigator.deviceMemory??null};const frameKey=[isReady,q.get('walk'),joystick,q.get('preset')].join('|');if(isReady&&canvas&&frameKey!==lastStateFrame){lastStateFrame=frameKey;requestAnimationFrame(()=>requestAnimationFrame(()=>send('gf-state-two-raf',{walk:q.get('walk'),joystick,preset:q.get('preset'),ready:isReady})))}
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
 if(m.method==='Network.responseReceived'){const q=reqs.get(p.requestId),u=new URL(p.response.url),k=u.hostname+' '+p.response.status,counts=stats.responses[q?.stage??stage]??={};counts[k]=(counts[k]??0)+1;if(u.hostname==='keyhole-pa.googleapis.com'&&p.response.status===200&&[1,100,300,600].includes(counts[k]))g.add({kind:'tile-milestone',stage:q?.stage??stage,count:counts[k]});const bad=networkFailure(p.response.status,u.hostname,host);if(bad)stop(bad);if(q&&/\.(glb|bin|json)$/.test(q.path)&&q.host===host)stats.assetRequests.push({stage:q.stage,path:q.path,status:p.response.status});}
 if(m.method==='Network.loadingFinished'){const q=reqs.get(p.requestId);if(q&&q.host===host&&/\.(glb|bin|json)$/.test(q.path))stats.assetRequests.push({stage:q.stage,path:q.path,transferMs:(p.timestamp-q.start)*1000,encodedBytes:p.encodedDataLength});}
 if(m.method==='Runtime.exceptionThrown')stats.errors.push({stage,kind:'runtime-exception'});
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error'){const summary=p.args?.map(a=>String(a.value??a.description??'')).join(' ')??'';if(/quota exceeded|REQUEST_DENIED|ApiNotActivatedMapError|RefererNotAllowedMapError/i.test(summary))stop('GOOGLE_APP_AUTH_OR_QUOTA_ERROR');else stats.errors.push({stage,kind:'console-error'});}
 if(m.method==='Page.loadEventFired')g.add({kind:'document-load'});
 };
 for(const m of ['Page.enable','Runtime.enable','Network.enable'])await call(m);await call('Network.setBlockedURLs',{urls:['*maps.googleapis.com/*','*keyhole-pa.googleapis.com/*','*maps.gstatic.com/*']});
 await call('Runtime.addBinding',{name:'__bhqa'});await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+pageObserver.toString()+')()'});
 await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 async function click(label,texts){
  stage=label;const pick=await evaluate('(()=>{const texts='+JSON.stringify(texts)+';const e=Array.from(document.querySelectorAll("button")).find(e=>texts.includes(e.innerText.trim())&&e.getBoundingClientRect().width>0);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');
  if(!pick)throw Error('CONTROL_NOT_FOUND '+label);
  const from=g.add({kind:'click',label});if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pick.x,y:pick.y,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:pick.x,y:pick.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:pick.x,y:pick.y,button:'left',clickCount:1})}return from;
 }
 
 stage='g13-cold';const nav=g.add({kind:'navigate-g13-only'});
 await call('Page.navigate',{url:origin+'?space=lowergf&preset=g13_overview&tod=noon&model=project&unit=g13&walk=0'});
 const mount=await awaitEvent('state',nav.n,e=>e.space==='lowergf'&&e.unit==='g13'&&e.canvas,'G13 canvas',30000);step('g13-canvas',nav,mount);
 const ready=await awaitEvent('state',nav.n,e=>e.space==='lowergf'&&e.unit==='g13'&&e.ready&&e.canvas,'G13 actual scene-ready',35000);step('g13-scene-ready',nav,ready);
 const fr=await awaitEvent('gf-state-two-raf',nav.n,e=>e.ready,'G13 ready+2RAF proxy',35000);step('g13-ready+2RAF',nav,fr);await shot('01-g13-ready');
 async function frameSummary(label,fromT){const r=await evaluate('(()=>{const es=(window.__gfFrames||[]).filter(x=>x.t>='+Number(fromT)+');const ds=es.map(x=>x.dt).sort((a,b)=>a-b);return{n:ds.length,p95:ds[Math.floor(Math.max(0,ds.length-1)*.95)]??null,max:ds.at(-1)??null}})()');stats.steps.push({label:'frame-summary-'+label,...r});}
 const initialT=0;await frameSummary('cold',initialT);
 async function walkToggle(want,tag){const before=await evaluate('performance.now()');const a=await click(tag,[want?'Walk':'Exit Walk']);const state=await awaitEvent('state',a.n,e=>e.space==='lowergf'&&e.ready&&(want?e.walk==='1'&&e.joystick:e.walk!=='1'&&!e.joystick),tag+' actual route+joystick',20000);step(tag+'-UI-ack',a,state);const f=await awaitEvent('gf-state-two-raf',a.n,e=>want?e.walk==='1'&&e.joystick:e.walk!=='1'&&!e.joystick,tag+' two RAF',20000);step(tag+'-two-RAF',a,f);await shot(tag+'-first');await sleep(1000);await shot(tag+'-settled');await frameSummary(tag,before);return state;}
 await walkToggle(true,'02-enter-walk');
 if(mobile){
   const before=await evaluate('performance.now()');const pos=await evaluate('(()=>{const c=document.querySelector("canvas"),r=c.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');
   stage='03-touch-pinch';await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pos.x-25,y:pos.y,id:1},{x:pos.x+25,y:pos.y,id:2}]});for(let i=1;i<=5;i++){await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pos.x-25-5*i,y:pos.y,id:1},{x:pos.x+25+5*i,y:pos.y,id:2}]});await sleep(35)}await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(750);await shot('03-touch-pinch');await frameSummary('pinch',before);
 }
 await walkToggle(false,'04-exit-walk');await walkToggle(true,'05-warm-reenter-walk');
 stats.outcome='PENDING_VISUAL_REVIEW'; // no claim automatic screenshot equals valid actual image
}catch(error){stats.outcome='HOLD';stats.failure=String(error.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,160);process.exitCode=1}
finally{clearInterval(operatorWatch);clearTimeout(watchdog);closing=true;try{ws?.close()}catch{}browser?.kill();await write();console.log(JSON.stringify({outcome:stats.outcome,failure:stats.failure,elapsedMs:stats.elapsedMs,steps:stats.steps,shots:stats.shots.map(x=>x.label)}));setTimeout(()=>process.exit(process.exitCode??0),2000).unref();}











