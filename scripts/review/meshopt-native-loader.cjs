'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./native-toolchain/node_modules/playwright-core');const bundled=require('./native-toolchain/node_modules/@sparticuz/chromium/build/index.js').default;
const variant=process.argv[2];assert(['baseline','candidate'].includes(variant));
const dir='native-'+variant;fs.mkdirSync(dir,{recursive:true});const name=variant==='baseline'?'plain.glb':'plain.lossless-meshopt.glb';
const raw=fs.readFileSync(name),compressed=z.brotliCompressSync(raw,{params:{[z.constants.BROTLI_PARAM_QUALITY]:4}});
const sha=crypto.createHash('sha256').update(raw).digest('hex');const tag='"'+sha+'"';const requests=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.endsWith('.glb')){
  const record={path:url.pathname,acceptEncoding:req.headers['accept-encoding'],ifNoneMatch:req.headers['if-none-match']||null,encodedBytes:0};
  if(req.headers['if-none-match']===tag){record.status=304;requests.push(record);res.writeHead(304,{'ETag':tag,'Cache-Control':'public, max-age=0, must-revalidate'});return res.end()}
  record.status=200;record.encodedBytes=compressed.length;requests.push(record);
  res.writeHead(200,{'Content-Type':'model/gltf-binary','Content-Encoding':'br','Content-Length':compressed.length,ETag:tag,'Cache-Control':'public, max-age=0, must-revalidate'});return res.end(compressed)
 }
 const f=url.pathname==='/'?'loader-harness.html':url.pathname.slice(1);
 if(f!=='loader-harness.html'&&!f.startsWith('three/')){res.writeHead(404);return res.end()}
 fs.readFile(f,(err,body)=>{if(err){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':'application/javascript','Cache-Control':'no-cache'});res.end(body)});
});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({executablePath:await bundled.executablePath(),args:bundled.args,headless:true,timeout:20000});
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});const page=await context.newPage();
 const consoleErrors=[];page.on('pageerror',e=>consoleErrors.push(String(e)));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});
 const url='http://127.0.0.1:'+server.address().port+'/?variant='+variant;const output={variant,sha,rawBytes:raw.length,localBrotliBytes:compressed.length,browserVersion:browser.version(),consoleErrors,requests,runs:[]};
 for(const phase of ['cold','warm']){
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});await page.waitForFunction(()=>window.ready||window.failed,undefined,{timeout:45000});const trace=await page.evaluate(()=>window.trace);
  output.runs.push({phase,...trace});fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(output,null,2));
  assert(!trace.error,trace.error);assert(trace.meshes.length>0);assert(trace.decoderSupported);
  await page.screenshot({path:path.join(dir,phase+'-front.png'),timeout:10000});
  await page.mouse.move(320,180);await page.mouse.down();await page.mouse.move(350,165,{steps:5});await page.mouse.up();await page.mouse.wheel(0,-120);
  await page.waitForTimeout(100);const pose=await page.evaluate(()=>getPose());assert.notDeepEqual(pose.position,trace.initialPose.position);
  output.runs.at(-1).controlPose=pose;await page.screenshot({path:path.join(dir,phase+'-orbit.png'),timeout:10000});
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(output,null,2));
 }
 console.log(JSON.stringify({variant,browserVersion:output.browserVersion,localBrotliBytes:compressed.length,requests,runs:output.runs.map(({phase,firstMeaningfulMs,fetchMs,parseMs,resource,revision,unmaskedRenderer,controlPose})=>({phase,firstMeaningfulMs,fetchMs,parseMs,resource,revision,unmaskedRenderer,controlPose})),consoleErrors},null,2));
}catch(e){fs.writeFileSync(path.join(dir,'failure.txt'),String(e.stack||e));console.error(e);process.exitCode=1}
finally{if(browser)await browser.close();server.close()}})();
