import {classifyEarlyWindow,earlyActionPolicy,equalObservedEarlySequence} from './qa-light-gate-policy.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import{createRequire}from'node:module';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';import{performance as clock}from'node:perf_hooks';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.split(/=(.*)/s).slice(0,2))), origin=new URL(args.origin??'http://127.0.0.1:5398/'), out=args.out, commit=args.commit,root=process.cwd(),mode=args.mode??'pair';
if(!['pair','exploratory-candidate'].includes(mode))throw Error('MODE');
if(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'||!out||!commit||!process.env.BH_PLAYWRIGHT_MODULE||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==commit)throw Error('Exact loopback and source identity required');
// A docs/harness-only child may differ in commit while retaining exact reviewed app files.
const runtime=args.runtime; if(!/^[a-f0-9]{40}$/.test(runtime??''))throw Error('EXACT_EXCHANGE_RUNTIME_REQUIRED');
if(execFileSync('git',['diff','--name-only',runtime,commit,'--','src','public','index.html','package.json','bun.lock','vite.config.ts','tsconfig.json'],{encoding:'utf8'}).trim())throw Error('RUNTIME_DIFF_HOLD');
await fs.mkdir(out,{recursive:false});const {chromium}=createRequire(import.meta.url)(process.env.BH_PLAYWRIGHT_MODULE),wait=ms=>new Promise(r=>setTimeout(r,ms)),sha=b=>createHash('sha256').update(b).digest('hex'),clean=e=>String(e?.message??e).split('\n')[0].replace(/https?:\/\/\S+/g,'[host]').slice(0,180),report={commit,runtime,mode,review:'early zero exterior slot exchange only; original vs coalescing+exchange',epoch:new Date().toISOString(),scope:'Same exact reviewed exterior-light slot exchange build, original then candidate, fresh contexts, no Google/native, real Iris Xe, early controls and all177 assets plus all15 lights full drawable required',expectedPriorAssetCallbacks:177,arms:[],status:'HOLD'},save=()=>fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));
const publicTree=execFileSync('git',['ls-tree','-r',commit,'public'],{encoding:'utf8',maxBuffer:20*1024*1024}).split(/\r?\n/).map(x=>x.match(/^\d+ blob ([0-9a-f]+)\t(.+)$/)).filter(Boolean);const expected=new Map(publicTree.map(x=>[x[2],x[1]]));
let browser,kill;
function timeout(p,ms,label){let id;return Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error(label)),ms)})]).finally(()=>clearTimeout(id));}
async function identity(a){const distinct=new Map(a.assetResponses.map(x=>[x.path,x]));for(const [p,r]of distinct){const rel='public'+p;if(!expected.has(rel))throw Error('UNLOCKED_ASSET');const file=path.join(root,rel);const b=await fs.readFile(file),digest=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if((digest!==expected.get(rel)&&execFileSync('git',['hash-object','--path='+rel,file],{encoding:'utf8'}).trim()!==expected.get(rel))||r.status!==200||(r.bytes!==null&&r.bytes!==b.length))throw Error('ASSET_IDENTITY_HOLD');}
return await Promise.all([...distinct.entries()].sort(([a],[b])=>a.localeCompare(b)).map(async ([p,r])=>({p,bytes:r.bytes,blob:expected.get('public'+p),rawSha:sha(await fs.readFile(path.join(root,'public'+p)))})));}
async function arm(candidate,baseline=null){const label=candidate?'candidate':'baseline',dir=path.join(out,label),a={label,status:'HOLD',early:{},assetResponses:[],blocked:{},errors:[],actions:[],screens:[],epoch:new Date().toISOString()};report.arms.push(a);await fs.mkdir(dir);await save();let ctx,p,guard,phase='startup',lastAsset=clock.now(),pending=new Set();const started=clock.now(),wall=()=>Math.round(clock.now()-started);
const asset=u=>u.origin===origin.origin&&/^\/(models|tex)\//.test(u.pathname)&&/\.(gltf|glb|bin|png|jpg|jpeg|webp|hdr|json)(?:$)/i.test(u.pathname);
const state=()=>timeout(p.evaluate(()=>{const q=window.__qaWarm,c=[...document.querySelectorAll('canvas')].find(x=>x.__bhInitialLightReview),snap=c?.__bhInitialLightReview.snapshot();return{t:performance.now(),ready:!!document.querySelector('[data-scene-ready=true]'),native:!!document.querySelector('gmp-map-3d'),route:Object.fromEntries(new URLSearchParams(location.search)),marker:document.querySelector('svg[aria-label="Live interior floor plan mini-map"] g[transform^="translate("]')?.getAttribute('transform'),knob:document.querySelector('[aria-label="Walk joystick"]')?.lastElementChild?.style.transform,progress:c?.__bhInitialLightReview.progress()??null,slots:snap?.slots??[],lastDraw:snap?.renders.at(-1)??null,firstTerminalDraw:snap?.renders.find(r=>r.assets===177&&r.terminal===15&&r.released)??null,releaseEvent:snap?.events.find(e=>e.kind==='all-light-fixtures-terminal')??null,raf:q.frames.length,long:q.long.length,inputs:q.inputs.length}}),45000,'EVAL_HARD_TIMEOUT');
const snapshot=()=>timeout(p.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].find(x=>x.__bhInitialLightReview);return{trace:c?.__bhInitialLightReview.snapshot(),perf:window.__qaWarm}}),45000,'SNAPSHOT_HARD_TIMEOUT');
const frames=()=>timeout(p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),45000,'RAF_HARD_TIMEOUT');
const screen=async id=>{const b=await p.screenshot({path:path.join(dir,id+'.png'),timeout:45000});if(b.length<24||b.readUInt32BE(0)!==0x89504e47||b.readUInt32BE(4)!==0x0d0a1a0a||b.readUInt32BE(16)!==1360||b.readUInt32BE(20)!==850)throw Error('SCREENSHOT_PNG_IDENTITY_HOLD');a.screens.push({id,sha:sha(b),bytes:b.length});return sha(b)};
const awaitState=async(predicate,ms)=>{const until=clock.now()+ms;while(clock.now()<until){const s=await state();if(s.native)throw Error('NATIVE_UNEXPECTED');if(predicate(s))return s;await wait(300)}throw Error('STATE_HOLD '+phase);};
async function action(id,fn){phase=id;const start=wall(),before=await state();const row={id,status:'HOLD',before};a.actions.push(row);try{await fn(row);if(row.censored){row.status='CENSORED_BEFORE_INPUT';return;}await frames();row.after=await state();row.elapsed=wall()-start;row.inputs=await timeout(p.evaluate(i=>window.__qaWarm.inputs.slice(i).filter(e=>e.trusted),before.inputs),45000,'INPUT_TRACE_TIMEOUT');row.trustedInputs=row.inputs.length;if(row.trustedInputs<1)throw Error('NO_TRUSTED_ACTION');row.traceEnd=row.after.progress?.renderTotal;row.renderTrace=(await snapshot()).trace?.renders.filter(r=>r.t>=before.t)??[];row.screenshotSha=await screen(id);row.captureWall=wall();row.status='OBSERVED_PENDING_VISUAL'}finally{await save()}}
const visibleButton=(name)=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
async function click(name){const loc=visibleButton(name);if(await loc.count()!==1)throw Error('CONTROL_NOT_UNIQUE '+String(name));const hit=await loc.evaluate(e=>{const b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return !!h&&(h===e||e.contains(h))});if(!hit)throw Error('CONTROL_OCCLUDED '+String(name));await loc.click({timeout:45000});}
async function selectLounge(){await click(/^Lounge/);await awaitState(s=>s.route.preset==='g13_lounge'&&s.route.walk==='1',12000);await wait(850);}
try{ctx=await browser.newContext({viewport:{width:1360,height:850},deviceScaleFactor:1,locale:'en-GB'});guard=setTimeout(()=>void ctx.close().catch(()=>{}),240000);
await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin.origin)return r.continue();a.blocked[u.hostname]=(a.blocked[u.hostname]||0)+1;return r.abort()});p=await ctx.newPage();await p.goto('about:blank');if(await p.evaluate(()=>2+2)!==4)throw Error('BROWSER_HEALTH');
await p.addInitScript(()=>{const q=window.__qaWarm={long:[],frames:[],inputs:[]};let prev;function raf(t){if(prev!==undefined&&q.frames.length<20000)q.frames.push([t,t-prev]);prev=t;requestAnimationFrame(raf)}requestAnimationFrame(raf);try{new PerformanceObserver(l=>{for(const e of l.getEntries())q.long.push({t:e.startTime,ms:e.duration})}).observe({type:'longtask',buffered:true})}catch{}for(const name of ['pointerdown','pointerup','click','keydown','keyup','input','change'])document.addEventListener(name,e=>{if(q.inputs.length<1000)q.inputs.push({name,t:performance.now(),trusted:e.isTrusted})},true);});
p.on('request',r=>{const u=new URL(r.url());if(asset(u)){pending.add(r);lastAsset=clock.now()}});const finish=r=>{if(pending.delete(r))lastAsset=clock.now()};p.on('requestfinished',finish);p.on('requestfailed',r=>{if(pending.has(r)){finish(r);a.errors.push({phase,kind:'asset-request-failed'})}});
p.on('response',r=>{const u=new URL(r.url());if(asset(u)){const h=r.headers()['content-length'];a.assetResponses.push({path:u.pathname,status:r.status(),bytes:h===undefined?null:Number(h)});if(r.status()!==200)a.errors.push({phase,kind:'asset-status',status:r.status()})}});p.on('pageerror',e=>a.errors.push({phase,kind:'pageerror',message:clean(e)}));p.on('console',m=>{if(m.type()==='error')a.errors.push({phase,kind:'console',message:clean(m.text())})});
a.navigationWallStart=wall();await p.goto(origin.origin+'/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&tod=noon&model=project&lgfLightTrace=1'+(candidate?'&lgfLightCoalesce=1&lgfLightExchange=1':''),{waitUntil:'domcontentloaded',timeout:25000});
a.ready=await awaitState(s=>s.ready&&s.progress&&s.progress.enabled===candidate&&s.progress.valid&&s.marker?.startsWith('translate(-6.30, 0.60)'),55000);a.readyWall=wall();if(candidate&&(!a.ready.progress.exchange?.configured||a.ready.progress.exchange.disabledReason))throw Error('EXCHANGE_IDENTITY_OR_CONFIGURATION_HOLD');phase='early-interactive';
const cv=p.locator('canvas').filter({visible:true});if(await cv.count()!==1)throw Error('CANVAS_NOT_UNIQUE');const box=await cv.boundingBox(),x=box.x+box.width*.52,y=box.y+box.height*.45;
await action('early-walk-look',async row=>{row.earlyOpportunity=!row.before.progress.allTerminal;if(!(await cv.evaluate((e,{x,y})=>document.elementFromPoint(x,y)===e,{x,y})))throw Error('CANVAS_OCCLUDED');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+65,y,{steps:8});await p.mouse.up();await frames();const after=await state();if(after.marker===row.before.marker)throw Error('EARLY_LOOK_MARKER_NO_CHANGE');});
a.firstUsableWall=a.actions.at(-1).captureWall;a.firstUsableNavigationMs=a.firstUsableWall-a.navigationWallStart;const look=a.actions.at(-1);a.early.look={outcome:look.earlyOpportunity&&(!look.after.releaseEvent||look.inputs[0].t<look.after.releaseEvent.t)?'observed':'censored-terminal-before-trusted-look'};
const lampSlots=s=>s.slots.filter(l=>l.id.startsWith('g13_')&&!l.id.includes('_tv_')&&l.registered);
const tvSlot=s=>s.slots.find(l=>l.id==='g13_tv_prop_0'&&l.registered);
async function earlyWindow(kind,registered) {
  const policy=earlyActionPolicy({candidate,exploratory:mode==='exploratory-candidate',baselineOutcome:baseline?.early?.[kind]?.outcome});
  if(policy==='match-censored-baseline'){a.early[kind]={outcome:'matched-censoring',reason:'original optional opportunity unavailable; identical planned input path'};return false;}
  phase='early-'+kind+'-available';const deadline=clock.now()+45000;
  while(clock.now()<deadline){const st=await state(),status=classifyEarlyWindow(st,registered);
    if(status==='terminal'){a.early[kind]={outcome:'censored',reason:'all fixtures terminal before this opportunity',at:st.t,assets:st.progress.assets};return false;}
    if(status==='available'){a.early[kind]={outcome:'available',at:st.t,assets:st.progress.assets};return true;}
    await wait(300);
  }
  a.early[kind]={outcome:'censored',reason:'not registered in bounded early opportunity'};return false;
}
if(await earlyWindow('tv',s=>!!tvSlot(s))){
  // Terminal may be reached between availability and the trusted input. This is
  // measured censoring, not a broken TV. State before click determines opportunity.
  const tvBefore=await state();
  if(tvBefore.progress.allTerminal)a.early.tv={outcome:'censored',reason:'terminal before actual TV input'};
  else {
    await action('early-tv-on',async row=>{if(row.before.progress.allTerminal){row.censored=true;return;}await click(/^TV.*Off$/);const s=await awaitState(s=>tvSlot(s)?.intensity>0&&tvSlot(s)?.visible,45000);row.intensity=tvSlot(s).intensity;row.held=s.progress.held;});
    const tvAction=a.actions.at(-1);if(tvAction.censored)a.early.tv={outcome:'censored',reason:'terminal before actual TV input'};else {a.early.tv.executed=true;a.early.tv.inputEvent=tvAction.inputs.find(e=>e.name==='click')??tvAction.inputs[0];a.early.tv.outcome=!tvAction.after.releaseEvent||a.early.tv.inputEvent.t<tvAction.after.releaseEvent.t?'observed':'censored-input-delivered-after-terminal';await action('early-tv-off',async()=>{for(let i=0;i<3;i++){await click(/^TV/);await frames()}await awaitState(s=>tvSlot(s)?.intensity===0&&(tvSlot(s)?.visible||(candidate&&tvSlot(s)?.held&&s.progress.exchange?.returns>0)),45000);});}
  }
}
if(await earlyWindow('lamp',s=>lampSlots(s).length>0)){
  const lampBefore=await state();
  if(lampBefore.progress.allTerminal)a.early.lamp={outcome:'censored',reason:'terminal before actual lamp input'};
  else {
    await action('early-lamp-on',async row=>{if(row.before.progress.allTerminal){row.censored=true;return;}await click(/^Lamp.*Off$/);const s=await awaitState(s=>lampSlots(s).some(l=>l.intensity>0&&l.visible),45000);row.activeLamps=lampSlots(s).filter(l=>l.intensity>0).map(l=>l.id);});
    const lampAction=a.actions.at(-1);if(lampAction.censored)a.early.lamp={outcome:'censored',reason:'terminal before actual lamp input'};else {a.early.lamp.executed=true;a.early.lamp.inputEvent=lampAction.inputs.find(e=>e.name==='click')??lampAction.inputs[0];a.early.lamp.outcome=!lampAction.after.releaseEvent||a.early.lamp.inputEvent.t<lampAction.after.releaseEvent.t?'observed':'censored-input-delivered-after-terminal';await action('early-lamp-off',async()=>{await click(/^Lamp.*On$/);await awaitState(s=>lampSlots(s).every(l=>l.intensity===0),45000);});}
  }
}
await save();
phase='full-asset-settle';await frames();
const settleDeadline=clock.now()+120000;let stable=null;
while(clock.now()<settleDeadline){const s=await state();a.latestProgress=s.progress;a.pending=pending.size;await save();if(a.errors.some(e=>['asset-status','asset-request-failed','pageerror'].includes(e.kind)))throw Error('ASSET_OR_APP_ERROR');if(s.progress?.assets===177&&s.progress.allTerminal&&s.progress.terminal===15&&s.progress.registered===15&&s.progress.held===0&&!s.progress.failReason&&s.slots.every(l=>l.terminal==='loaded'&&l.visible)&&s.lastDraw?.assets===177&&s.lastDraw?.terminal===15&&s.lastDraw?.released&&pending.size===0&&clock.now()-lastAsset>=1000){if(stable&&stable.assets===s.progress.assets&&stable.textureCallbacks===s.progress.textureCallbacks){a.settled=s;break}stable=s.progress;}else stable=null;await wait(500)}
if(!a.settled)throw Error('FULL_ASSET_SETTLE_HOLD');a.assetIdentity=await identity(a);a.terminalWall=wall();a.terminalDraw=a.settled.firstTerminalDraw;a.releaseEvent=a.settled.releaseEvent;if(!a.terminalDraw||!a.releaseEvent||a.terminalDraw.t<a.releaseEvent.t)throw Error('TERMINAL_DRAW_UNPROVEN');await frames();a.firstSettledSha=await screen('settled-lounge');a.firstSettledWall=wall();a.fullDrawNavigationMs=a.firstSettledWall-a.navigationWallStart;a.startupTrace=await snapshot();if(candidate){const ex=a.startupTrace.trace.exchange,borrow=ex?.events.find(e=>e.kind==='borrow'&&e.before===5&&e.after===5&&e.donorIntensity===0&&!e.donorVisible&&e.targetIntensity===1.75&&e.targetVisible);a.exchangeProof={configured:ex?.configured,borrow,borrowedDraw:a.startupTrace.trace.renders.find(r=>r.points===5&&r.exchangeBorrowed&&r.terminal<15&&r.t>=(borrow?.t??Infinity)),terminalDonor:ex?.donor,terminalBorrowed:ex?.borrowed,terminalPoints:a.terminalDraw.points};if(!a.exchangeProof.configured||!a.exchangeProof.borrow||!a.exchangeProof.borrowedDraw||!a.exchangeProof.terminalDonor?.visible||a.exchangeProof.terminalDonor.identity!=='central-towpath'||a.exchangeProof.terminalDonor.intensity!==0||a.exchangeProof.terminalDonor.castShadow!==false||a.exchangeProof.terminalBorrowed||a.exchangeProof.terminalPoints!==20)throw Error('EXCHANGE_ACTUAL_EFFECT_HOLD');}if(a.startupTrace.trace.renderTotal!==a.startupTrace.trace.renders.length)throw Error('STARTUP_TRACE_CENSORED');a.assetResponseMultiset=a.assetResponses.map(r=>r.path+'|'+r.status+'|'+r.bytes).sort();await save();
await action('settled-fixed-lounge',async()=>{await selectLounge();await awaitState(s=>s.marker===a.ready.marker,45000)});
await action('walk-look',async row=>{if(!(await cv.evaluate((e,{x,y})=>document.elementFromPoint(x,y)===e,{x,y})))throw Error('CANVAS_OCCLUDED');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+90,y,{steps:12});await p.mouse.up();await wait(300);});
await action('walk-move-release',async row=>{await p.keyboard.down('KeyW');await wait(650);await p.keyboard.up('KeyW');await wait(850);const after=await state();if(after.marker===row.before.marker)throw Error('NO_WALK_MOVEMENT');row.release1=after.marker;await wait(350);row.release2=(await state()).marker;if(row.release1!==row.release2)throw Error('RELEASE_NOT_SETTLED');});
await action('lounge-reset',async()=>{await selectLounge()});
await action('settled-tv-on',async()=>{await click(/^TV.*Off$/);await awaitState(s=>tvSlot(s)?.intensity>0&&tvSlot(s)?.visible,45000);});
await action('settled-tv-off',async()=>{for(let i=0;i<3;i++){await click(/^TV/);await frames()}await awaitState(s=>tvSlot(s)?.intensity===0&&tvSlot(s)?.visible,45000);});
await action('settled-lamp-on',async()=>{await click(/^Lamp.*Off$/);await awaitState(s=>lampSlots(s).some(l=>l.intensity>0&&l.visible),45000);});
await action('settled-lamp-off',async()=>{await click(/^Lamp.*On$/);await awaitState(s=>lampSlots(s).every(l=>l.intensity===0&&l.visible),45000);});
await action('curtains-close',async()=>{await click(/^Curtains.*Open$/);await p.getByRole('button',{name:/^Curtains.*Closed$/}).waitFor({timeout:45000});await wait(1300)});
await action('curtains-open',async()=>{await click(/^Curtains.*Closed$/);await p.getByRole('button',{name:/^Curtains.*Open$/}).waitFor({timeout:45000});await wait(1300)});
await action('night',async()=>{await click('Night');await awaitState(s=>s.route.tod==='night',12000)});
await action('noon',async()=>{await click('Noon');await awaitState(s=>s.route.tod==='noon',12000)});
await action('bathroom-mirror',async()=>{await click(/^Bathroom/);await awaitState(s=>s.route.preset==='g13_bath',12000);await wait(850)});
// Source-backed exact bathroom door hinge [-4.25,0,2.71], width .81,
// open rotation -PI+.15 and closed rotation -PI/2. Rotate actual camera by
// trusted pointer drag, never set internal pose; real hint required.
async function aimBathroomDoor(open,initialPitch) {
  const st=await state(),m=st.marker?.match(/translate\((-?[\d.]+),\s*(-?[\d.]+)\) rotate\((-?[\d.]+)\)/);
  if(!m||st.route.preset!=='g13_bath')throw Error('BATH_POSE_UNPROVEN');
  const px=Number(m[1]),pz=Number(m[2]),deg=Number(m[3]),rot=open?-Math.PI+.15:-Math.PI/2;
  const tx=-4.25+Math.cos(rot)*.405,tz=2.71-Math.sin(rot)*.405,target=Math.atan2(tx-px,-(tz-pz))*180/Math.PI;
  const delta=((target-deg+540)%360)-180,sensitivity=.0062*76/70,dx=-delta*Math.PI/180/sensitivity;
  const dy=initialPitch?-Math.atan2(.9-1.55,Math.hypot(-5.75+4.6,3.9-3.1))/sensitivity:0;
  if(!Number.isFinite(dx)||Math.abs(dx)>box.width*.45)throw Error('DOOR_AIM_RANGE');
  if(!(await cv.evaluate((e,{x,y})=>document.elementFromPoint(x,y)===e,{x,y})))throw Error('DOOR_AIM_OCCLUDED');
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:12});await p.mouse.up();await frames();
}
await action('bath-door-aim-open',async()=>aimBathroomDoor(true,true));
await action('door-close',async()=>{await click(/^Toggle Door/);await p.getByText('G.13 Bathroom door closed',{exact:true}).waitFor({timeout:45000});await wait(1300);});
await action('bath-door-aim-closed',async()=>aimBathroomDoor(false,false));
await action('door-open',async()=>{await click(/^Toggle Door/);await p.getByText('G.13 Bathroom door opened',{exact:true}).waitFor({timeout:45000});await wait(1300);});
await action('exit-walk',async()=>{await click('Exit Walk');await awaitState(s=>s.route.walk==='0',12000);await wait(850)});
await action('overview-orbit',async()=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+75,y,{steps:12});await p.mouse.up();await wait(650)});
await action('overview-reset',async()=>{await click(/^G\.13 View$/);await wait(850)});
await action('section',async()=>{const select=p.locator('select').filter({has:p.locator('option[value=professional]')}).filter({visible:true});if(await select.count()!==1)throw Error('PRO_CONTROL');await select.focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');if(await select.inputValue()!=='professional')throw Error('PRO_SELECTION_UNPROVEN');const section=p.locator('button[title="3D Section Cut & Daylight Sun Study"]').filter({visible:true});if(await section.count()!==1)throw Error('SECTION_CONTROL');await section.click({timeout:45000});const slider=p.getByRole('slider',{name:'Horizontal section cut elevation in metres'});await slider.focus();for(let i=0;i<28;i++)await p.keyboard.press('ArrowLeft');await wait(500);if(Number(await slider.inputValue())>=2.6)throw Error('SECTION_UNCHANGED');});
await action('section-reset',async()=>{const panel=p.getByRole('region',{name:'3D section cut and daylight sun study'});const reset=panel.getByRole('button',{name:'Reset',exact:true}).filter({visible:true});if(await reset.count()!==1)throw Error('SECTION_RESET');await reset.click();await wait(500);});
a.final=await snapshot();a.finalDroppedFrames=a.final.trace.renderTotal-a.final.trace.renders.length;if(a.final.trace.assets!==177||!a.final.trace.allTerminal||a.final.trace.failReason||a.final.trace.slots.some(l=>!l.visible||l.terminal!=='loaded')||pending.size||a.final.perf.inputs.filter(e=>e.trusted).length<10)throw Error('SETTLE_OR_TRUST_HOLD');a.status='ACTUAL_SCOPE_PENDING_VISUAL';
}catch(e){a.reason=clean(e);if(p&&!p.isClosed()){try{a.final=await snapshot()}catch{}}}finally{clearTimeout(guard);try{await ctx?.close();a.closed=true}catch{}a.elapsed=wall();await save();console.log(JSON.stringify({label,status:a.status,reason:a.reason,elapsed:a.elapsed,assets:a.latestProgress?.assets,screens:a.screens.length,closed:a.closed}));}
return a;
}
try{browser=await chromium.launch({executablePath:process.env.BH_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,timeout:18000,args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions']});kill=setTimeout(()=>void browser.close().catch(()=>{}),495000);const sys=await browser.newBrowserCDPSession();report.renderer=(await sys.send('SystemInfo.getInfo')).gpu?.auxAttributes?.glRenderer;await sys.detach();if(!/ANGLE.*Iris.*Direct3D11/i.test(report.renderer??''))throw Error('HARDWARE_MISMATCH');if(mode==='exploratory-candidate'){
  const c=await arm(true);
  report.status=c.status==='ACTUAL_SCOPE_PENDING_VISUAL'?'EXPLORATORY_ACTUAL_NOT_MATCHED':'EXPLORATORY_HOLD';
  report.noMatchedClaim=true;
}else {
  const base=await arm(false);
  if(base.status==='ACTUAL_SCOPE_PENDING_VISUAL'&&base.closed){
    const c=await arm(true,base);
    if(c.status==='ACTUAL_SCOPE_PENDING_VISUAL'&&JSON.stringify(c.assetIdentity)===JSON.stringify(base.assetIdentity)&&JSON.stringify(c.assetResponseMultiset)===JSON.stringify(base.assetResponseMultiset)&&c.settled.marker===base.settled.marker&&c.settled.route.preset===base.settled.route.preset&&c.settled.route.tod===base.settled.route.tod&&c.settled.route.walk===base.settled.route.walk){
      report.status=equalObservedEarlySequence(base,c)?'MATCHED_ACTUAL_PENDING_VISUAL_AND_SPEED':'CENSORED_INPUT_SEQUENCE_UNMATCHED';
    }
  }else report.candidateSkipped='Original did not meet strict full-scope readiness/actions; no automatic exploratory retry.';
}}
catch(e){report.reason=clean(e)}finally{clearTimeout(kill);try{await browser?.close();report.closed=true}catch{}await save();console.log(JSON.stringify({status:report.status,candidateSkipped:report.candidateSkipped,closed:report.closed}));}
