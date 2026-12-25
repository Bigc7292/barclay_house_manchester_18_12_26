import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildingEarlyReleaseRequested,startExteriorReleaseBytes} from './buildingEarlyRelease';
const desktop={width:1440,coarse:false,visible:true,saveData:false};
test('opt-in only: reject default, rollback, invalid duplicate and constrained devices',()=>{
 for(const q of ['', '?buildingEarlyRelease=0','?buildingEarlyRelease=1&buildingEarlyRelease=1','?buildingEarlyRelease=1&canonicalOriginal=1'])assert.equal(buildingEarlyReleaseRequested(q,desktop),false);
 assert.equal(buildingEarlyReleaseRequested('?buildingEarlyRelease=1',desktop),true);
 for(const override of [{width:390},{coarse:true},{visible:false},{saveData:true}])assert.equal(buildingEarlyReleaseRequested('?buildingEarlyRelease=1',{...desktop,...override}),false);
});
test('fan-out starts all exact requests immediately, preserves tuple order and does not repeat requests on await',async()=>{
 const starts:number[]=[];
 const a=new ArrayBuffer(1),b=new ArrayBuffer(2),c=new ArrayBuffer(3);
 const p=startExteriorReleaseBytes([()=>{starts.push(1);return Promise.resolve(a)},()=>{starts.push(2);return Promise.resolve(b)},()=>{starts.push(3);return Promise.resolve(c)}]);
 assert.deepEqual(starts,[1,2,3]);
 assert.deepEqual(await p,[a,b,c]);
 assert.deepEqual(await p,[a,b,c]);
 assert.deepEqual(starts,[1,2,3]);
});
test('synchronous or asynchronous failure still starts each request and fails closed',async()=>{
 let calls=0;
 const p=startExteriorReleaseBytes([()=>{throw Error('bad')},()=>{calls++;return Promise.resolve(new ArrayBuffer(1))},()=>{calls++;return Promise.reject(Error('other'))}]);
 assert.equal(calls,2);await assert.rejects(p,/bad/);
});
