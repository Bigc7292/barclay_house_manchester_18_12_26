import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nativeProjectAsset,nativeProjectAssetForSearch} from './nativeReplacement';
import {nativeTraceEnabled,createNativeScheduleTrace} from './nativeScheduleTrace';
const combined='/hybrid/native-combined-review/east-ab-lossless.glb';
test('native combined exact single flag only; no other assets routable',()=>{
 assert.equal(nativeProjectAsset,'/hybrid/project-side-rear-geometry-v4.glb');
 for(const s of ['', '?space=map3d','?nativeCombinedTrial=0','?nativeCombinedTrial=01','?nativeCombinedTrial=AB','?nativeCombinedTrial=','?nativeCombinedTrial=1&nativeCombinedTrial=1','?nativeCombinedTrial=1&nativeCombinedTrial=0','?nativeCarvingTrial=ab','?nativeScheduleTrace=1','?nativeCombinedTrial=..%2Fsecret.glb'])assert.equal(nativeProjectAssetForSearch(s),nativeProjectAsset,s);
 for(const s of ['?nativeCombinedTrial=1','?space=map3d&nativeCombinedTrial=1&nativeScheduleTrace=1']) assert.equal(nativeProjectAssetForSearch(s),combined,s);
});
test('native trace exact single flag; disabled trace emits nothing',()=>{
 assert.equal(nativeTraceEnabled('?nativeScheduleTrace=1'),true);
 for(const s of ['', '?nativeScheduleTrace=0','?nativeScheduleTrace=1&nativeScheduleTrace=1'])assert.equal(nativeTraceEnabled(s),false);
 const marks:string[]=[];
 createNativeScheduleTrace(false,n=>marks.push(n)).mark('probe');
 assert.equal(marks.length,0);
 createNativeScheduleTrace(true,n=>marks.push(n)).mark('probe');
 assert.match(marks[0],/^bh-native-schedule:\d+:probe$/);
});

