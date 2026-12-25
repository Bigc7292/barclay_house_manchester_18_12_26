/** Private same-build local QA instrumentation only; no additional draw,
 * render target, changed visibility or material. */
let active=null;
function visible(o){for(let p=o;p;p=p.parent)if(p.visible===false)return false;return !!o;}
function raw64(bytes){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
function materialTransmission(o){return Math.max(0,...(Array.isArray(o?.material)?o.material:[o?.material]).map(m=>m?.transmission??0));}
export function recordShowerMount(slot,nodes){
 if(!active)return;const found=new Set(nodes.get('Shower_glass_wall')??[]);const original=found.size===1?[...found][0]:null;
 active.mount={at:performance.now(),slot:slot.name,assetKey:slot.userData.assetKey,originalCount:found.size,originalVisible:visible(original),originalTransmission:materialTransmission(original),donorChildren:slot.children.map(x=>x.name),donorMeshCount:0};
 slot.traverse(o=>{if(o.isMesh&&visible(o))active.mount.donorMeshCount++;});
}
export function recordReservationEvent(status,detail){if(active)active.reservationEvents.push({at:performance.now(),status,...detail});}
export function recordReservationHandover(id,real,owner,accepted){if(active)active.handovers.push({at:performance.now(),id,owner:owner.name,asset:owner.userData.assetKey,accepted:accepted??null,name:real.name,intensity:real.intensity,color:real.color.toArray(),castShadow:!!real.castShadow,distance:real.distance,decay:real.decay,parent:real.parent?.name});}
export function installShowerQa(r){
 if(!['127.0.0.1','localhost'].includes(location.hostname))return;
 const gl=r.getContext(),info=r.info,frames=[],started=performance.now();const state={mount:null,frames,gpu:null,traceOverheadMs:0,firstModel:null,firstDonor:null,frameCap:false,compile:[],early:{},handovers:[],reservationEvents:[]};active=state;
 const ext=gl.getExtension('WEBGL_debug_renderer_info');state.gpu=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));state.parallelShaderCompile=gl.getExtension('KHR_parallel_shader_compile')!==null;
 let depth=0,frame=null,activeDraw=null,pending=false,latest=null,original=null,mirrorTargets=new Map(),returnedMirrors=new Map(),knownLights=[],knownMirrors=[],captureFrame=false;
 const originalDirect=r.renderBufferDirect,originalRender=r.render,glMethods=['compileShader','linkProgram','getProgramInfoLog','getShaderInfoLog','getProgramParameter','getActiveUniform','getActiveAttrib','texImage2D','texSubImage2D','texImage3D','texSubImage3D','compressedTexImage2D','compressedTexSubImage2D','texStorage2D','texStorage3D','generateMipmap','bufferData','bufferSubData','createVertexArray','bindVertexArray','vertexAttribPointer','vertexAttribIPointer','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','blitFramebuffer','clear','flush','finish'];
 for(const name of glMethods){const old=gl[name];if(typeof old!=='function')continue;gl[name]=function(){if(!frame)return old.apply(this,arguments);const t=performance.now();try{return old.apply(this,arguments);}finally{const delta=performance.now()-t,v=frame.gl[name]??(frame.gl[name]={calls:0,ms:0});v.calls++;v.ms+=delta;if(activeDraw){const d=activeDraw[name]??(activeDraw[name]={calls:0,ms:0});d.calls++;d.ms+=delta;}}};}
 const exactNames=new Set(['Floor_bathroom_tile','Floor_continuous_oak','Mirror_black_frame','wooden_display_shelves_01001']);
 const point=(o)=>({name:o.name,owner:o.parent?.name??null,slot:o.parent?.userData?.slotId??null,asset:o.parent?.userData?.assetKey??null,reserve:o.userData?.pendingPointReservation??null,type:o.type,color:o.color?.toArray()??null,groundColor:o.groundColor?.toArray()??null,intensity:o.intensity,distance:o.distance??null,decay:o.decay??null,castShadow:!!o.castShadow,layers:o.layers.mask,world:o.getWorldPosition(new o.position.constructor()).toArray()});
 const sceneSignature=(scene)=>{const meshes=[];scene.traverseVisible(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];const owners=[];for(let p=o;p;p=p.parent)if(p.name)owners.push(p.name);meshes.push({owners,world:Array.from(o.matrixWorld.elements),geometry:{type:o.geometry.type,attributes:Object.entries(o.geometry.attributes).map(([k,a])=>[k,a.count,a.itemSize]),index:o.geometry.index?.count??null},materials:mats.map(m=>({name:m.name,type:m.type,color:m.color?.toArray()??null,emissive:m.emissive?.toArray()??null,emissiveIntensity:m.emissiveIntensity??null,metalness:m.metalness??null,roughness:m.roughness??null,opacity:m.opacity,side:m.side,transparent:m.transparent,transmission:m.transmission??0,maps:['map','normalMap','roughnessMap','metalnessMap','aoMap','lightMap','emissiveMap','alphaMap'].map(k=>[k,m[k]?.source?.data?.width??null,m[k]?.source?.data?.height??null])}))});});return meshes;};
 r.renderBufferDirect=function(camera,scene,geometry,material,object,group){
  if(!frame)return originalDirect.apply(this,arguments);
  frame.draws++;if(object?.name==='Shower_glass_wall'&&material.transmission>0)frame.originalTransmissionDraws++;if(material.transmission>0)frame.trueGlassDraws++;
  const previous=activeDraw,draw={};activeDraw=draw;const t=performance.now(),target=r.getRenderTarget();
  try{return originalDirect.apply(this,arguments);}finally{
   activeDraw=previous;if(target===null&&exactNames.has(object.name)){const p=r.properties.get(material).currentProgram;const k=p?.cacheKey??null;const id=p?.id??null;if(frame.exactScreenKeys.length<100&&!frame.exactScreenKeys.some(x=>x.name===object.name&&x.key===k))frame.exactScreenKeys.push({name:object.name,material:material.name,key:k,id,infoLogMs:draw.getProgramInfoLog?.ms??0});}if(draw.getProgramInfoLog?.calls||draw.linkProgram?.calls){
    const program=r.properties.get(material).currentProgram,shadow=knownLights.find(o=>o.shadow?.map===target),mirror=knownMirrors.find(o=>o.getRenderTarget()===target);
    if(frame.shaderRows.length<100)frame.shaderRows.push({duration:performance.now()-t,target:target===null?'screen':shadow?'exactShadow':mirror?'exactMirror':'other',targetOwner:shadow?.name??mirror?.name??null,targetWidth:target?.width??null,targetHeight:target?.height??null,material:{name:material.name,type:material.type,side:material.side,transparent:material.transparent,transmission:material.transmission??0,sheen:material.sheen??0,clearcoat:material.clearcoat??0,maps:['map','normalMap','roughnessMap','metalnessMap','aoMap','lightMap','emissiveMap','alphaMap','clearcoatMap','transmissionMap'].filter(k=>!!material[k])},object:{name:object.name,type:object.type,receiveShadow:object.receiveShadow},geometry:{attributes:Object.keys(geometry.attributes),group:group?{start:group.start,count:group.count,materialIndex:group.materialIndex}:null},program:{id:program?.id??null,key:program?.cacheKey??null},gl:draw});else frame.shaderRowOverflow++;
   }
  }
 };
 r.render=function(scene,camera){
  const outer=depth===0,rt=r.getRenderTarget();let capture=outer?pending:captureFrame,earlyKind=null;
  if(outer){const t=performance.now();if(!original)original=scene.getObjectByName('Shower_glass_wall');knownLights=[];knownMirrors=[];scene.traverseVisible(o=>{if(o.isLight)knownLights.push(o);if(o.isReflector&&o.getRenderTarget)knownMirrors.push(o);});
   const donor=state.mount;if(original){earlyKind=!state.early.firstModel?'firstModel':donor&&!state.early.firstDonor?'firstDonor':null;if(earlyKind)capture=true;}captureFrame=capture;frame={start:performance.now(),duration:0,draws:0,originalTransmissionDraws:0,trueGlassDraws:0,originalVisible:visible(original),originalTransmission:materialTransmission(original),modelPresent:!!original,donorMounted:!!donor,programsBefore:info.programs?.length??0,lights:knownLights.map(point),shaderRows:[],shaderRowOverflow:0,exactScreenKeys:[],gl:{}};
   if(capture){mirrorTargets=new Map();returnedMirrors=new Map();scene.traverse(o=>{if(o.isReflector&&o.userData?.isMirrorReflector&&o.getRenderTarget){const target=o.getRenderTarget(),pos=o.matrixWorld?.elements??[];let names=[];for(let x=o;x&&names.length<5;x=x.parent)if(x.name)names.push(x.name);mirrorTargets.set(target,{name:names.join('/'),position:[pos[12],pos[13],pos[14]],width:target.width,height:target.height});}});}
   state.traceOverheadMs+=performance.now()-t;
  }
  depth++;let ok=false;const t=performance.now();try{const result=originalRender.apply(this,arguments);ok=true;return result;}finally{
   depth--;if(capture&&ok&&mirrorTargets.has(rt))returnedMirrors.set(rt,mirrorTargets.get(rt));
   if(outer){frame.duration=performance.now()-t;frame.programsAfter=info.programs?.length??0;frame.ok=ok;
    if(frame.modelPresent&&!state.firstModel)state.firstModel={...frame};if(frame.modelPresent&&frame.donorMounted&&!state.firstDonor)state.firstDonor={...frame};
    if(frames.length<1800)frames.push(frame);else state.frameCap=true;frame=null;
    if(capture){const readStart=performance.now(),requested=pending;pending=false;try{
     if(!ok||r.getRenderTarget()!==null)throw Error('Capture requires actual screen render return');
     const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,screen=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,screen);if(gl.getError()!==gl.NO_ERROR)throw Error('Screen read failed');
     const mirrors=[];for(const [target,meta] of returnedMirrors){const fb=r.properties.get(target).__webglFramebuffer;if(!fb||Array.isArray(fb))throw Error('No mirror framebuffer');const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT)!==gl.RGBA)throw Error('Mirror read format');const type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE),buf=type===gl.HALF_FLOAT?new Uint16Array(target.width*target.height*4):type===gl.FLOAT?new Float32Array(target.width*target.height*4):null;if(!buf)throw Error('Unsupported HDR type');gl.readPixels(0,0,target.width,target.height,gl.RGBA,type,buf);if(gl.getError()!==gl.NO_ERROR)throw Error('HDR read failed');if(buf instanceof Float32Array?buf.some(v=>!Number.isFinite(v)):buf.some(v=>(v&0x7c00)===0x7c00))throw Error('Nonfinite HDR');mirrors.push({...meta,type:buf instanceof Float32Array?'f32':'f16',data:raw64(new Uint8Array(buf.buffer))});}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);}}
     latest={status:'captured',signature:sceneSignature(scene),lights:knownLights.map(point),width,height,screen:raw64(screen),mirrors:mirrors.sort((a,b)=>a.name.localeCompare(b.name)),camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),projection:Array.from(camera.projectionMatrix.elements)},world:Array.from(camera.matrixWorld.elements),originalVisible:visible(original),donorMounted:!!state.mount};
    }catch(e){latest={status:'HOLD',error:String(e)};}finally{latest.readOverheadMs=performance.now()-readStart;if(earlyKind){state.early[earlyKind]=latest;if(earlyKind==='firstModel'&&state.mount)state.early.firstDonor=latest;}if(!requested)latest=null;}}
   }
  }
 };
 Object.defineProperty(window,'__BH_SHOWER_QA__',{configurable:true,value:{request(){latest=null;pending=true;},get(){return latest;},early(){return state.early;},metrics(){const {early,...rest}=state;return {...rest,earlyKinds:Object.keys(early),elapsed:performance.now()-started};}}});
}
