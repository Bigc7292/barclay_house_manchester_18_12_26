import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),dep=process.argv[2];const out=process.argv[3];fs.mkdirSync(out,{recursive:true});
const hosts=fs.realpathSync(path.join(dep,'three'));
const server=http.createServer((rq,res)=>{const u=new URL(rq.url,'http://127.0.0.1');try{
let f=u.pathname.startsWith('/three/')?path.resolve(hosts,u.pathname.slice(7)):path.resolve(dir,u.pathname.slice(1));
if(!(f.startsWith(hosts+path.sep)||f.startsWith(dir+path.sep)))throw Error('scope');if(!['.html','.js','.json','.ply'].includes(path.extname(f)))throw Error('type');
const types={'.html':'text/html','.js':'application/javascript','.json':'application/json','.ply':'application/octet-stream'};
res.writeHead(200,{'Content-Type':types[path.extname(f)]});res.end(fs.readFileSync(f));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const local='http://127.0.0.1:'+server.address().port;
const port=9519,chrome='C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const log=fs.openSync(path.join(out,'chrome.stderr.log'),'a');
const child=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-features=OptimizationHints,MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--user-data-dir='+path.join(out,'profile'),'--window-size=640,480','about:blank'],{stdio:['ignore',log,log],windowsHide:true});
let fail;child.on('error',e=>fail=e.message);let ws, id=0;const pending=new Map(),errors=[];
const deadline=setTimeout(()=>{child.kill();server.close();process.exit(124)},50000);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={}){return new Promise((resolve,reject)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method));},9000);pending.set(n,{resolve,reject,t});ws.send(JSON.stringify({id:n,method,params}));});}
try{
 let tabs;for(let i=0;i<40&&!tabs;i++){if(fail)throw Error(fail);try{const r=await fetch('http://127.0.0.1:'+port+'/json/list');if(r.ok)tabs=await r.json()}catch{}if(!tabs)await sleep(250);}
 if(!tabs)throw Error('No isolated Chrome CDP');
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 ws.addEventListener('message',e=>{const p=JSON.parse(e.data);if(p.id&&pending.has(p.id)){const h=pending.get(p.id);clearTimeout(h.t);pending.delete(p.id);p.error?h.reject(Error(p.error.message)):h.resolve(p.result);}else if(p.method==='Runtime.exceptionThrown')errors.push(p.params.exceptionDetails.text);});
 await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Network.setBlockedURLs',{urls:['http://*','https://*','ftp://*']}).catch(()=>{});
 // block all external hostnames using Chrome resolver flag; allow local URL (remove wildcard protocol block).
 await call('Network.setBlockedURLs',{urls:[]});
 const nav=await call('Page.navigate',{url:local+'/three-addon-viewer.html'});if(nav.errorText)throw Error(nav.errorText);
 let proof;for(let i=0;i<30;i++){const x=await call('Runtime.evaluate',{expression:'window.proof',returnByValue:true});proof=x.result.value;if(proof?.status==='ready'||proof?.status==='failed')break;await sleep(500);}
 if(proof?.canvas){const b=Buffer.from(proof.canvas.split(',')[1],'base64');fs.writeFileSync(path.join(out,'three-heldout.png'),b);delete proof.canvas;}
 // capture actual compositor presentation as Canvas toDataURL may be cleared by browser.
 const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'browser.png'),Buffer.from(shot.data,'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({proof,errors},null,2)); console.log(JSON.stringify({proof,errors}));
}catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({error:String(e),errors},null,2));console.log(String(e));process.exitCode=1;}
finally{clearTimeout(deadline);if(ws)ws.close();child.kill();server.close();fs.closeSync(log);}
