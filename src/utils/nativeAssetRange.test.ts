import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { nativeProjectAsset, preflightNativeAsset } from './nativeReplacement';

const source = readFileSync('public' + nativeProjectAsset);
const rangeBytes = 131072;
const url = 'https://example.test/stage/plain.glb';
const signal = new AbortController().signal;
function partial(bytes:Buffer, contentRange = 'bytes 0-131071/'+bytes.length){
  return new Response(Uint8Array.from(bytes.subarray(0,rangeBytes)),{
    status:206,headers:{'Content-Range':contentRange}
  });
}
function plain(bytes:Buffer){
  return new Response(Uint8Array.from(bytes),{status:200});
}

test('Maps validates one bounded 206 and leaves full transfer to the native renderer', async t=>{
  const response=partial(source);
  const call=t.mock.method(globalThis,'fetch',async (_url:unknown,_options:unknown)=>response);
  assert.equal(await preflightNativeAsset(url,signal),source.length);
  assert.equal(call.mock.callCount(),1);
  assert.deepEqual(call.mock.calls[0].arguments,[url,{signal,headers:{Range:'bytes=0-131071'}}]);
  assert.equal(response.bodyUsed,true);
});

test('range-ignorant server full response is checked without another fetch', async t=>{
  const call=t.mock.method(globalThis,'fetch',async()=>plain(source));
  assert.equal(await preflightNativeAsset(url,signal),source.length);
  assert.equal(call.mock.callCount(),1);
});

test('206 with oversized JSON, inconsistent metadata or invalid core falls back to strict full validation',async t=>{
  const jsonEnd=20+source.readUInt32LE(12);
  const padding=Buffer.alloc(rangeBytes,0x20);
  const large=Buffer.concat([source.subarray(0,jsonEnd),padding,source.subarray(jsonEnd)]);
  large.writeUInt32LE(large.length,8);
  large.writeUInt32LE(source.readUInt32LE(12)+padding.length,12);

  for(const partialResponse of [partial(large),partial(source,'bytes 0-12/'+source.length),new Response(null,{status:416})]){
    const bytes=partialResponse.headers.get('Content-Range')?.endsWith('/'+large.length)?large:source;
    const call=t.mock.method(globalThis,'fetch',async (_url:unknown, options?:RequestInit)=>
      options?.headers?partialResponse:plain(bytes));
    assert.equal(await preflightNativeAsset(url,signal),bytes.length);
    assert.equal(call.mock.callCount(),2);
    assert.deepEqual(call.mock.calls[1].arguments,[url,{signal,cache:'reload'}]);
    call.mock.restore();
  }

  const bad=Buffer.from(source);
  bad.writeUInt32LE(0,0);
  const call=t.mock.method(globalThis,'fetch',async (_url:unknown, options?:RequestInit)=>
    options?.headers?partial(bad):plain(bad));
  await assert.rejects(preflightNativeAsset(url,signal),/Invalid GLB/);
  assert.equal(call.mock.callCount(),2);
});

test('canonical native validates one 192 KiB range without eager full fetch',async t=>{
 const packed=readFileSync('public/hybrid/canonical-review/native-scene-packed.glb');
 const response=new Response(Uint8Array.from(packed.subarray(0,196608)),{status:206,headers:{'Content-Range':'bytes 0-196607/'+packed.length}});
 const call=t.mock.method(globalThis,'fetch',async()=>response);
 assert.equal(await preflightNativeAsset('https://example.test/hybrid/canonical-review/native-scene-packed.glb',signal,196608),22072228);
 assert.equal(call.mock.callCount(),1);
 assert.deepEqual(call.mock.calls[0].arguments[1],{signal,headers:{Range:'bytes=0-196607'}});
});
test('geometry v2 native validates one 192 KiB range without eager full fetch',async t=>{
 const packed=readFileSync('public/hybrid/canonical-review/native-scene-v2-packed.glb');
 const response=new Response(Uint8Array.from(packed.subarray(0,196608)),{status:206,headers:{'Content-Range':'bytes 0-196607/'+packed.length}});
 const call=t.mock.method(globalThis,'fetch',async()=>response);
 assert.equal(await preflightNativeAsset('https://example.test/hybrid/canonical-review/native-scene-v2-packed.glb',signal,196608),22419144);
 assert.equal(call.mock.callCount(),1);
 assert.deepEqual(call.mock.calls[0].arguments[1],{signal,headers:{Range:'bytes=0-196607'}});
});
