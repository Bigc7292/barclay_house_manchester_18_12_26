import * as THREE from 'three';
import {LOWER_GF_WALLS, WALL_TYPE_SPECS} from '../data/lowerGfPlan';
import {registerLampInteractiveGroup} from './interactivePropsThree';

/** G12 only: a compact wall-mounted opal globe replaces the floor fitting
 * that blocked the lounge walkway. No floor collider is removed elsewhere. */
export function makeG12WallSconce(track:<T extends {dispose():void}>(resource:T)=>T) {
 const wall=LOWER_GF_WALLS.find(w=>w.id==='party_g12_g11')!;
 const dx=wall.end[0]-wall.start[0],dz=wall.end[1]-wall.start[1],len=Math.hypot(dx,dz);
 const inward=new THREE.Vector3(-dz/len,0,dx/len);
 const t=(.45-wall.start[1])/dz,thickness=wall.thicknessM??WALL_TYPE_SPECS[wall.wallType].thicknessMm/1000;
 const group=new THREE.Group();group.name='AssetSlot_g12_floor_lamp';
 group.userData={slotId:'g12_floor_lamp',roomLabel:'G.12 Lounge',provisionalG12WallSconce:true};
 group.position.set(wall.start[0]+dx*t,1.32,.45).addScaledVector(inward,thickness/2+.002);
 group.rotation.y=Math.atan2(inward.x,inward.z);
 const brass=track(new THREE.MeshStandardMaterial({name:'G12_WallSconce_SatinBrass',color:0x92764c,metalness:.78,roughness:.32}));
 const glass=track(new THREE.MeshStandardMaterial({name:'G12_WallSconce_Opal',color:0xf9eee0,roughness:.32,metalness:0,emissive:0xffbc68,emissiveIntensity:0}));
 const add=(geometry:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
   const mesh=new THREE.Mesh(track(geometry),mat);mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);return mesh;
 };
 const plate=add(new THREE.CylinderGeometry(.078,.078,.018,32),brass,0,0,.009);plate.rotation.x=Math.PI/2;
 const arm=add(new THREE.CylinderGeometry(.013,.013,.10,16),brass,0,0,.065);arm.rotation.x=Math.PI/2;
 add(new THREE.SphereGeometry(.099,24,16),glass,0,0,.16);
 const handle=registerLampInteractiveGroup({id:'g12_floor_lamp',unitId:'g12',label:'G.12 lounge wall light',group,bulbLocalPos:[0,0,.16],initialOn:false,lightIntensityOn:3.5});
 track(handle.bulbMesh.geometry);track(handle.bulbMat);handle.shadeMaterials.forEach(s=>track(s.mat));
 return {group,handle};
}
