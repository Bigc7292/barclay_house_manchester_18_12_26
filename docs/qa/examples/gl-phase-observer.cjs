'use strict';
// Generic diagnostic: observe existing CPU-side WebGL method calls only.
// No timer queries, getError, finish, readPixels, shader source capture, extra GL calls,
// altered arguments, GL state changes, or promises. One synchronous render scope.
const BH_GL_PHASE_METHODS = Object.freeze([
 ['createShader','shader'],['shaderSource','shader'],['compileShader','shader'],
 ['getShaderParameter','shader'],['createProgram','program'],['attachShader','program'],
 ['linkProgram','program'],['getProgramParameter','program'],['getShaderInfoLog','shader'],
 ['getProgramInfoLog','program'],['getUniformLocation','program'],['getAttribLocation','program'],
 ['getActiveUniform','program'],['getActiveAttrib','program'],['useProgram','program'],
 ['bufferData','buffer'],['bufferSubData','buffer'],
 ['texImage2D','texture'],['texSubImage2D','texture'],['texImage3D','texture'],['texSubImage3D','texture'],
 ['texStorage2D','texture'],['texStorage3D','texture'],['compressedTexImage2D','texture'],
 ['compressedTexSubImage2D','texture'],['compressedTexImage3D','texture'],['compressedTexSubImage3D','texture'],['generateMipmap','texture'],
 ['drawArrays','draw'],['drawElements','draw'],['drawArraysInstanced','draw'],['drawElementsInstanced','draw']
 ].map(pair=>Object.freeze(pair)));
function bhGLPhaseObserve(gl, render, now, report) {
 const restorers=[], rows=[], skipped=[]; let active=0, errors=0, setupError=null, cleanupError=null;
 const restore=()=>{for(let i=restorers.length-1;i>=0;i--){const [key,own]=restorers[i];try{if(own)Object.defineProperty(gl,key,own);else if(!Reflect.deleteProperty(gl,key))throw Error('unrestorable own property');}catch(e){cleanupError=String(e)}}};
 const safeReport=x=>{try{report(x)}catch{}};
 const add=(key,group)=>{
  const original=gl[key]; if(typeof original!=='function'){skipped.push(key);return}
  const own=Object.getOwnPropertyDescriptor(gl,key);
  if(own&&(!own.configurable||!('value' in own))){throw Error('unsupported own property '+key)}
  const row={key,group,calls:0,cpuMs:0,maxMs:0,countByPname:{}};
  function wrapped(...args) {
   // Wrapped methods are independent unless the host reenters the context.
   // Measure only outermost call durations for additive attribution.
   const outer=active++===0;
   const start=outer?now():0;
   row.calls++;
   if((key==='getProgramParameter'||key==='getShaderParameter')&&typeof args[1]==='number'){
    const pname=String(args[1]);row.countByPname[pname]=(row.countByPname[pname]||0)+1;
   }
   try{return Reflect.apply(original,this,args)}catch(e){errors++;throw e}
   finally{active--;if(outer){const delta=now()-start;row.cpuMs+=delta;row.maxMs=Math.max(row.maxMs,delta)}}
  }
  Object.defineProperty(gl,key,{value:wrapped,configurable:true,writable:true,enumerable:own?.enumerable??false});
  restorers.push([key,own]);rows.push(row);
  if(gl[key]!==wrapped)throw Error('wrapper did not install '+key);
 };
 try{for(const [key,group] of BH_GL_PHASE_METHODS)add(key,group)}
 catch(e){setupError=String(e);restore();safeReport({qualification:'HOLD diagnostic unsupported; ordinary render retained',setupError,cleanupError,skipped});return render()}
 const start=now();
 try{return render()}
 finally{
  const renderCpuMs=now()-start;restore();
  const totals={};
  for(const row of rows){const v=totals[row.group]??={calls:0,cpuMs:0};v.calls+=row.calls;v.cpuMs+=row.cpuMs}
  safeReport({qualification:cleanupError?'HOLD restoration failure':'CPU API call attribution only; not GPU time or causal speed',renderCpuMs,rows,totals,unattributedMs:renderCpuMs-rows.reduce((s,r)=>s+r.cpuMs,0),errors,setupError,cleanupError,skipped});
 }
}
module.exports={bhGLPhaseObserve,BH_GL_PHASE_METHODS};
// Only exact isolated-loopback control or probe arms. No changes to ordinary renderer.
function bhGLPhaseMode(loc) {
 if(loc.protocol!=='http:'||loc.hostname!=='127.0.0.1')return null;
 const q=new URLSearchParams(loc.search).getAll('bhGlPhaseObserver');
 return q.length===1&&(q[0]==='0'||q[0]==='1')?(q[0]==='1'?'probe':'control'):null;
}
function bhGLPhaseDispatch(renderer,scene,camera,loc,now,mark) {
 const mode=bhGLPhaseMode(loc);if(!mode)return renderer.render(scene,camera);
 const snapshot=()=>({
  programs:(renderer.info.programs??[]).map(p=>p.cacheKey??null).sort(),
  render:{...renderer.info.render},memory:{...renderer.info.memory},
  camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),projection:camera.projectionMatrix.toArray(),world:camera.matrixWorld.toArray(),inverse:camera.matrixWorldInverse.toArray()},
  canvas:[renderer.domElement.width,renderer.domElement.height]
 });
 const before=snapshot(),start=now();let observed=null;
 const render=()=>renderer.render(scene,camera);
 try{return mode==='probe'?bhGLPhaseObserve(renderer.getContext(),render,now,x=>{observed=x}):render()}
 finally{
  const submitCpuMs=now()-start;
  try{mark({mode,before,after:snapshot(),submitCpuMs,observed})}catch{}
 }
}
module.exports={bhGLPhaseObserve,BH_GL_PHASE_METHODS,bhGLPhaseMode,bhGLPhaseDispatch};
