import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import path from 'node:path';import {spawn} from 'node:child_process';import {Gate,find,safePath,networkFailure,compileGate} from './gate-core.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
if(args['run-approved']!=='yes'||!/^([a-f0-9]{40})$/.test(args.commit??'')||!/^dpl_[a-zA-Z0-9]+$/.test(args.deployment??'')||!['desktop','mobile'].includes(args.mode)||!args.out)throw Error('PREPARED ONLY. Requires explicit approved exact production deployment, --run-approved=yes --commit=<40hex> --deployment=dpl_... --mode=desktop|mobile --out=<new directory>. Confirm public alias separately.');
const baseline=false;if(args.commit!=='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7'||args.deployment!=='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48'||args.mode!=='desktop'||!['baseline','batch'].includes(args.asset))throw Error('Explicit exact live V3 A/B identity and desktop required');if(baseline&&(args.commit!=='252c4517e5b141bf3dd29cc6f89ca5688635904f'||args.deployment!=='dpl_17tied8YjVM15ppHXdiWiNR5QTn4'))throw Error('Baseline identity mismatch');const mobile=false,w=mobile?390:1360,h=mobile?844:850,origin='https://barclayhousemanchestergf.vercel.app/',host=new URL(origin).hostname,port=args.asset==='baseline'?9561:9562,out=path.resolve(args.out);
const PK='/hybrid/canonical-review/native-scene-v3-packed.glb',uri=new URL(PK,origin).href;
const assetPath=args.asset==='baseline'?'C:/Users/Alfa/bh-main-canonical-v3/public/hybrid/canonical-review/native-scene-v3-packed.glb':'C:/Users/Alfa/work_personal/01_Active/Nearly_Complete/barclay_house/REVIEW_NATIVE_STATIC_BATCH_2026-12-23/native-scene-v3-static-batched-exact-budget.glb';
const body=await fs.readFile(assetPath);const sha=createHash('sha256').update(body).digest('hex');const want=args.asset==='baseline'?'6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03':'5cbba56025870bf9ea1d7919ed180da46a32ec0e1ed6fa04e19cf2ffeb7ad779';
if(sha!==want||body.length!==22511836||body.readUInt32LE(8)!==body.length||body.readUInt32LE(12)+28>196608)throw Error('Exact candidate body/prefix invalid');
const encoded={prefix:body.subarray(0,196608).toString('base64'),full:body.toString('base64')};
await fs.mkdir(out,{recursive:false}); // unique directory, refuse reuse
const g=new Gate(), start=Date.now(), deadline=start+120000, stats={deployment:args.deployment,commit:args.commit,mode:args.mode,baseline,viewport:[w,h],epochUtc:new Date(start).toISOString(),responses:{},assetRequests:[],errors:[],steps:[],shots:[],outcome:'HOLD',assetCase:args.asset,assetSha256:sha,assetLength:body.length,intercepts:[]};
let browser,ws,seq=0,stage='startup',reqs=new Map(),pending=new Map(),closing=false;
const left=()=>Math.max(0,deadline-Date.now()),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const write=async()=>{stats.elapsedMs=Date.now()-start;stats.events=g.events;await fs.writeFile(path.join(out,'sanitized-qa.json'),JSON.stringify(stats,null,2));};
function stop(reason){g.fail(reason);for(const p of pending.values())p.reject(Error(reason));pending.clear();}
const operatorWatch=setInterval(async()=>{try{await fs.access(path.join(out,'STOP'));stop('OPERATOR_VISUAL_STOP');ws?.close();browser?.kill()}catch{}},500);operatorWatch.unref();
const watchdog=setTimeout(()=>{stop('HARD_120S_MODE_DEADLINE');ws?.close();browser?.kill();},120000);
function call(method,params={},maxMs=35000){if(g.fatal)throw Error(g.fatal);return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP_TIMEOUT '+method))},Math.max(1,Math.min(maxMs,left())));pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expr){const r=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:false},35000);if(r.exceptionDetails)throw Error('HARNESS_EVAL_EXCEPTION');return r.result?.value;}
async function shot(label,maxMs=30000){const s=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},maxMs);await fs.writeFile(path.join(out,label+'.png'),Buffer.from(s.data,'base64'));stats.shots.push({label,elapsedMs:Date.now()-start,eventSerial:g.serial});await write();console.log('SAMPLE',label,'ms',Date.now()-start);}
const step=(label,from,to,detail={})=>{stats.steps.push({label,wallMs:to.observedMs-from.observedMs,from:from.n,to:to.n,...detail});};
const latest=(es,kind,after=0,p=()=>true)=>es.slice().reverse().find(e=>e.kind===kind&&e.n>after&&p(e));
const awaitEvent=(kind,after,p,label,ms=55000)=>g.wait(es=>find(es,kind,after,p),Math.min(left(),ms),label);
// This function runs in the app document. No full DOM dumps, no request URLs or secrets.
function pageObserver(){
 const send=(kind,data={})=>{try{window.__bhqa(JSON.stringify({kind,t:performance.now(),...data}));}catch{}};
 let currentMap=null,scheduled=false,lastState='',prevReady=false,lastFrame=performance.now(),lastGapEmit=0;window.__abFrames=[];
 function rf(t){const dt=t-lastFrame;lastFrame=t;window.__abFrames.push(dt);if(dt>250&&t-lastGapEmit>500){lastGapEmit=t;send('raf-gap',{duration:dt})}requestAnimationFrame(rf)};requestAnimationFrame(rf);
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
  const ready=!!document.querySelector('[data-scene-ready="true"]')&&q.get('space')==='building'&&canvas;if(ready&&!prevReady){requestAnimationFrame(()=>requestAnimationFrame(()=>send('baseline-ready-two-raf')))}prevReady=ready;const native=m?.matches?.('gmp-map-3d')?m:(m?.querySelector?.('gmp-map-3d')??document.querySelector('gmp-map-3d'));const pose=native&&Number.isFinite(native.heading)?{heading:Math.round(native.heading),tilt:Math.round(native.tilt??0),range:Math.round(native.range??0)}:null;const marker=Array.from(document.querySelectorAll('canvas')).find(c=>c.getBoundingClientRect().width>0)?.dataset;const value={marker:{externalLoad:marker?.externalLoad,externalReview:marker?.externalReview,reviewSpeed:marker?.reviewSpeed},pose,ready,space:q.get('space'),model:q.get('model'),preset:q.get('preset'),tod:q.get('tod'),map:!!m,canvas,guard,bad,statusLoading,width:innerWidth,coarse:matchMedia('(pointer:coarse)').matches,memory:navigator.deviceMemory??null};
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
 if(m.method==='Fetch.requestPaused'){
   (async()=>{if(p.request.url!==uri||p.request.method!=='GET')throw Error('Unexpected intercepted request');const h=Object.entries(p.request.headers??{}).find(([k])=>k.toLowerCase()==='range')?.[1];if(h&&h!=='bytes=0-196607')throw Error('Unexpected native Range request');const range=!!h,n=range?196608:body.length;const headers=[{name:'Content-Type',value:'model/gltf-binary'},{name:'Content-Length',value:String(n)},{name:'Accept-Ranges',value:'bytes'},{name:'Cache-Control',value:'no-store'}];if(range)headers.push({name:'Content-Range',value:'bytes 0-196607/22511836'});const mark=g.add({kind:'intercept-start',range,bytes:n});await call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:range?206:200,responsePhrase:range?'Partial Content':'OK',responseHeaders:headers,body:range?encoded.prefix:encoded.full},35000);stats.intercepts.push({stage,range,bytes:n,ms:Date.now()-mark.observedMs,sha256:range?createHash('sha256').update(body.subarray(0,196608)).digest('hex'):sha});g.add({kind:'intercept-complete',range,bytes:n});})().catch(()=>stop('INTERCEPT_FAILED_OR_UNSUPPORTED'));return;
 }
 if(m.method==='Runtime.bindingCalled'&&p.name==='__bhqa'){try{const item=JSON.parse(p.payload);g.add(item);if(item.kind==='map-error'||(item.kind==='state'&&item.bad))stop('APP_REPORTED_ERROR');}catch{}}
 if(m.method==='Network.requestWillBeSent'){const u=new URL(p.request.url);reqs.set(p.requestId,{host:u.hostname,path:safePath(p.request.url,host),stage,start:p.timestamp});}
 if(m.method==='Network.responseReceived'){const q=reqs.get(p.requestId),u=new URL(p.response.url),k=u.hostname+' '+p.response.status,counts=stats.responses[q?.stage??stage]??={};counts[k]=(counts[k]??0)+1;if(u.hostname==='keyhole-pa.googleapis.com'&&p.response.status===200&&[1,100,300,600].includes(counts[k]))g.add({kind:'tile-milestone',stage:q?.stage??stage,count:counts[k]});const bad=networkFailure(p.response.status,u.hostname,host);if(bad)stop(bad);if(q&&/\.(glb|bin|json)$/.test(q.path)&&q.host===host)stats.assetRequests.push({stage:q.stage,path:q.path,status:p.response.status,contentLength:Number(p.response.headers?.['content-length']??p.response.headers?.['Content-Length'])||null,contentRange:String(p.response.headers?.['content-range']??p.response.headers?.['Content-Range']??'').replace(/[^0-9a-z /-]/g,'')});}
 if(m.method==='Network.loadingFinished'){const q=reqs.get(p.requestId);if(q&&q.host===host&&/\.(glb|bin|json)$/.test(q.path))stats.assetRequests.push({stage:q.stage,path:q.path,transferMs:(p.timestamp-q.start)*1000,encodedBytes:p.encodedDataLength});}
 if(m.method==='Runtime.exceptionThrown')stats.errors.push({stage,kind:'runtime-exception'});
 if(m.method==='Runtime.consoleAPICalled'&&p.type==='error'){const summary=p.args?.map(a=>String(a.value??a.description??'')).join(' ')??'';if(/quota exceeded|REQUEST_DENIED|ApiNotActivatedMapError|RefererNotAllowedMapError/i.test(summary))stop('GOOGLE_APP_AUTH_OR_QUOTA_ERROR');else stats.errors.push({stage,kind:'console-error'});}
 if(m.method==='Page.loadEventFired')g.add({kind:'document-load'});
 };
 for(const m of ['Page.enable','Runtime.enable','Network.enable'])await call(m);await call('Fetch.enable',{patterns:[{urlPattern:uri,requestStage:'Request'}]});
 await call('Runtime.addBinding',{name:'__bhqa'});await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+pageObserver.toString()+')()'});
 await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 async function click(label,texts){
  stage=label;const pick=await evaluate('(()=>{const texts='+JSON.stringify(texts)+';const e=Array.from(document.querySelectorAll("button")).find(e=>texts.includes(e.innerText.trim())&&e.getBoundingClientRect().width>0);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()');
  if(!pick)throw Error('CONTROL_NOT_FOUND '+label);
  const from=g.add({kind:'click',label});if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pick.x,y:pick.y,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await call('Input.dispatchMouseEvent',{type:'mousePressed',x:pick.x,y:pick.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:pick.x,y:pick.y,button:'left',clickCount:1})}return from;
 }
 stage='bare-default';const nav=g.add({kind:'navigate-bare'});await call('Page.navigate',{url:origin});
 const state=await awaitEvent('state',nav.n,e=>e.map&&e.model==='project','bare project state',70000);
 // One optional compositor sample at 100 successful tiles, without Runtime.evaluate; no repeated sample retry.
 const initialSignal=await g.wait(es=>find(es,'steady',nav.n,e=>e.steady)||find(es,'tile-milestone',nav.n,e=>e.count>=100),Math.min(left(),65000),'first streaming/steady signal');
 if(initialSignal.kind==='tile-milestone'&&!find(g.events,'steady',nav.n,e=>e.steady)){try{await shot('00-streaming-sample',12000)}catch(err){stats.errors.push({stage,kind:'early-compositor-sample-unavailable',reason:String(err.message).slice(0,100)});if(g.fatal)throw err}}
 const steady=await awaitEvent('steady',nav.n,e=>e.steady,'initial native steady',70000);step('cold-bare-project-steady',nav,steady);await g.wait(es=>latest(es,'state',nav.n,e=>e.map&&e.model==='project'&&!e.guard),Math.min(left(),12000),'native startup guard released');const pk='/hybrid/canonical-review/native-scene-v3-packed.glb';if(!stats.intercepts.some(x=>x.range&&x.bytes===196608)||!stats.intercepts.some(x=>!x.range&&x.bytes===22511836&&x.sha256===sha)||stats.assetRequests.some(a=>a.path==='/hybrid/project-side-rear-geometry-v4.glb'))throw Error('NATIVE_INTERCEPT_UNPROVEN_OR_FALLBACK');await shot('01-bare-project');

 const frames=await evaluate("(()=>{const ds=(window.__abFrames||[]).filter(x=>Number.isFinite(x)).sort((a,b)=>a-b);return{n:ds.length,p95:ds[Math.floor(Math.max(0,ds.length-1)*.95)]??null,max:ds.at(-1)??null}})()");stats.framesCold=frames;
 async function selectorClick(selector,label){stage=label;const p=await evaluate('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');if(!el)return null;const r=el.getBoundingClientRect();if(!r.width||!r.height)return null;return{x:r.x+r.width/2,y:r.y+r.height/2}})()');if(!p)throw Error('CONTROL_NOT_FOUND '+label);const a=g.add({kind:'click',label});await call('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});return a}
 await selectorClick('[aria-label="Expand Look controls (drag to move)"]','open-look');await sleep(200);
 const pos=await evaluate("(()=>{const e=document.querySelector('[aria-label=\\\"Zoom in\\\"]'),r=e?.getBoundingClientRect();return r?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()");if(!pos)throw Error('ZOOM_CONTROL_UNAVAILABLE');const close=g.add({kind:'gesture',label:'native-close'});stage='native-close';await call('Input.dispatchMouseEvent',{type:'mousePressed',x:pos.x,y:pos.y,button:'left',clickCount:1});await sleep(800);await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:pos.x,y:pos.y,button:'left',clickCount:1});const st=await awaitEvent('steady',close.n,e=>e.steady,'native close steady',15000);step('native-close-steady',close,st);await shot('02-native-close');
 await selectorClick('[aria-label="Retract Look controls"]','retract-look');await click('expand-controls',['Controls']);await sleep(200);
 const a=await click('aerial',['Aerial']);const st2=await awaitEvent('steady',a.n,e=>e.steady,'aerial steady',15000);step('aerial-steady',a,st2);await shot('03-native-roof');
 // Optional rear/side proof is deliberately omitted unless actually visible in Aerial screenshot; no additional speculative rotations.
 stats.outcome='PENDING_VISUAL_REVIEW'; // no claim automatic screenshot equals valid actual image
}catch(error){stats.outcome='HOLD';stats.failure=String(error.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,160);process.exitCode=1}
finally{clearInterval(operatorWatch);clearTimeout(watchdog);closing=true;try{ws?.close()}catch{}browser?.kill();await write();console.log(JSON.stringify({outcome:stats.outcome,failure:stats.failure,elapsedMs:stats.elapsedMs,steps:stats.steps,shots:stats.shots.map(x=>x.label)}));setTimeout(()=>process.exit(process.exitCode??0),2000).unref();}





















