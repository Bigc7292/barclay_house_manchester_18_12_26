import * as THREE from 'three';
import type {WalkCollisionBox} from './walkCollision';
/** The exact fitted upright donor mesh has a rotated local box. World AABB
 * invents occupied room corners, particularly on G13's sloping wall.
 * Only the named three donor sofas and orthogonal upright transforms qualify;
 * every unexpected object retains the existing conservative world AABB. */
export function donorSofaWalkBox(obj:THREE.Object3D):WalkCollisionBox|null {
 if(!(obj instanceof THREE.Mesh)||obj.name!=='Sofa_01')return null;
 let slot:THREE.Object3D|null=obj;
 while(slot&&!/^AssetSlot_g(?:13|12|11)_sofa$/.test(slot.name))slot=slot.parent;
 if(!slot)return null;
 obj.updateWorldMatrix(true,false);if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();
 const box=obj.geometry.boundingBox;if(!box||box.isEmpty())return null;
 const m=obj.matrixWorld,axes=[0,1,2].map(i=>new THREE.Vector3().setFromMatrixColumn(m,i)),scale=axes.map(a=>a.length());
 if(m.determinant()<=0||scale.some(x=>!Number.isFinite(x)||x<1e-8))return null;
 const [x,y,z]=axes.map(a=>a.normalize());
 if(Math.abs(x.y)>1e-6||Math.abs(z.y)>1e-6||Math.abs(y.y-1)>1e-6||Math.abs(x.dot(y))>1e-6||Math.abs(x.dot(z))>1e-6||Math.abs(y.dot(z))>1e-6)return null;
 const c=box.getCenter(new THREE.Vector3()).applyMatrix4(m),s=box.getSize(new THREE.Vector3()).multiplyScalar(.5).multiply(new THREE.Vector3(...scale as [number,number,number]));
 if(![c.x,c.y,c.z,s.x,s.y,s.z].every(Number.isFinite)||s.x>2||s.z>2||s.y>1.5)return null;
 return{id:obj.name,cx:c.x,cz:c.z,hx:s.x,hz:s.z,rotY:Math.atan2(-x.z,x.x),minY:c.y-s.y,maxY:c.y+s.y};
}
