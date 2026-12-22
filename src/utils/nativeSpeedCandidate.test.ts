import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeSpeedAssetForSearch,nativeProjectAsset,packedNativeProjectAsset} from './nativeReplacement';
import {createNativeScheduleTrace,nativeTraceEnabled} from './nativeScheduleTrace';
test('candidate native route never accepts arbitrary file path; any rollback flag fails to exact original',()=>{
 for(const q of ['', '?space=map3d','?nativeScheduleTrace=1','?nativeCombinedTrial=1','?nativeCarvingTrial=ab'])assert.deepEqual(nativeSpeedAssetForSearch(q),{path:packedNativeProjectAsset,bytes:17917996});
 for(const q of ['?nativeSpeedOriginal=1','?nativeSpeedOriginal=0','?nativeSpeedOriginal=1&nativeSpeedOriginal=1','?nativeSpeedOriginal=..%2Fsecret'])assert.deepEqual(nativeSpeedAssetForSearch(q),{path:nativeProjectAsset,bytes:20245304});
});
test('trace is opt-in, local and bounded',()=>{
 assert.equal(nativeTraceEnabled('?nativeScheduleTrace=1'),true);
 assert.equal(nativeTraceEnabled('?nativeScheduleTrace=1&nativeScheduleTrace=1'),false);
 const marks:string[]=[];createNativeScheduleTrace(false,n=>marks.push(n)).mark('probe');assert.equal(marks.length,0);
 const trace=createNativeScheduleTrace(true,n=>marks.push(n));for(let n=0;n<170;n++)trace.mark('probe');assert.equal(marks.length,160);
});
