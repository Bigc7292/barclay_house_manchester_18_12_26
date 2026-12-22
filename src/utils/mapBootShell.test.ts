import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const bootstrap=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const initial = new URL(location.href)'))?.[1];
assert.ok(bootstrap,'pre-React boot script missing');
function simulate(query:string){
  const nodes:Record<string,{hidden?:boolean;src?:string;href?:string}>={'map-boot':{hidden:true},'map-boot-poster':{},'map-boot-building':{},'map-boot-original':{}};
  vm.runInNewContext(bootstrap!,{URL,location:{href:`https://example.test/${query}`},document:{getElementById:(id:string)=>nodes[id]}});
  return nodes;
}
test('pre-React poster only starts for custom Maps and keeps URL context in escape links',()=>{
  for(const q of ['','?space=map3d&model=project&camera=encoded&tod=night&destination=test']){
    const n=simulate(q);assert.equal(n['map-boot'].hidden,false);assert.equal(n['map-boot-poster'].src,'/startup/barclay-canonical-front.webp');
    const building=new URL(n['map-boot-building'].href!),original=new URL(n['map-boot-original'].href!);
    assert.equal(building.searchParams.get('space'),'building');assert.equal(original.searchParams.get('model'),'google');
    if(q){for(const u of [building,original]){assert.equal(u.searchParams.get('tod'),'night');assert.equal(u.searchParams.get('camera'),'encoded');assert.equal(u.searchParams.get('destination'),'test');}}
  }
  assert.equal(simulate('?canonicalOriginal=1')['map-boot-poster'].src,'/startup/barclay-v4-front.webp');
  for(const q of ['?space=building','?space=lowergf&unit=g13','?space=interior','?space=map3d&model=google','?space=map3d&preset=entrance','?space=map3d&preset=canal','?space=map3d&preset=facade']){
    const n=simulate(q);assert.equal(n['map-boot'].hidden,true,q);assert.equal(n['map-boot-poster'].src,undefined,q);
  }
});
