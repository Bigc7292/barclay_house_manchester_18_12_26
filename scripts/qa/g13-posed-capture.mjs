/** QA only. Starts private Vite + Chrome, captures the existing renderer, never modifies production runtime. */
import { createServer } from 'vite';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const out = path.resolve(process.argv[2] || '../qa/INT-2026-12-22-001');
const mode = process.argv[3] || 'comparison'; // comparison (4 presets) or proof (G13 Noon posed)
const port = Number(process.env.QA_PORT || 5381);
const debugPort = port + 1;
const chromePath = process.env.CHROME_EXE || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileHash = b => createHash('sha256').update(b).digest('hex');
const gitHead = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
const sceneSha256 = fileHash(await fs.readFile('src/three/buildLowerGfScene.ts'));
const qaScriptSha256 = fileHash(await fs.readFile('scripts/qa/g13-posed-capture.mjs'));
await fs.mkdir(out, { recursive:true });

// Insert only in dev server transform, never in source or production-built application.
const marker = 'renderer.render(scene, camera);';
const hook = String.raw`
      if (!(globalThis as any).__g13Qa) {
        const arr = matrix => Array.from({length:4}, (_,r)=>Array.from({length:4},(_,c)=>matrix.elements[c*4+r]));
        const assetReady = (id) => {
          let ok = false;
          scene.getObjectByName('AssetSlot_'+id)?.traverse(o=>{if(o.isMesh && !o.name.includes('Placeholder')) ok=true;});
          const slot=scene.getObjectByName('AssetSlot_'+id);
          return !!slot && !slot.getObjectByName('AssetPlaceholder_Pending') && ok;
        };
        const required = ['g13_range_cooker','g13_cooker_hood','g13_fridge_freezer','g13_washing_machine','g13_dishwasher','g13_microwave','g13_kettle','g13_toaster','g13_espresso','g13_sofa','g13_ctable','g13_tv','g13_dining'];
        const lights = () => { const l=[]; scene.traverse(o=>{if(o.isLight) l.push({type:o.type,color:o.color?.getHex(),intensity:o.intensity,position:o.getWorldPosition(new THREE.Vector3()).toArray(),visible:o.visible});}); return l; };
        const north=x=>-2-.270053*(x+10.2);
        const polygon=[[-10.2,north(-10.2)],[-4.75,north(-4.75)],[-4.12,.55],[-4.25,1.85],[-10.2,1.85]];
        const inside=(x,z)=>{ let hit=false; for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [xi,zi]=polygon[i], [xj,zj]=polygon[j]; if((zi>z)!=(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi) hit=!hit;} return hit; };
        const checkPos=position=>{
          const p=new THREE.Vector3(...position); scene.updateMatrixWorld(true);
          const hits=[];
          for(const mesh of resources.collidableMeshes){ if(!mesh.geometry) continue; const g=mesh.geometry; if(!g.boundingBox)g.computeBoundingBox(); if(g.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.035).containsPoint(p))hits.push(mesh.name||mesh.parent?.name||mesh.type); }
          return {inside:inside(p.x,p.z),hits};
        };
        const posePlan=()=>{
          // Six fixed centres, two directions each; all at model floor + 1.55m eye height (not a physical survey).
          const desired=[[-9.1,-1.2],[-8.0,.65],[-7.25,-1.75],[-6.10,.78],[-7.1,.65],[-5.85,-1.7]];
          const targets=[[-4.72,.30,-1.30],[-8.70,.30,-.70],[-8.35,.40,1.40],[-6.35,.10,-.45]];
          const plan=[], used=[];
          for(let i=0;i<desired.length;i++){
            const [x,z]=desired[i]; const options=[[x,z],[x+.25,z],[x-.25,z],[x,z+.25],[x,z-.25],[x+.25,z+.25],[x-.25,z-.25]];
            let picked=null;
            for(const [xx,zz] of options){const p=[xx,.85,zz],c=checkPos(p);if(c.inside&&!c.hits.length&&!used.some(v=>Math.hypot(xx-v[0],zz-v[1])<.5)){picked=p;used.push([xx,zz]);break;}}
            if(!picked)throw new Error('No clear room centre '+i);
            const valid=targets.filter(t=>Math.hypot(t[0]-picked[0],t[2]-picked[2])>1.1);
            // Two distinct target directions per centre; last two centres are entire held-out centres.
            const views=[valid[0],valid[1]]; if(views.length!==2)throw new Error('insufficient angular targets');
            for(let a=0;a<views.length;a++) plan.push({id:'c'+i+'-a'+a, split:i<4?'train':'holdout',position:picked,target:views[a],clearance:checkPos(picked)});
          }
          return plan;
        };
        (globalThis as any).__g13Qa={
          status:()=>({ready:required.every(assetReady),pending:required.filter(id=>!assetReady(id)),visibleSlots:scene.children.length,timeOfDay:timeOfDayRef.current,preset:currentPreset}),
          posePlan,
          capture:(pose)=>{
            const view=camera.clone();
            if(pose){ const check=checkPos(pose.position); if(!check.inside||check.hits.length)throw new Error('Invalid room pose '+JSON.stringify(check)); view.position.fromArray(pose.position);view.lookAt(new THREE.Vector3(...pose.target)); }
            view.updateProjectionMatrix();view.updateMatrixWorld(true);scene.updateMatrixWorld(true);
            const old=resources.canalNormalTex.offset.clone(); resources.canalNormalTex.offset.set(.125,.375);
            try {
              renderer.render(scene,view);
              const w=renderer.domElement.width,h=renderer.domElement.height,P=view.projectionMatrix.elements;
              const K={fx:w*P[0]/2,fy:h*P[5]/2,cx:w*(1-P[8])/2,cy:h*(1+P[9])/2};
              const glWorld=arr(view.matrixWorld), glCamera=arr(view.matrixWorldInverse), projection=arr(view.projectionMatrix);
              const sign=[1,-1,-1,1];
              const cvC2W=glWorld.map(row=>row.map((v,c)=>v*sign[c]));
              const cvW2C=glCamera.map((row,r)=>row.map(v=>v*sign[r]));
              let inverseError=0;for(let r=0;r<4;r++)for(let c=0;c<4;c++){let sum=0;for(let k=0;k<4;k++)sum+=cvW2C[r][k]*cvC2W[k][c];inverseError=Math.max(inverseError,Math.abs(sum-(r===c?1:0)));}
              const probes=[[0,0,-2],[.2,.15,-1.8],[-.3,.17,-2.4],[.3,-.15,-2]].map(p=>{
                const world=new THREE.Vector3(...p).applyMatrix4(view.matrixWorld);
                const ndc=world.clone().project(view);
                const projected=[(ndc.x+1)*w/2,(1-ndc.y)*h/2];
                const wr=[...world.toArray(),1];const xyz=cvW2C.slice(0,3).map(row=>row.reduce((sum,v,i)=>sum+v*wr[i],0));
                const analytic=[K.fx*xyz[0]/xyz[2]+K.cx,K.fy*xyz[1]/xyz[2]+K.cy];
                return {world:world.toArray(),pixelFromRendererProjection:projected,pixelFromCvK:analytic,errorPx:Math.hypot(projected[0]-analytic[0],projected[1]-analytic[1])};
              });
              const shaderInfo={toneMapping:renderer.toneMapping,toneMappingExposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace};
              return {data:renderer.domElement.toDataURL('image/png'),metadata:{pose,position:view.getWorldPosition(new THREE.Vector3()).toArray(),quaternion:view.getWorldQuaternion(new THREE.Quaternion()).toArray(),width:w,height:h,K,near:view.near,far:view.far,projection,c2wOpenGL:glWorld,w2cOpenGL:glCamera,c2wOpenCV:cvC2W,w2cOpenCV:cvW2C,inverseError,probes,timeOfDay:timeOfDayRef.current,preset:currentPreset,lights:lights(),shaderInfo,waterOffset:[.125,.375]}};
            } finally {resources.canalNormalTex.offset.copy(old);}
          }
        };
      }
`;
let transformed = false;
const server = await createServer({
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false},
  plugins:[{name:'qa-only-posed-render-hook',enforce:'pre',apply:'serve',transform(code,id){
    if(!id.replaceAll('\\','/').endsWith('/src/components/ThreeLowerGfViewer.tsx'))return;
    assert.equal(code.split(marker).length,2,'renderer call changed; audit hook before running'); transformed=true;
    return {code:code.replace(marker,hook+'\n'+marker),map:null};
  }}],
});
await server.listen();
const chrome = spawn(chromePath,[ '--headless=new', '--remote-debugging-port='+debugPort, '--user-data-dir='+path.join(out,'browser-profile-'+Date.now()), '--no-first-run','--disable-extensions','--disable-background-networking','--disable-crashpad-for-testing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1280,800','about:blank'],{windowsHide:true,stdio:'inherit'});
const errors=[], assets=[], frames=[];
try {
  let targets;for(let i=0;i<100;i++){try{targets=await(await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json();if(targets.some(t=>t.type==='page'))break;}catch{} await sleep(250);}
  assert.ok(targets?.length,'Chrome debugging unavailable');
  const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const requests=new Map();let lastAssetAt=Date.now();
  ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.id){requests.get(v.id)?.(v);requests.delete(v.id);} else if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails);else if(v.method==='Network.responseReceived'&&/\.(glb|gltf)(?:\?|$)/i.test(v.params.response.url)){assets.push({status:v.params.response.status,url:v.params.response.url});lastAssetAt=Date.now();}};
  const call=(method,params={})=>new Promise((r,j)=>{const i=++id;const timeout=setTimeout(()=>{requests.delete(i);j(Error('CDP timeout: '+method));},180000);requests.set(i,v=>{clearTimeout(timeout);v.error?j(v.error):r(v.result);});ws.send(JSON.stringify({id:i,method,params}));});
  const evaluate=async expression=>{const res=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(res.exceptionDetails)throw Error(JSON.stringify(res.exceptionDetails));return res.result.value;};
  await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  async function navigate(unit,preset,tod){
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/?space=lowergf&preset=${preset}&tod=${tod}&model=project&unit=${unit}&walk=1`});
    let status;for(let i=0;i<100;i++){try{status=await evaluate('globalThis.__g13Qa?.status()');if(status?.ready&&status.preset===preset&&status.timeOfDay===tod&&Date.now()-lastAssetAt>5000)break;}catch{} await sleep(1200);}
    assert.ok(transformed&&status?.ready&&status.preset===preset&&status.timeOfDay===tod,'Hydration failed: '+JSON.stringify(status));
    console.log('hydrated',preset,tod);
  }
  async function capture(name,pose=null){
    const r=await evaluate('globalThis.__g13Qa.capture('+JSON.stringify(pose)+')');
    const png=Buffer.from(r.data.split(',')[1],'base64');const m=r.metadata;
    assert.equal(png.readUInt32BE(16),m.width);assert.equal(png.readUInt32BE(20),m.height);
    assert.ok(m.inverseError<1e-8);assert.ok(m.probes.every(p=>p.errorPx<1e-6));
    m.file=name+'.png';m.sha256=fileHash(png);await fs.writeFile(path.join(out,m.file),png);frames.push(m);console.log('capture',name,m.width,m.height,m.sha256.slice(0,10));return m;
  }
  if(mode==='comparison'){
    for(const [unit,preset,tod] of [['g13','g13_kitchen','noon'],['g13','g13_kitchen','night'],['g11','g11_kitchen','noon'],['g12','g12_kitchen','noon']]){await navigate(unit,preset,tod);await capture(preset+'-'+tod);}
  }else if(mode==='proof'){
    await navigate('g13','g13_kitchen','noon');const poses=await evaluate('globalThis.__g13Qa.posePlan()');
    assert.equal(poses.length,12);assert.equal(poses.filter(p=>p.split==='holdout').length,4);
    for(const pose of poses)await capture(pose.id,pose);
    const again=await capture('repeat-'+poses[0].id,poses[0]);assert.equal(again.sha256,frames[0].sha256,'Repeat capture differed; fixed-light proof is not deterministic');
    const sig=JSON.stringify(frames[0].lights);assert.ok(frames.every(f=>JSON.stringify(f.lights)===sig&&f.timeOfDay==='noon'));
  }else throw new Error('Unknown mode '+mode);
  assert.equal(errors.length,0,'Runtime exceptions: '+JSON.stringify(errors));
  await fs.writeFile(path.join(out,'capture-metadata.json'),JSON.stringify({version:1,head:gitHead,sceneSha256,qaScriptSha256,mode,convention:'row-major matrices; Three/OpenGL -Z forward,+Y up; OpenCV +Z forward,+Y down; right-handed model world metres; pixels measured from top-left image edges, no distortion',source:'native existing WebGL draw buffer, PNG at native size; no UI screenshot/rescale',frames,errors,assets},null,2));
  ws.close();
}finally{chrome.kill();await server.close();}
