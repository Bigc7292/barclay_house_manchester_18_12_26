import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';
const root=import.meta.dirname,base=process.env.USERPROFILE,out=root,port=9486;
const chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const server=spawn(process.execPath,['serve.mjs'],{cwd:root,stdio:'inherit',windowsHide:true});
const proc=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(out,'qa-profile'),'--window-size=1024,800','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=t=>new Promise(r=>setTimeout(r,t));
let ws,bws,id=0,pending=new Map(),events=[],success=false;
function call(method,params={},sock=ws){return new Promise((resolve,reject)=>{let n=++id,t=setTimeout(()=>reject(Error('timeout '+method)),20000);pending.set(n,{resolve,reject,t});sock.send(JSON.stringify({id:n,method,params}));});}
function connect(url,collect){return new Promise((resolve,reject)=>{let w=new WebSocket(url);w.onopen=()=>resolve(w);w.onerror=reject;w.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){let p=pending.get(m.id);if(p){clearTimeout(p.t);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}else if(collect)events.push(m)};})}
async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function waitProof(test,t=25000){let last;const start=Date.now();while(Date.now()-start<t){try{last=await evaluate('window.proof');if(test(last))return last;if(last?.status==='failed')throw Error(last.message)}catch(e){if(last?.status==='failed')throw e}await sleep(100)}throw Error('proof timeout '+JSON.stringify(last));}
async function snap(name){const s=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(s.data,'base64'));}
async function mem(){
 const perf=await call('Performance.getMetrics');let browserProc=null;
 try{
   const info=await call('SystemInfo.getProcessInfo',{},bws);
   const ids=info.processInfo.map(x=>Number(x.id)).filter(x=>Number.isInteger(x)&&x>0);
   const query='Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Select-Object Id,WorkingSet64,PrivateMemorySize64 | ConvertTo-Json -Compress';
   const raw=execFileSync('powershell.exe',['-NoProfile','-Command',query],{windowsHide:true,timeout:8000,encoding:'utf8'}).trim();
   let rows=JSON.parse(raw);if(!Array.isArray(rows))rows=[rows];
   browserProc={scope:'reported CDP browser/renderer/GPU process set, working set sum may double count shared memory; not dedicated GPU VRAM',processes:rows.length,workingSetBytes:rows.reduce((a,p)=>a+p.WorkingSet64,0),privateBytes:rows.reduce((a,p)=>a+p.PrivateMemorySize64,0)};
 }catch(error){browserProc={unavailable:String(error)}}
 return {jsHeapUsed:perf.metrics.find(x=>x.name==='JSHeapUsedSize')?.value,jsHeapTotal:perf.metrics.find(x=>x.name==='JSHeapTotalSize')?.value,browserProc}
}
try{
 let tabs,version;for(let i=0;i<60;i++){try{tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();version=await (await fetch('http://127.0.0.1:'+port+'/json/version')).json();break}catch{}await sleep(250)}
 if(!tabs||!version)throw Error('Chrome CDP unavailable');
 ws=await connect(tabs[0].webSocketDebuggerUrl,true);bws=await connect(version.webSocketDebuggerUrl,false);
 for(const m of ['Page.enable','Runtime.enable','Network.enable','Performance.enable'])await call(m);
 const head=await fetch('http://127.0.0.1:5376/initializer.ply',{method:'HEAD'});if(!head.ok||head.headers.get('content-length')!=='9092628')throw Error('payload HEAD size mismatch');
 const t=Date.now();const nav=await call('Page.navigate',{url:'http://127.0.0.1:5376/'});if(nav.errorText)throw Error(nav.errorText);
 const a=await waitProof(x=>x?.status==='ready'&&x.count===133709&&x.raster[0]===512);
 const firstReadyWall=Date.now()-t;await snap('density3cm-512-c05-a0');
 const m1=await mem();const move=Date.now();await evaluate("document.querySelector('[data-move=forward]').click()");
 const b=await waitProof(x=>x?.novel&&x.drawCount>a.drawCount);
 const moveWall=Date.now()-move;
 await evaluate("const qualityEl=document.querySelector('#quality');qualityEl.value='640';qualityEl.dispatchEvent(new Event('change'))");
 const c=await waitProof(x=>x?.raster?.[0]===640&&x.drawCount>b.drawCount);await snap('density3cm-640-novel');
 const m2=await mem();await evaluate("document.querySelector('#reset').click()");const d=await waitProof(x=>x?.raster?.[0]===640&&!x.novel&&x.drawCount>c.drawCount);await snap('density3cm-640-c05-a0');
 const result={link:'http://127.0.0.1:5376/',payloadBytes:Number(head.headers.get('content-length')),payloadSha:'91946f29644ca5a8aa06a3c0276e481165b91fd8627e4633cdc746918b9a5a7f',first:a,firstReadyWallMs:firstReadyWall,moved:b,moveWallMs:moveWall,quality640:c,reset:d,memory512:m1,memory640:m2,exceptions:events.filter(x=>x.method==='Runtime.exceptionThrown').length,HTTP:events.filter(x=>x.method==='Network.responseReceived').map(x=>[x.params.response.url,x.params.response.status])};
 fs.writeFileSync(path.join(out,'browser-qa-report.json'),JSON.stringify(result,null,2));console.log('DENSITY PREVIEW READY',JSON.stringify(result));success=true;
}finally{try{await call('Browser.close',{},bws)}catch{}try{ws?.close();bws?.close()}catch{}proc.kill();if(!success)server.kill()}
if(success)console.log('Density 5376 listener retained; Chrome closed; slot released');
