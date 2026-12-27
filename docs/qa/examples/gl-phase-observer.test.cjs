const {test}=require('node:test'),assert=require('node:assert/strict'),{bhGLPhaseObserve,BH_GL_PHASE_METHODS}=require('./gl-phase-observer.cjs');
function env(){
 let t=0;const calls=[], reports=[], sentinel={};const proto={};
 for(const [key] of BH_GL_PHASE_METHODS)Object.defineProperty(proto,key,{value:function(...args){calls.push([key,this,args]);t+=key==='linkProgram'?7:2;return sentinel},configurable:true,writable:true});
 const gl=Object.create(proto);return {gl,calls,reports,sentinel,now:()=>t,advance:n=>t+=n,report:x=>reports.push(x)}
}
test('preserves exact arguments, native this, return identity, one render, grouping and full descriptors',()=>{
 const x=env(),gl=x.gl;const own=Object.getOwnPropertyDescriptors(gl);const shader={},arg={};let runs=0;
 const ret=bhGLPhaseObserve(gl,()=>{runs++;assert.equal(gl.compileShader(shader),x.sentinel);gl.linkProgram(arg);gl.getProgramParameter(arg,35714);gl.drawElements(1,2,3,4);x.advance(5);return arg},x.now,x.report);
 assert.equal(ret,arg);assert.equal(runs,1);assert.deepEqual(Object.getOwnPropertyDescriptors(gl),own);assert.equal(x.calls.length,4);assert.deepEqual(x.calls[0],['compileShader',gl,[shader]]);assert.equal(x.reports.length,1);
 const d=x.reports[0];assert.equal(d.renderCpuMs,18);assert.equal(d.totals.program.cpuMs,9);assert.equal(d.totals.shader.cpuMs,2);assert.equal(d.totals.draw.cpuMs,2);assert.equal(d.unattributedMs,5);assert.equal(d.rows.find(x=>x.key==='getProgramParameter').countByPname['35714'],1);
});
test('own configurable descriptor restored exactly',()=>{const x=env(),f=x.gl.linkProgram;Object.defineProperty(x.gl,'linkProgram',{value:f,writable:false,enumerable:true,configurable:true});const prev=Object.getOwnPropertyDescriptors(x.gl);bhGLPhaseObserve(x.gl,()=>x.gl.linkProgram({}),x.now,x.report);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),prev)});
test('render throw preserved, cleanup and reporting',()=>{const x=env(),error=new Error('render');assert.throws(()=>bhGLPhaseObserve(x.gl,()=>{x.gl.drawArrays();throw error},x.now,x.report),e=>e===error);assert.deepEqual(Object.keys(x.gl),[]);assert.equal(x.reports.length,1);assert.equal(x.reports[0].cleanupError,null)});
test('native throw preserved and tracked',()=>{const x=env();const err=Error('driver');Object.defineProperty(x.gl,'linkProgram',{value:function(){throw err},configurable:true});const prev=Object.getOwnPropertyDescriptors(x.gl);assert.throws(()=>bhGLPhaseObserve(x.gl,()=>x.gl.linkProgram(),x.now,x.report),e=>e===err);assert.equal(x.reports[0].errors,1);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),prev)});
test('unsupported own method does not alter ordinary render or leave installed wrappers',()=>{const x=env();Object.defineProperty(x.gl,'linkProgram',{value:x.gl.linkProgram,configurable:false});const prev=Object.getOwnPropertyDescriptors(x.gl);let runs=0;const out=bhGLPhaseObserve(x.gl,()=>{runs++;return x.gl.compileShader({})},x.now,x.report);assert.equal(out,x.sentinel);assert.equal(runs,1);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),prev);assert.match(x.reports[0].qualification,/HOLD/);assert.equal(x.reports[0].cleanupError,null)});
test('missing WebGL2 method skipped without new call',()=>{const x=env();Object.defineProperty(x.gl,'texImage3D',{value:undefined,configurable:true});const prev=Object.getOwnPropertyDescriptors(x.gl);bhGLPhaseObserve(x.gl,()=>x.gl.drawArrays(),x.now,x.report);assert.ok(x.reports[0].skipped.includes('texImage3D'));assert.equal(x.calls.length,1);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),prev)});
test('nonextensible context falls back without changes',()=>{const x=env();Object.preventExtensions(x.gl);assert.equal(bhGLPhaseObserve(x.gl,()=>x.gl.drawArrays(),x.now,x.report),x.sentinel);assert.match(x.reports[0].qualification,/HOLD/);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),{})});
test('nested native calls not double-counted as elapsed time',()=>{const x=env();Object.defineProperty(x.gl,'linkProgram',{value:function(){x.advance(3);this.compileShader();x.advance(2)},configurable:true});bhGLPhaseObserve(x.gl,()=>x.gl.linkProgram({}),x.now,x.report);const d=x.reports[0];assert.equal(d.renderCpuMs,7);assert.equal(d.totals.program.cpuMs,7);assert.equal(d.totals.shader.cpuMs,0);assert.equal(d.totals.shader.calls,1);assert.equal(d.unattributedMs,0)});
test('telemetry callback exception cannot replace render result',()=>{const x=env();assert.equal(bhGLPhaseObserve(x.gl,()=>x.gl.drawElements(),x.now,()=>{throw Error('report')}),x.sentinel);assert.deepEqual(Object.getOwnPropertyDescriptors(x.gl),{})});
const {bhGLPhaseMode,bhGLPhaseDispatch}=require('./gl-phase-observer.cjs');
test('only exact loopback single flag permitted',()=>{
 const l=(search,hostname='127.0.0.1',protocol='http:')=>({search,hostname,protocol});
 assert.equal(bhGLPhaseMode(l('?bhGlPhaseObserver=0')),'control');
 assert.equal(bhGLPhaseMode(l('?bhGlPhaseObserver=1')),'probe');
 for(const q of ['','?bhGlPhaseObserver=2','?bhGlPhaseObserver=1&bhGlPhaseObserver=0','?bhGlPhaseObserver=1&bhGlPhaseObserver=1'])assert.equal(bhGLPhaseMode(l(q)),null);
 assert.equal(bhGLPhaseMode(l('?bhGlPhaseObserver=1','example.org')),null);assert.equal(bhGLPhaseMode(l('?bhGlPhaseObserver=1','127.0.0.1','https:')),null)
});
test('ordinary renderer not observed or context read',()=>{const marker={};let runs=0;assert.equal(bhGLPhaseDispatch({render(){runs++;return marker},getContext(){throw Error('context not needed')}},{},{},{protocol:'https:',hostname:'public.test',search:'?bhGlPhaseObserver=1'},()=>{throw Error('timer not needed')},()=>{throw Error('mark not needed')}),marker);assert.equal(runs,1)});
test('control and probe use same original render and identical camera/renderer snapshots',()=>{
 const x=env(),a={toArray:()=>[1,2,3]},cam={position:a,quaternion:a,projectionMatrix:a,matrixWorld:a,matrixWorldInverse:a};let runs=0,contextReads=0;
 const r={info:{programs:[{cacheKey:'exact-b'},{cacheKey:'exact-a'}],render:{calls:2},memory:{textures:7}},domElement:{width:1440,height:839},getContext(){contextReads++;return x.gl},render(s,c){assert.equal(this,r);assert.equal(c,cam);runs++;return x.gl.drawElements(s)}};
 const out=[],loc=search=>({protocol:'http:',hostname:'127.0.0.1',search});
 bhGLPhaseDispatch(r,{},cam,loc('?bhGlPhaseObserver=0'),x.now,v=>out.push(v));bhGLPhaseDispatch(r,{},cam,loc('?bhGlPhaseObserver=1'),x.now,v=>out.push(v));
 assert.equal(runs,2);assert.equal(contextReads,1);assert.deepEqual(out[0].before,out[1].before);assert.deepEqual(out[0].after,out[1].after);assert.equal(out[0].observed,null);assert.equal(out[1].observed.totals.draw.calls,1)
});
