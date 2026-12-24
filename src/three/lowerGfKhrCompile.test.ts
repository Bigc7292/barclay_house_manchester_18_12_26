import test from 'node:test';
import assert from 'node:assert/strict';
import {lowerGfKhrCompileRequested,measureCompileDispatch} from './lowerGfKhrCompile';
test('strict real KHR capability and explicit one flag only',()=>{
 const device={supported:true,isSoftwareGl:false,isMobile:false,overview:true};
 assert(lowerGfKhrCompileRequested('?lgfKhrCompile=1',device));
 for(const q of ['', '?lgfKhrCompile=0','?lgfKhrCompile=1&lgfKhrCompile=1'])assert(!lowerGfKhrCompileRequested(q,device));
 for(const d of [{supported:false},{isSoftwareGl:true},{isMobile:true},{overview:false}])assert(!lowerGfKhrCompileRequested('?lgfKhrCompile=1',{...device,...d}));
});
test('measure separately synchronous dispatch and async poll',async()=>{
 let time=10,resolve!:(n:number)=>void;
 const trace:unknown[][]=[];
 const pending=measureCompileDispatch(()=>{time=165;return new Promise<number>(r=>resolve=r)},(...args)=>trace.push(args),()=>time);
 assert.deepEqual(trace,[['lgf-khr-dispatch',10,165]]);
 time=240;resolve(3);assert.equal(await pending,3);
 assert.deepEqual(trace,[['lgf-khr-dispatch',10,165],['lgf-khr-poll',165,240]]);
});
