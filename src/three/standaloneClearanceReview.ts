import * as THREE from 'three';
import type {WalkCollisionBox} from '../utils/walkCollision';
import {TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
export function standaloneClearanceRequested(search:string){
 const v=new URLSearchParams(search).getAll('standaloneClearanceReview');
 return v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes('standaloneClearanceReview=1');
}
export const STANDALONE_CLEARANCE_GROUPS=[
 ['tb_bed2_wardrobe','tb_bed2_mirror'],
 ['tb_dining_table','tb_dining_chair_0','tb_dining_chair_1','tb_dining_chair_2','tb_dining_chair_3','tb_dining_pendant'],
] as const;
export function standaloneClearanceOffset(id:string):readonly [number,number] | null{
 if(id==='tb_bed2_wardrobe')return [.73,-.11];
 if(id==='tb_bed2_mirror')return [-1.7956040375614931,-.812284317218247];
 if(STANDALONE_CLEARANCE_GROUPS[1].some(x=>x===id))return [-.05,.25];
 return null;
}
// The only rotated object is the existing noncollidable mirror, relocated
// onto the exact measured west partition plane. All furniture yaw unchanged.
export function standaloneClearanceYaw(id:string):number|null{return id==='tb_bed2_mirror'?1.7100753038413663:null;}
export function exactStandaloneBed2Walls(nodeByName:ReadonlyMap<string,readonly THREE.Object3D[]>){
 const specs=[
  {name:'Wall_bed1_bed2',center:[-.7211875915527344,1.5,-2.6934149265289307],size:[3.1804757657827216,2.999937603579677,.11997033742812721],yaw:-1.4315173497484268},
  {name:'Wall_bed2_south001',center:[1.3882737159729004,1.5,-1.3571479320526123],size:[1.8298287910633335,3,.12012085329105841],yaw:.12565029994405258},
 ];
 return specs.every(spec=>{
  const list=nodeByName.get(spec.name)??[],mesh=list[0];if(list.length!==1||!(mesh instanceof THREE.Mesh)||mesh.name!==spec.name)return false;
  mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;if(!b||b.isEmpty())return false;mesh.updateWorldMatrix(true,false);
  const scale=new THREE.Vector3(),q=new THREE.Quaternion();mesh.matrixWorld.decompose(new THREE.Vector3(),q,scale);
  return mesh.localToWorld(b.getCenter(new THREE.Vector3())).distanceTo(new THREE.Vector3().fromArray(spec.center))<.002&&b.getSize(new THREE.Vector3()).multiply(scale).distanceTo(new THREE.Vector3().fromArray(spec.size))<.002&&Math.abs(new THREE.Euler().setFromQuaternion(q,'YXZ').y-spec.yaw)<.002;
 });
}
export function standaloneClearanceBox(b:WalkCollisionBox):WalkCollisionBox{
 const o=standaloneClearanceOffset(b.id);return o?{...b,cx:b.cx+o[0],cz:b.cz+o[1]}:b;
}
export function originalStandalonePlacement(id:string){return TWOBED_FURNISHING_PLACEMENTS.find(p=>p.id===id);}

// Original twobed_v5 and v5_m encode each named chair as one glTF mesh
// with two primitives. GLTFLoader expands that exact node into a Group.
// Keep strict existing generic mesh-only hiding; this is a separate narrow
// opt-in identity check for the four catalogue-replaced chair roots.
export function exactLegacyDiningChair(nodeByName:ReadonlyMap<string, readonly THREE.Object3D[]>,id:string):THREE.Group|null {
 const m=/^tb_dining_chair_([0-3])$/.exec(id);if(!m)return null;
 const name='Dining_chair_odger_'+m[1],matches=nodeByName.get(name)??[];
 if(matches.length!==1)return null;
 const group=matches[0];if(!(group instanceof THREE.Group)||group.name!==name||group.children.length!==2)return null;
 const expected=new Map([['Legs','Chair_shell_cream_baked'],['Legs_1','Chair_legs_black_baked']]);
 if(!group.children.every(child=>child instanceof THREE.Mesh&&child.children.length===0&&!Array.isArray(child.material)&&expected.get(child.name)===child.material.name))return null;
 if(new Set(group.children.map(c=>c.name)).size!==2)return null;
 return group;
}
