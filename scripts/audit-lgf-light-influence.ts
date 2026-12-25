import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3, Matrix4, Euler} from 'three';
import {LOWER_GF_ROOMS,LOWER_GF_FURNITURE,northFacadeZ} from '../src/data/lowerGfPlan';
import {LOWER_GF_CORE_REPLACEMENTS,LOWER_GF_EXTRA_PLACEMENTS,MASTER_ASSET_CATALOG} from '../src/data/furnishingManifest';
import {makeG12WallSconce} from '../src/three/g12WallSconce';
type P=readonly [number,number];
type Light={id:string,kind:'cluster'|'exterior'|'tv'|'accent'|'pendant',owner:string|null,x:number,z:number,range:number};
const sceneText=readFileSync('src/three/buildLowerGfScene.ts','utf8');
const propText=readFileSync('src/three/interactivePropsThree.ts','utf8');
assert.match(sceneText,/\[-6\.2, 2\.22, -0\.1\],[\s\S]*\[1\.8, 2\.22, 0\.1\],[\s\S]*\[7\.5, 2\.22, -0\.6\]/);
assert.match(sceneText,/new THREE\.PointLight\(0xffb060, 6\.5, 11\.5, 1\.35\)/);
assert.match(sceneText,/new THREE\.PointLight\(0xffcc88, 0, 3\.2, 2\)/);
assert.match(sceneText,/bounceLight\.position\.set\(0, 0\.36, 0\.28\)/);
assert.match(sceneText,/new THREE\.PointLight\(0xffa648, 0\.0, 15\.5, 1\.4\)/);
assert.match(sceneText,/extLight\.position\.set\(0, 2\.98, 0\.48\)/);
assert.match(sceneText,/towpathGroup\.position\.set\(-1, -0\.82, northFacadeZ\(-1\) - 0\.95\)/);
assert.match(sceneText,/buildStreetLampPost\(0\.0, 0\.07, -0\.68, 0\.0, towpathGroup, true\)/);
assert.match(sceneText,/buildStreetLampPost\(14\.35, -0\.14, 3\.65, -Math\.PI \* 0\.68, root, true\)/);
assert.match(propText,/new THREE\.PointLight\(0xffbe76, initialOn \? \(opts\.lightIntensityOn \?\? 3\.8\) : 0, 4\.2, 2\)/);
const lights:Light[]=[];
for(const [owner,x,z] of [['g13',-6.2,-.1],['g12',1.8,.1],['g11',7.5,-.6]] as const)lights.push({id:'cluster_'+owner,kind:'cluster',owner,x,z,range:11.5});
lights.push({id:'ext_towpath_c',kind:'exterior',owner:null,x:-1,z:northFacadeZ(-1)-.95-.68+.48,range:15.5},
{id:'ext_east',kind:'exterior',owner:null,x:14.35+Math.sin(-Math.PI*.68)*.48,z:3.65+Math.cos(-Math.PI*.68)*.48,range:15.5});
const transform=(position:readonly number[],rot:number,scale:readonly number[]=[1,1,1])=>new Matrix4().makeRotationY(rot).scale(new Vector3(scale[0],scale[1],scale[2])).setPosition(new Vector3(position[0],position[1],position[2]));
for(const f of LOWER_GF_FURNITURE){
 const rule=LOWER_GF_CORE_REPLACEMENTS[f.kind];
 if(!rule||MASTER_ASSET_CATALOG[rule.assetKey].renderMode!=='model')continue;
 for(const [i,dp] of (rule.decorProps??[]).entries()){
  if(dp.assetKey!=='tv_display'&&dp.assetKey!=='bedside_lamp')continue;
  if(dp.assetKey==='bedside_lamp'&&MASTER_ASSET_CATALOG[dp.assetKey].renderMode!=='model')continue;
  // Only XZ is exact: fitted parent top changes local Y, and the actual local
  // bulb/bounce offsets have no additional X component.
  const p=new Vector3(0,0,dp.assetKey==='tv_display'?.28:0)
   .applyMatrix4(transform(dp.localOffset,dp.localRotY??0)).applyMatrix4(transform(f.position,f.rotY,f.scale));
  lights.push({id:f.id+'_prop_'+i,kind:dp.assetKey==='tv_display'?'tv':'accent',owner:f.id.slice(0,3),x:p.x,z:p.z,range:dp.assetKey==='tv_display'?3.2:4.2});
 }
}
for(const e of LOWER_GF_EXTRA_PLACEMENTS){
 if(e.id==='g12_floor_lamp'){
  const disposables:{dispose():void}[]=[];
  const {group,handle}=makeG12WallSconce(r=>{disposables.push(r);return r;});
  group.updateMatrixWorld(true);const p=handle.light.getWorldPosition(new Vector3());
  lights.push({id:e.id,kind:'accent',owner:'g12',x:p.x,z:p.z,range:handle.light.distance});
  disposables.forEach(r=>r.dispose());continue;
 }
 if((e.assetKey==='floor_lamp'||e.assetKey==='dining_pendant')&&MASTER_ASSET_CATALOG[e.assetKey].renderMode==='model'){
  lights.push({id:e.id,kind:e.assetKey==='dining_pendant'?'pendant':'accent',owner:e.id.slice(0,3),x:e.position[0],z:e.position[2],range:4.2});
 }
}
assert.equal(lights.length,20);
assert.equal(lights.filter(l=>l.kind==='pendant').length,3);
function closestXZ(p:P,poly:readonly P[]){
 let inside=false,min=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i];
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
  const t=len2===0?0:Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len2));
  min=Math.min(min,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz));
 }
 return inside?0:min;
}
const visible=lights.filter(l=>l.kind!=='pendant');
const intersections=LOWER_GF_ROOMS.map(r=>{
 const influence=visible.filter(l=>closestXZ([l.x,l.z],r.polygonXZ)<l.range);
 return {room:r.id,unit:r.unit,possible:influence.length,cluster:influence.filter(l=>l.kind==='cluster').length,foreign:influence.filter(l=>l.owner!==null&&l.owner!==r.unit).length,ids:influence.map(l=>l.id)};
});
const perLight=lights.map(l=>({id:l.id,kind:l.kind,owner:l.owner,x:+l.x.toFixed(4),z:+l.z.toFixed(4),range:l.range,possibleUnitFootprints:[...new Set(LOWER_GF_ROOMS.filter(r=>closestXZ([l.x,l.z],r.polygonXZ)<l.range).map(r=>r.unit))]}));
console.log(JSON.stringify({note:'Conservative exact XZ positions and room-polygon distance only. Y/geometry extent ignored. Possible footprint intersection is NOT proof of lit fragment or safe room-level culling.',lights:perLight,rooms:intersections},null,2));
