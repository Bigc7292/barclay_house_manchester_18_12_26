import test from 'node:test';
import assert from 'node:assert/strict';
import {requirePreviewBuild} from './build-lgf-output-review.mjs';
test('local or Vercel preview review only; production and unknown targets rejected',()=>{
 assert.doesNotThrow(()=>requirePreviewBuild({}));assert.doesNotThrow(()=>requirePreviewBuild({VERCEL_ENV:'preview'}));
 assert.throws(()=>requirePreviewBuild({VERCEL_ENV:'production'}),/must not/);
 assert.throws(()=>requirePreviewBuild({VERCEL_ENV:'preview',VERCEL_TARGET_ENV:'production'}),/must not/);
 assert.throws(()=>requirePreviewBuild({VERCEL_ENV:'unexpected'}),/Unrecognized/);
});
