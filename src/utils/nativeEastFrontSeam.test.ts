import test from 'node:test';
import assert from 'node:assert/strict';
import {attachReplacement,eastFrontSeamPath,eastFrontSeamRequested,canonicalNativeAssetForSearch,sideRearNativeAsset,footprint,anchor,mapModelOrientation} from './nativeReplacement';
import {BARCLAY_FOOTPRINT_XZ,BARCLAY_ORIGIN} from '../data/barclayGeo';

const base='?space=map3d&model=project',flag='&eastFrontSeamReview=1';
const asXZ=({lat,lng}:typeof footprint[number])=>[(lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180),(BARCLAY_ORIGIN.lat-lat)*111290];

test('east-front seam defaults for exact approved Maps project only, with rollback and conflict guards',()=>{
 assert.equal(eastFrontSeamRequested(base+flag),true);
 assert.equal(eastFrontSeamRequested(base),true);
 assert.equal(eastFrontSeamRequested('?space=map3d'),true);
 assert.equal(eastFrontSeamRequested(base+'&nativeCombinedReview=3'+flag),true);
 for(const q of ['?space=map3d&model=google','?space=map3d&model=project&model=google','?space=map3d&model=unknown','?space=building&model=project','',base+'&eastFrontSeamReview=0',base+'&eastFrontSeamReview=%31',base+'&%65astFrontSeamReview=1',base+flag+flag,base+flag+'&eastFrontSeamReview=0',base+flag+'&space=map3d',base+flag+'&nativeCombinedReview=0',base+flag+'&nativeCombinedReview=2',base+flag+'&nativeCombinedReview=3&nativeCombinedReview=3',base+flag+'&nativeWestReview=1','?space=building'+flag,'?'+flag.slice(1),base+flag+'&canonicalOriginal=1'])assert.equal(eastFrontSeamRequested(q),false,q);
 assert.deepEqual(canonicalNativeAssetForSearch(base+flag),canonicalNativeAssetForSearch(base));
 assert.deepEqual(canonicalNativeAssetForSearch(base+flag),sideRearNativeAsset);
});

test('one convex display strip covers only terminal east return without extending north or streetward',()=>{
 const path=eastFrontSeamPath().map(asXZ);
 const expected=[[12.45,9.05],[14.26,9.05],[14.26,12.94],[12.45,12.94]];
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(path[i][j]-expected[i][j])<1e-7);
 for(const [x,z] of BARCLAY_FOOTPRINT_XZ.slice(1,6)){
  assert.ok(x>=12.45&&x<=14.26&&z>=9.05&&z<=12.94);
 }
 const priorEdgeEast=8.62+8.15*(13.01-8.62)/(9.8-1.31)+2.15;
 assert.ok(14.26<priorEdgeEast);
 assert.ok(Math.abs(9.05-9.46)<=.42);
 const area=path.reduce((a,p,i)=>{const q=path[(i+1)%path.length];return a+p[0]*q[1]-p[1]*q[0]},0)/2;
 assert.ok(area>7&&area<7.05);
});

class Fake extends EventTarget{removed=false;constructor(readonly options:unknown){super()}remove(){this.removed=true}}
function run(enabled:boolean,east=true,trial:string|null='clean'){
 const children:Fake[]=[];let failures=0;
 const lib={FlattenerElement:Fake,Model3DElement:Fake,Polygon3DElement:Fake} as unknown as google.maps.Maps3DLibrary;
 const map={append:(...el:Fake[])=>children.push(...el)} as unknown as HTMLElement;
 const detach=attachReplacement(map,lib,sideRearNativeAsset.path,()=>failures++,trial,'full',east,true,false,enabled);
 return {children,detach,failures:()=>failures};
}
test('new mask adds exactly one flattener, all model, footprint, existing polygons and flattener options untouched',()=>{
 const a=run(false),b=run(true),opt={path:eastFrontSeamPath()};
 const added=b.children.filter(e=>JSON.stringify(e.options)===JSON.stringify(opt));
 assert.equal(added.length,1);
 assert.equal(b.children.length,a.children.length+1);
 assert.deepEqual(b.children.filter(e=>e!==added[0]).map(e=>e.options),a.children.map(e=>e.options));
 assert.deepEqual(b.children[0].options,{src:sideRearNativeAsset.path,position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:mapModelOrientation,scale:1});
 assert.deepEqual(b.children[1].options,{path:footprint});
 for(const [east,trial] of [[false,'clean'],[true,null],[true,'corner']] as const){
  const x=run(true,east,trial),y=run(false,east,trial);
  assert.deepEqual(x.children.map(e=>e.options),y.children.map(e=>e.options));x.detach();y.detach();
 }
 added[0].dispatchEvent(new Event('gmp-error'));assert.equal(b.failures(),1);assert.ok(b.children.every(e=>e.removed));
 b.detach();a.detach();assert.ok(a.children.every(e=>e.removed));assert.equal(b.failures(),1);
});
