/** QA only. Starts private Vite + Chrome, captures the existing renderer, never modifies production runtime. */
import { createServer } from 'vite';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rightsTransform,canFetch,HOLD} from './g13-rights-policy.mjs';

const out = path.resolve(process.argv[2] || '../qa/INT-2026-12-22-002-RIGHTS-VARIANT');
const mode = process.argv[3] || 'rgb'; // smoke (8), medium (32), dense (168)
const alternatePlanPath=process.env.QA_DEPTH_PHASE1_PLAN;
const alternatePlan=alternatePlanPath?JSON.parse(await fs.readFile(alternatePlanPath,'utf8')):null;
assert.ok(!alternatePlan||mode==='depth','Alternate heading plan only in depth mode');
const alternateRows=alternatePlan?.phase1_exact_rgb_matched_depth_only??null;
if(alternateRows)assert.equal(alternateRows.length,12);
const newPlanPath=process.env.QA_DEPTH_PHASE2_PLAN;
const newPlan=newPlanPath?JSON.parse(await fs.readFile(newPlanPath,'utf8')):null;
const strictBatch=Number(process.env.QA_RGB_STRICT_BATCH||0);assert.ok(mode==='rgb'&&[1,2].includes(strictBatch)&&newPlan&&!alternatePlan,'Strict RGB requires exact Phase3 batch 1 or 2');
assert.equal(newPlan.scope,'PHASE3_PROPOSED_NEW_TRAIN_ONLY_RGB_DEPTH_LOCAL_ONLY_NOT_RUN');
const newRows=newPlan?.phase2_new_train_only_rgb_depth??null;
if(newRows)assert.equal(newRows.length,16);


assert.equal(mode,'rgb');
const port = Number(process.env.QA_PORT || 5391);
const debugPort = port + 1;
const chromePath = process.env.CHROME_EXE || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileHash = b => createHash('sha256').update(b).digest('hex');
const gitHead = execFileSync('git', ['rev-parse','HEAD'], {encoding:'utf8'}).trim();
const sceneSha256 = fileHash(await fs.readFile('src/three/buildLowerGfScene.ts'));
const qaScriptSha256=fileHash(await fs.readFile('scripts/qa/g13-rights-strict-rgb-capture.mjs'));
assert.equal(sceneSha256,'88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9');
assert.equal(fileHash(await fs.readFile(newPlanPath)),'7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8');
const priorRgbPath=process.env.QA_RGB_PRIOR_PHASE3;if(!priorRgbPath)throw Error('Missing pinned prior Phase3 metadata');
const priorRaw=await fs.readFile(priorRgbPath);assert.equal(fileHash(priorRaw),'1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e');
const priorRgb=JSON.parse(priorRaw);assert.equal(priorRgb.sceneSha256,sceneSha256);const priorById=new Map(priorRgb.frames.slice(0,-1).map(f=>[f.pose.id,f]));assert.equal(priorById.size,16);
// Exact enumerated local code-module paths. No catch-all same-origin path or asset URL.
const sourcePaths=execFileSync('git',['ls-files','src'],{encoding:'utf8'}).split(/\r?\n/).filter(p=>/^src\/.+\.(?:ts|tsx|js|mjs|css)$/.test(p)&&!p.startsWith('src/assets/'));
const deps=(await fs.readdir('node_modules/.vite/deps')).filter(p=>/^[A-Za-z0-9_@.-]+\.js$/.test(p));
// Exact local installed Vite runtime file required by the dev client. Pin actual installed bytes/version.
const envPath='node_modules/vite/dist/client/env.mjs';assert.equal(fileHash(await fs.readFile(envPath)),'6f3000cbd8e2cd94cade08e5d9b9fe7eb80cefa38b8abce672ad002cd891f424');
assert.equal(JSON.parse(await fs.readFile('node_modules/vite/package.json','utf8')).version,'8.4.4');
const allowedPaths=new Set(['/', '/@vite/client','/@vite/env','/@react-refresh','/'+envPath,...sourcePaths.map(p=>'/'+p),...deps.map(p=>'/node_modules/.vite/deps/'+p)]);
const routeQuery='?space=lowergf&preset=g13_kitchen&tod=noon&model=project&unit=g13&walk=1';
const ledger=[],responseLedger=[],badResponses=[];
const sameOrigin=raw=>{try{return new URL(raw).origin===`http://127.0.0.1:${port}`}catch{return false}};
const harmlessFavicon=(raw,method)=>{const u=new URL(raw);return method==='GET'&&sameOrigin(raw)&&u.pathname==='/favicon.ico'&&!u.search;};
function strictFetch(raw,method){
 if(method!=='GET'||!canFetch(raw,port))return false;const u=new URL(raw);const pn=decodeURIComponent(u.pathname);
 if(!allowedPaths.has(pn))return false;
 if(pn==='/')return u.search===routeQuery;
 return !u.search||/^\?(?:v=[a-f0-9]+|t=\d+|import|direct)$/.test(u.search);
}

// Explicit one-time Phase3 continuation only: preserve original partial; require exact overlap and missing IDs.
const continuationDir=null; // strict batches never reuse a failed output
let continuation=null;
if(continuationDir){
  assert.ok(mode==='depth'&&newRows&&newPlan.scope==='PHASE3_PROPOSED_NEW_TRAIN_ONLY_RGB_DEPTH_LOCAL_ONLY_NOT_RUN');
  assert.notEqual(path.resolve(continuationDir),out);assert.equal(fileHash(await fs.readFile(newPlanPath)),'7e27f8891d81246fdcce1709984445679c56ecf810c135414768617ecc2089d8');
  const raw=await fs.readFile(path.join(continuationDir,'failed-metadata.json')),journalRaw=await fs.readFile(path.join(continuationDir,'journal.json'));
  assert.equal(fileHash(raw),'65944f8425bc81ac3e8ec65c7bac4134962220a0c4393144c6287dc969419858');
  assert.equal(fileHash(journalRaw),'9312b5fdc6ff7f8db5730b74e42faf2335c1a895fde387cfc011b6e33678e85f');
  const partial=JSON.parse(raw), journal=JSON.parse(journalRaw);
  assert.equal(partial.complete,false);assert.equal(journal.complete,false);assert.equal(partial.frames.length,14);assert.deepEqual(partial.frames,journal.frames);assert.equal(partial.errors.length,0);
  assert.equal(fileHash(await fs.readFile(path.join(continuationDir,'pose-plan.json'))),newPlan.source_pose_plan_sha256);
  const seen=new Set(partial.frames.map(f=>f.pose.id));assert.equal(seen.size,14);
  for(const f of partial.frames){assert.deepEqual(f.pose,newRows.find(r=>r.id===f.pose.id));assert.equal(f.pose.split,'train');assert.equal(fileHash(await fs.readFile(path.join(continuationDir,f.file))),f.sha256);assert.equal(fileHash(await fs.readFile(path.join(continuationDir,f.depth.file))),f.depth.sha256);assert.equal(f.rightsAudit.rejected.length??f.rightsAudit.rejected,0);assert.equal(f.backdropAudit.remainingStreetPhotoMaterialReferences,0);}
  const missing=newRows.filter(r=>!seen.has(r.id)).map(r=>r.id).sort();assert.deepEqual(missing,['c39-a2','c39-a3']);
  assert.equal(partial.frames[0].pose.id,'c08-a1');
  continuation={partial,partialMetadataSha256:fileHash(raw),partialJournalSha256:fileHash(journalRaw),missing,overlap:partial.frames[0]};
}

await fs.mkdir(out, { recursive:true });
assert.ok(!(await fs.readdir(out)).some(f=>f.endsWith('.png')||f==='journal.json'||f==='capture-metadata.json'),'Output already contains dataset evidence; choose a fresh folder');
const start=Date.now();
const deadline=start+115000;

// Insert only in dev server transform, never in source or production-built application.
const marker = 'renderer.render(scene, camera);';
const hook = String.raw`
      if (!(globalThis as any).__g13DenseQa) {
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

        const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
        const distanceToBoundary=(x,z)=>Math.min(...polygon.map(([ax,az],i)=>{
          const [bx,bz]=polygon[(i+1)%polygon.length];const sx=bx-ax,sz=bz-az;
          const u=Math.max(0,Math.min(1,((x-ax)*sx+(z-az)*sz)/(sx*sx+sz*sz)));
          return Math.hypot(x-(ax+u*sx),z-(az+u*sz));
        }));
        const roomRay=(x,z,dx,dz)=>{
          let min=Infinity; for(let i=0;i<polygon.length;i++){
            const [ax,az]=polygon[i],[bx,bz]=polygon[(i+1)%polygon.length],sx=bx-ax,sz=bz-az;
            const det=cross(dx,dz,sx,sz); if(Math.abs(det)<1e-9)continue;
            const t=cross(ax-x,az-z,sx,sz)/det,u=cross(ax-x,az-z,dx,dz)/det;
            if(t>0&&u>=0&&u<=1)min=Math.min(min,t);
          }return min;
        };
        let boxes=null;
        const collisionBoxes=()=>{
          scene.updateMatrixWorld(true);const result=[];
          for(const mesh of resources.collidableMeshes){if(!mesh.geometry)continue;const g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();result.push({box:g.boundingBox.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.075),name:mesh.name||mesh.parent?.name||mesh.type});}
          return result;
        };
        const checkPos=position=>{
          const p=new THREE.Vector3(...position);if(!boxes)boxes=collisionBoxes();
          const hits=boxes.filter(b=>b.box.containsPoint(p)).map(b=>b.name);
          return {inside:inside(p.x,p.z),boundaryMarginM:distanceToBoundary(p.x,p.z),hits};
        };
        let neutral=null;
        const backdropNames=['Canal_Backdrop_Fixed','Street_Backdrop_Fixed'];
        const backdropAudit=()=>{
          const entries=backdropNames.map(name=>{
            const mesh=scene.getObjectByName(name);if(!mesh||!resources.backdropMaterials.includes(mesh.material))throw Error('Backdrop registration mismatch '+name);
            return {mesh:name,mapDetached:mesh.material.map===null,hex:mesh.material.color.getHex(),toneMapped:mesh.material.toneMapped};
          });
          const photoRefs=[];
          scene.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const [key,value] of Object.entries(m)){
            if(value?.isTexture&&(value===resources.streetTex||String(value.image?.src||'').includes('whitworth.jpg')))photoRefs.push({object:o.name,slot:key});
          }});
          return {entries,remainingStreetPhotoMaterialReferences:photoRefs.length,photoRefs,neutralColor:'#b8c2cc'};
        };
        const enableNeutral=()=>{
          if(neutral)throw Error('Backdrop already in QA state');
          if(resources.backdropMaterials.length!==2)throw Error('Unexpected backdrop material count');
          neutral=resources.backdropMaterials.map(m=>({m,map:m.map,color:m.color.clone(),toneMapped:m.toneMapped}));
          for(const {m} of neutral){m.map=null;m.color.setHex(0xb8c2cc);m.toneMapped=false;m.needsUpdate=true;}
          const audit=backdropAudit();if(audit.remainingStreetPhotoMaterialReferences||audit.entries.some(x=>!x.mapDetached||x.hex!==0xb8c2cc))throw Error('Neutral audit failed '+JSON.stringify(audit));
          return audit;
        };
        const restoreNeutral=()=>{if(!neutral)return;for(const {m,map,color,toneMapped} of neutral){m.map=map;m.color.copy(color);m.toneMapped=toneMapped;m.needsUpdate=true;}neutral=null;return backdropAudit();};
        const posePlan=()=>{
          boxes=collisionBoxes();const candidates=[];let attempted=0;
          // Deterministic lattice inside the existing G.13 polygon. Heights above model floor: 1.25/1.55/1.85 m.
          const heights=[.55,.85,1.15];
          const angles=Array.from({length:12},(_,i)=>i*Math.PI/6);
          const angular=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
          for(let ix=0;ix<=10;ix++)for(let iz=0;iz<=9;iz++){
            const x=Number((-9.72+.48*ix).toFixed(2)),z=Number((-2.96+.48*iz).toFixed(2));attempted++;
            for(let k=0;k<3;k++){
              const position=[x,heights[(ix+iz+k)%3],z],clearance=checkPos(position);
              if(!clearance.inside||clearance.boundaryMarginM<.34||clearance.hits.length)continue;
              const offset=((ix+2*iz)%3-1)*Math.PI/18;
              const valid=angles.map(a=>a+offset).filter(a=>{
                const dx=Math.cos(a),dz=Math.sin(a),ahead=checkPos([x+dx*.55,position[1],z+dz*.55]);
                return roomRay(x,z,dx,dz)>=1.05&&ahead.inside&&!ahead.hits.length;
              });
              if(valid.length<4)continue;
              // Start facing the middle then spread remaining directions around the centre.
              const middle=Math.atan2(-.6-z,-7.3-x);
              const headings=[valid.reduce((a,b)=>angular(b,middle)<angular(a,middle)?b:a)];
              while(headings.length<4){const remaining=valid.filter(a=>!headings.includes(a));headings.push(remaining.reduce((a,b)=>Math.min(...headings.map(t=>angular(b,t)))>Math.min(...headings.map(t=>angular(a,t)))?b:a));}
              candidates.push({position,clearance,headings});break;
            }
          }
          if(candidates.length<36)throw Error('Too few clear camera centres: '+candidates.length);
          // Greedy farthest-point selection in floor plane; deterministic tie-break by lattice order.
          const dist=(a,b)=>Math.hypot(a.position[0]-b.position[0],a.position[2]-b.position[2]);
          const seed=candidates.reduce((a,b)=>Math.hypot(b.position[0]+7.3,b.position[2]+.6)<Math.hypot(a.position[0]+7.3,a.position[2]+.6)?b:a);
          const selected=[seed],cap=Math.min(42,candidates.length);
          while(selected.length<cap){const remaining=candidates.filter(c=>!selected.includes(c)); selected.push(remaining.reduce((a,b)=>Math.min(...selected.map(t=>dist(b,t)))>Math.min(...selected.map(t=>dist(a,t)))?b:a));}
          // Select held-out centres across the complete selected area, never split angles from one centre.
          const hold=[selected[selected.length-1]],holdCount=Math.round(selected.length*.2);
          while(hold.length<holdCount){const remain=selected.filter(c=>!hold.includes(c));hold.push(remain.reduce((a,b)=>Math.min(...hold.map(t=>dist(b,t)))>Math.min(...hold.map(t=>dist(a,t)))?b:a));}
          const poses=[];for(let i=0;i<selected.length;i++){
            const c=selected[i],centre='c'+String(i).padStart(2,'0'),split=hold.includes(c)?'holdout':'train';
            for(let j=0;j<4;j++){
              const a=c.headings[j],pitch=[-9,0,8,-4][(j+i)%4]*Math.PI/180;
              const target=[c.position[0]+Math.cos(a)*Math.cos(pitch),c.position[1]+Math.sin(pitch),c.position[2]+Math.sin(a)*Math.cos(pitch)];
              poses.push({id:centre+'-a'+j,centerId:centre,split,position:c.position,target,clearance:c.clearance,yawDegrees:a*180/Math.PI,pitchDegrees:pitch*180/Math.PI,centralWallDistanceM:roomRay(c.position[0],c.position[2],Math.cos(a),Math.sin(a))});
            }
          }
          return {attemptedLatticeCenters:attempted,eligibleCenters:candidates.length,selectedCenters:selected.length,heldOutCenters:holdCount,poses};
        };
        const sourceAudit=()=>{
          const textures=[], slots=[], rejected=[];
          const inspect=(owner,key,t)=>{
            const generated=t.isDataTexture||t.isCanvasTexture||t.isRenderTargetTexture;
            const src=t.image?.src||t.source?.data?.src||'';
            const entry={owner,key,name:t.name||null,type:t.isDataTexture?'DataTexture':t.isCanvasTexture?'CanvasTexture':t.isRenderTargetTexture?'RenderTargetTexture':'UNCLASSIFIED',source:t.userData?.captureSource||'existing procedural renderer; rights pending',width:t.image?.width??null,height:t.image?.height??null};
            textures.push(entry);
            if(!generated||src)rejected.push(entry);
          };
          scene.traverse(o=>{
            if(o.name.startsWith('AssetSlot_')) slots.push({slot:o.name,assetKey:o.userData.assetKey,source:o.userData.captureSource||'existing procedural/fallback slot; rights pending'});
            for(const m of (o.material?(Array.isArray(o.material)?o.material:[o.material]):[])){
              for(const [k,v] of Object.entries(m))if(v?.isTexture)inspect(o.name||o.type,k,v);
              for(const [k,v] of Object.entries(m.uniforms||{}))if(v?.value?.isTexture)inspect(o.name||o.type,'uniform:'+k,v.value);
            }
          });
          if(scene.environment?.isTexture)inspect('scene','environment',scene.environment);
          if(scene.background?.isTexture)inspect('scene','background',scene.background);
          if(rejected.length)throw Error('Unapproved texture source '+JSON.stringify(rejected));
          return {textures,slots,rejected,policy:'default deny imported catalogue geometry / local image files / external HTTP; procedural sources audited; all rights still HOLD'};
        };
        const captureDepth=(view)=>{
          const w=256,h=171;
          const target=new THREE.WebGLRenderTarget(w,h,{format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
          target.texture.colorSpace=THREE.NoColorSpace;
          const oldTarget=renderer.getRenderTarget(), oldBg=scene.background, oldClear=renderer.getClearColor(new THREE.Color()).clone(), oldAlpha=renderer.getClearAlpha();
          const oldAuto=renderer.autoClear, meshes=[], cache=new Map(), invalidMaterials=new Set();
          const materialFor=m=>{
            if(cache.has(m))return cache.get(m);
            // Nearest potentially ambiguous glass/transparent/alpha-cut material writes white invalid depth, not hidden surfaces.
            const invalid=m.transparent||m.opacity<.999||m.transmission>0||m.alphaTest>0||m.depthWrite===false||m.isShaderMaterial||m.isRawShaderMaterial;
            if(invalid)invalidMaterials.add(m.uuid);
            const d=invalid?new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}):new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
            d.side=m.side;d.visible=m.visible;d.depthTest=true;d.depthWrite=true;d.toneMapped=false;
            d.clippingPlanes=m.clippingPlanes;d.clipIntersection=m.clipIntersection;d.clipShadows=m.clipShadows;
            cache.set(m,d);return d;
          };
          const bytes=new Uint8Array(w*h*4);
          try {
            scene.traverse(o=>{if(o.isMesh&&o.material){meshes.push([o,o.material]);o.material=Array.isArray(o.material)?o.material.map(materialFor):materialFor(o.material);}});
            scene.background=null;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.setClearColor(0xffffff,1);renderer.clear(true,true,true);renderer.render(scene,view);
            renderer.readRenderTargetPixels(target,0,0,w,h,bytes);
          }finally{
            for(const [o,m] of meshes)o.material=m;
            for(const d of cache.values())d.dispose();
            scene.background=oldBg;renderer.setRenderTarget(oldTarget);renderer.setClearColor(oldClear,oldAlpha);renderer.autoClear=oldAuto;target.dispose();
          }
          // Readback bottom-up. Compare actual valid depths with independent geometric ray intersections.
          const lookup=(x,y)=>{
            const i=((h-1-y)*w+x)*4, r=bytes[i],g=bytes[i+1],b=bytes[i+2],a=bytes[i+3];
            if(r===255&&g===255&&b===255&&a===255)return null;
            const z=r/256+g/65536+b/16777216+a/(255*16777216);
            return view.near*view.far/(view.far-z*(view.far-view.near));
          };
          const ray=new THREE.Raycaster(),checks=[];
          const visible=o=>{for(let t=o;t;t=t.parent)if(!t.visible)return false;return true};
          for(const [x,y] of [[128,85],[64,85],[192,85],[128,43],[128,128]]){
            const z=lookup(x,y);if(z===null)continue;
            ray.setFromCamera(new THREE.Vector2(2*(x+.5)/w-1,1-2*(y+.5)/h),view);
            const hit=ray.intersectObjects(scene.children,true).find(q=>q.object.isMesh&&visible(q.object));
            if(!hit)continue;
            const mat=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex??0]:hit.object.material;
            if(invalidMaterials.has(mat?.uuid)||mat?.clippingPlanes?.length)continue;
            const actual=-hit.point.clone().applyMatrix4(view.matrixWorldInverse).z;
            checks.push({x,y,depthM:z,raycastM:actual,errorM:Math.abs(z-actual)});
          }
          let encoded='';for(let i=0;i<bytes.length;i+=16384)encoded+=String.fromCharCode(...bytes.subarray(i,i+16384));
          return {base64:btoa(encoded),width:w,height:h,packing:'Three RGBADepthPacking; RGBA8 bottom-up, white invalid',checks,materials:cache.size,ambiguousMaterials:invalidMaterials.size};
        };
        (globalThis as any).__g13DenseQa={
          status:()=>({ready:required.every(assetReady),pending:required.filter(id=>!assetReady(id)),visibleSlots:scene.children.length,timeOfDay:timeOfDayRef.current,preset:currentPreset}),
          posePlan, enableNeutral, restoreNeutral, backdropAudit, sourceAudit,
          capture:(pose,withDepth=false)=>{
            const audit=backdropAudit();if(!neutral||audit.remainingStreetPhotoMaterialReferences||audit.entries.some(e=>!e.mapDetached||e.hex!==0xb8c2cc))throw Error('Capture requires verified neutral backdrop');
            const rightsAudit=sourceAudit();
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
              const rgbData=renderer.domElement.toDataURL('image/png'); const depth=withDepth?captureDepth(view):null; return {data:rgbData,depth,metadata:{pose,position:view.getWorldPosition(new THREE.Vector3()).toArray(),quaternion:view.getWorldQuaternion(new THREE.Quaternion()).toArray(),width:w,height:h,K,near:view.near,far:view.far,projection,c2wOpenGL:glWorld,w2cOpenGL:glCamera,c2wOpenCV:cvC2W,w2cOpenCV:cvW2C,inverseError,probes,timeOfDay:timeOfDayRef.current,preset:currentPreset,lights:lights(),shaderInfo,waterOffset:[.125,.375],backdropAudit:audit,rightsAudit}};
            } finally {resources.canalNormalTex.offset.copy(old);}
          }
        };
      }
`;
let transformed = false;
const server = await createServer({
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false},
  plugins:[{name:'qa-only-dense-render-hook',enforce:'pre',apply:'serve',transform(code,id){
    const rights=rightsTransform(code,id); if(rights!==null)return {code:rights,map:null};
    if(!id.replaceAll('\\','/').endsWith('/src/components/ThreeLowerGfViewer.tsx'))return;
    assert.equal(code.split(marker).length,2,'renderer call changed; audit hook before running'); transformed=true;
    return {code:code.replace(marker,hook+'\n'+marker),map:null};
  }}],
});
assert.deepEqual(server.config.define??{}, {}, 'No custom Vite defines may be injected into runtime env');
await server.listen();
const chrome = spawn(chromePath,[ '--headless=new', '--remote-debugging-port='+debugPort, '--user-data-dir='+path.join(out,'browser-profile-'+Date.now()), '--no-first-run','--disable-extensions','--disable-background-networking','--disable-default-apps','--disable-crashpad-for-testing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--window-size=1024,768','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','about:blank'],{windowsHide:true,stdio:'inherit'});
const errors=[], assets=[], frames=[], blockedExternalOrigins=[], deniedLocalRequests=[];
let plan=null, completed=false;
try {
  let targets;for(let i=0;i<100&&Date.now()<deadline;i++){try{targets=await(await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json();if(targets.some(t=>t.type==='page'))break;}catch{} await sleep(250);}
  assert.ok(targets?.length,'Chrome debugging unavailable');
  const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const requests=new Map();let lastAssetAt=Date.now();
  ws.onmessage=e=>{const v=JSON.parse(e.data);if(v.id){requests.get(v.id)?.(v);requests.delete(v.id);} else if(v.method==='Fetch.requestPaused'){const req=v.params.request;const synthetic=harmlessFavicon(req.url,req.method);const local=synthetic||strictFetch(req.url,req.method);ledger.push({url:req.url,method:req.method,allowed:local,resourceType:v.params.resourceType,syntheticEmptyFavicon:synthetic});if(synthetic){ws.send(JSON.stringify({id:++id,method:'Fetch.fulfillRequest',params:{requestId:v.params.requestId,responseCode:204,responseHeaders:[{name:'Cache-Control',value:'no-store'}]}}));return;}if(!local){try{const u=new URL(req.url);if(u.origin==='http://127.0.0.1:'+port)deniedLocalRequests.push(u.pathname);else blockedExternalOrigins.push(u.origin);}catch{} }ws.send(JSON.stringify({id:++id,method:local?'Fetch.continueRequest':'Fetch.failRequest',params:local?{requestId:v.params.requestId}:{requestId:v.params.requestId,errorReason:'BlockedByClient'}}));}else if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails);else if(v.method==='Network.responseReceived'){const r=v.params.response;const entry={url:r.url,status:r.status,mime:r.mimeType};responseLedger.push(entry);if(/^https?:/i.test(r.url)&&!(harmlessFavicon(r.url,'GET')&&r.status===204)&&(!sameOrigin(r.url)||!strictFetch(r.url,'GET')||![200,304].includes(r.status)||!/(?:javascript|ecmascript|text\/css|text\/html)/i.test(r.mimeType)))badResponses.push(entry);if(/\.(glb|gltf)(?:\?|$)/i.test(r.url)){assets.push({status:r.status,url:r.url});lastAssetAt=Date.now();}}};
  const call=(method,params={})=>new Promise((r,j)=>{const i=++id;const timeout=setTimeout(()=>{requests.delete(i);j(Error('CDP timeout: '+method));},Math.max(1,Math.min(30000,deadline-Date.now())));requests.set(i,v=>{clearTimeout(timeout);v.error?j(v.error):r(v.result);});ws.send(JSON.stringify({id:i,method,params}));});
  const evaluate=async expression=>{const res=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(res.exceptionDetails)throw Error(JSON.stringify(res.exceptionDetails));return res.result.value;};
  await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Fetch.enable',{patterns:[{urlPattern:'http*://*',requestStage:'Request'}]});await call('Emulation.setDeviceMetricsOverride',{width:1024,height:768,deviceScaleFactor:1,mobile:false});
  async function navigate(unit,preset,tod){
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/?space=lowergf&preset=${preset}&tod=${tod}&model=project&unit=${unit}&walk=1`});
    let status;for(let i=0;i<75&&Date.now()<deadline;i++){try{status=await evaluate('globalThis.__g13DenseQa?.status()');if(status?.ready&&status.preset===preset&&status.timeOfDay===tod&&Date.now()-lastAssetAt>5000)break;}catch{} await sleep(1200);}
    assert.ok(transformed&&status?.ready&&status.preset===preset&&status.timeOfDay===tod,'Hydration failed: '+JSON.stringify(status));
    console.log('hydrated',preset,tod);
  }
  async function capture(name,pose=null){
    const r=await evaluate('globalThis.__g13DenseQa.capture('+JSON.stringify(pose)+','+(mode==='depth')+')');
    const png=Buffer.from(r.data.split(',')[1],'base64');const m=r.metadata;
    assert.equal(png.readUInt32BE(16),m.width);assert.equal(png.readUInt32BE(20),m.height);
    assert.ok(m.inverseError<1e-8);assert.ok(m.probes.every(p=>p.errorPx<1e-6));
    if(mode==='depth'){const {base64,...info}=r.depth;const b=Buffer.from(base64,'base64');assert.equal(b.length,info.width*info.height*4);m.depth={...info,file:name+'.depth.rgba',sha256:fileHash(b)};await fs.writeFile(path.join(out,m.depth.file),b);}
    if(alternateRows)assert.equal(fileHash(png),alternateRows.find(r=>r.id===pose.id).prior_rgb_sha256,'Alternate RGB must exactly match prior train capture');
    m.file=name+'.png';m.sha256=fileHash(png);if(strictBatch){const prior=priorById.get(pose.id);assert.ok(prior);assert.equal(m.sha256,prior.sha256,'Strict recapture RGB must exactly match prior generated view');for(const key of ['pose','K','c2wOpenCV','w2cOpenCV','projection','lights','shaderInfo','rightsAudit','backdropAudit','width','height'])assert.deepEqual(m[key],prior[key],`Strict RGB ${key} differs`);}await fs.writeFile(path.join(out,m.file),png);frames.push(m);await fs.writeFile(path.join(out,'journal.json'),JSON.stringify({mode,complete:false,frames,elapsedMs:Date.now()-start},null,2));console.log('capture',frames.length,name,m.width,m.height,m.sha256.slice(0,10));return m;
  }

  await navigate('g13','g13_kitchen','noon');const neutralAudit=await evaluate('globalThis.__g13DenseQa.enableNeutral()');
  assert.equal(neutralAudit.remainingStreetPhotoMaterialReferences,0);assert.ok(neutralAudit.entries.every(e=>e.mapDetached&&e.hex===0xb8c2cc));
  plan=await evaluate('globalThis.__g13DenseQa.posePlan()');
  assert.ok(plan.poses.length>=144&&plan.poses.length<=168);assert.equal(plan.poses.length,plan.selectedCenters*4);
  assert.equal(new Set(plan.poses.map(p=>p.id)).size,plan.poses.length);
  const planText=JSON.stringify(plan,null,2);const planSha256=fileHash(Buffer.from(planText));if(alternatePlan)assert.equal(planSha256,alternatePlan.source_pose_plan_sha256);if(newPlan)assert.equal(planSha256,newPlan.source_pose_plan_sha256);await fs.writeFile(path.join(out,'pose-plan.json'),planText);
  console.log('plan',plan.attemptedLatticeCenters,plan.eligibleCenters,plan.selectedCenters,plan.heldOutCenters,plan.poses.length,planSha256);
  let poses=plan.poses;
  if(mode==='smoke'){
    const train=[...new Set(poses.filter(p=>p.split==='train').map(p=>p.centerId))],hold=[...new Set(poses.filter(p=>p.split==='holdout').map(p=>p.centerId))];
    const centers=[train[0],train[Math.floor(train.length/2)],train.at(-1),hold[0]];
    poses=poses.filter(p=>centers.includes(p.centerId)&&(p.id.endsWith('-a0')||p.id.endsWith('-a2')));assert.equal(poses.length,8);
  }
  if(mode==='medium'){
    const train=[...new Set(poses.filter(p=>p.split==='train').map(p=>p.centerId))],hold=[...new Set(poses.filter(p=>p.split==='holdout').map(p=>p.centerId))];
    // Select evenly through the existing deterministic farthest-point centre order.
    const sample=(ids,n)=>Array.from({length:n},(_,i)=>ids[Math.round(i*(ids.length-1)/(n-1))]);
    const centers=[...sample(train,12),...sample(hold,4)];
    poses=poses.filter(p=>centers.includes(p.centerId)&&(p.id.endsWith('-a0')||p.id.endsWith('-a2')));
    assert.equal(poses.length,32);assert.equal(poses.filter(p=>p.split==='train').length,24);
  }
  if(mode==='depth'||mode==='rgb'){
    const exact=['c00','c06','c09','c12','c15','c19','c23','c26','c29','c33','c37','c40'];
    if(newRows){
      const excluded=new Set([...newPlan.original_train_centres,...newPlan.longitudinal_holdout_centres,...newPlan.unused_reserved_holdout_centres]);
      poses=poses.filter(p=>newRows.some(r=>r.id===p.id));
      assert.equal(poses.length,16);assert.equal(new Set(poses.map(p=>p.centerId)).size,8);
      assert.ok(poses.every(p=>p.split==='train'&&!excluded.has(p.centerId)));
      for(const pose of poses)assert.deepEqual(pose,newRows.find(r=>r.id===pose.id));
      if(strictBatch){poses=poses.slice((strictBatch-1)*8,strictBatch*8);assert.equal(poses.length,8);}
      if(continuation){ const requested=[continuation.overlap.pose.id,...continuation.missing];poses=requested.map(id=>poses.find(p=>p.id===id));assert.deepEqual(poses.map(p=>p.id),requested); }
    }else{
      poses=poses.filter(p=>exact.includes(p.centerId)&&p.id.endsWith(alternateRows?'-a2':'-a0'));assert.equal(poses.length,12);assert.ok(poses.every(p=>p.split==='train'));
    }
    if(alternateRows){
      assert.deepEqual(poses.map(p=>p.id),alternateRows.map(p=>p.id));
      for(const pose of poses){const {prior_rgb_sha256,...expected}=alternateRows.find(r=>r.id===pose.id);assert.deepEqual(pose,expected);assert.match(prior_rgb_sha256,/^[a-f0-9]{64}$/);}
    }
  }
  for(const pose of poses){assert.ok(Date.now()<deadline,'Bounded smoke time limit');const f=await capture(pose.id,pose);if(continuation&&pose.id===continuation.overlap.pose.id){const old=continuation.overlap;assert.equal(f.sha256,old.sha256,'Cross-session overlap RGB differs');assert.equal(f.depth.sha256,old.depth.sha256,'Cross-session overlap depth differs');for(const k of ['pose','K','c2wOpenCV','w2cOpenCV','c2wOpenGL','w2cOpenGL','projection','lights','shaderInfo','rightsAudit','backdropAudit','near','far','timeOfDay','preset'])assert.deepEqual(f[k],old[k],`Cross-session overlap ${k} differs`);}}
  const again=await capture('repeat-'+poses[0].id,poses[0]);assert.equal(again.sha256,frames[0].sha256,'Repeat capture differed');if(mode==='depth')assert.equal(again.depth.sha256,frames[0].depth.sha256,'Repeat depth differed');
  const sig=JSON.stringify(frames[0].lights);assert.ok(frames.every(f=>JSON.stringify(f.lights)===sig&&f.timeOfDay==='noon'&&f.backdropAudit.remainingStreetPhotoMaterialReferences===0));
  assert.equal(new Set(frames.slice(0,-1).map(f=>f.sha256)).size,poses.length,'duplicate view render');
  const restored=await evaluate('globalThis.__g13DenseQa.restoreNeutral()');assert.ok(restored.entries.every(e=>!e.mapDetached));
  assert.equal(errors.length,0,'Runtime exceptions: '+JSON.stringify(errors));
  assert.equal(assets.length,0,'Imported model response received');
  assert.equal(deniedLocalRequests.length,0,'Unexpected local asset request; review sources: '+JSON.stringify(deniedLocalRequests));
  assert.equal(badResponses.length,0,'Unexpected response: '+JSON.stringify(badResponses));assert.ok(ledger.length>0&&responseLedger.length>0);
  const strictLedger={batch:strictBatch,allowedPaths:[...allowedPaths].sort(),requests:ledger,responses:responseLedger,badResponses};await fs.writeFile(path.join(out,'strict-request-ledger.json'),JSON.stringify(strictLedger,null,2));
  completed=true;
  await fs.writeFile(path.join(out,'capture-metadata.json'),JSON.stringify({version:3,strictRgbBatch:strictBatch,strictLedgerSha256:fileHash(await fs.readFile(path.join(out,'strict-request-ledger.json'))),rightsGate:HOLD,deniedLocalRequests,head:gitHead,sceneSha256,qaScriptSha256,mode,planSha256,continuation:continuation?{partialMetadataSha256:continuation.partialMetadataSha256,partialJournalSha256:continuation.partialJournalSha256,missing:continuation.missing,overlapId:continuation.overlap.pose.id,overlapRgbSha256:continuation.overlap.sha256,overlapDepthSha256:continuation.overlap.depth.sha256,crossSessionOverlapExact:true}:null,neutralAudit,restoredBackdropAudit:restored,elapsedMs:Date.now()-start,uniqueFrames:poses.length,training:poses.filter(p=>p.split==='train').length,heldOut:poses.filter(p=>p.split==='holdout').length,repeatQAOnly:1,convention:'row-major matrices; Three/OpenGL -Z forward,+Y up; OpenCV +Z forward,+Y down; right-handed model world metres; pixels measured from top-left image edges, no distortion',source:'native existing WebGL draw buffer PNG at native size; no UI screenshot/rescale; QA-only original proxy furniture, generated solid maps, neutral backdrop, fixed Noon; scene rights HOLD',frames,errors,assets,blockedExternalOrigins:[...new Set(blockedExternalOrigins)]},null,2));
  await fs.writeFile(path.join(out,'journal.json'),JSON.stringify({complete:true,frames:frames.length,elapsedMs:Date.now()-start},null,2));
  ws.close();
}finally{if(!completed){await fs.writeFile(path.join(out,'failed-metadata.json'),JSON.stringify({mode,complete:false,elapsedMs:Date.now()-start,frames,errors,assets,deniedLocalRequests,sceneSha256,qaScriptSha256,strictBatch,ledger,responseLedger,badResponses,blockedExternalOrigins:[...new Set(blockedExternalOrigins)]},null,2));}chrome.kill();await server.close();}
