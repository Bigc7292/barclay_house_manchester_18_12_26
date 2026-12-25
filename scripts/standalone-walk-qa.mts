import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {route,sourceEdge,distance as d,roomAt,type XZ} from '../src/qa/standaloneWalkPlanner';
import {TWO_BED_ROOMS} from '../src/data/twoBedPlan';
const pw=await import(process.env.BH_PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BH_STANDALONE_URL??'http://127.0.0.1:5496',out=process.env.BH_STANDALONE_EVIDENCE??'standalone-walk-evidence';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('QA localhost only');
await fs.mkdir(out,{recursive:true});
const entry=process.env.BH_STANDALONE_PRESET??'i_hall';
if(!['i_hall','i_living','i_kitchen','i_bed1','i_bed2','interior'].includes(entry))throw Error('Unsupported test entry');
const report:any={sourceSha:process.env.BH_STANDALONE_SOURCE_SHA??'unreported',entry,qualification:'Actual trusted browser keys and pointer. No camera setter. Preset-specific fixture is not physical room entry. Planning candidate is not evidence.',steps:[],errors:[],responses:[],requestFailures:[]};
const save=()=>fs.writeFile(path.join(out,'ledger.json'),JSON.stringify(report,null,2));
const started=performance.now(),now=()=>Math.round(performance.now()-started),record=(x:any)=>report.steps.push({t:now(),...x});
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const ext=async<T,>(promise:Promise<T>,ms=10000)=>{let timer:any;try{return await Promise.race([promise,new Promise<never>((_,rej)=>timer=setTimeout(()=>rej(Error('bounded deadline '+ms)),ms))]);}finally{clearTimeout(timer);}};
const norm=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
let browser:any,page:any,watch:any;
try{
 browser=await pw.chromium.launch({headless:true,executablePath:process.env.BH_CHROME_EXE,args:['--enable-gpu','--use-angle=d3d11','--enable-webgl','--disable-background-networking','--disable-extensions']});
 watch=setTimeout(()=>browser.close().catch(()=>{}),Number(process.env.BH_STANDALONE_WATCHDOG_MS??210000));
 const mobile=process.env.BH_STANDALONE_MOBILE==='1',context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
 await context.route('**/*',(r:any)=>r.request().url().startsWith(base)&&r.request().resourceType()!=='media'?r.continue():r.abort());
 page=await context.newPage();const pending=new Set<any>();let lastNet=now();page.on('pageerror',(e:any)=>report.errors.push(String(e)));page.on('request',(r:any)=>{if(r.url().startsWith(base)){pending.add(r);lastNet=now();}});page.on('response',(r:any)=>{if(r.url().startsWith(base)){report.responses.push({path:new URL(r.url()).pathname,status:r.status()});if(r.status()>=400)report.errors.push('HTTP '+r.status()+' '+r.url());}});page.on('requestfinished',(r:any)=>{pending.delete(r);lastNet=now();});page.on('requestfailed',(r:any)=>{pending.delete(r);if(r.url().startsWith(base))report.requestFailures.push({url:r.url(),failure:r.failure()});lastNet=now();});
 report.url=base+'/?space=interior&model=project&tod=noon&preset='+entry+'&walk='+(entry==='interior'?'0':'1')+'&standaloneWalkQa=1'+(process.env.BH_STANDALONE_CANDIDATE==='1'?'&standalonePhysicalInteractions=1&standaloneClearanceReview=1':'')+(process.env.BH_STANDALONE_NAMED_DOORS==='1'?'&standaloneNamedDoorsReview=1':'');
 await page.goto(report.url,{waitUntil:'domcontentloaded',timeout:30000});
 const snap=()=>ext<any>(page.evaluate(()=>((window as any).__BH_STANDALONE_QA__?.snapshot()??null)),10000);
 const state=async()=>{const q=await snap();if(!q?.pose?.fp||q.pose.flying)throw Error('Native Walk pose not settled');return q;};
 const point=(s:any):XZ=>[s.pose.p[0],s.pose.p[2]];
 const shot=async(name:string)=>{try{const file=path.join(out,name+'.png'),bytes=await page.screenshot({path:file,timeout:10000});return {file,sha256:createHash('sha256').update(bytes).digest('hex')};}catch(e){return {error:String(e)};}};
 await page.locator('[data-scene-ready="true"]').waitFor({timeout:65000});if(entry==='interior'){await page.getByRole('button',{name:'Walk',exact:true}).first().click({timeout:12000});record({op:'trusted Walk from Dollhouse'});}
 const deadline=performance.now()+55000;let initial:any=null,quiet=0;
 while(performance.now()<deadline){try{const q=await state();if(!pending.size&&now()-lastNet>=1800){quiet ||= now();if(now()-quiet>=1800){initial=q;break;}}else quiet=0;}catch{quiet=0;}await delay(250);}
 if(!initial){record({op:'readiness HOLD',pending:pending.size});throw Error('Did not reach stable actual Walk; no acceptance');}
 record({op:'initial settled actual pose',pose:initial.pose,room:roomAt(point(initial)),renderer:initial.renderer,loadedSlots:initial.loadedSlots,boxes:initial.boxes,doors:initial.doors,staticDoorBoxes:initial.staticDoorBoxes,dining:initial.dining,wardrobes:initial.wardrobes,features:initial.features,evidence:await shot('initial')});
 const face=async(t:number[])=>{for(let n=0;n<4;n++){const q=await state(),dx=t[0]-q.pose.p[0],dy=t[1]-q.pose.p[1],dz=t[2]-q.pose.p[2],yaw=norm(Math.atan2(-dx,-dz)-q.pose.yaw),pitch=Math.atan2(dy,Math.hypot(dx,dz))-q.pose.pitch;if(Math.abs(yaw)<.045&&Math.abs(pitch)<.045)return;const box=await page.locator('canvas').boundingBox({timeout:5000});if(!box)throw Error('Missing canvas');const s=.0062*q.pose.fov/70,x=box.x+box.width*.5,y=box.y+box.height*.48;await page.mouse.move(x,y);await page.mouse.down();try{await page.mouse.move(x+Math.max(-Math.min(320,box.width*.39),Math.min(Math.min(320,box.width*.39),yaw/s)),y+Math.max(-160,Math.min(160,pitch/s)),{steps:4});}finally{await page.mouse.up();}await delay(130);}};
 const pulse=async(key:string,ms:number)=>{await page.keyboard.down(key);try{await delay(ms);}finally{await page.keyboard.up(key);}await delay(140);};
 const roomDoor=(r:string)=>r==='bath'?'Door_bath':r==='store'?'Door_storage':null;
 const tryDoor=async(r:string,q:any)=>{const id=roomDoor(r);if(!id)return false;const door=q.doors.find((x:any)=>x.id===id&&!x.open&&x.projection&&d(point(q),[x.projection.position[0],x.projection.position[2]])<1.9);if(!door)return false;await face(door.projection.position);await page.keyboard.press('e');await delay(850);const x=(await state()).doors.find((a:any)=>a.id===id);record({op:'trusted E door',room:r,before:door,after:x,evidence:await shot('door-'+r+'-'+now())});return !!x?.open;};
 const go=async(room:string,goal?:XZ,tolerance=.22)=>{const avoid:XZ[]=[];let stalls=0;const start=now();for(let i=0;i<100&&now()-start<65000;i++){
   const q=await state(),pos=point(q);if(await tryDoor(room,q))continue;
   const planning={...q,boxes:[...q.boxes,...(q.staticDoorBoxes??[])]};const r=route(pos,room,planning,avoid,goal,tolerance)??route(pos,room,q,avoid,goal,tolerance);if(!r){record({op:'no analytic candidate HOLD',room,pose:q.pose,nearBoxes:q.boxes.filter((b:any)=>d(pos,[b.cx,b.cz])<1.4)});return false;}
   if(r.path.length<2){record({op:'actual room arrival',room,firstPlanLabel:roomAt(pos),qualification:'planner returns singleton only when target inset polygon and requested goal satisfied; overlapping label not a failure',pose:q.pose,evidence:await shot('room-'+room+'-'+now())});return true;}
   let t=r.path[1];for(const p of r.path.slice(2,9))if(d(pos,p)<.68&&sourceEdge(pos,p,planning))t=p;
   await face([t[0],q.pose.p[1],t[1]]);const ms=Math.max(60,Math.min(220,d(pos,t)/2.2*1000));await pulse('w',ms);
   const after=await state(),travel=d(pos,point(after));record({op:'trusted walk pulse',room,from:q.pose.p,to:after.pose.p,target:t,ms,travel});
   if(travel<.020||d(pos,t)-d(point(after),t)<.015){avoid.push(t);if(++stalls>=8){record({op:'actual walk blocked HOLD',room,pose:after.pose,evidence:await shot('blocked-'+room+'-'+now())});return false;}}else stalls=0;
 }record({op:'bounded route HOLD',room,pose:(await state()).pose,evidence:await shot('timeout-'+room+'-'+now())});return false;};
 const inspectNamedDoor=async(id:string)=>{
    const q=await state(),door=q.doors.find((x:any)=>x.id===id);if(!door){record({op:'named door HOLD source identity/geometry not applied',id});return false;}
    if(!await go('hall',id==='Door_bath'?[-.75,2.75]:[-.30,3.05],.16)){record({op:'named door stance HOLD',id});return false;}
    let before=(await state()).doors.find((x:any)=>x.id===id);await face(before.projection.position);await page.keyboard.press('e');await delay(1000);
    let after=(await state()).doors.find((x:any)=>x.id===id);record({op:'named door trusted E',id,before,after,evidence:await shot('named-door-'+id+'-changed')});
    if(before.open===after.open)return false;
    await face(after.projection.position);await page.keyboard.press('e');await delay(1000);
    let restored=(await state()).doors.find((x:any)=>x.id===id);record({op:'named door trusted restore',id,after:restored,restored:restored.open===before.open,evidence:await shot('named-door-'+id+'-restored')});
    return restored.open===before.open;
 };
 const inspectWardrobe=async(room:string)=>{const id='tb_'+room+'_wardrobe';const q=await state(),leaves=q.wardrobes.filter((x:any)=>x.id===id);if(!leaves.length){record({op:'wardrobe HOLD no source leaf',room});return;}
 for(const side of ['left','right']){let s=await state(),leaf=s.wardrobes.find((x:any)=>x.id===id&&x.side===side);if(!leaf?.projection)continue;const t=leaf.projection.position,origin=point(s);
 const preferred: XZ[]=room==='bed1'?[[-2,-1.15],[-2.15,side==='left'?-.95:-1.35],[-1.8,-1.45]]:side==='left'?[[.5,-2.6],[.5,-2.7],[.6,-2.5]]:[[1.1,-2.4],[1.2,-2.4],[1,-2.5]];const stances=[...preferred,...[.9,1.2,1.5,1.8].flatMap(r=>Array.from({length:16},(_,i)=>[t[0]+Math.cos(i*Math.PI/8)*r,t[2]+Math.sin(i*Math.PI/8)*r] as XZ))].filter(p=>roomAt(p)===room&&d(p,[t[0],t[2]])>=.5&&d(p,[t[0],t[2]])<2.3).sort((a,b)=>(preferred.includes(a)?preferred.indexOf(a)-10:d(origin,a))-(preferred.includes(b)?preferred.indexOf(b)-10:d(origin,b)));
 let found=false,a:any=null,attempts=0;
 for(const p of stances.slice(0,40)){
  s=await state();if(!route(point(s),room,s,[],p,.14)||!await go(room,p,.14))continue;
  found=true;s=await state();leaf=s.wardrobes.find((x:any)=>x.id===id&&x.side===side);
  await face(leaf.projection.position);await page.keyboard.press('e');await delay(850);a=(await state()).wardrobes.find((x:any)=>x.id===id&&x.side===side);
  record({op:'trusted wardrobe open',room,side,stance:point(await state()),before:leaf,after:a,preset:(await state()).pose.preset,opened:a.angle>.15,evidence:await shot('wardrobe-open-'+room+'-'+side+'-'+(++attempts))});
  if(a.angle>.15)break;
  if(attempts>=3){const open=page.getByRole('button',{name:'Open '+side+' wardrobe',exact:true});if(await open.isVisible()){await open.click({timeout:3000});await delay(850);a=(await state()).wardrobes.find((x:any)=>x.id===id&&x.side===side);record({op:'trusted physical wardrobe HUD open fallback',room,side,opened:a.angle>.15,after:a,evidence:await shot('wardrobe-hud-open-'+room+'-'+side)});}break;}
 }
 if(!found||!a){record({op:'wardrobe approach HOLD',room,side});continue;}
 if(a.angle>.15){
 const openedAt=point(await state());
 const probe=()=>page.evaluate(({id,side}:any)=>(window as any).__BH_STANDALONE_QA__?.probe(id,side),{id,side});
 let sight=await probe();
 const observeStances:XZ[]=room==='bed1'?[[-2.15,-1.15],[-1.85,-1.30],[-2.2,-1.45]]:side==='left'?[[.5,-2.6],[.5,-2.7],[.6,-2.5]]:[[1.1,-2.4],[1.2,-2.4],[1.3,-2.4]];
 for(const p of observeStances){if(sight?.visible)break;const curr=await state();if(d(point(curr),p)<.15||!route(point(curr),room,curr,[],p,.13))continue;if(await go(room,p,.13))sight=await probe();}
 if(sight?.visible&&sight.hits?.[0]?.target){await face(sight.hits[0].target);record({op:'actual inside rail/hanger ray and screenshot',room,side,sight:await probe(),evidence:await shot('wardrobe-interior-'+room+'-'+side)});}
 else{if(a.interior)await face(a.interior);record({op:'interior observation HOLD no visible exact internal primitive',room,side,sight,evidence:await shot('wardrobe-interior-'+room+'-'+side)});}
 if(d(point(await state()),openedAt)>.14)await go(room,openedAt,.12);
 a=(await state()).wardrobes.find((x:any)=>x.id===id&&x.side===side);await face(a.projection.position);await page.keyboard.press('e');await delay(850);a=(await state()).wardrobes.find((x:any)=>x.id===id&&x.side===side);
 if(a.angle>.035){const close=page.getByRole('button',{name:'Close '+side+' wardrobe',exact:true});if(await close.isVisible()){await close.click({timeout:3000});await delay(850);a=(await state()).wardrobes.find((x:any)=>x.id===id&&x.side===side);record({op:'trusted physical wardrobe HUD close fallback',room,side,closed:a.angle<.035,after:a});}}
 record({op:'trusted wardrobe close',room,side,closed:a.angle<.035,after:a});
 }
 }
 };
 const controls=async()=>{for(const pair of [['Main Light','lamp'],['Lamp','lamp'],['Curtains','curtain']]){const b=page.getByRole('button',{name:new RegExp('^'+pair[0])}).first();if(!await b.isVisible()){record({op:'control HOLD not visible',name:pair[0]});continue;}const before=(await state()).features,text=await b.innerText();await b.click({timeout:5000});await delay(350);record({op:'trusted control toggle',name:pair[0],beforeText:text,afterText:await b.innerText(),before,after:(await state()).features});await b.click({timeout:5000});await delay(250);}};
 const inspectFridge=async()=>{
   for(const which of ['fridge','freezer']){
     const button=page.getByRole('button',{name:new RegExp('^Open '+which)}).first();
     if(!await button.isVisible()){record({op:'physical fridge control HOLD',which,preset:(await state()).pose.preset});continue;}
     const before=(await state()).features.find((x:any)=>x.kind==='fridge');
     await button.click({timeout:5000});await delay(1100);
     const after=(await state()).features.find((x:any)=>x.kind==='fridge');
     if(after?.body?.position)await face(after.body.position);
     record({op:'physical kitchen trusted compartment open',which,before,after,preset:(await state()).pose.preset,evidence:await shot('physical-fridge-'+which)});
     const close=page.getByRole('button',{name:new RegExp('^Close '+which)}).first();
     if(await close.isVisible()){await close.click({timeout:5000});await delay(900);record({op:'physical kitchen trusted compartment close',which,after:(await state()).features.find((x:any)=>x.kind==='fridge')});}
   }
 };
 const inspectSeat=async()=>{
   if(!await go('living',[2.18303,-.90],.10)){record({op:'physical seat approach HOLD'});return;}
   const sit=page.getByRole('button',{name:'Sit on sofa',exact:true}).first();
   if(!await sit.isVisible()){record({op:'physical seat button HOLD',preset:(await state()).pose.preset});return;}
   const target:XZ=[2.18303,-.90];
   let q:any=null,before:any=null;
   for(let attempt=0;attempt<3;attempt++){
    for(let n=0;n<5;n++){const curr=await state(),pos=point(curr),distance=d(pos,target);if(distance<.022)break;
     await face([target[0],curr.pose.p[1],target[1]]);await pulse('w',Math.max(8,Math.min(32,distance/3.2*1000)));const after=await state();record({op:'trusted micro-align to source-known seat entry',before:curr.pose,after:after.pose,target});}
    before=(await state()).pose;await sit.click({timeout:5000});q=null;
    const deadline=now()+12000;while(now()<deadline){try{q=await state();if(q.pose.seat==='seated')break;}catch{}if(await page.getByText(/Move to the clear front corner/).first().isVisible())break;await delay(180);}
    record({op:'physical trusted Sit',attempt,before,after:q?.pose,evidence:await shot('physical-seat-'+attempt)});
    if(q?.pose.seat==='seated')break;
   }
   if(q?.pose.seat!=='seated')return;
   // A private synthetic SILENCE transport fixture, not music or user media.
   // No fetch, no bundled audio; actual trusted TV click is exercised.
   try{
    const rate=8000,frames=rate*5,wav=Buffer.alloc(44+frames*2);
    wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(frames*2,40);
    const fixture=path.join(out,'private-silent-transport.wav');await fs.writeFile(fixture,wav);
    const input=page.getByLabel('Choose authorized local audio');await input.setInputFiles(fixture,{timeout:3000});await delay(350);
    const tv=page.getByRole('button',{name:/^TV/}).first();const beforeTv=await tv.innerText();await tv.click({timeout:5000});await delay(500);const afterTv=await tv.innerText();
    record({op:'trusted TV click after synthetic silent local file selection (transport only)',beforeTv,afterTv,features:(await state()).features.filter((f:any)=>f.kind==='tv'),evidence:await shot('physical-seat-tv')});
    const clear=page.getByRole('button',{name:'Clear audio',exact:true});if(await clear.isVisible())await clear.click({timeout:3000});
   }catch(e){record({op:'local silent transport test HOLD',error:String(e)});}
   const stand=page.getByRole('button',{name:'Stand from sofa',exact:true}).first();
   if(!await stand.isVisible())return;
   await stand.click({timeout:5000});q=null;const end=now()+22000;
   while(now()<end){try{q=await state();if(q.pose.seat==='standing')break;}catch{}await delay(180);}
   record({op:'physical trusted Stand',before,after:q?.pose,evidence:await shot('physical-stand')});
 };
 const targetList=(process.env.BH_STANDALONE_TARGETS??'bath,store,bed1,bed2,living,kitchen').split(',');
 if(entry==='i_hall'||entry==='interior'){
 let hall=roomAt(point(initial))==='hall'||await go('hall');record({op:'hall origin',pass:hall});if(hall)await controls();if(hall&&process.env.BH_STANDALONE_NAMED_DOORS==='1'){await inspectNamedDoor('Door_entrance');await inspectNamedDoor('Door_bath');hall=await go('hall',[initial.pose.p[0],initial.pose.p[2]],.24);}
 for(const room of targetList){if(!TWO_BED_ROOMS.some(r=>r.id===room)||room==='hall')continue;if(!hall){record({op:'room unverified, hall return failed',room});continue;}
 const arrived=await go(room,room==='kitchen'?[2.6,2.9]:undefined);record({op:'room verdict',room,arrived});
 if(!arrived&&(room==='bed2'||room==='kitchen')){
  // Actual source-derived frontier, not a candidate path/room PASS. Approach only
  // with real movement, then use a bounded native key and retain actual block IDs.
  const stance:XZ=room==='bed2'?[.04,-.65]:[1.10,2.40],target:XZ=room==='bed2'?[.04,-1.10]:[1.15,2.65];
  if(await go('living',stance,.20)){const before=await state();await face([target[0],before.pose.p[1],target[1]]);await pulse('w',180);const after=await state();record({op:'actual native frontier diagnostic (not room pass)',room,stance,target,before:before.pose,after:after.pose,travel:d(point(before),point(after)),evidence:await shot('frontier-'+room+'-'+now())});}
  else record({op:'frontier stance HOLD',room,stance});
 }if(arrived&&room.startsWith('bed'))await inspectWardrobe(room);
 if(arrived&&room==='bed2'){
   let mirror=await page.evaluate(()=>(window as any).__BH_STANDALONE_QA__?.probe('tb_bed2_mirror'));
   for(const p of [[0,-2.3],[.1,-2.4],[.3,-2.5],[.5,-2.6]] as XZ[]){if(mirror?.visible)break;const curr=await state();if(route(point(curr),'bed2',curr,[],p,.14)&&await go('bed2',p,.14))mirror=await page.evaluate(()=>(window as any).__BH_STANDALONE_QA__?.probe('tb_bed2_mirror'));}
   if(mirror?.target)await face(mirror.target);
   record({op:mirror?.visible?'actual mirror direct ray (visual review required)':'mirror visibility HOLD',mirror,evidence:await shot('bed2-mirror')});
 }
 if(arrived&&room==='bath'){
  const deep=await go('bath',[-2.05,3.65],.18);record({op:'actual deeper bathroom approach',arrived:deep,pose:(await state()).pose});
  if(deep)for(const id of ['tb_shower','tb_vanity','tb_wc']){if(id==='tb_vanity'){const available=await go('bath',[-2.15,3.2],.16);record({op:'actual vanity-side standing approach',arrived:available,pose:(await state()).pose});}const sight=await page.evaluate((id:string)=>(window as any).__BH_STANDALONE_QA__?.probe(id),id);if(sight?.target)await face(sight.target);record({op:'actual bath fixture observation',id,sight,evidence:await shot('bath-fixture-'+id)});}
 }if(arrived&&room==='kitchen'){const s=await state();record({op:'physical kitchen interaction gating',preset:s.pose.preset,fridge:s.features.find((x:any)=>x.kind==='fridge'),openFridgeButton:await page.getByRole('button',{name:/Open fridge/}).count()});await inspectFridge();const dining=await page.evaluate(()=>(window as any).__BH_STANDALONE_QA__?.probe('tb_dining_table'));if(dining?.target)await face(dining.target);record({op:'actual dining donors and exact original duplicate visibility',dining:(await state()).dining,evidence:await shot('dining-clearance-actual')});}if(arrived&&room==='living')await inspectSeat();
 hall=await go('hall',[initial.pose.p[0],initial.pose.p[2]],.24);record({op:'reverse path to hall',from:room,arrived:hall});await save();}
 }else if(entry==='i_bed1'||entry==='i_bed2'){await inspectWardrobe(entry.slice(2));record({op:'direct room preset interaction only; not a round trip'});}
 else if(entry==='i_kitchen'){for(const which of ['fridge','freezer']){const button=page.getByRole('button',{name:new RegExp('^Open '+which)}).first();if(!await button.isVisible()){record({op:'fridge control HOLD',which});continue;}const before=(await state()).features.find((x:any)=>x.kind==='fridge');await button.click({timeout:5000});await delay(1000);const after=(await state()).features.find((x:any)=>x.kind==='fridge');record({op:'direct kitchen trusted open',which,before,after,evidence:await shot('open-'+which)});const close=page.getByRole('button',{name:new RegExp('^Close '+which)}).first();if(await close.isVisible()){await close.click({timeout:5000});await delay(1000);record({op:'trusted close',which,after:(await state()).features.find((x:any)=>x.kind==='fridge')});}}}
 else if(entry==='i_living'){if(await go('living',[2.18303,-.90],.17)){const sit=page.getByRole('button',{name:'Sit on sofa',exact:true}).first();if(await sit.isVisible()){await sit.click({timeout:5000});await delay(1500);record({op:'trusted Sit',pose:(await state()).pose,evidence:await shot('sit')});const stand=page.getByRole('button',{name:'Stand from sofa',exact:true}).first();if(await stand.isVisible()){await stand.click({timeout:5000});await delay(1500);record({op:'trusted Stand',pose:(await state()).pose,evidence:await shot('stand')});}}}await controls();}
 report.status='OBSERVED / HOLD until evidence reviewed per route and interaction; no whole-apartment pass';
}catch(e){report.errors.push(String(e));report.status='HOLD';}
finally{clearTimeout(watch);if(page){try{const t=await ext(page.evaluate(()=>((window as any).__BH_STANDALONE_QA__?.trace()??null)),5000);if(t)await fs.writeFile(path.join(out,'trace.json'),JSON.stringify(t));}catch{}}report.elapsedMs=now();await save();await browser?.close().catch(()=>{});}
