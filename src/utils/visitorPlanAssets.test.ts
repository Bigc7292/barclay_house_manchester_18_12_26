import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {omitTechnicalPlanOutput,PRIVATE_TECHNICAL_PLAN_PATHS} from '../../scripts/visitor-plan-assets.mjs';

test('private technical and superseded visitor plan output exclusion preserves all source bytes',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'bh-plan-test-'));
  const paths=[...PRIVATE_TECHNICAL_PLAN_PATHS,'assets/aistudio/unrelated.png','muse-presentation-plans/fixture.png'];
  // Independent generated fixture copies only. Keep all temporary source/output
  // bytes as evidence; no repository directories are touched.
  for(const dir of ['public','dist'])for(const rel of paths){
    const file=path.join(root,dir,rel);
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,rel);
  }
  assert.deepEqual(omitTechnicalPlanOutput(root,'public','dist'),PRIVATE_TECHNICAL_PLAN_PATHS);
  for(const rel of paths)assert.equal(fs.readFileSync(path.join(root,'public',rel),'utf8'),rel);
  for(const rel of PRIVATE_TECHNICAL_PLAN_PATHS)assert.equal(fs.existsSync(path.join(root,'dist',rel)),false);
  assert.equal(fs.readFileSync(path.join(root,'dist','assets/aistudio/unrelated.png'),'utf8'),'assets/aistudio/unrelated.png');
  assert.equal(fs.existsSync(path.join(root,'dist','muse-presentation-plans')),false);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','public'),/Unsafe/);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','public/dist'),/Unsafe/);
  assert.throws(()=>omitTechnicalPlanOutput(root,'public','.'),/Unsafe/);
});
