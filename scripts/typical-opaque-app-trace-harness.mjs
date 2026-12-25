import {opaqueTransmissionState,setNativeCaptureObserver} from 'virtual:bh-output-fixture-guard';
/* QA-only injected by private local build. No source edits/no additional draws. */
export function installProgramKeyTrace(renderer,label='lgf'){
 const started=performance.now(), MAX_FRAMES=600, MAX_FRAME_LOG=180, MAX_KEYS=300, MAX_SLOW=72, MAX_CHARS=512000, MAX_MS=85000;
 let stopped=false, reason=null, frameId=0, activeFrame=null, activeDraw=null, firstMirror=null, chars=0, keysOverflow=0, framesOverflow=0, slowOverflow=0, afterMirrorFrames=0, traceOverheadMs=0;
 const frames=[],keys=[],slow=[],patches=[],seen=new Set(),mirrorTargets=new WeakMap(),unknownTargets=new WeakMap();let nextTarget=1;
 const gl=renderer.getContext(), clock=()=>performance.now(), safeName=x=>String(x??'').replace(/https?:\/\/[^\s]+|[A-Za-z]:[\\/][^\s]+/g,'[path]').slice(0,96);
 const groupDefs={
  shader:['getProgramParameter','getProgramInfoLog','getShaderInfoLog','getActiveUniform','getUniformLocation','getActiveAttrib','getAttribLocation','linkProgram','compileShader'],
  texture:['texImage2D','texSubImage2D','texImage3D','texSubImage3D','compressedTexImage2D','compressedTexSubImage2D','texStorage2D','texStorage3D','generateMipmap'],
  buffer:['bufferData','bufferSubData','createVertexArray','bindVertexArray','vertexAttribPointer','vertexAttribIPointer'],
  submit:['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','blitFramebuffer','clear','flush','finish'],
 };
 const stats=()=>Object.create(null);
 const add=(to,n,t)=>{const s=to[n]??(to[n]={n:0,ms:0,max:0});s.n++;s.ms+=t;if(t>s.max)s.max=t;};
 const delta=(before,after)=>after.filter(p=>!before.has(p.id));
 function snapshot(){return (renderer.info.programs??[]).map(p=>({id:p.id,key:typeof p.cacheKey==='string'?p.cacheKey:null,type:p.type??null}));}
 function boundedProgram(p){
  if(!p)return null;
  const key=typeof p.cacheKey==='string'?p.cacheKey:typeof p.key==='string'?p.key:null;
  if(key===null)return {id:p.id??null,key:null,type:p.type??null};
  if(chars+key.length>MAX_CHARS){keysOverflow++;return {id:p.id,key:null,keyOmitted:'character cap',type:p.type??null};}
  chars+=key.length;return {id:p.id,key,type:p.type??null,unified:p.bhRuntimeOutput===true};
 }
 function getTarget(){
  const t=renderer.getRenderTarget();
  if(!t)return 'screen';
  if(mirrorTargets.has(t))return 'mirror:'+mirrorTargets.get(t);
  if(!unknownTargets.has(t))unknownTargets.set(t,nextTarget++); if(opaqueTransmissionState(renderer,t).exactTransmissionTarget)return 'transmission:'+unknownTargets.get(t)+':'+t.width+'x'+t.height;
  return 'other:'+unknownTargets.get(t)+':'+t.width+'x'+t.height;
 }
 function rememberMirrors(scene){
  scene?.traverseVisible?.(obj=>{if(obj.isReflector===true&&typeof obj.getRenderTarget==='function'){
   const t=obj.getRenderTarget();if(!mirrorTargets.has(t))mirrorTargets.set(t,nextTarget++);
  }});
 }
 function checkBudget(){if(clock()-started>MAX_MS){stop('time cap');return false;}if(frameId>=MAX_FRAMES){stop('frame cap');return false;}return !stopped;}
 function patch(obj,name,fn){const old=obj[name];if(typeof old!=='function')return false;const own=Object.getOwnPropertyDescriptor(obj,name);try{
  const wrapped=fn(old);obj[name]=wrapped;if(obj[name]!==wrapped)return false;
  patches.push({obj,name,own,old});return true;
 }catch{return false;}}
 function stop(why='manual'){
  if(stopped)return;stopped=true;reason=why;
  for(const p of patches.reverse())try{if(p.own)Object.defineProperty(p.obj,p.name,p.own);else delete p.obj[p.name];}catch{}
 }
 const installed=[],unavailable=[];
 for(const [category,names] of Object.entries(groupDefs))for(const name of names){
  if(typeof gl[name]!=='function')continue;
  const ok=patch(gl,name,old=>function(...args){
   if(stopped||(!activeFrame&&!activeDraw))return Reflect.apply(old,this,args);
   const b=clock();try{return Reflect.apply(old,this,args);}finally{
    const e=clock(),dest=activeDraw?.gl??activeFrame?.gl;if(dest){add(dest,category+'.'+name,e-b);traceOverheadMs+=clock()-e;}
   }
  });(ok?installed:unavailable).push(name);
 }
 // Record real chosen program only AFTER original r187 draw returns, never issue a GL query.
 patch(renderer,'renderBufferDirect',old=>function(camera,scene,geometry,material,object,group){
  if(stopped||!activeFrame)return Reflect.apply(old,this,arguments);
  const bookkeeping=clock(),target=getTarget(),previous=activeDraw,tone=renderer.toneMapping,nested=opaqueTransmissionState(renderer,renderer.getRenderTarget());
  const draw={gl:stats()};activeDraw=draw;traceOverheadMs+=clock()-bookkeeping;
  const b=clock();let result,ok=false;
  try{result=Reflect.apply(old,this,arguments);ok=true;return result;}finally{
   const e=clock();activeDraw=previous;
   if(ok&&!stopped){
    const props=renderer.properties.get(material),program=props.currentProgram,duration=e-b;
    activeFrame.draws++;activeFrame.drawMs+=duration;
    for(const [n,s] of Object.entries(draw.gl)){const a=activeFrame.gl[n]??(activeFrame.gl[n]={n:0,ms:0,max:0});a.n+=s.n;a.ms+=s.ms;a.max=Math.max(a.max,s.max);}
    const token=target.split(':')[0]+':'+(program?.id??'none')+':'+tone+':'+nested.depth+':'+nested.exactNativeOpaque;
    if(!seen.has(token)){
     seen.add(token);if(keys.length<MAX_KEYS)keys.push({frame:activeFrame.id,target,tone,nested,duration,program:boundedProgram(program),material:{id:material.id,type:material.type,name:safeName(material.name),side:material.side,transparent:!!material.transparent,clearcoat:material.clearcoat??null,transmission:material.transmission??null,maps:['map','normalMap','roughnessMap','metalnessMap','aoMap','lightMap','emissiveMap','alphaMap','bumpMap','clearcoatMap','clearcoatNormalMap','clearcoatRoughnessMap','transmissionMap'].filter(k=>!!material[k]).map(k=>[k,material[k].channel,material[k].format]),clipPlanes:material.clippingPlanes?.length??0},object:{id:object.id,name:safeName(object.name),type:object.type,receiveShadow:!!object.receiveShadow},geometry:{id:geometry.id,attributes:Object.keys(geometry.attributes),group:group?{start:group.start,count:group.count,materialIndex:group.materialIndex}:null},gl:draw.gl});
     else keysOverflow++;
    }
    if(duration>=100){if(slow.length<MAX_SLOW)slow.push({frame:activeFrame.id,target,duration,programId:program?.id??null,materialType:material.type,object:safeName(object.name),gl:draw.gl});else slowOverflow++;}
   }
   traceOverheadMs+=clock()-e;
  }
 });
 // Top-level and nested mirror calls are independently timed, with program-entry/exit deltas.
 patch(renderer,'render',old=>function(scene,camera){
  if(stopped||(!activeFrame&&!checkBudget()))return Reflect.apply(old,this,arguments);
  const b=clock(),parent=activeFrame,outer=!parent;
  if(outer)rememberMirrors(scene);
  const target=getTarget(),mirror=target.startsWith('mirror:'),isFirst=mirror&&!firstMirror,tone=renderer.toneMapping,nested=opaqueTransmissionState(renderer,renderer.getRenderTarget());
  const f={id:++frameId,parent:parent?.id??null,target,tone,nested,kind:'render',draws:0,drawMs:0,gl:stats(),duration:0,ok:false};
  const before=isFirst?new Set(snapshot().map(p=>p.id)):null;
  if(isFirst)firstMirror={id:f.id,target,tone,nested,beforeCount:before.size,complete:false,newPrograms:[]};
  activeFrame=f;traceOverheadMs+=clock()-b;
  const t=clock();try{const result=Reflect.apply(old,this,arguments);f.ok=true;return result;}finally{
   const e=clock();f.duration=e-t;activeFrame=parent;
   if(isFirst){const changed=delta(before,snapshot());firstMirror.complete=f.ok;firstMirror.duration=f.duration;firstMirror.newPrograms=changed.map(boundedProgram);firstMirror.afterCount=renderer.info.programs?.length??0;}
   if(frames.length<MAX_FRAME_LOG)frames.push(f);else framesOverflow++;
   traceOverheadMs+=clock()-e;
   if(outer&&firstMirror?.complete&&++afterMirrorFrames>=2)stop('first mirror and following outer frame returned');
  }
 });
 patch(renderer,'compile',old=>function(){
  if(stopped||activeFrame||!checkBudget())return Reflect.apply(old,this,arguments);
  const f={id:++frameId,parent:null,target:getTarget(),kind:'compile',draws:0,drawMs:0,gl:stats(),duration:0,ok:false};activeFrame=f;const t=clock();
  try{const result=Reflect.apply(old,this,arguments);f.ok=true;return result;}finally{f.duration=clock()-t;activeFrame=null;if(frames.length<MAX_FRAME_LOG)frames.push(f);else framesOverflow++;}
 });
 return {stop,get:()=>({label,reason,elapsed:clock()-started,traceOverheadMs,installed,unavailable,frames,keys,slow,firstMirror,caps:{keysOverflow,framesOverflow,slowOverflow,chars},stopped})};
}
export function installLocalTrace(renderer,label){
 if(!['127.0.0.1','localhost'].includes(location.hostname)||new URLSearchParams(location.search).get('typicalRuntimePoints')!=='1')return;
 if(window.__BH_PROGRAM_TRACE__)window.__BH_PROGRAM_TRACE__.stop('new viewer');
 installActualCapture(renderer);const trace=installProgramKeyTrace(renderer,label);Object.defineProperty(window,'__BH_PROGRAM_TRACE__',{value:trace,configurable:true});
}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
function installActualCapture(renderer){
 const gl=renderer.getContext();let pending=false,latest=null,depth=0,rendered=new Map(),targets=new Map(),nativeTargets=new Map(),chain=[],phaseRequest=null;
 const original=renderer.render;let nativeEvents=0,exactEvents=0,boundEvents=0,captureEvents=[],captureFaults=[];
 // The exact lexical endNativeOpaquePass observer points to the original
 // native target before resolve. Record identity only, never read here.
 setNativeCaptureObserver(renderer,event=>{
  nativeEvents++;if(event.exactOpaque)exactEvents++;if(event.bound)boundEvents++;
  if(!pending)return;
  const {target,authorized,exactOpaque,depth,bound}=event,owner=chain.at(-1),label=owner===null?'main':targets.get(owner)?.name;
  if(captureEvents.length<100)captureEvents.push({authorized,exactOpaque,depth,bound,owner:label??null,width:target?.width??null,height:target?.height??null});
  if(!authorized||!exactOpaque||!bound||!target||!label){captureFaults.push('Unknown/unbound native lexical capture owner or target');return;}
  const prev=nativeTargets.get(target);if(prev&&prev.name!==label){captureFaults.push('Native target owner changed');return;}
  nativeTargets.set(target,{name:label,width:target.width,height:target.height});
 });
 renderer.render=function(scene,camera){
  const outer=depth===0,capture=pending;let phaseRestore=null;
  if(outer&&capture){
   rendered=new Map();targets=new Map();nativeTargets=new Map();captureEvents=[];captureFaults=[];
   scene.traverse?.(o=>{if(o.isReflector&&o.userData?.isMirrorReflector&&o.getRenderTarget){
    const rt=o.getRenderTarget(),p=o.matrixWorld?.elements??[];
    let names=[];for(let x=o;x&&names.length<5;x=x.parent)if(x.name)names.push(x.name);
    targets.set(rt,{name:names.join('/'),position:[p[12],p[13],p[14]],width:rt.width,height:rt.height});
   }});
  }
  if(outer&&capture&&phaseRequest!==null)scene.traverse?.(o=>{if(o.name==='CanalWater'&&o.material?.normalMap&&!phaseRestore){const tex=o.material.normalMap;phaseRestore={tex,old:tex.offset.y};tex.offset.y=phaseRequest;tex.updateMatrix();}});
  const rt=renderer.getRenderTarget();
  depth++;chain.push(rt);
  let ok=false;
  try{const v=original.apply(this,arguments);ok=true;return v;}
  finally{
   depth--;chain.pop();
   if(capture&&ok&&targets.has(rt))rendered.set(rt,targets.get(rt));
   if(outer&&capture){
    pending=false;
    try{
     if(!ok||renderer.getRenderTarget()!==null)throw Error('capture requires actual returned screen render');
     const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,screen=new Uint8Array(width*height*4);
     gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,screen);
     if(gl.getError()!==gl.NO_ERROR)throw Error('screen framebuffer read failed');
     const readTargets=(entries)=>{const result=[];
     for(const [target,meta] of entries){
      const fb=renderer.properties.get(target).__webglFramebuffer;
      if(!fb||Array.isArray(fb))throw Error('mirror framebuffer missing');
      const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      try{
       gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
       if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('mirror incomplete');
       const type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE),format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT);
       if(format!==gl.RGBA)throw Error('mirror format unreadable');
       const hdr=type===gl.FLOAT?new Float32Array(target.width*target.height*4):type===gl.HALF_FLOAT?new Uint16Array(target.width*target.height*4):null;
       if(!hdr)throw Error('mirror type unreadable '+type);
       gl.readPixels(0,0,target.width,target.height,gl.RGBA,type,hdr);if(gl.getError()!==gl.NO_ERROR)throw Error('HDR read failed');
       if(hdr instanceof Float32Array?hdr.some(v=>!Number.isFinite(v)):hdr.some(v=>(v&0x7c00)===0x7c00))throw Error('Nonfinite HDR');result.push({...meta,type:hdr instanceof Float32Array?'f32':'f16',data:base64(new Uint8Array(hdr.buffer))});
      }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);}
     }
     return result.sort((a,b)=>a.name.localeCompare(b.name));};
     const mirrors=readTargets(rendered),native=readTargets(nativeTargets);if(new Set(native.map(x=>x.name)).size!==native.length)throw Error('Duplicate native owner name');
     latest={status:'captured',phase:phaseRestore?{requested:phaseRequest,previous:phaseRestore.old}:null,width,height,screen:base64(screen),mirrors,native,nativeCapture:{nativeEvents,exactEvents,boundEvents,captureEvents,captureFaults},camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),projection:Array.from(camera.projectionMatrix.elements)},world:Array.from(camera.matrixWorld.elements)};
    }catch(e){latest={status:'HOLD',error:String(e)};}finally{if(phaseRestore){phaseRestore.tex.offset.y=phaseRestore.old;phaseRestore.tex.updateMatrix();}}
   }
  }
 };
 Object.defineProperty(window,'__BH_ACTUAL_CAPTURE__',{configurable:true,value:{request(phase=null){latest=null;phaseRequest=phase;pending=true;},get(){return latest;},getNativeDiagnostics(){return{nativeEvents,exactEvents,boundEvents,captureEvents,captureFaults};}}});
}