import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {omitTechnicalPlanOutput,PRIVATE_TECHNICAL_PLAN_PATHS} from '../../scripts/visitor-plan-assets.mjs';

test('technical plan output exclusion preserves all source bytes and visitor marketing plan',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'bh-plan-test-'));
  const paths=[...PRIVATE_TECHNICAL_PLAN_PATHS,'apt02_fp.png','assets/aistudio/unrelated.png'];
  // Independent generated fixture copies only. Keep all temporary source/output
  // bytes as evidence; no repository directories are touched.
  for(const dir of ['public','dist'])for(const rel of paths){
    const file=path.join(root,dir,rel);
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,rel);
  }
  assert.deepEqual(omitTechnicalPlanOutput(root,'public','dist'),PRIVATE_TECHNICAL_PLAN_PATHS);
  for(const rel of paths)assert.equal(fs.readFileSync(path.join(root,'public',rel),'utf8'),rel);
  for(const rel of PRIVATE_TECHNICAL_PLAN_PATHS)assert.equal(fs.existsSync(path.join(root,'dist',rel)),false);
  for(const rel of paths.slice(-2))assert.equal(fs.readFileSync(path.join(root,'dist',rel),'utf8'),rel);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','public'),/Unsafe/);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','public/dist'),/Unsafe/);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','.'),/Unsafe/);
});
