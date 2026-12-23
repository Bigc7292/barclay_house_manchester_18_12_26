import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';

// Requires exclusive browser slot and verified production alias. Read the
// browser-public production key only in memory, strictly same-origin. Never
// save its value, a raw request URL, or a browser profile in evidence.
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const base='https://barclayhousemanchestergf.vercel.app';
const origin=new URL(base).origin;
if(args.approved!=='yes'||args.commit!=='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7'||args.deployment!=='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48'||!['baseline-tap','candidate-tap','candidate-native'].includes(args.case)||!args.out)throw Error('Approved exact baseline, case and new output directory required.');
const candidate=args.case!=='baseline-tap';
const tap=args.case!=='candidate-native';
const mobile=args.mobile==='yes';
const width=mobile?390:1360,height=mobile?844:850;
const out=path.resolve(args.out);
const port=Number(args.port??9580);
const sentinel='QA_LOCAL_PRODUCTION_ORIGIN_KEY_SENTINEL';
const sha=b=>createHash('sha256').update(b).digest('hex');
const dist=path.resolve('dist-qa');
const result={case:args.case,mode:mobile?'mobile':'desktop',commit:args.commit,deployment:args.deployment,epochUtc:new Date().toISOString(),candidateLocalIntercept:candidate,viewport:[width,height],events:[],requests:[],responses:{},intercepts:[],errors:[],status:'HOLD'};
let key, files=new Map();
if(candidate){
 const response=await fetch(base,{signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Cannot read exact live app document.');
 const html=await response.text();
 const script=[...html.matchAll(/<script[^>]*src="([^"]+\.js)"[^>]*>/g)].map(m=>new URL(m[1],base)).filter(u=>u.origin===origin);
 if(script.length!==1)throw Error('Expected one same-origin production entry script.');
 const r=await fetch(script[0],{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Could not read production entry script.');
 const js=await r.text();
 const keys=[...new Set(js.match(/AIza[A-Za-z0-9_-]{35}/g)??[])];
 if(keys.length!==1)throw Error('Expected one browser-public key in production entry script; fail closed.');
 key=keys[0];
 const index=await fs.readFile(path.join(dist,'index.html'));
 files.set('/',{bytes:index,type:'text/html; charset=utf-8'});
 for(const name of await fs.readdir(path.join(dist,'assets'))){
   if(!/\.(js|css)$/.test(name))continue;
   const bytes=await fs.readFile(path.join(dist,'assets',name));
   files.set('/assets/'+name,{bytes,type:name.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8'});
 }
 const containing=[...files].filter(([,f])=>f.bytes.includes(sentinel));
 if(containing.length!==1)throw Error('Expected exactly one candidate placeholder file.');
 const [keyPath,{bytes:keyBytes,type}]=containing[0];
 const src=keyBytes.toString('utf8');
 if(src.split(sentinel).length!==2)throw Error('Candidate key placeholder repeated.');
 // Record exact sentinel-bearing candidate hash, not key or patched payload.
 result.sentinelBundle={path:keyPath,sha256:sha(keyBytes),bytes:keyBytes.length};
 files.set(keyPath,{bytes:Buffer.from(src.replace(sentinel,key),'utf8'),type,containsKey:true});
}
await fs.mkdir(out,{recursive:false});
const start=Date.now(),deadline=start+95000;
const now=()=>Date.now()-start;
const sleep=t=>new Promise(r=>setTimeout(r,t));
const push=(kind,data={})=>result.events.push({kind,wall:now(),...data});
const write=()=>fs.writeFile(path.join(out,'qa.json'),JSON.stringify(result,null,2));
let proc,ws,seq=0,closed=false,fatal,stage='startup';
const pending=new Map(), requests=new Map();
function setFatal(e){if(!fatal)fatal=e}
function call(method,params={},ms=25000){
 if(fatal)throw Error(fatal);
 const limit=Math.max(1,Math.min(ms,deadline-Date.now()));
 return new Promise((resolve,reject)=>{const id=++seq;
 const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP_TIMEOUT '+method))},limit);
 pending.set(id,{ok:v=>{clearTimeout(timer);resolve(v)},bad:()=>{clearTimeout(timer);reject(Error('CDP_METHOD_ERROR '+method))}});
 ws.send(JSON.stringify({id,method,params}));});
}
async function wait(predicate,label,ms=65000){
 const until=Math.min(deadline,Date.now()+ms);
 while(Date.now()<until){if(fatal)throw Error(fatal);const found=result.events.find(predicate);if(found)return found;await sleep(30);}
 throw Error('TIMEOUT '+label);
}
async function evaluate(expr){
 const r=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:false});
 if(r.exceptionDetails)throw Error('HARNESS_EVAL_ERROR');return r.result?.value;
}
async function screenshot(label){
 const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},12000);
 await fs.writeFile(path.join(out,label+'.png'),Buffer.from(r.data,'base64'));
 push('screenshot',{label});
}
function observer(){
 const send=(kind,data={})=>{try{window.__bhqa(JSON.stringify({kind,t:performance.now(),...data}));}catch{}};
 let scheduled=false,prev='',map=null,firstReady=false,last=performance.now(),frames=[];
 function frame(t){frames.push(t-last);last=t;requestAnimationFrame(frame)}
 requestAnimationFrame(frame);window.__bhqaFrameStats=()=>{const f=frames.slice().sort((a,b)=>a-b);return {count:f.length,p95:f[Math.floor((f.length-1)*.95)],max:f.at(-1)}};
 function scan(){
   scheduled=false;
   const el=document.querySelector('#barclay-map-3d');
   if(map!==el){map=el;if(map){send('map-mount');map.addEventListener('gmp-steadychange',e=>send('steady',{steady:e.isSteady===true}));map.addEventListener('gmp-error',()=>send('map-error'))}else send('map-unmount')}
   const guard=document.querySelector('[data-testid="maps-project-startup"]');
   const q=new URLSearchParams(location.search);
   const scene=document.querySelector('[data-scene-ready]');
   const canvas=[...document.querySelectorAll('canvas')].filter(c=>c.getBoundingClientRect().width>0&&c.getBoundingClientRect().height>0);
   const btn=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Open standalone Building now');
   const header=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Building');
   const statuses=[...document.querySelectorAll('[role=status]')].map(x=>x.textContent.trim());
   const data={map:!!map,guard:!!guard,action:!!btn,header:!!header,scene:!!scene,ready:scene?.dataset.sceneReady==='true',canvasCount:canvas.length,building:q.get('space')==='building',loading:statuses.some(s=>/loading|preparing/i.test(s)),slow:!!guard&&/taking longer/i.test(guard.textContent)};
   const sig=JSON.stringify(data);
   if(sig!==prev){prev=sig;send('state',data)}
   if(data.building&&data.ready&&canvas.length&&!firstReady){firstReady=true;requestAnimationFrame(()=>requestAnimationFrame(()=>send('building-two-raf')))}
 }
 new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(scan)}}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['data-scene-ready','aria-pressed']});
 window.addEventListener('popstate',scan);
 document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&['Building','Open standalone Building now'].includes(b.textContent.trim())){send('app-click',{trusted:e.isTrusted,action:b.textContent.trim()});queueMicrotask(scan)}},true);
}
try{
 proc=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(out,'PRIVATE_PROFILE_NOT_ARCHIVED'),'--window-size='+width+','+height,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let target;for(let i=0;i<50;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1000)})).json()).find(t=>t.type==='page');if(target)break;}catch{}await sleep(200)}
 if(!target)throw Error('CDP not ready');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('CDP websocket error'))});
 ws.onmessage=e=>{
   if(closed)return;
   const m=JSON.parse(e.data),p=m.params??{};
   if(m.id){const waiter=pending.get(m.id);pending.delete(m.id);if(waiter)m.error?waiter.bad():waiter.ok(m.result);return}
   if(m.method==='Fetch.requestPaused'){
     const u=new URL(p.request.url),f=u.origin===origin&&files.get(u.pathname);
     const run=f?call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:f.type},{name:'Cache-Control',value:'no-store'}],body:f.bytes.toString('base64')}):call('Fetch.continueRequest',{requestId:p.requestId});
     if(f)result.intercepts.push({path:u.pathname,bytes:f.containsKey?null:f.bytes.length,sha256:f.containsKey?result.sentinelBundle.sha256:sha(f.bytes),sentinelBeforeMemorySubstitution:!!f.containsKey});
     void run.catch(()=>setFatal('local intercept failure'));return;
   }
   if(m.method==='Runtime.bindingCalled'&&p.name==='__bhqa'){try{const item=JSON.parse(p.payload);push(item.kind,item);if(item.kind==='map-error')setFatal('MAP_ERROR')}catch{}}
   if(m.method==='Network.requestWillBeSent'){const u=new URL(p.request.url);const grouped=u.origin===origin&&(u.pathname.endsWith('.glb')||u.pathname.endsWith('.bin'))?u.pathname:u.hostname;requests.set(p.requestId,{wall:now(),stage,grouped});}
   if(m.method==='Network.responseReceived'){const u=new URL(p.response.url),status=p.response.status,k=u.hostname+' '+status;result.responses[k]=(result.responses[k]??0)+1;
     if(u.hostname.includes('google')&&[401,403,429].includes(status))setFatal('GOOGLE HTTP '+status);
     const req=requests.get(p.requestId);if(req&&req.grouped.startsWith('/'))result.requests.push({...req,response:status});}
   if(m.method==='Network.loadingFailed'){const req=requests.get(p.requestId);if(req&&(req.grouped.startsWith('/')||req.grouped.includes('google')))result.requests.push({...req,finishWall:now(),cancelled:p.canceled===true,failed:true});}
   if(m.method==='Network.loadingFinished'){const req=requests.get(p.requestId);if(req&&req.grouped.startsWith('/'))result.requests.push({...req,finishWall:now(),encodedBytes:p.encodedDataLength});}
   if(m.method==='Runtime.consoleAPICalled'&&p.type==='error'){const msg=p.args?.map(a=>String(a.value??a.description??'')).join(' ')??'';if(/quota exceeded|REQUEST_DENIED|RefererNotAllowedMapError|ApiNotActivatedMapError/i.test(msg))setFatal('GOOGLE AUTH OR QUOTA');else result.errors.push({kind:'console-error',stage});}
   if(m.method==='Runtime.exceptionThrown')result.errors.push({kind:'runtime-exception',stage});
 };
 for(const method of ['Page.enable','Runtime.enable','Network.enable'])await call(method);
 if(candidate)await call('Fetch.enable',{patterns:[{urlPattern:base+'/*',requestStage:'Request'}]});
 await call('Runtime.addBinding',{name:'__bhqa'});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+observer.toString()+')()'});
 await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 if(mobile)await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 push('navigate');await call('Page.navigate',{url:base+'/'});
 const guard=await wait(e=>e.kind==='state'&&e.guard&&e.map&&e.header&&(!candidate||e.action),'startup guard/action');
 result.guardWall=guard.wall;
 if(tap){
   const label=candidate?'Open standalone Building now':'Building';
   // Evaluate the actual clickable element; no JS-triggered or synthetic DOM click.
   const point=await evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+');if(!b)return null;const r=b.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,w:r.width,h:r.height,hit:document.elementFromPoint(x,y)?.closest("button")===b}})()');
   if(!point?.hit||point.w<=0||point.h<=0)throw Error('Button not actually hit-testable');
   result.button={width:point.w,height:point.h};
   stage='tap';push('input');
   if(mobile){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   else {await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:point.x,y:point.y});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:point.x,y:point.y})}
   const input=result.events.find(e=>e.kind==='input');
   const click=await wait(e=>e.kind==='app-click'&&e.trusted&&e.wall>=input.wall,'trusted click',18000);
   const feedback=await wait(e=>e.kind==='state'&&e.wall>=click.wall&&!e.map&&e.building&&!e.guard,'native unmount and Building route',22000);
   const rendered=await wait(e=>e.kind==='building-two-raf'&&e.wall>=feedback.wall,'Building ready and two RAF',55000);
   result.timing={inputToTrustedClick:click.wall-input.wall,inputToFeedback:feedback.wall-input.wall,inputToUsableBuilding:rendered.wall-input.wall,documentInputToClickMs:click.t-guard.t,guardToInput:input.wall-guard.wall};
   result.overlapStates=result.events.filter(e=>e.kind==='state'&&e.map&&e.scene&&e.canvasCount>0).length;
   result.afterUnmountRequests=[...requests.values()].filter(r=>r.wall>feedback.wall&&r.grouped.includes('google')).length;
   await screenshot('building-ready');
 }else{
   const steady=await wait(e=>e.kind==='steady'&&e.steady,'native steady');
   const clear=await wait(e=>e.kind==='state'&&e.map&&!e.guard&&e.wall>=steady.wall,'guard clears',15000);
   result.timing={coldSteady:steady.wall,guardCleared:clear.wall,steadyToClear:clear.wall-steady.wall};
   await screenshot('native-ready');
 }
 result.frames=await evaluate('window.__bhqaFrameStats()');
 result.status='PENDING_VISUAL_REVIEW';
}catch(e){result.failure=String(e.message).replace(/https?:\/\/\S+/g,'[URL]').replace(/AIza[A-Za-z0-9_-]{35}/g,'[REDACTED]').slice(0,120);process.exitCode=1}
finally{closed=true;try{ws?.close()}catch{}proc?.kill();key=undefined;files.clear();result.elapsed=now();await write();console.log(JSON.stringify({status:result.status,failure:result.failure,timing:result.timing,elapsed:result.elapsed,case:result.case}));}
