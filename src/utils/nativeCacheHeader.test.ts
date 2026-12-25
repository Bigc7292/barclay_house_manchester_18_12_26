import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {sideRearNativeAsset,sideRearNativeIntegrity,canonicalNativeAssetForSearch} from './nativeReplacement';

test('one exact hash-versioned native asset cache policy; no HTML/API/other model routing or cache change',()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'));
 assert.deepEqual(config.git,{deploymentEnabled:{'review/**':false}});
 assert.deepEqual(config.headers,[{source:sideRearNativeAsset.path,headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]}]);
 const model=readFileSync('public'+sideRearNativeAsset.path),digest=createHash('sha256').update(model).digest('hex');
 assert.equal(model.length,sideRearNativeAsset.bytes);assert.equal(digest,sideRearNativeIntegrity.sha256);assert.ok(sideRearNativeAsset.path.endsWith(`-${digest.slice(0,12)}.glb`));
 assert.deepEqual(canonicalNativeAssetForSearch(''),sideRearNativeAsset);
 for(const q of ['?nativeCombinedReview=0','?nativeCombinedReview=1','?nativeCombinedReview=2','?canonicalOriginal'])assert.notEqual(canonicalNativeAssetForSearch(q).path,sideRearNativeAsset.path);
});
