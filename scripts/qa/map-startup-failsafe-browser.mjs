/** Local fault-injection QA only. No real Maps key, no external network, no production edits. */
import {createServer} from 'vite';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const out=path.resolve(process.argv[2]||'../qa');await fs.mkdir(out,{recursive:true});
const port=5397,debugPort=5398,sleep=ms=>new Promise(r=>setTimeout(r,ms));
process.env.VITE_GOOGLE_MAPS_API_KEY='';
const sourceLine="const GoogleMap3DSurroundings = lazy(() => import('./components/GoogleMap3DSurroundings').then(m => ({default:m.GoogleMap3DSurroundings})));";
const mock=`function QAStartupView(props:any){
  useEffect(()=>{
    const scenario=(globalThis as any).__mapQaScenario;
    if(scenario==='failure'){props.onStartupFailure();return;}
    if(scenario==='stale'&&props.custom){const t=setTimeout(()=>props.onCustom(false),700);return ()=>clearTimeout(t);}
    props.onStartupReady();
  },[props.custom,props.onStartupReady,props.onStartupFailure]);
  return <div data-testid="qa-map-mock">{props.custom?'Mock project':'Mock Google Original'} <button onClick={props.onOpenBuilding}>Open Building instead</button></div>;
}
const GoogleMap3DSurroundings=lazy(()=>{
 const scenario=(globalThis as any).__mapQaScenario;
 if(scenario==='hang')return new Promise<any>(()=>{});
 if(scenario==='success'||scenario==='stale'||scenario==='failure')return Promise.resolve({default:QAStartupView});
 return import('./components/GoogleMap3DSurroundings').then(m=>({default:m.GoogleMap3DSurroundings}));
});`;
const server=await createServer({server:{host:'127.0.0.1',port,strictPort:true,hmr:false},plugins:[{name:'qa-only-map-fault-injection',apply:'serve',enforce:'pre',transform(code,id){const normalized=id.replaceAll('\\','/');if(normalized.endsWith('/src/utils/nativeStartup.ts'))return code.replace('30_000','1000').replace('60_000','4500');if(normalized.endsWith('/src/App.tsx')){assert.equal(code.split(sourceLine).length,2,'App lazy anchor changed');return code.replace(sourceLine,mock);} }}]});
await server.listen();const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port='+debugPort,'--user-data-dir='+path.join(out,'fault-profile-'+Date.now()),'--no-first-run','--disable-extensions','--disable-background-networking','--disable-crashpad-for-testing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=390,844','about:blank'],{windowsHide:true,stdio:'ignore'});
const results=[],errors=[];let ws;
try{
 let targets;for(let i=0;i<80;i++){try{targets=await(await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json();if(targets.some(t=>t.type==='page'))break}catch{}await sleep(250)}
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map();
 ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.id){pending.get(v.id)?.(v);pending.delete(v.id)}else if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails?.text);};
 const call=(method,params={})=>new Promise((r,j)=>{const i=++id;const t=setTimeout(()=>j(Error('CDP timeout '+method)),60000);pending.set(i,v=>{clearTimeout(t);v.error?j(v.error):r(v.result)});ws.send(JSON.stringify({id:i,method,params}));});
 const ev=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Network.setBlockedURLs',{urls:['https://*']});await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const state=()=>ev(`(()=>{const b=Array.from(document.querySelectorAll('button')).find(x=>x.innerText.trim()==='Building');return {building:b?.getAttribute('aria-pressed')==='true',body:document.body?.innerText.slice(0,1100),mock:document.querySelector('[data-testid="qa-map-mock"]')?.innerText??null,map:!!document.querySelector('#barclay-map-3d'),manual:Array.from(document.querySelectorAll('button')).some(x=>x.innerText==='Open Building instead')};})()`);
 async function open(scenario){const s=await call('Page.addScriptToEvaluateOnNewDocument',{source:'globalThis.__mapQaScenario='+JSON.stringify(scenario)+';'});await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/?space=map3d&model=project&testcase='+scenario});await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:s.identifier});let a;for(let i=0;i<60;i++){a=await state();if(a?.body?.includes('Building')&&(['success','stale','failure'].includes(scenario)?a.mock||a.building:a.manual||a.mock||a.building))return a;await sleep(100);}throw Error('App did not mount '+scenario+' '+JSON.stringify(a));}
 async function settled(){await sleep(6000);return state();}
 async function snap(name){await fs.writeFile(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));}
 const hang=await open('hang');assert.ok(hang.manual||hang.building,'no direct link on hung module');const hangAfter=await settled();assert.ok(hangAfter.building&&!hangAfter.map&&!hangAfter.mock,'hung module not safely switched');results.push({scenario:'hung lazy import',before:hang,after:hangAfter});await snap('map-failsafe-hang');
 const success=await open('success');assert.ok(success.mock&&!success.building);const succAfter=await settled();assert.ok(succAfter.mock&&!succAfter.building,'successful startup redirected');results.push({scenario:'normal ready',before:success,after:succAfter});await snap('map-failsafe-success');
 const stale=await open('stale');const staleAfter=await settled();assert.ok(staleAfter.mock?.includes('Mock Google Original')&&!staleAfter.building,'stale custom timeout redirected new original');results.push({scenario:'custom -> ready Google Original',before:stale,after:staleAfter});
 const failure=await open('failure');const failAfter=await settled();assert.ok(failAfter.building&&!failAfter.mock,'error never escaped');results.push({scenario:'API failure signal',before:failure,after:failAfter});
 const missing=await open('missing');if(!missing.building){await ev(`Array.from(document.querySelectorAll('button')).find(x=>x.innerText==='Open Building instead')?.click()`);await sleep(250);}const manualAfter=await state();assert.ok(manualAfter.building,'manual Building fallback failed');results.push({scenario:'missing-key/manual Building fallback',before:missing,after:manualAfter});
 await fs.writeFile(path.join(out,'map-failsafe-browser.json'),JSON.stringify({scaledDeadlines:'1000/4500ms QA only; source 30000/60000ms',results,errors},null,2));console.log(JSON.stringify(results.map(x=>({scenario:x.scenario,passed:true,buildingAfter:x.after.building,mock:x.after.mock}))));
}finally{ws?.close();chrome.kill();await server.close();}
