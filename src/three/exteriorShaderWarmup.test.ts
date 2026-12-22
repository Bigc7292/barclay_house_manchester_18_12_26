import assert from 'node:assert/strict';
import test from 'node:test';
import { recordExteriorDraw, shouldPrewarmExteriorShaders } from './exteriorShaderWarmup';

test('shader warmup is only a per-tab hint established after a complete draw',()=>{
  const values=new Map<string,string>();
  const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);},clear:()=>values.clear(),key:(i:number)=>Array.from(values.keys())[i]??null,get length(){return values.size;}} as Storage;
  assert.equal(shouldPrewarmExteriorShaders(storage),true);
  assert.equal(values.size,0,'starting/waiting on a shader does not record completion');
  recordExteriorDraw(storage);
  assert.equal(values.size,1);assert.equal(shouldPrewarmExteriorShaders(storage),false);
  const inaccessible={getItem(){throw Error('denied');},setItem(){throw Error('denied');}} as unknown as Storage;
  assert.doesNotThrow(()=>recordExteriorDraw(inaccessible));assert.equal(shouldPrewarmExteriorShaders(inaccessible),false);
});
