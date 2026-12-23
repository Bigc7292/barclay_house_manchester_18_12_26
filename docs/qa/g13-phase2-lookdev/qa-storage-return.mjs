import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
const root=import.meta.dirname,base=process.env.USERPROFILE,port=9498;
const chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baselineDir=path.join(base,'bh-g13-gaussian-adjacent-face-preview');
const baselineScript=path.join(root,'serve-baseline-qa.mjs');
// Exact same original baseline viewer files and PLY, separate ephemeral loopback QA port.
const baseServer=fs.readFileSync(path.join(baselineDir,'serve.mjs'),'utf8').replace('const root=path.dirname(fileURLToPath(import.meta.url))','const root='+JSON.stringify(baselineDir)).replaceAll('5377','5477');
fs.writeFileSync(baselineScript,baseServer);
const baseline=spawn(process.execPath,[baselineScript],{cwd:root,stdio:'inherit',windowsHide:true});
const candidate=spawn(process.execPath,['serve.mjs'],{cwd:root,stdio:'inherit',windowsHide:true});
const proc=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(root,'qa-profile'),'--window-size=1024,800','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=t=>new Promise(r=>setTimeout(r,t));
let ws,id=0,pending=new Map(),events=[],success=false;
function call(method,params={}){return new Promise((resolve,reject)=>{let n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('timeout '+method))},15000);pending.set(n,{resolve,reject,t});ws.send(JSON.stringify({id:n,method,params}));});}
async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function waitProof(test,t=20000){let last;const start=Date.now();while(Date.now()-start<t){try{last=await evaluate('window.proof');if(test(last))return last;if(last?.status==='failed')throw Error(last.message)}catch(e){if(last?.status==='failed')throw e}await sleep(100)}throw Error('proof timeout '+JSON.stringify(last));}
async function snap(name){const clip=await evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()");const s=await call('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:true});fs.writeFileSync(path.join(root,name+'.png'),Buffer.from(s.data,'base64'));}
try{
 let tabs;for(let i=0;i<40;i++){try{tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(800)})).json();break}catch{}await sleep(200)}
 if(!tabs)throw Error('Chrome CDP startup health failed before navigation; no retry');
 ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){let p=pending.get(m.id);if(p){clearTimeout(p.t);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}else events.push(m)};
 for(const m of ['Page.enable','Runtime.enable','Network.enable','Performance.enable'])await call(m);
 const reports=[];
 for(const [label,p,count,bytes] of [['baseline',5477,140339,9543468],['storage',5378,143313,9745700]]){
  events=[];const head=await fetch('http://127.0.0.1:'+p+'/initializer.ply',{method:'HEAD',signal:AbortSignal.timeout(3000)});if(!head.ok||Number(head.headers.get('content-length'))!==bytes)throw Error('payload HEAD mismatch '+label);
  const t=Date.now(),nav=await call('Page.navigate',{url:'http://127.0.0.1:'+p+'/'});if(nav.errorText)throw Error(nav.errorText);const first=await waitProof(x=>x?.status==='ready'&&x.count===count&&x.raster?.[0]===512);
  const firstReadyWallMs=Date.now()-t,views=[];let prev=first;
  for(const pose of ['c05-a0.png','c05-a2.png','c31-a2.png','c41-a2.png']){
   if(prev.pose!==pose){await evaluate("(()=>{const s=document.querySelector('#pose');s.value=[...s.options].find(o=>o.textContent.startsWith("+JSON.stringify(pose)+")).value;s.dispatchEvent(new Event('change'));})()");prev=await waitProof(x=>x?.status==='ready'&&x.pose===pose&&x.count===count&&!x.novel&&x.drawCount>prev.drawCount)}
   await snap(label+'-512-'+pose.replace('.png',''));views.push(prev)
  }
  // Same 640px c05-a0 camera and one deliberate 8cm forward motion.
  await evaluate("(()=>{const q=document.querySelector('#quality');q.value='640';q.dispatchEvent(new Event('change'));const s=document.querySelector('#pose');s.value=[...s.options].find(o=>o.textContent.startsWith('c05-a0.png')).value;s.dispatchEvent(new Event('change'));})()");
  const q=await waitProof(x=>x?.raster?.[0]===640&&x?.pose==='c05-a0.png'&&!x.novel&&x.drawCount>prev.drawCount);
  await snap(label+'-640-c05-a0');
  const startMove=Date.now();await evaluate("document.querySelector('[data-move=forward]').click()");
  const moved=await waitProof(x=>x?.novel&&x.drawCount>q.drawCount);const moveWallMs=Date.now()-startMove;
  await evaluate("(()=>{const s=document.querySelector('#pose');s.value=[...s.options].find(o=>o.textContent.startsWith('c31-a2.png')).value;s.dispatchEvent(new Event('change'));})()");const target640=await waitProof(x=>x?.raster?.[0]===640&&x?.pose==='c31-a2.png'&&!x.novel&&x.drawCount>moved.drawCount);await snap(label+'-640-c31-a2');
  const perf=await call('Performance.getMetrics');const report={label,count,bytes,firstReadyWallMs,first,views,quality640:q,target640,moved,moveWallMs,jsHeapUsedBytes:perf.metrics.find(x=>x.name==='JSHeapUsedSize')?.value,exceptions:events.filter(x=>x.method==='Runtime.exceptionThrown').length,HTTP:events.filter(x=>x.method==='Network.responseReceived').map(x=>[x.params.response.url,x.params.response.status])};
  reports.push(report);console.log(label,JSON.stringify(report));
 }
 fs.writeFileSync(path.join(root,'browser-qa-report.json'),JSON.stringify(reports,null,2));console.log('STORAGE RETURN PREVIEW READY http://127.0.0.1:5378/');success=true;
}finally{try{await call('Browser.close')}catch{}try{ws?.close()}catch{}proc.kill();baseline.kill();if(!success)candidate.kill()}
if(success)console.log('Candidate 5378 listener retained; Chrome closed; slot released');
