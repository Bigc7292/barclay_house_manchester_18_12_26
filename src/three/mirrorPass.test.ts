import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D } from 'three';
import { limitMirrorPasses } from './mirrorPass';

test('a mirror cannot start more reflections, even when another mirror faces it', () => {
  const a = new Object3D(), b = new Object3D();
  const args = [{}] as unknown as Parameters<Object3D['onBeforeRender']>;
  let count = 0;
  a.onBeforeRender = () => { b.onBeforeRender(...args); throw Error('interrupted'); };
  b.onBeforeRender = () => { count++; };
  limitMirrorPasses(a);
  limitMirrorPasses(b);
  assert.throws(() => a.onBeforeRender(...args), /interrupted/);
  assert.equal(count, 0);
  b.onBeforeRender(...args);
  assert.equal(count, 1);
});
import {withDeferredMirrorRefresh} from './mirrorPass';
test('overview motion reuses a previously drawn mirror but first and stationary draws refresh',()=>{
 const mirror=new Object3D();let draws=0;mirror.onBeforeRender=()=>{draws++};limitMirrorPasses(mirror);
 const args=[{}] as unknown as Parameters<Object3D['onBeforeRender']>;
 const renderer=args[0];
 withDeferredMirrorRefresh(renderer,true,()=>mirror.onBeforeRender(...args));assert.equal(draws,1);
 assert.throws(()=>withDeferredMirrorRefresh(renderer,true,()=>{mirror.onBeforeRender(...args);assert.equal(draws,1);throw Error('test')}));
 mirror.onBeforeRender(...args);assert.equal(draws,2);
});
