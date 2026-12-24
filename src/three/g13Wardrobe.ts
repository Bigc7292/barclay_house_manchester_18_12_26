import * as THREE from 'three';
import {OBB} from 'three/examples/jsm/math/OBB.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {coffeeMetricUv,validCoffeeImage,type CoffeeMaps} from './g13CoffeeStyle';

export const WARDROBE_ENVELOPE=[.94172994,1.76024278,.58] as const;
export type WardrobeSide='left'|'right';
export interface WardrobeLeaf {
 side:WardrobeSide; pivot:THREE.Group; collider:THREE.Mesh; angle:number; target:number; wardrobeId?:string;
}
export interface WardrobePrototype {group:THREE.Group; body:THREE.Mesh; leaves:WardrobeLeaf[]; resources:{dispose():void}[]; apply:(maps:CoffeeMaps)=>boolean}
export function g13WardrobeRequested(search:string,preset:string) {
 const p=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&'),one=(k:string,v:string)=>p.getAll(k).length===1&&p.get(k)===v&&raw.includes(k+'='+v);
 return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&one('space','lowergf')&&one('unit','g13')&&one('g13WardrobeReview','1')&&search.replace(/^\?/,'').split('&').includes('g13WardrobeReview=1');
}
export const useG13Wardrobe=(id:string,on:boolean)=>on&&id==='g13_wardrobe1';
export const WARDROBE_MAX_OPEN=THREE.MathUtils.degToRad(65);
// The southern/right leaf is limited by the existing bedside stand.
export const wardrobeMaxOpen=(side:WardrobeSide)=>side==='right'?THREE.MathUtils.degToRad(50):WARDROBE_MAX_OPEN;
export function makeG13Wardrobe():WardrobePrototype {
 const [w,h,d]=WARDROBE_ENVELOPE, t=.023, foot=.05, doorT=.032, insideD=d-doorT-.004;
 const group=new THREE.Group();group.name='G13_InteractiveWardrobe_Provisional';
 const resources:{dispose():void}[]=[];const track=<T extends{dispose():void}>(o:T):T=>{resources.push(o);return o};
 const oak=track(new THREE.MeshStandardMaterial({color:0xd8b58e,roughness:.68}));
 const lining=track(new THREE.MeshStandardMaterial({color:0xb8a78f,roughness:.85}));
 const metal=track(new THREE.MeshStandardMaterial({color:0x282727,metalness:.6,roughness:.48}));
 const proxy=track(new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 const add=(parent:THREE.Group,name:string,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
  const m=new THREE.Mesh(track(geo),mat);m.name=name;m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 };
 const box=(parent:THREE.Group,name:string,w:number,h:number,d:number,mat:THREE.Material,x:number,y:number,z:number,vert=false)=>{
  const g=new RoundedBoxGeometry(w,h,d,1,Math.min(.003,w/4,h/4,d/4));
  if(mat===oak){coffeeMetricUv(g,w,h,d);if(vert){const uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i));uv.needsUpdate=true}}
  return add(parent,name,g,mat,x,y,z);
 };
 const back=-d/2+insideD/2;
 box(group,'Wardrobe_Back',w,h,t,lining,0,h/2,-d/2+t/2);
 for(const s of [-1,1])box(group,'Wardrobe_Side',t,h,insideD,oak,s*(w/2-t/2),h/2,back,true);
 box(group,'Wardrobe_Top',w,t,insideD,oak,0,h-t/2,back);
 box(group,'Wardrobe_Plinth',w,foot,insideD,oak,0,foot/2,back);
 box(group,'Wardrobe_CentralPartition',t,h-foot-2*t,insideD-t,lining,0,(h+foot-t)/2,back+t/2);
 for(const y of [.35,.69,1.03,1.37])box(group,'Wardrobe_Shelf',w/2-t*1.5,t,insideD-t,oak,w/4,y,back+t/2);
 box(group,'Wardrobe_HatShelf',w/2-t*1.5,t,insideD-t,oak,-w/4,1.48,back+t/2);
 const rail=add(group,'Wardrobe_HangingRail',new THREE.CylinderGeometry(.012,.012,w/2-t*2,12),metal,-w/4,1.36,back+.025);rail.rotation.z=Math.PI/2;
 const cloth=[0xc5c7c4,0x8794a2,0x777477].map(color=>track(new THREE.MeshStandardMaterial({color,roughness:.97})));
 for(let i=0;i<3;i++){
  const hangerZ=back-.13+i*.12;
  // A shoulder/sleeve silhouette, shallow fabric thickness and a hanger
  // are visible through the opening; not a generic solid block.
  const shirt=new THREE.Shape();
  const outline=[[-.041,.245],[-.095,.222],[-.141,.144],[-.111,.111],[-.086,.143],[-.086,-.245],[.086,-.245],[.086,.143],[.111,.111],[.141,.144],[.095,.222],[.041,.245],[.027,.216],[-.027,.216]];
  outline.forEach(([x,y],k)=>k?shirt.lineTo(x,y):shirt.moveTo(x,y));shirt.closePath();
  const shirtGeo=new THREE.ExtrudeGeometry(shirt,{depth:.025,bevelEnabled:true,bevelSize:.005,bevelThickness:.004,bevelSegments:1,steps:1});
  shirtGeo.translate(0,0,-.0125);
  add(group,'Wardrobe_HungGarment',shirtGeo,cloth[i],-w/4,1.04,hangerZ);
  for(const side of [-1,1]){
   const slope=add(group,'Wardrobe_HangerShoulder',new THREE.CylinderGeometry(.004,.004,.105,7),metal,-w/4+side*.047,1.289,hangerZ);
   slope.rotation.z=side*1.23;
  }
  const hook=add(group,'Wardrobe_HangerHook',new THREE.TorusGeometry(.023,.004,5,10,Math.PI*1.6),metal,-w/4,1.335,hangerZ);hook.rotation.y=Math.PI/2;
  for(let j=0;j<2;j++)box(group,'Wardrobe_FoldedClothes',.29,.052,.30,cloth[(i+j)%3],w/4,.35+i*.34+.038+j*.054,back+.03);
 }
 const body=add(group,'Wardrobe_WalkEnvelope',new THREE.BoxGeometry(w,h,d),proxy,0,h/2,0);body.castShadow=body.receiveShadow=false;body.userData.g13WardrobeProxy=true;body.raycast=()=>{};
 const leaves:WardrobeLeaf[]=[];
 const leafW=(w-2*t-.006)/2,leafH=h-foot-2*t;
 for(const sign of [-1,1] as const){
  const side:WardrobeSide=sign===-1?'left':'right',pivot=new THREE.Group();pivot.name='Wardrobe_'+side+'_hinge';
  pivot.position.set(sign*(w/2-t),foot+t,d/2-doorT);pivot.userData.g13WardrobeSide=side;group.add(pivot);
  const cx=-sign*leafW/2;
  const door=box(pivot,'Wardrobe_'+side+'_door',leafW,leafH,doorT-.008,oak,cx,leafH/2,(doorT-.008)/2,true);
  // A single merged front creates real vertical flutes without per-rib draws.
  const ribs:THREE.BufferGeometry[]=[];
  const n=14,step=(leafW-.026)/n;
  for(let i=0;i<n;i++){
   const g=new RoundedBoxGeometry(step*.67,leafH-.024,.008,1,.003);
   coffeeMetricUv(g,step*.67,leafH-.024,.008);const uv=g.getAttribute('uv');
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j),uv.getX(j)+i*step);
   g.translate(cx-leafW/2+.013+(i+.5)*step,leafH/2,doorT-.004);ribs.push(g);
  }
  const merged=mergeGeometries(ribs,false);ribs.forEach(g=>g.dispose());if(merged)add(pivot,'Wardrobe_'+side+'_flutes',merged,oak,0,0,0);
  const handle=box(pivot,'Wardrobe_'+side+'_handle',.012,.22,.014,metal,-sign*(leafW-.045),leafH*.53,doorT+.003);
  // Full visual depth includes the handle; keep its bound within original envelope.
  handle.position.z=doorT-.008;
  leaves.push({side,pivot,collider:door,angle:0,target:0});
 }
 const apply=(maps:CoffeeMaps)=>{
  if(!Object.values(maps).every(validCoffeeImage))return false;
  oak.color.setHex(0xffffff);oak.map=maps.diffuse;oak.normalMap=maps.normal;oak.roughnessMap=maps.roughness;oak.normalScale.set(.24,.24);oak.roughness=1;oak.needsUpdate=true;return true;
 };
 return {group,body,leaves,resources,apply};
}
export function setWardrobeAngle(leaf:WardrobeLeaf,angle:number){
 leaf.angle=angle;leaf.pivot.rotation.y=(leaf.side==='left'?-1:1)*angle;leaf.pivot.updateWorldMatrix(true,true);
}
export type WardrobeObstacle=THREE.Box3|OBB;
/** Use the exact transformed geometry bounds when the matrix has orthogonal
 * axes. For any shear/degenerate scale fall back to the conservative world AABB. */
export function wardrobeMeshObstacle(mesh:THREE.Mesh,margin=0):WardrobeObstacle {
 mesh.updateWorldMatrix(true,false);mesh.geometry.computeBoundingBox();
 const local=mesh.geometry.boundingBox;
 const axes=[0,1,2].map(i=>new THREE.Vector3().setFromMatrixColumn(mesh.matrixWorld,i));
 const valid=mesh.matrixWorld.determinant()>0&&axes.every(a=>a.length()>1e-8)&&axes.every((a,i)=>axes.every((b,j)=>i===j||Math.abs(a.clone().normalize().dot(b.clone().normalize()))<1e-6));
 if(!valid||!local||local.isEmpty())return new THREE.Box3().setFromObject(mesh).expandByScalar(margin);
 const size=local.getSize(new THREE.Vector3()).multiplyScalar(.5);
 const scale=new THREE.Vector3(...axes.map(a=>a.length()) as [number,number,number]);
 const [x,y,z]=axes.map(a=>a.normalize());
 const rotation=new THREE.Matrix3().set(x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z);
 const center=local.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
 return new OBB(center,size.multiply(scale).addScalar(margin),rotation);
}
function wardrobeObstacleHits(a:WardrobeObstacle,b:WardrobeObstacle):boolean {
 if(a instanceof THREE.Box3)return b instanceof THREE.Box3?a.intersectsBox(b):b.intersectsBox3(a);
 return b instanceof THREE.Box3?a.intersectsBox3(b):a.intersectsOBB(b);
}
/** Tight conservative sweep AABB with visual flutes/handle, not just slab.
 * Use 2° substeps and 5mm margin smaller than the walking capsule. */
export function wardrobeSweepClear(leaf:WardrobeLeaf,to:number,obstacles:readonly WardrobeObstacle[],camera:THREE.Vector3|null):boolean{
 const old=leaf.angle;const steps=Math.max(1,Math.ceil(Math.abs(to-old)/THREE.MathUtils.degToRad(2)));
 let clear=true;
 try{
  for(let i=1;i<=steps;i++){
   setWardrobeAngle(leaf,old+(to-old)*i/steps);
   const b=new THREE.Box3().setFromObject(leaf.pivot).expandByScalar(.005);
   // The authored doors use precise per-component bounds. The original
   // G13 bespoke wardrobe keeps its conservative aggregate clearance.
   if(leaf.wardrobeId&&leaf.wardrobeId!=='g13_wardrobe1'){
    const parts:WardrobeObstacle[]=[];leaf.pivot.traverse(o=>{if(o instanceof THREE.Mesh)parts.push(wardrobeMeshObstacle(o,.005));});
    if(parts.some(part=>obstacles.some(o=>wardrobeObstacleHits(o,part)))){clear=false;break;}
   }else if(obstacles.some(o=>wardrobeObstacleHits(o,b))){clear=false;break;}
   if(camera&&camera.y>=b.min.y&&camera.y<=b.max.y+.25){
    const dx=camera.x-THREE.MathUtils.clamp(camera.x,b.min.x,b.max.x),dz=camera.z-THREE.MathUtils.clamp(camera.z,b.min.z,b.max.z);
    if(Math.hypot(dx,dz)<.34){clear=false;break}
   }
  }
 }finally{setWardrobeAngle(leaf,old)}
 return clear;
}

// External asset/door revisions invalidate cached obstacle boxes, not this
// wardrobe's own leaf animation. Force a fresh scan at a new toggle.
export function createWardrobeObstacleCache(){
 const cache=new Map<string,{revision:number;boxes:WardrobeObstacle[]}>();
 return (side:string,revision:number,collect:()=>WardrobeObstacle[],refresh=false)=>{
  const old=cache.get(side);
  if(!refresh&&old?.revision===revision)return old.boxes;
  const boxes=collect();cache.set(side,{revision,boxes});return boxes;
 };
}