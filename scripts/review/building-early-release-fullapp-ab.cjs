'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('../meshopt-review/native-toolchain/node_modules/playwright-core');
const bundled=require('../meshopt-review/native-toolchain/node_modules/@sparticuz/chromium/build/index.js').default;
const variant=process.argv[2];assert(['baseline','candidate'].includes(variant));
const root=path.resolve(variant,'dist'),dir=path.resolve('native-'+variant);fs.mkdirSync(dir,{recursive:true});const requests=[];
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.stat(file,(err,st)=>{if(err||!st.isFile()){requests.push({pathname,status:404});res.writeHead(404);return res.end()}
 requests.push({pathname,status:200,bytes:st.size});res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':st.size,'Cache-Control':'no-store'});fs.createReadStream(file).pipe(res)})
});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:await bundled.executablePath(),args:bundled.args,headless:true,timeout:20000});
 const context=await browser.newContext({viewport:{width:1000,height:600},deviceScaleFactor:1});const page=await context.newPage();
 await context.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:')||r.request().url().startsWith('data:')?r.continue():r.abort());
 const errors=[],failures=[],blocked=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('requestfailed',r=>failures.push({url:r.url(),failure:r.failure()}));page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))blocked.push(r.url())});
 await page.addInitScript(()=>{window.bhSamples={tasks:[],frames:[]};try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(window.bhSamples.tasks.length<1000)window.bhSamples.tasks.push({start:e.startTime,duration:e.duration})}).observe({type:'longtask',buffered:true})}catch{};let last=performance.now();function tick(t){if(window.bhSamples.frames.length<2500)window.bhSamples.frames.push(t-last);last=t;requestAnimationFrame(tick)}requestAnimationFrame(tick)});
 const url=origin+'/?space=building&preset=front&tod=noon&exteriorPerf=1'+(variant==='candidate'?'&buildingEarlyRelease=1':'');
 const output={variant,revision:variant==='candidate'?'ad9f54f71be711b40ea1c4d20fccb2dcb2f0ded6':'ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2',browser:browser.version(),url,runs:[],errors,failures,blocked,requests};
 const save=()=>fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(output,null,2));
 for(const phase of ['cold','reload']){
  const offset=requests.length,errOffset=errors.length,failOffset=failures.length;
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  try{await page.waitForFunction(()=>performance.getEntriesByName('bh-exterior:building:first-model-post-two-raf','mark').length>0,undefined,{timeout:70000})}catch(e){output.failure=String(e);output.last=await page.evaluate(()=>({text:document.body.innerText.slice(0,2500),marks:performance.getEntriesByType('mark').map(e=>({name:e.name,start:e.startTime,detail:e.detail})),canvas:document.querySelector('.exterior-viewport canvas')?.dataset})).catch(()=>null);save();throw e}
  const result=await page.evaluate(()=>({caps:{width:innerWidth,height:innerHeight,deviceMemory:navigator.deviceMemory,coarse:matchMedia('(pointer: coarse)').matches,visible:!document.hidden,secure:isSecureContext,cache:!!window.caches,idle:!!window.requestIdleCallback},marks:performance.getEntriesByType('mark').filter(e=>e.name.startsWith('bh-exterior:')).map(e=>({name:e.name,start:e.startTime,detail:e.detail})),canvas:{...document.querySelector('.exterior-viewport canvas').dataset},sceneReady:document.querySelector('.exterior-layout').dataset.sceneReady,samples:window.bhSamples,resources:performance.getEntriesByType('resource').filter(e=>e.name.includes('/stage/')||e.name.includes('/review-')||e.name.includes('/hybrid/')).map(e=>({name:e.name,start:e.startTime,duration:e.duration,transferSize:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize}))}));
  output.runs.push({phase,first:result,requestStart:offset,errorStart:errOffset,failStart:failOffset});save();assert.equal(result.sceneReady,'true');assert.equal(result.canvas.externalReview,'ready');assert.equal(result.canvas.westCornerReview,'ready');assert.equal(result.canvas.westUpperGfReview,'ready');assert.equal(result.canvas.reviewSpeed,'ready');assert.equal(!!result.marks.find(m=>m.name.endsWith('model-byte-requests-early')),variant==='candidate');
  const canvas=page.locator('.exterior-viewport canvas');await canvas.screenshot({path:path.join(dir,phase+'-front.png'),timeout:12000});
  const box=await canvas.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+48,box.y+box.height/2-18,{steps:4});await page.mouse.up();await page.mouse.wheel(0,-100);await page.waitForTimeout(450);await canvas.screenshot({path:path.join(dir,phase+'-orbit.png'),timeout:12000});
  const dock=page.locator('.exterior-view-dock');const entrance=dock.getByRole('button',{name:'Entrance',exact:true});await entrance.click({timeout:10000});await page.waitForTimeout(300);assert.equal(await entrance.getAttribute('aria-pressed'),'true');await canvas.screenshot({path:path.join(dir,phase+'-entrance.png'),timeout:12000});
  const front=dock.getByRole('button',{name:'Front',exact:true});await front.click({timeout:10000});assert.equal(await front.getAttribute('aria-pressed'),'true');await page.waitForTimeout(300);
  const hide=page.getByRole('button',{name:'Hide Building controls',exact:true});await hide.click({timeout:10000});const show=page.getByRole('button',{name:'Show Building controls',exact:true});await show.waitFor({state:'visible',timeout:10000});await show.click({timeout:10000});await hide.waitFor({state:'visible',timeout:10000});
  try{await page.waitForFunction(()=>{const s=document.querySelector('.exterior-viewport canvas')?.dataset.buildingCoreDiskState;return !s||['stored','hit','write-unavailable','write-expired','write-timeout','write-skipped-budget','write-skipped-view','write-skipped-hash','write-skipped-owner'].includes(s)},undefined,{timeout:7000})}catch{}
  output.runs.at(-1).after=await page.evaluate(()=>({canvas:{...document.querySelector('.exterior-viewport canvas').dataset},marks:performance.getEntriesByType('mark').filter(e=>e.name.startsWith('bh-exterior:')).map(e=>({name:e.name,start:e.startTime,detail:e.detail})),longTasks:window.bhSamples.tasks,maxRaf:Math.max(...window.bhSamples.frames),url:location.href}));
  output.runs.at(-1).controls={dragWheel:true,entrance:true,front:true,retractRestore:true};output.runs.at(-1).requests=requests.slice(offset);output.runs.at(-1).errors=errors.slice(errOffset);output.runs.at(-1).failures=failures.slice(failOffset);save();
 }
 console.log(JSON.stringify({variant,runs:output.runs.map(r=>({phase:r.phase,firstMark:r.first.marks.find(x=>x.name.endsWith('first-model-post-two-raf'))?.start,caps:r.first.caps,canvas:r.after.canvas,controls:r.controls,maxRaf:r.after.maxRaf,longTaskMax:Math.max(0,...r.after.longTasks.map(t=>t.duration)),requests:r.requests.length,failures:r.failures,errors:r.errors})),blocked},null,2));
}catch(e){fs.writeFileSync(path.join(dir,'failure.txt'),String(e.stack||e));console.error(e);process.exitCode=1}
finally{if(browser)await browser.close();server.close()}})();
