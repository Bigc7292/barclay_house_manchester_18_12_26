import assert from 'node:assert/strict';
import test from 'node:test';
import { projectSceneReady } from './nativeStartup';

const url='https://example.com/project.glb';
const asset={name:url,initiatorType:'xmlhttprequest',responseStatus:200,decodedBodySize:17881812,responseEnd:19000};
test('waits for a full native transfer and a subsequent steady map',()=>{
  assert.equal(projectSceneReady(asset,url,1500,24500),true);
  assert.equal(projectSceneReady(asset,url,1500,18000),false);
  assert.equal(projectSceneReady(asset,url,20000,24500),false);
  assert.equal(projectSceneReady({...asset,responseStatus:206,decodedBodySize:131072},url,1500,24500),false);
  assert.equal(projectSceneReady({...asset,initiatorType:'fetch'},url,1500,24500),false);
  assert.equal(projectSceneReady({...asset,name:'https://example.com/other.glb'},url,1500,24500),false);
});
