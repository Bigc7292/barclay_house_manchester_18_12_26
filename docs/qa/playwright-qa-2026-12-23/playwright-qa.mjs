import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {performance as clock} from 'node:perf_hooks';

const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const LIVE='https://barclayhousemanchestergf.vercel.app';
const commit='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7',deployment='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48';
const candidateCommit='a5be378c573efe71ff0d33daff33299f21978a65';
if(args.approved!=='yes'||args.commit!==commit||args.deployment!==deployment||!['desktop','mobile','candidate-escape'].includes(args.mode)||!args.out)throw Error('Exclusive slot, exact release identifiers, mode, unique output required.');
const mobile=args.mode==='mobile',candidate=args.mode==='candidate-escape',width=mobile?390:1360,height=mobile?844:850;
const require=createRequire(import.meta.url),pwPath=process.env.BH_PLAYWRIGHT_MODULE??'C:/Users/Alfa/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const {chromium}=require(pwPath),version=require(path.join(pwPath,'package.json')).version;
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const out=path.resolve(args.out);await fs.mkdir(out,{recursive:false});
const report={mode:args.mode,commit,deployment,candidateCommit:candidate?candidateCommit:null,playwright:version,viewport:[width,height],epoch:new Date().toISOString(),steps:[],network:{},errors:[],assetResponses:[],intercepts:[],nativeVisits:0,status:'IN_PROGRESS'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const start=clock.now(),elapsed=()=>Math.round(clock.now()-start);
const deadline=start+(candidate?65_000:mobile?175_000:205_000);
function remaining(max=30000){const ms=Math.max(0,Math.min(max,deadline-clock.now()));if(ms<2000)throw Error('RUN_BUDGET_EXHAUSTED');return ms}
function safeError(e){return String(e?.message??e).replace(/https?:\/\/\S+/g,'[URL]').replace(/AIza[A-Za-z0-9_-]{35}/g,'[REDACTED]').split('\n')[0].slice(0,160)}
const write=()=>fs.writeFile(path.join(out,'sanitized-report.json'),JSON.stringify(report,null,2));
let browser,context,page,cdp,stage='startup',fatal=null,interceptFiles=new Map();
let hardKill;
function observer(){
 if(window!==window.top)return; // SDK iframes have different clocks; never double count.
 const q={events:[],frames:[],next:0,lastMap:null,pose:null};
 window.__bhPlaywrightQA=q;
 const log=(kind,data={})=>{if(q.events.length<1000)q.events.push({id:++q.next,kind,t:performance.now(),...data})};
 let last=0;
 function rf(t){if(last&&q.frames.length<20000)q.frames.push({t,dt:t-last});last=t;requestAnimationFrame(rf)}
 requestAnimationFrame(rf);
 function attach(){
   const map=document.querySelector('gmp-map-3d');
   if(map===q.lastMap)return;
   if(q.lastMap)log('native-unmount');
   q.lastMap=map;
   if(map){log('native-mount');map.addEventListener('gmp-steadychange',e=>log('native-steady',{steady:e.isSteady===true}),{passive:true});map.addEventListener('gmp-error',()=>log('native-error'),{passive:true})}
 }
 new MutationObserver(attach).observe(document,{childList:true,subtree:true});
 document.addEventListener('pointerdown',e=>{const target=e.target.closest?.('button,[aria-label]');log('pointerdown',{trusted:e.isTrusted,kindLabel:target?.getAttribute('aria-label')?.slice(0,80)??(target?.tagName==='BUTTON'?target.textContent.trim().slice(0,80):'surface')})},true);
 document.addEventListener('click',e=>{const target=e.target.closest?.('button');if(target)log('click',{trusted:e.isTrusted,label:target.textContent.trim().slice(0,80),aria:target.getAttribute('aria-label')?.slice(0,80)??null})},true);
 try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.duration>=100) log('longtask',{duration:e.duration,at:e.startTime})}}).observe({type:'longtask',buffered:true})}catch{}
}
function summarize(since=0){
 return page.evaluate(since=>{
  const q=window.__bhPlaywrightQA;if(!q)return {events:[],frames:{count:0}};
  const a=q.frames.filter(x=>x.t>=since).map(x=>x.dt).sort((a,b)=>a-b);
  return {events:q.events.filter(x=>x.t>=since),frames:{count:a.length,p95:a[Math.floor((a.length-1)*.95)]??null,max:a.at(-1)??null,over250:a.filter(x=>x>250).length}};
 },since)
}
function state(){return page.evaluate(()=>{
 const q=new URLSearchParams(location.search),map=document.querySelector('gmp-map-3d'),wrapper=document.querySelector('#barclay-map-3d'),scene=document.querySelector('main [data-scene-ready]');
 const visible=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
 const pose=map&&Number.isFinite(map.range)&&map.range>0?{heading:Math.round(map.heading??0),tilt:Math.round(map.tilt??0),range:Math.round(map.range)}:null;
 return {space:q.get('space'),model:q.get('model'),preset:q.get('preset'),tod:q.get('tod'),walk:q.get('walk'),unit:q.get('unit'),native:!!map,wrapper:!!wrapper,guard:!!document.querySelector('[data-testid="maps-project-startup"]'),ready:scene?.dataset.sceneReady==='true',canvas:[...document.querySelectorAll('main canvas')].filter(visible).length,pose,t:performance.now(),bodyW:document.documentElement.scrollWidth,viewportW:innerWidth,
   status:[...document.querySelectorAll('[role=status]')].map(x=>x.textContent.trim()).filter(s=>/loading|preparing|failed|unavailable|taking longer|could not load/i.test(s)).map(s=>s.slice(0,120))};
})}
async function stateUntil(predicate,label,max=14000){
 const stop=clock.now()+remaining(max);
 let last;
 while(clock.now()<stop){
  if(fatal)throw Error(fatal);
  last=await state();
  if(predicate(last))return last;
  await new Promise(r=>setTimeout(r,150));
 }
 throw Error('STATE_TIMEOUT '+label);
}
async function twoFrames(){
 let timer;return Promise.race([page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('RAF_TIMEOUT')),remaining(12000))})]).finally(()=>clearTimeout(timer))
}
async function nativeSteady(since,max=14000){
 const stop=clock.now()+remaining(max);
 while(clock.now()<stop){
  if(fatal)throw Error(fatal);
  const found=await page.evaluate(since=>window.__bhPlaywrightQA?.events.find(x=>x.kind==='native-steady'&&x.steady&&x.t>=since),since);
  const s=await state();
  if(found&&s.native&&!s.guard&&s.pose)return {event:found,state:s};
  await new Promise(r=>setTimeout(r,200));
 }
 throw Error('NATIVE_STEADY_TIMEOUT');
}
function screenshot(label){return page.screenshot({path:path.join(out,label+'.png'),timeout:remaining(10000),animations:'allow'})}
function parsePNG(buf){
 // Chromium PNG screenshots use 8-bit RGB/RGBA, no interlace. Decode small
 // central patch to compare actual pixels; fall back to exact hash on other formats.
 if(buf.readUInt32BE(16)<1)return null;
 const w=buf.readUInt32BE(16),h=buf.readUInt32BE(20),depth=buf[24],type=buf[25],channels=type===2?3:type===6?4:0;
 if(depth!==8||!channels||buf[28]!==0)return null;
 const idat=[];for(let p=8;p+12<=buf.length;){const len=buf.readUInt32BE(p),name=buf.toString('ascii',p+4,p+8);if(name==='IDAT')idat.push(buf.subarray(p+8,p+8+len));p+=len+12}
 const raw=inflateSync(Buffer.concat(idat)),stride=w*channels,decoded=Buffer.alloc(stride*h);let k=0;
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
 for(let y=0;y<h;y++){const filter=raw[k++];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?decoded[i-channels]:0,b=y?decoded[i-stride]:0,c=y&&x>=channels?decoded[i-stride-channels]:0;decoded[i]=(raw[k++]+(filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>1:paeth(a,b,c)))&255}}
 return decoded
}
function diff(a,b){
 if(sha(a)===sha(b))return {mean:0,changedAbove2:0};
 const x=parsePNG(a),y=parsePNG(b);if(!x||!y||x.length!==y.length)return {mean:null,changedAbove2:null};
 let sum=0,n=0;for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i]);sum+=d;if(d>2)n++}
 return {mean:sum/x.length,changedAbove2:n/x.length}
}
const clip={x:Math.round(width*.5-80),y:Math.round(height*.47-50),width:160,height:100};
const patch=()=>page.screenshot({clip,timeout:remaining(8000),animations:'allow'});
async function settle(max=4500){
 const stop=clock.now()+remaining(max),samples=[];
 let a=await patch();
 while(clock.now()+450<stop){
  await new Promise(r=>setTimeout(r,400));
  const b=await patch(),d=diff(a,b);samples.push({...d,wall:elapsed()});
  if(d.mean!==null&&d.mean<=.15&&d.changedAbove2<=.005)return {stable:true,samples,wall:elapsed()};
  a=b;
 }
 return {stable:false,samples,wall:elapsed()};
}
async function pick(name,scope='button'){
 let l;
 if(name instanceof RegExp)l=page.getByRole('button',{name}).filter({visible:true});
 else if(name.startsWith('css:'))l=page.locator(name.slice(4)).filter({visible:true});
 else l=page.getByRole('button',{name,exact:true}).filter({visible:true});
 const count=await l.count();
 if(count===0)throw Error('CONTROL_NOT_VISIBLE');
 if(count!==1)throw Error('AMBIGUOUS_CONTROL '+count);
 await l.scrollIntoViewIfNeeded({timeout:remaining(4000)});
 const point=await l.evaluate(e=>{const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return {x,y,w:r.width,h:r.height,hit:!!hit&&(hit===e||e.contains(hit)),disabled:e.disabled===true,pressed:e.getAttribute('aria-pressed')}});
 if(!point.hit||point.disabled||point.w<=0||point.h<=0)throw Error('CONTROL_OCCLUDED_OR_DISABLED');
 return {l,point};
}
function stepRow(id,owner){return {id,owner,result:'HOLD',startWall:elapsed(),retest:null}}
function endRow(row){row.endWall=elapsed();if(row.result!=='PASS'&&!row.retest)row.retest='Retest actual control after documented blocker.';report.steps.push(row);console.log(JSON.stringify({step:row.id,result:row.result,feedbackMs:row.feedbackMs,usableMs:row.usableMs,settledMs:row.settledMs,reason:row.reason}));return write()}
async function control(id,name,expect,{owner='ViewerGate',mode='view',max=15000,settled=true,shot=true,native=false,visibleAfter,pointerOnly=false}={}){
 const row=stepRow(id,owner);stage=id;
 let since;
 try{
  const pre=await state();row.before=pre;since=pre.t;
  const {l,point}=await pick(name);
  row.hitBox=point;
  const input=elapsed();
  if(mobile)await l.tap({timeout:remaining(5000)});else await l.click({timeout:remaining(5000)});
  row.inputWall=input;
  const feedback=await stateUntil(expect,id,max);
  row.afterFeedback=feedback;row.feedbackMs=elapsed()-input;
  const trace=await summarize(since);row.trusted=trace.events.some(e=>(e.kind==='click'||pointerOnly&&e.kind==='pointerdown')&&e.trusted);
  if(!row.trusted)throw Error('NO_TRUSTED_CLICK_RECORDED');
  if(mode==='panel'){if(visibleAfter)await page.locator(visibleAfter).filter({visible:true}).first().waitFor({state:'visible',timeout:remaining(5000)});await twoFrames();row.usableMs=elapsed()-input;row.result='PASS';}
  else{
   if(native){const ready=await nativeSteady(since,max);row.steady=ready;row.usableMs=elapsed()-input;}
   else{await stateUntil(s=>expect(s)&&s.ready&&s.canvas===1,id+' scene',max);await twoFrames();row.usableMs=elapsed()-input;}
   if(settled){const s=await settle();row.settle=s;row.settledMs=s.stable?s.wall-input:null;row.result=s.stable?'PASS':'HOLD';if(!s.stable)row.reason='View feedback/usable confirmed but central patch did not settle within bounded sample.'}
   else row.result='PASS';
  }
  if(shot)await screenshot(id);
 }catch(e){row.reason=safeError(e);row.result=/CONTROL_OCCLUDED_OR_DISABLED|NO_TRUSTED_CLICK_RECORDED/.test(row.reason)?'FAIL':'HOLD';row.retest='Re-run exact control after blocker/owner fix; no automatic repeated native load.'}
 finally{try{row.trace=since===undefined?null:await summarize(since);row.after=await state()}catch{}await endRow(row)}
 return row
}
async function surface(id,selector,dx,dy,{owner='ViewerGate',touch=mobile,holdMs=0,expectNative=false,expectPose,settled=true}={}){
 const row=stepRow(id,owner);stage=id;
 try{
  const before=await state();row.before=before;const since=before.t;
  const l=page.locator(selector).filter({visible:true});if(await l.count()!==1)throw Error('SURFACE_NOT_UNIQUE');
  const box=await l.boundingBox();if(!box)throw Error('SURFACE_NOT_VISIBLE');
  const x=box.x+box.width*.5,y=box.y+box.height*.5;
  const target=await l.evaluate((e,p)=>{const hit=document.elementFromPoint(p.x,p.y);return !!hit&&(hit===e||e.contains(hit));},{x,y});
  if(!target)throw Error('SURFACE_OCCLUDED');
  const a=await patch(),input=elapsed();row.inputWall=input;
  if(touch){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8,id:1}]});
   if(holdMs)await new Promise(r=>setTimeout(r,holdMs));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:8});
   if(holdMs)await new Promise(r=>setTimeout(r,holdMs));await page.mouse.up();
  }
  await twoFrames();row.feedbackMs=elapsed()-input;
  if(expectNative){const ready=await nativeSteady(since,16000);row.steady=ready;row.poseTargetReached=!expectPose||expectPose(ready.state.pose)}
  const b=await patch();row.visualDelta=diff(a,b);row.trace=await summarize(since);
  if(!row.trace.events.some(e=>e.kind==='pointerdown'&&e.trusted))throw Error('TRUSTED_POINTER_NOT_RECORDED');
  row.usableMs=elapsed()-input;
  if(settled){row.settle=await settle();row.settledMs=row.settle.stable?row.settle.wall-input:null}
  row.result=row.visualDelta.mean>0&&(row.settle?.stable??true)&&row.poseTargetReached!==false?'PASS':'HOLD';
  if(row.result==='HOLD')row.reason=row.poseTargetReached===false?'Actual camera changed but requested cardinal target tolerance not reached.':'Gesture dispatched but no confirmed visual response/settle within bounded window.';
  await screenshot(id);
 }catch(e){row.reason=safeError(e);row.result=/OCCLUDED|TRUSTED_POINTER_NOT_RECORDED/.test(row.reason)?'FAIL':'HOLD';row.retest='Check actual touch/gesture and camera response; no guessed cardinal elevation.'}
 finally{try{row.after=await state()}catch{}await endRow(row)}
 return row;
}
function hold(id,reason,owner='ViewerGate'){return endRow({...stepRow(id,owner),reason,retest:'Dedicated exact UI retest after current blocker.'})}
const by=(space,props={})=>s=>s.space===space&&Object.entries(props).every(([k,v])=>s[k]===v);
const building=by('building'),lgf=by('lowergf');
async function lights(space){
 const desired=['golden','night','morning','noon'];
 const names={golden:'Golden',night:'Night',morning:'Morning',noon:'Noon'};
 for(const tod of desired){const s=await state();if(s.tod===tod){await hold(space+'-lighting-'+tod,'Already selected before test; no new input.');continue;}
  const name=mobile?/^Lighting: .*\(tap to switch\)$/:names[tod];
  await control(space+'-lighting-'+tod,name,by(space,{tod}),{settled:space!=='map3d',native:false,mode:space==='map3d'?'panel':'view'});
 }
}
async function mapPhase(){
 const row=stepRow('maps-native-startup','ViewerGate');stage=row.id;
 report.nativeVisits++;
 try{
  const s=await stateUntil(s=>s.wrapper&&s.guard,'initial guard',20000);row.guard=s;
  const n=await nativeSteady(0,65000);row.steady=n;row.usableMs=elapsed();row.result='PASS';await screenshot(row.id);
 }catch(e){row.reason=safeError(e);row.retest='Direct native context/steady instrumentation and one bounded matched retest; no reload now.'}
 await endRow(row);
 if(row.result!=='PASS'){
  for(const id of ['maps-street-level','maps-back-overview','maps-aerial-roof','maps-east','maps-west','maps-lighting','maps-google-original','maps-project-model','maps-close-route'])await hold(id,'Native startup HOLD; no additional Maps loading while blocked.');
  return;
 }
 await lights('map3d');
 await control('maps-street-level','css:[data-testid="street-level-toggle"]',by('map3d',{preset:'eye'}),{native:true,max:12000});
 await control('maps-back-overview','css:[data-testid="street-level-toggle"]',by('map3d',{preset:'street'}),{native:true,max:12000});
 if(mobile)await control('maps-controls-open','Controls',s=>s.native,{mode:'panel',shot:false,visibleAfter:'button:has-text("Aerial")'});
 const aerial=await control('maps-aerial-roof','Aerial',by('map3d',{preset:'aerial'}),{native:true,max:13000});
 if(aerial.result==='PASS'){
  await control('maps-look-open','css:[aria-label="Expand Look controls (drag to move)"]',s=>s.native,{mode:'panel',shot:false,visibleAfter:'[aria-label="One-finger look and tilt pad"]',pointerOnly:true});
  // Native Pad changes actual heading, not a fake URL state. Bounded hold;
  // cardinal label is HOLD unless observed pose and visual evidence support it.
  const pad='[aria-label="One-finger look and tilt pad"]';
  const l=page.locator(pad);const b=await l.boundingBox().catch(()=>null);
  if(b){
   const near=(target)=>pose=>!!pose&&Math.abs(((pose.heading-target+540)%360)-180)<=35;
   const p=await state();const delta=((90-(p.pose?.heading??348)+540)%360)-180;
   await surface('maps-west-target',pad,Math.sign(delta)*b.width*.38,0,{holdMs:Math.min(1500,Math.abs(delta)*11),expectNative:true,expectPose:near(90)});
   const p2=await state();const d=((270-(p2.pose?.heading??90)+540)%360)-180;
   await surface('maps-east-target',pad,Math.sign(d)*b.width*.43,0,{holdMs:Math.min(1800,Math.abs(d)*11),expectNative:true,expectPose:near(270)});
  }else{await hold('maps-west-target','Look pad unavailable');await hold('maps-east-target','Look pad unavailable')}
  const open=page.locator('[aria-label="Retract Look controls"]').filter({visible:true});if(await open.count()===1)await control('maps-look-retract','css:[aria-label="Retract Look controls"]',s=>s.native,{mode:'panel',shot:false});
 }else{await hold('maps-west-target','Native aerial HOLD; not repeating tiles.');await hold('maps-east-target','Native aerial HOLD; not repeating tiles.')}
 // Original toggle is real UI. Do not reattach native project model and
 // start another expensive native pass if original steady fails.
 const original=await control('maps-google-original','Show Google original',by('map3d',{model:'google'}),{native:true,max:12000});
 // Re-show project entails another full native model request; not needed for
 // this bounded one-visit pass. Existing warm-transition proof is separate.
 await hold('maps-project-model','One native load per device; reattach project model is a separate measured retest.');
 // With original selected, Close facade no longer routes Building. Cover the
 // source-backed custom close route via earlier direct guard proof; no reattach.
 await hold('maps-close-route','Custom Close/Entrance/Canal route standalone; actual Building corresponding buttons tested below. No second native load.');
}
async function buildingPhase(){
 let s=await state();
 if(s.space!=='building')await control('maps-to-building','Building',building,{max:24000});
 s=await state();if(!building(s)||!s.ready){await hold('building-matrix','Building route or canvas did not become usable; safe stop of dependent controls.');return false}
 for(const [label,preset] of [['Front','front'],['Entrance','entrance'],['Roof','roof'],['Canal','canal'],['Overview','building']]){
  await control('building-'+preset,label,by('building',{preset}),{max:10000});
 }
 await lights('building');
 await control('building-front-for-orbit','Front',by('building',{preset:'front'}),{shot:false});
 const sel='.exterior-viewport canvas';
 const box=await page.locator(sel).boundingBox().catch(()=>null);
 if(box){
  const dx=Math.min(box.height*.24,box.width*.35);
  await surface('building-side-orbit-a',sel,dx,0,{holdMs:0});
  await control('building-front-reset-a','Front',by('building',{preset:'front'}),{shot:false});
  await surface('building-side-orbit-b',sel,-dx,0,{holdMs:0});
  // Cardinal labels assigned only after reviewing actual screenshots.
  await control('building-reset-overview','css:[aria-label="Reset to overview"]',by('building',{preset:'building'}));
 }else{await hold('building-side-orbit-a','Rendered canvas unavailable');await hold('building-side-orbit-b','Rendered canvas unavailable')}
 return true;
}
async function zoomWalk(){
 const row=stepRow(mobile?'lowergf-walk-pinch':'lowergf-walk-wheel','WalkControls');stage=row.id;
 try{
  const before=await state();row.before=before;
  const l=page.locator('main [data-scene-ready] canvas').filter({visible:true});
  if(await l.count()!==1)throw Error('WALK_CANVAS_NOT_UNIQUE');
  const b=await l.boundingBox();if(!b)throw Error('WALK_CANVAS_UNAVAILABLE');
  const x=b.x+b.width*.5,y=b.y+b.height*.45;
  const hit=await l.evaluate((e,p)=>document.elementFromPoint(p.x,p.y)===e,{x,y});
  if(!hit)throw Error('WALK_CANVAS_OCCLUDED');
  const a=await patch(),input=elapsed();row.inputWall=input;
  if(mobile){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-28,y,id:1},{x:x+28,y,id:2}]});
   for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-28-i*4,y,id:1},{x:x+28+i*4,y,id:2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{await page.mouse.move(x,y);await page.mouse.wheel(0,-240);}
  await twoFrames();row.feedbackMs=elapsed()-input;
  const p=await patch();row.visualDelta=diff(a,p);row.usableMs=elapsed()-input;row.trace=await summarize(before.t);
  row.settle=await settle();row.settledMs=row.settle.stable?row.settle.wall-input:null;
  row.result=row.visualDelta.mean>0&&row.settle.stable?'PASS':'HOLD';
  if(row.result==='HOLD')row.reason='Input dispatched, but actual change/settle not confirmed.';
  await screenshot(row.id);
 }catch(e){row.reason=safeError(e);row.result=/CANVAS_OCCLUDED/.test(row.reason)?'FAIL':'HOLD';}
 finally{try{row.after=await state()}catch{}await endRow(row)}
}
async function lowerGfPhase(){
 const enter=await control('building-to-lowergf',/^Interiors.*Lower GF$|^Lower GF$/,lgf,{owner:'WalkControls',max:31000});
 if(enter.result==='HOLD'&&!(await state()).ready){await hold('lowergf-walk-matrix','Ground-floor renderer did not become usable.','WalkControls');return}
 if(mobile){
  await control('lowergf-browse','css:[aria-label="Browse all floors, spaces and viewing points"]',lgf,{mode:'panel',owner:'WalkControls',shot:false,visibleAfter:'button:has-text("G.13 View")'});
  await control('lowergf-unit-g13',/^G\.13 View.*Orbit$/,by('lowergf',{unit:'g13',preset:'g13_overview',walk:'0'}),{owner:'WalkControls',max:15000});
 }else{
  const unit=page.getByRole('button',{name:/^Unit G\.13/}).filter({visible:true});
  if(await unit.count()===1)await control('lowergf-unit-g13',/^Unit G\.13/,by('lowergf',{unit:'g13',walk:'0'}),{owner:'WalkControls',max:15000});
  else await hold('lowergf-unit-g13','Unit strip unavailable; Walk all-unit default enters G13 per source.','WalkControls');
 }
 const walk=await control('lowergf-walk','Walk',by('lowergf',{walk:'1',preset:'g13_lounge'}),{owner:'WalkControls',max:22000});
 if(walk.result!=='FAIL'&&(await state()).walk==='1'){
  const l=page.locator('[aria-label="Walk joystick"]').filter({visible:true});const b=await l.boundingBox().catch(()=>null);
  if(b)await surface('lowergf-walk-joystick','[aria-label="Walk joystick"]',0,-b.height*.32,{owner:'WalkControls',holdMs:500});else await hold('lowergf-walk-joystick','Joystick unavailable in active Walk.','WalkControls');
  await zoomWalk();
  await control('lowergf-exit-walk','Exit Walk',by('lowergf',{walk:'0'}),{owner:'WalkControls',max:22000});
 }else await hold('lowergf-exit-walk','Walk entry not confirmed; dependent exit not clicked.','WalkControls');
 if(!mobile&&(await state()).walk==='0'){
  for(const u of ['g12','g11'])await control('lowergf-unit-'+u,new RegExp('^Unit G\\.'+u.slice(1)),by('lowergf',{unit:u,walk:'0'}),{owner:'WalkControls',max:12000});
 }
 await hold('lowergf-return-maps','No second native map visit in this bounded run; prior transition evidence separate.','ViewerGate');
}
try{
 browser=await chromium.launch({executablePath:chrome,headless:true,timeout:20000,args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter']});
 hardKill=setTimeout(()=>{void browser.close().catch(()=>{})},Math.max(1000,deadline-clock.now()));
 try{const sys=await browser.newBrowserCDPSession();const info=await sys.send('SystemInfo.getInfo');report.renderer={glRenderer:info.gpu?.auxAttributes?.glRenderer??null,glVendor:info.gpu?.auxAttributes?.glVendor??null,devices:info.gpu?.devices?.map(d=>({vendorString:d.vendorString,deviceString:d.deviceString}))??[]};await sys.detach()}catch{report.renderer={status:'unverified'}}
 context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,locale:'en-GB'});
 page=await context.newPage();cdp=await context.newCDPSession(page);
 await page.addInitScript(observer);
 page.on('pageerror',()=>report.errors.push({stage,kind:'pageerror'}));
 page.on('console',m=>{if(m.type()==='error'){const t=m.text();if(/quota exceeded|REQUEST_DENIED|RefererNotAllowedMapError|ApiNotActivatedMapError/i.test(t))fatal='GOOGLE_AUTH_OR_QUOTA';report.errors.push({stage,kind:'console-error',authOrQuota:!!fatal})}});
 page.on('response',res=>{
  const u=new URL(res.url()),code=res.status(),k=u.hostname+' '+code;report.network[k]=(report.network[k]??0)+1;
  if(u.origin===LIVE&&/\.(glb|bin)$/.test(u.pathname))report.assetResponses.push({stage,path:u.pathname,code,contentLength:Number(res.headers()['content-length'])||null,contentRange:res.headers()['content-range']??null});
  if(/google/i.test(u.hostname)&&[401,403,429].includes(code))fatal='GOOGLE_HTTP_'+code;
 });
 page.on('requestfailed',req=>{const u=new URL(req.url());report.errors.push({stage,kind:'requestfailed',host:u.hostname,asset:u.origin===LIVE&&/\.(glb|bin)$/.test(u.pathname)?u.pathname:undefined,cancelled:/aborted/i.test(req.failure()?.errorText??'')})});
 if(candidate){
  // Candidate exact public-origin browser-only substitution, same authorized
  // existing key in memory. No key or secret-bearing payload hashes logged.
  const dist=path.resolve(args.dist??'C:/Users/Alfa/bh-native-startup-action/dist-qa'),sentinel='QA_LOCAL_PRODUCTION_ORIGIN_KEY_SENTINEL';
  const h=await (await fetch(LIVE,{signal:AbortSignal.timeout(10000)})).text();
  const scripts=[...h.matchAll(/<script[^>]*src="([^"]+\.js)"[^>]*>/g)].map(m=>new URL(m[1],LIVE)).filter(u=>u.origin===LIVE);
  if(scripts.length!==1)throw Error('PRODUCTION_ENTRY_NOT_UNIQUE');
  const raw=await(await fetch(scripts[0],{signal:AbortSignal.timeout(10000)})).text();
  const keys=[...new Set(raw.match(/AIza[A-Za-z0-9_-]{35}/g)??[])];if(keys.length!==1)throw Error('BROWSER_PUBLIC_KEY_NOT_UNIQUE');
  interceptFiles.set('/',{body:await fs.readFile(path.join(dist,'index.html')),type:'text/html'});
  for(const name of await fs.readdir(path.join(dist,'assets')))if(/\.(js|css)$/.test(name)){const buf=await fs.readFile(path.join(dist,'assets',name));interceptFiles.set('/assets/'+name,{body:buf,type:name.endsWith('.js')?'text/javascript':'text/css'})}
  const matched=[...interceptFiles].filter(([,f])=>f.body.includes(sentinel));
  if(matched.length!==1||matched[0][1].body.toString().split(sentinel).length!==2)throw Error('SENTINEL_NOT_UNIQUE');
  const [p,f]=matched[0];report.sentinelBundle={path:p,sha256:sha(f.body),bytes:f.body.length};f.body=Buffer.from(f.body.toString().replace(sentinel,keys[0]));f.containsKey=true;
  await page.route(LIVE+'/**',route=>{const u=new URL(route.request().url()),f=interceptFiles.get(u.pathname);if(!f)return route.continue();report.intercepts.push({path:u.pathname,sha256:f.containsKey?report.sentinelBundle.sha256:sha(f.body),bytes:f.containsKey?null:f.body.length});return route.fulfill({status:200,contentType:f.type,headers:{'cache-control':'no-store'},body:f.body})});
 }
 await page.goto(LIVE+'/',{waitUntil:'domcontentloaded',timeout:remaining(22000)});
 if(candidate){
  report.nativeVisits++;
  await stateUntil(s=>s.wrapper&&s.guard,'candidate startup guard',20000);
  await control('candidate-early-guard','Open standalone Building now',building,{max:25000});
 }else{
  await mapPhase();
  if(await buildingPhase())await lowerGfPhase();
 }
 report.status='COMPLETED_WITH_RECORDED_HOLDS';
}catch(e){report.status='HOLD';report.failure=safeError(e)}
finally{clearTimeout(hardKill);try{if(page)report.final=await state()}catch{}try{await context?.close()}catch{}try{await browser?.close()}catch{}interceptFiles.clear();report.elapsed=elapsed();await write();console.log(JSON.stringify({mode:report.mode,status:report.status,elapsed:report.elapsed,steps:report.steps.map(s=>[s.id,s.result,s.reason])}));}
