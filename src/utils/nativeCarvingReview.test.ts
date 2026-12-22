import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeProjectAsset,nativeProjectAssetForSearch,assertNativeAsset} from './nativeReplacement';
const spec={
 a:['A-alias','a8d72bfbcf65f1a3e6426479f4d6362b729b8a970b75474c2b723c7ae1e9b202'],
 b:['B-no-normal','328308a2785d8e0b4ca983c6b416f5842c31e9802e6c46e076030f352e6e0272'],
 ab:['AB-alias-no-normal','e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372'],
 c:['C-untextured','6f890551b71577f72637569beb133795290b47d15fc6754ec396f46794cdf07d']
} as const;
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function load(path:string){
 const b=fs.readFileSync('public'+path);assertNativeAsset(Uint8Array.from(b).buffer);
 const end=20+b.readUInt32LE(12);
 return {b,doc:JSON.parse(b.subarray(20,end).toString()),bin:b.subarray(end+8)};
}
test('native opt-in review selects only four fixed paths; all other query states retain exact default',()=>{
 assert.equal(nativeProjectAsset,'/hybrid/project-side-rear-geometry-v4.glb');
 for(const q of ['', '?space=map3d&tod=noon','?nativeCarvingReview=','?nativeCarvingReview=AB','?nativeCarvingReview=ab&nativeCarvingReview=ab','?nativeCarvingReview=a&nativeCarvingReview=c','?nativeCarvingReview=../../x','?nativeCarvingReview=https%3A%2F%2Fexample.com','?nativeCarvingReview=__proto__','?nativeCarvingReview=constructor','?nativeCarvingReview=%00ab','?nativeCarvingReview=%20ab'])assert.equal(nativeProjectAssetForSearch(q),nativeProjectAsset,q);
 for(const [flag,[mode]] of Object.entries(spec)){
  const url=new URL('https://example.test/?space=map3d&model=project&nativeCarvingReview='+flag);
  assert.equal(nativeProjectAssetForSearch(url.search),'/hybrid/native-carving-review/v4-'+mode+'.glb');
  // Shares begin from current location; ordinary route/preset updates retain valid explicit flag.
  url.searchParams.set('tod','night');url.searchParams.set('preset','street');
  assert.equal(nativeProjectAssetForSearch(url.search),'/hybrid/native-carving-review/v4-'+mode+'.glb');
  url.searchParams.delete('nativeCarvingReview');assert.equal(nativeProjectAssetForSearch(url.search),nativeProjectAsset);
 }
});
test('all opt-in variants are byte-locked and target only material17, exact default geometry preserved',()=>{
 const base=load(nativeProjectAsset);
 assert.equal(sha(base.b),'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80');
 for(const [file,hash] of [
 ['stage/plain.glb','bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4'],['stage/plain.ao.bin','ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde'],['stage/plain.ao.json','a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415'],['hybrid/side-rear-geometry-overlay.glb','e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806']
 ])assert.equal(sha(fs.readFileSync('public/'+file)),hash);
 const targets=base.doc.nodes.filter((n:{mesh?:number})=>n.mesh!==undefined&&base.doc.meshes[n.mesh].primitives.some((p:{material:number})=>p.material===17));
 assert.deepEqual(targets.map((n:{name:string})=>n.name).sort(),['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right'].sort());
 const tri=targets.flatMap((n:{mesh:number})=>base.doc.meshes[n.mesh].primitives.filter((p:{material:number})=>p.material===17).map((p:{indices:number})=>base.doc.accessors[p.indices].count/3));
 assert.equal(tri.length,4);assert.equal(tri.reduce((a:number,b:number)=>a+b,0),24896);
 for(const [flag,[,hash]] of Object.entries(spec)){
  const v=load(nativeProjectAssetForSearch('?nativeCarvingReview='+flag));assert.equal(sha(v.b),hash);
  assert(v.bin.equals(base.bin));
  assert.notDeepEqual(v.doc.materials[17],base.doc.materials[17]);
  v.doc.materials[17]=base.doc.materials[17];
  assert.deepEqual(v.doc,base.doc);
 }
});
