import * as THREE from 'three';
import {wardrobeSweepClear, type WardrobeLeaf, type WardrobeObstacle} from './g13Wardrobe';

/** The bundled Vinish wardrobe already contains independent hinged Door_L/R
 * groups, in contrast with the alternative welded donor. No mesh reconstruction. */
export function authoredWardrobeLeaves(slot:THREE.Group,wardrobeId:string):WardrobeLeaf[]|null {
 const left=slot.getObjectByName('Door_L'),right=slot.getObjectByName('Door_R');
 if(!(left instanceof THREE.Group)||!(right instanceof THREE.Group)||left.parent!==right.parent)return null;
 const result:WardrobeLeaf[]=[];
 for(const [side,pivot,sign] of [['left',left,-1],['right',right,1]] as const){
   if(Math.abs(pivot.position.x-sign*.498)>.0001||Math.abs(pivot.position.y-.084)>.0001||Math.abs(pivot.position.z-.292)>.0001||!pivot.quaternion.equals(new THREE.Quaternion()))return null;
   const meshes=pivot.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh);
   if(meshes.length!==2||meshes.some(m=>!m.position.equals(new THREE.Vector3())||!m.quaternion.equals(new THREE.Quaternion())))return null;
   const panel=meshes.find(m=>{m.geometry.computeBoundingBox();const b=m.geometry.boundingBox!;return Math.abs(b.max.y-b.min.y-1.852)<.0001&&Math.abs(b.max.x-b.min.x-.496)<.0001});
   if(!panel)return null;
   result.push({side,pivot,collider:panel,angle:0,target:0,wardrobeId});
 }
 for(const leaf of result){leaf.pivot.userData.g13WardrobeSide=leaf.side;leaf.pivot.userData.sharedWardrobeId=wardrobeId;}
 return result;
}
export const wardrobeIdForPreset=(preset:string):string|null=>({
 g13_bed1:'g13_wardrobe1',g13_bed2:'g13_wardrobe2',g12_bed1:'g12_wardrobe1',g12_bed2:'g12_wardrobe2',g11_bed:'g11_wardrobe'
} as Record<string,string>)[preset]??null;
export function availableWardrobeAngle(leaf:WardrobeLeaf,obstacles:readonly WardrobeObstacle[],camera:THREE.Vector3|null,limit=65) {
 for(let deg=limit;deg>=25;deg-=5){const angle=THREE.MathUtils.degToRad(deg);if(wardrobeSweepClear(leaf,angle,obstacles,camera))return angle;}
 return 0;
}
