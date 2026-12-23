import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {performance as wall} from 'node:perf_hooks';
import {CANONICAL as LOCK_BASE,DEPLOY as LOCK_DEPLOY,SOURCE,ORDER,BYTES,PREFIX,POLICY,SHA,SHELL,REFERENCE_PNG,isExpectedRenderer,argsStrict,assertShell,assertAsset,validatePlan,validateArm} from './matched-metrics.mjs';
const args=argsStrict(process.argv.slice(2),['approved','baseline','deployment','variant','mode','out','dist','source','asset','pair-id','order-index']);

const LIVE='https://barclayhousemanchestergf.vercel.app',CANONICAL='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7',DEPLOY='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48',ASSET='/hybrid/canonical-review/native-scene-v3-packed.glb';
if(args.approved!=='yes'||args.baseline!==CANONICAL||args.deployment!==DEPLOY||!['baseline','candidate'].includes(args.variant)||!['desktop','mobile'].includes(args.mode)||!args.out||!args.dist||!/^([a-f0-9]{40})$/.test(args.source??''))throw Error('Exact approved live origin identifiers and local source/build paths required.');
const orderIndex=Number(args['order-index']);
if(CANONICAL!==LOCK_BASE||DEPLOY!==LOCK_DEPLOY||args.source!==SOURCE||args.mode!=='desktop'||!args.asset||!args['pair-id']||!['0','1'].includes(args['order-index'])||ORDER[orderIndex]!==args.variant)throw Error('Exact paired arm contract required. Use the pair runner.');
const mobile=args.mode==='mobile',width=mobile?390:1360,height=mobile?844:850;
const pwPath=process.env.BH_PLAYWRIGHT_MODULE??'C:/Users/Alfa/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const require=createRequire(import.meta.url);const {chromium}=require(pwPath);
const dist=path.resolve(args.dist),out=path.resolve(args.out);
if(path.basename(out)!==args.variant)throw Error('PAIR_OUTPUT_VARIANT_MISMATCH');
const plan=JSON.parse(await fs.readFile(path.join(path.dirname(out),'predeclared-plan.json'),'utf8'));
validatePlan(plan,{pairId:args['pair-id'],variant:args.variant,orderIndex});
assertShell(dist);
if(orderIndex===1){
 const prior=JSON.parse(await fs.readFile(path.join(path.dirname(out),'baseline','sanitized.json'),'utf8'));
 if(prior.status!=='ARM_PASS'||!prior.teardown?.contextClosed||!prior.teardown?.browserClosed)throw Error('BASELINE_NOT_PASSED');
 validateArm(prior,{variant:'baseline',orderIndex:0,pairId:args['pair-id'],prefixSha:plan.prefixSha.baseline});
}
await fs.mkdir(out,{recursive:false});
const sha=b=>createHash('sha256').update(b).digest('hex');
const report={baseline:CANONICAL,deployment:DEPLOY,source:args.source,variant:args.variant,mode:args.mode,pairId:args['pair-id'],orderIndex,policy:POLICY,viewport:[width,height],playwright:require(path.join(pwPath,'package.json')).version,localIntercept:true,epochUtc:new Date().toISOString(),stages:[],intercepts:[],responses:{},nativeTransfers:[],errors:[],status:'HOLD'};
const start=wall.now(),deadline=start+100000,elapsed=()=>Math.round(wall.now()-start);
const remaining=(ms)=>Math.max(1,Math.min(ms,deadline-wall.now()));
const redact=e=>String(e?.message??e).replace(/https?:\/\/\S+/g,'[URL]').replace(/AIza[A-Za-z0-9_-]{35}/g,'[REDACTED]').split('\n')[0].slice(0,140);
const write=()=>fs.writeFile(path.join(out,'sanitized.json'),JSON.stringify(report,null,2));
const sentinel='QA_LOCAL_PRODUCTION_ORIGIN_KEY_SENTINEL';
let browser,context,page,kill,fatal,stage='setup',files=new Map();
const candidate=await fs.readFile(path.resolve(args.asset));
const EXPECTED=SHA[args.variant];
const prefixSha=assertAsset(args.variant,candidate);
if(prefixSha!==plan.prefixSha[args.variant])throw Error('PREFIX_SHA_MISMATCH');
report.assetLocalIntercept={sha256:EXPECTED,prefixSha,bytes:candidate.length,requests:[],transportPolicy:POLICY};
// Same published origin trusted browser-public key; only substitution in
// process memory for matching app-shell bundles. Never persist key/payload.
async function localFiles(){
 const h=await fetch(LIVE,{signal:AbortSignal.timeout(10000)});if(!h.ok)throw Error('LIVE_ENTRY_HTTP');
 const html=await h.text();
 const urls=[...html.matchAll(/<script[^>]*src="([^"]+\.js)"[^>]*>/g)].map(x=>new URL(x[1],LIVE)).filter(u=>u.origin===LIVE);
 if(urls.length!==1)throw Error('LIVE_ENTRY_NOT_UNIQUE');
 const res=await fetch(urls[0],{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('LIVE_JS_HTTP');
 const raw=await res.text();const keys=[...new Set(raw.match(/AIza[A-Za-z0-9_-]{35}/g)??[])];if(keys.length!==1)throw Error('LIVE_KEY_NOT_UNIQUE');
 files.set('/',{body:await fs.readFile(path.join(dist,'index.html')),type:'text/html'});
 for(const name of await fs.readdir(path.join(dist,'assets')))if(/\.(js|css)$/.test(name))files.set('/assets/'+name,{body:await fs.readFile(path.join(dist,'assets',name)),type:name.endsWith('.js')?'text/javascript':'text/css'});
 const matched=[...files].filter(([,f])=>f.body.includes(sentinel));if(matched.length!==1||matched[0][1].body.toString().split(sentinel).length!==2)throw Error('SENTINEL_NOT_UNIQUE');
  const [p,f]=matched[0];report.sentinelBundle={path:p,sha256:sha(f.body),bytes:f.body.length};
 const priorShell=SHELL;
 for(const [p,digest] of Object.entries(priorShell))if(!files.has(p)||sha(files.get(p).body)!==digest)throw Error('PRIOR_SHELL_MISMATCH');
 report.priorShellBytesMatch=true;
 f.body=Buffer.from(f.body.toString().replace(sentinel,keys[0]));f.containsKey=true;
}
function observer(){
 if(window!==window.top)return;
 const attach=[];let dropped=0;window.__bhNativeAttachTrace=e=>{if(attach.length<512)attach.push(e);else dropped++};window.__bhNativeAttachSnapshot=()=>({events:attach.slice(),dropped});
 const q={events:[],frames:[],seq:0,lastMap:null,historyCalls:0,cameraUrlChanges:0,cameraEvents:0,nativeMounts:0,dropped:{events:0,frames:0},observers:{longtask:false,resource:false}};window.__bhSpeedQA=q;
 const send=(kind,data={})=>{if(q.events.length<5000)q.events.push({id:++q.seq,kind,t:performance.now(),...data});else q.dropped.events++};
 let prev=null;function loop(t){if(prev!==null){if(q.frames.length<20000)q.frames.push({t,dt:t-prev});else q.dropped.frames++}prev=t;requestAnimationFrame(loop)}requestAnimationFrame(loop);
 const replace=history.replaceState.bind(history);history.replaceState=function(...args){const old=new URLSearchParams(location.search).get('camera');const ret=replace(...args);q.historyCalls++;if(new URLSearchParams(location.search).get('camera')!==old)q.cameraUrlChanges++;return ret};
 function scan(){
  const map=document.querySelector('gmp-map-3d');if(map!==q.lastMap){if(q.lastMap)send('native-unmount');q.lastMap=map;if(map){q.nativeMounts++;send('native-mount');map.addEventListener('gmp-steadychange',e=>send('steady',{steady:e.isSteady===true,eventAt:e.timeStamp}),{passive:true});map.addEventListener('gmp-error',()=>send('map-error'),{passive:true});for(const n of ['gmp-centerchange','gmp-headingchange','gmp-tiltchange','gmp-rangechange'])map.addEventListener(n,()=>{q.cameraEvents++},{passive:true});}}
 }
 new MutationObserver(scan).observe(document,{childList:true,subtree:true});
 document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b)send('click',{trusted:e.isTrusted,label:b.textContent.trim().slice(0,60)})},true);
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>=50)send('longtask',{duration:e.duration,at:e.startTime})}).observe({type:'longtask',buffered:true});q.observers.longtask=true}catch{}
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.name.includes('/hybrid/canonical-review/native-scene-v3-packed.glb'))send('native-resource',{start:e.startTime,end:e.responseEnd,decodedBytes:e.decodedBodySize,status:e.responseStatus,initiator:e.initiatorType})}}).observe({type:'resource',buffered:true});q.observers.resource=true}catch{}
}
function state(){return page.evaluate(()=>{
 const q=new URLSearchParams(location.search),map=document.querySelector('gmp-map-3d'),scene=document.querySelector('main [data-scene-ready]');
 const visible=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const o=window.__bhSpeedQA;
 return {space:q.get('space'),model:q.get('model'),preset:q.get('preset'),tod:q.get('tod'),walk:q.get('walk'),native:!!map,guard:!!document.querySelector('[data-testid="maps-project-startup"]'),ready:scene?.dataset.sceneReady==='true',canvas:[...document.querySelectorAll('main canvas')].filter(visible).length,pose:map&&Number.isFinite(map.range)&&map.range>0?{heading:Math.round(map.heading??0),tilt:Math.round(map.tilt??0),range:Math.round(map.range)}:null,t:performance.now(),historyCalls:o?.historyCalls??0,cameraUrlChanges:o?.cameraUrlChanges??0,cameraEvents:o?.cameraEvents??0,nativeMounts:o?.nativeMounts??0};
})}
async function waitState(label,fn,ms){const end=wall.now()+remaining(ms);while(wall.now()<end){if(fatal)throw Error(fatal);const s=await state();if(fn(s))return s;await new Promise(r=>setTimeout(r,180))}throw Error('STATE_TIMEOUT '+label)}
async function steady(since,ms){
 const end=wall.now()+remaining(ms);
 while(wall.now()<end){
  if(fatal)throw Error(fatal);
  const e=await page.evaluate(since=>window.__bhSpeedQA.events.filter(x=>x.kind==='steady'&&x.t>=since).at(-1),since);
  if(stage==='cold-native'&&elapsed()-(report.lastPartialAt??0)>1500){report.lastPartialAt=elapsed();report.partial=await summary(0);await write()}
  const s=await state();if(e?.steady&&s.native&&!s.guard&&s.pose)return{event:e,state:s};await new Promise(r=>setTimeout(r,180));
 }
 throw Error('NATIVE_STEADY_TIMEOUT');
}
function summary(since,includeFrames=false){return page.evaluate(({since,includeFrames})=>{const e=window.__bhSpeedQA;const rows=e.frames.filter(x=>x.t>=since);const f=rows.map(x=>x.dt).sort((a,b)=>a-b);return {nativeAttach:window.__bhNativeAttachSnapshot?.(),events:e.events.filter(x=>x.t>=since),dropped:e.dropped,observers:e.observers,frames:{n:f.length,p95:f[Math.floor((f.length-1)*.95)]??null,max:f.at(-1)??null,above250:f.filter(x=>x>250).length},...(includeFrames?{frameIntervals:rows}:{})}}, {since,includeFrames})}
async function screenshot(name){const b=await page.screenshot({path:path.join(out,name+'.png'),timeout:remaining(8000)});report.screenshotSha=sha(b);if(report.screenshotSha!==REFERENCE_PNG)throw Error('REFERENCE_VISUAL_MISMATCH')}
async function save(row,since){try{row.after=await state();row.trace=await summary(since,true)}catch{}report.stages.push(row);await write();console.log(JSON.stringify({stage:row.name,result:row.result,timing:row.timing,reason:row.reason}));}
try{

 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,timeout:remaining(18000),args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter']});
 report.browserVersion=browser.version();kill=setTimeout(()=>{void browser.close().catch(()=>{})},remaining(100000));
 try{const sys=await browser.newBrowserCDPSession();const info=await sys.send('SystemInfo.getInfo');report.renderer=info.gpu?.auxAttributes?.glRenderer??null;await sys.detach()}catch{}
 if(!isExpectedRenderer(report.renderer))throw Error('HARDWARE_RENDERER_MISMATCH_BEFORE_GOOGLE');
 context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,locale:'en-GB'});
 page=await context.newPage();
 await page.goto('about:blank');
 if(await page.evaluate(()=>1+1)!==2)throw Error('CDP_HEALTH_FAILURE');
 const health=await context.newCDPSession(page);await health.send('Runtime.enable');await health.detach();report.health='PASS';await write();
 await localFiles();await page.addInitScript(observer);
 await page.route(LIVE+'/**',async route=>{const u=new URL(route.request().url());
 if(u.pathname===ASSET){
   const r=route.request().headers()['range']??null;
   if(u.search||!['bytes=0-196607',null].includes(r)||report.assetLocalIntercept.requests.some(x=>x.range===r)){fatal='UNEXPECTED_MODEL_REQUEST';await route.abort();return;}
   const body=r?candidate.subarray(0,PREFIX):candidate,status=r?206:200;
   const headers={'cache-control':'no-store','accept-ranges':'bytes','content-length':String(body.length),'content-type':'model/gltf-binary'};
   if(r)headers['content-range']='bytes 0-196607/'+candidate.length;
   const rec={range:r,status,bytes:body.length,sha256:sha(body),observedWall:elapsed()};report.assetLocalIntercept.requests.push(rec);
   await route.fulfill({status,headers,body});rec.fulfilledWall=elapsed();return;
 }
 const f=files.get(u.pathname);if(!f)return route.continue();report.intercepts.push({path:u.pathname,bytes:f.containsKey?null:f.body.length,sha256:f.containsKey?report.sentinelBundle.sha256:sha(f.body)});return route.fulfill({status:200,contentType:f.type,headers:{'cache-control':'no-store'},body:f.body})});
 page.on('pageerror',()=>report.errors.push({stage,kind:'pageerror'}));
 page.on('console',m=>{if(m.type()==='error'){const t=m.text();if(/quota exceeded|REQUEST_DENIED|RefererNotAllowedMapError|ApiNotActivatedMapError/i.test(t))fatal='GOOGLE_AUTH_OR_QUOTA';report.errors.push({stage,kind:'console-error',authOrQuota:!!fatal})}});
 page.on('response',res=>{const u=new URL(res.url()),code=res.status(),k=u.hostname+' '+code;report.responses[k]=(report.responses[k]??0)+1;if(u.origin===LIVE&&u.pathname===ASSET)report.nativeTransfers.push({stage,code,bytes:Number(res.headers()['content-length'])||null,range:res.headers()['content-range']??null});if(/google/i.test(u.hostname)&&[401,403,429].includes(code))fatal='GOOGLE_HTTP_'+code;});
 page.on('requestfailed',req=>{const u=new URL(req.url());report.errors.push({stage,kind:'requestfailed',host:u.hostname,cancelled:/aborted/i.test(req.failure()?.errorText??'')});});
 stage='cold-native';const cold={name:stage,result:'HOLD'};const nav=elapsed();
 await page.goto(LIVE+'/',{waitUntil:'domcontentloaded',timeout:remaining(20000)});
 try{const g=await waitState('startup-guard',s=>s.native&&s.guard,20000);cold.guardWall=elapsed()-nav;cold.guard=g;const n=await steady(0,68000);cold.timing={navToSteady:Math.round(n.event.t),navToReleased:elapsed()-nav,eventToObservedGuardClear:n.state.t-n.event.t};cold.knownPose=n.state.pose;await screenshot('cold-native');cold.result='PASS';}catch(e){cold.reason=redact(e)}
 await save(cold,0);
 if(fatal)throw Error(fatal);
 report.metrics=validateArm(report,{variant:args.variant,orderIndex,pairId:args['pair-id'],prefixSha});
 report.status='ARM_PASS';
}catch(e){report.reason=redact(e)}
finally{clearTimeout(kill);let contextClosed=!context,browserClosed=!browser;try{await context?.close();contextClosed=true}catch{}try{await browser?.close();browserClosed=true}catch{}files.clear();report.teardown={contextClosed,browserClosed};if(!contextClosed||!browserClosed){report.status='HOLD';report.reason='TEARDOWN_INCOMPLETE'}report.elapsed=elapsed();await write();console.log(JSON.stringify({variant:report.variant,mode:report.mode,status:report.status,elapsed:report.elapsed,reason:report.reason,stages:report.stages.map(s=>[s.name,s.result,s.timing,s.reason])}));if(report.status!=='ARM_PASS')process.exitCode=1}
