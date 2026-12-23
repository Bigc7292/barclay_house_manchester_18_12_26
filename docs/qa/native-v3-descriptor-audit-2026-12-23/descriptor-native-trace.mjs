import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {performance as wall} from 'node:perf_hooks';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const LIVE='https://barclayhousemanchestergf.vercel.app',CANONICAL='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7',DEPLOY='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48',ASSET='/hybrid/canonical-review/native-scene-v3-packed.glb';
if(args.approved!=='yes'||args.baseline!==CANONICAL||args.deployment!==DEPLOY||!['baseline','candidate'].includes(args.variant)||!['desktop','mobile'].includes(args.mode)||!args.out||!args.dist||!/^([a-f0-9]{40})$/.test(args.source??''))throw Error('Exact approved live origin identifiers and local source/build paths required.');
if(args.variant!=='candidate'||args.source!=='e845a21807a933e4385c2ce4ea039909fb1492ba'||args.mode!=='desktop'||!args.asset)throw Error('Exact trace source, desktop and local asset required.');
const mobile=args.mode==='mobile',width=mobile?390:1360,height=mobile?844:850;
const pwPath=process.env.BH_PLAYWRIGHT_MODULE??'C:/Users/Alfa/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const require=createRequire(import.meta.url);const {chromium}=require(pwPath);
const dist=path.resolve(args.dist),out=path.resolve(args.out);await fs.mkdir(out,{recursive:false});
const sha=b=>createHash('sha256').update(b).digest('hex');
const report={baseline:CANONICAL,deployment:DEPLOY,source:args.source,variant:args.variant,mode:args.mode,viewport:[width,height],playwright:require(path.join(pwPath,'package.json')).version,localIntercept:true,epochUtc:new Date().toISOString(),stages:[],intercepts:[],responses:{},nativeTransfers:[],errors:[],status:'HOLD'};
const start=wall.now(),deadline=start+100000,elapsed=()=>Math.round(wall.now()-start);
const remaining=(ms)=>Math.max(1,Math.min(ms,deadline-wall.now()));
const redact=e=>String(e?.message??e).replace(/https?:\/\/\S+/g,'[URL]').replace(/AIza[A-Za-z0-9_-]{35}/g,'[REDACTED]').split('\n')[0].slice(0,140);
const write=()=>fs.writeFile(path.join(out,'sanitized.json'),JSON.stringify(report,null,2));
const sentinel='QA_LOCAL_PRODUCTION_ORIGIN_KEY_SENTINEL';
let browser,context,page,kill,fatal,stage='setup',files=new Map();
const candidate=await fs.readFile(path.resolve(args.asset));
const EXPECTED='523cfe7b9751a83d808b5328f0ac6cc3c88ca037389d6c693f9f8e2ce3123125';
if(candidate.length!==22511836||sha(candidate)!==EXPECTED)throw Error('EXACT_ASSET_MISMATCH');
report.assetLocalIntercept={sha256:EXPECTED,bytes:candidate.length,requests:[],priorBaselineSource:'e845a21807a933e4385c2ce4ea039909fb1492ba',priorBaselineReport:'0d92219bad328537b06854c52fff2d130388f196',transportComparable:false};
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
 const priorShell={'/':'2e3489e0a81d638a7bdec09af5c5a3e11c518ae1a466fcd3b2d8c0bc8e3e2516','/assets/index-CpcXO6aH.js':'15f548f139681d4243a8923c346c947424b7216a5ce1a8abbfb0b2d2ff6161c3','/assets/index-OAW8VQQ7.css':'9dcaae64e702f1ee9c775261acb30fe4e942cbb55ba844cd4f511bd6fcbde7fb','/assets/GoogleMap3DSurroundings-iZpwe44l.js':'56fc97517d107ba4e891a7c2529a52becd536c5d7cabc59d6ba4677fa954dbc3','/assets/nativeReplacement-CRw_FcMI.js':'690182893f387ebc3eeb4c4f1d79a4f088b35d392263fad4a5fc852c09271f02'};
 for(const [p,digest] of Object.entries(priorShell))if(!files.has(p)||sha(files.get(p).body)!==digest)throw Error('PRIOR_SHELL_MISMATCH');
 report.priorShellBytesMatch=true;
 f.body=Buffer.from(f.body.toString().replace(sentinel,keys[0]));f.containsKey=true;
}
function observer(){
 if(window!==window.top)return;
 const attach=[];let dropped=0;window.__bhNativeAttachTrace=e=>{if(attach.length<512)attach.push(e);else dropped++};window.__bhNativeAttachSnapshot=()=>({events:attach.slice(),dropped});
 const q={events:[],frames:[],seq:0,lastMap:null,historyCalls:0,cameraUrlChanges:0,cameraEvents:0,nativeMounts:0};window.__bhSpeedQA=q;
 const send=(kind,data={})=>{if(q.events.length<5000)q.events.push({id:++q.seq,kind,t:performance.now(),...data})};
 let prev=performance.now();function loop(t){if(q.frames.length<20000)q.frames.push({t,dt:t-prev});prev=t;requestAnimationFrame(loop)}requestAnimationFrame(loop);
 const replace=history.replaceState.bind(history);history.replaceState=function(...args){const old=new URLSearchParams(location.search).get('camera');const ret=replace(...args);q.historyCalls++;if(new URLSearchParams(location.search).get('camera')!==old)q.cameraUrlChanges++;return ret};
 function scan(){
  const map=document.querySelector('gmp-map-3d');if(map!==q.lastMap){if(q.lastMap)send('native-unmount');q.lastMap=map;if(map){q.nativeMounts++;send('native-mount');map.addEventListener('gmp-steadychange',e=>send('steady',{steady:e.isSteady===true}),{passive:true});map.addEventListener('gmp-error',()=>send('map-error'),{passive:true});for(const n of ['gmp-centerchange','gmp-headingchange','gmp-tiltchange','gmp-rangechange'])map.addEventListener(n,()=>{q.cameraEvents++},{passive:true});}}
 }
 new MutationObserver(scan).observe(document,{childList:true,subtree:true});
 document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b)send('click',{trusted:e.isTrusted,label:b.textContent.trim().slice(0,60)})},true);
 try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>=100)send('longtask',{duration:e.duration,at:e.startTime})}).observe({type:'longtask',buffered:true})}catch{}
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.name.includes('/hybrid/canonical-review/native-scene-v3-packed.glb'))send('native-resource',{start:e.startTime,end:e.responseEnd,decodedBytes:e.decodedBodySize,status:e.responseStatus,initiator:e.initiatorType})}}).observe({type:'resource',buffered:true})}catch{}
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
function summary(since){return page.evaluate(since=>{const e=window.__bhSpeedQA;const f=e.frames.filter(x=>x.t>=since).map(x=>x.dt).sort((a,b)=>a-b);return {nativeAttach:window.__bhNativeAttachSnapshot?.(),events:e.events.filter(x=>x.t>=since),frames:{n:f.length,p95:f[Math.floor((f.length-1)*.95)]??null,max:f.at(-1)??null,above250:f.filter(x=>x>250).length}}},since)}
function screenshot(name){return page.screenshot({path:path.join(out,name+'.png'),timeout:remaining(8000)})}
async function trustedClick(name){
 const l=page.getByRole('button',{name,exact:true}).filter({visible:true});if(await l.count()!==1)throw Error('CONTROL_NOT_UNIQUE');
 const hit=await l.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>0&&r.height>0&&!!h&&(h===e||e.contains(h))});
 if(!hit)throw Error('CONTROL_OCCLUDED');
 if(mobile)await l.tap({timeout:remaining(5000)});else await l.click({timeout:remaining(5000)});
}
async function frames(){return page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now())))))}
async function save(row,since){try{row.after=await state();row.trace=await summary(since)}catch{}report.stages.push(row);await write();console.log(JSON.stringify({stage:row.name,result:row.result,timing:row.timing,reason:row.reason}));}
try{

 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,timeout:remaining(18000),args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter']});
 kill=setTimeout(()=>{void browser.close().catch(()=>{})},remaining(100000));
 try{const sys=await browser.newBrowserCDPSession();const info=await sys.send('SystemInfo.getInfo');report.renderer=info.gpu?.auxAttributes?.glRenderer??null;await sys.detach()}catch{}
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
   const body=r?candidate.subarray(0,196608):candidate,status=r?206:200;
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
 report.status='COMPLETED_WITH_RECORDED_GATES';
}catch(e){report.reason=redact(e)}
finally{clearTimeout(kill);try{await context?.close()}catch{}try{await browser?.close()}catch{}files.clear();report.elapsed=elapsed();await write();console.log(JSON.stringify({variant:report.variant,mode:report.mode,status:report.status,elapsed:report.elapsed,reason:report.reason,stages:report.stages.map(s=>[s.name,s.result,s.timing,s.reason])}));}

