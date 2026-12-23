import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {CANONICAL,DEPLOY,SOURCE,ORDER,SHA,POLICY,BYTES,PREFIX,argsStrict,assertShell,assertAsset,validateArm,pairSummary} from './matched-metrics.mjs';

const args=argsStrict(process.argv.slice(2),['approved','baseline','deployment','source','dist','baseline-asset','candidate-asset','out']);
assert(args.approved==='yes'&&args.baseline===CANONICAL&&args.deployment===DEPLOY&&args.source===SOURCE,'EXACT_APPROVAL_AND_PRODUCTION_IDENTIFIERS_REQUIRED');
for(const k of ['dist','baseline-asset','candidate-asset','out'])assert(path.isAbsolute(args[k]??''),'ABSOLUTE_LOCAL_PATH_REQUIRED '+k);
const dist=fs.realpathSync(args.dist),out=path.resolve(args.out);
assert(!fs.existsSync(out),'OUTPUT_ALREADY_EXISTS');
const assets={baseline:fs.realpathSync(args['baseline-asset']),candidate:fs.realpathSync(args['candidate-asset'])};
assert.notEqual(assets.baseline,assets.candidate,'ASSET_PATHS_MUST_BE_DISTINCT');
// Validate both arms completely before starting the first Chrome process or external request.
assertShell(dist);
const prefixSha={};for(const variant of ORDER)prefixSha[variant]=assertAsset(variant,fs.readFileSync(assets[variant]));
const pairId=randomUUID();
fs.mkdirSync(out,{recursive:false});
const plan={pairId,order:ORDER,policy:POLICY,source:SOURCE,canonical:CANONICAL,deployment:DEPLOY,mode:'desktop',viewport:[1360,850],assetBytes:BYTES,prefixBytes:PREFIX,sha256:SHA,prefixSha,createdAt:new Date().toISOString(),maxArms:2,attemptsPerArm:1,primary:'full responseEnd to latest genuine true steady: clipped top-document longtask and RAF overlaps',release:'HOLD always; one ordered local diagnostic, no causal or hosted speed claim'};
fs.writeFileSync(path.join(out,'predeclared-plan.json'),JSON.stringify(plan,null,2),{flag:'wx'});
const armScript=fileURLToPath(new URL('./descriptor-native-matched-arm.mjs',import.meta.url));
const reports=[],result={pairId,order:ORDER,status:'HOLD',arms:[],reason:null};
try{
 for(const [orderIndex,variant] of ORDER.entries()){
  assert.equal(reports.length,orderIndex);
  const armOut=path.join(out,variant);assert(!fs.existsSync(armOut));
  const started=new Date().toISOString();
  const child=spawnSync(process.execPath,[armScript,'--approved=yes','--baseline='+CANONICAL,'--deployment='+DEPLOY,'--source='+SOURCE,
   '--variant='+variant,'--mode=desktop','--pair-id='+pairId,'--order-index='+orderIndex,'--dist='+dist,'--asset='+assets[variant],'--out='+armOut],
   {stdio:'inherit',timeout:125000,windowsHide:true});
  const row={variant,orderIndex,started,finished:new Date().toISOString(),exit:child.status,signal:child.signal??null};
  result.arms.push(row);
  const reportPath=path.join(armOut,'sanitized.json');
  assert(!child.error&&child.status===0&&fs.existsSync(reportPath),'ARM_FAILED_OR_DEADLINE_STOP: '+variant);
  const report=JSON.parse(fs.readFileSync(reportPath,'utf8'));
  assert.equal(report.status,'ARM_PASS','ARM_NOT_PASSED');
  assert(report.teardown?.contextClosed===true&&report.teardown?.browserClosed===true,'BROWSER_TEARDOWN_NOT_PROVEN');
  const independentlyRecomputed=validateArm(report,{variant,pairId,orderIndex,prefixSha:prefixSha[variant]});
  assert.deepEqual(independentlyRecomputed,report.metrics,'ARM_METRIC_MISMATCH');
  reports.push(report);row.gate='PASS';row.metrics=independentlyRecomputed;
 }
 Object.assign(result,pairSummary(reports[0],reports[1]));
}catch(e){
 result.reason=String(e?.message??e).split('\n')[0].slice(0,240);
 result.status='HOLD';
 // No rescue run: a failed baseline ends the pair without using a second Maps session.
 process.exitCode=1;
}finally{
 fs.writeFileSync(path.join(out,'pair-result.json'),JSON.stringify(result,null,2),{flag:'wx'});
 console.log(JSON.stringify({status:result.status,arms:result.arms.map(({variant,gate,exit})=>({variant,gate,exit})),reason:result.reason,comparison:result.compare??null},null,2))
}
