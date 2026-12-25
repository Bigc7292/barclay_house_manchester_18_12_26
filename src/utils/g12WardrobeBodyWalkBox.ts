import * as T from 'three';
import type {WalkCollisionBox} from './walkCollision';
const near=(a:number,b:number,tol=1e-5)=>Number.isFinite(a)&&Math.abs(a-b)<=tol;
export function g12WardrobeBodyObbRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll('g12WardrobeBodyObbReview').length===1&&raw.includes('g12WardrobeBodyObbReview=1')&&q.get('g12WardrobeBodyObbReview')==='1';}
/** Only source-proven static Body primitive0. Existing closed/open leaves,
 * other body primitives, actual mesh-ray collision and all clearance radii stay.
 * Refuse unknown identity, source geometry, fit, transform or shear. */
export function g12WardrobeBodyWalkBox(obj:T.Object3D):WalkCollisionBox|null {
 if(!(obj instanceof T.Mesh)||obj.name!=='Body_1'||obj.parent?.name!=='Body'||obj.geometry.getAttribute('position')?.count!==880||obj.geometry.index?.count!==3552)return null;
 let slot:T.Object3D|null=obj.parent;
 while(slot&&slot.name!=='AssetSlot_g12_wardrobe1')slot=slot.parent;
 if(!slot||slot.userData.slotId!=='g12_wardrobe1'||slot.userData.assetKey!=='fitted_wardrobe'||!near(slot.position.x,1.131)||!near(slot.position.y,-.7)||!near(slot.position.z,-2.824)||!near(slot.rotation.y,1.8106)||!near(slot.scale.x,.85)||!near(slot.scale.y,1)||!near(slot.scale.z,1))return null;
 obj.updateWorldMatrix(true,false);if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();const b=obj.geometry.boundingBox;
 if(!b||b.isEmpty()||!near(b.min.x,-.535)||!near(b.min.y,0)||!near(b.min.z,-.310)||!near(b.max.x,.535)||!near(b.max.y,2)||!near(b.max.z,.325))return null;
 const m=obj.matrixWorld,axes=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(m,i)),scale=axes.map(a=>a.length());
 if(m.determinant()<=0||!near(scale[0],.8801213928*.85,1e-4)||!near(scale[1],.8801213928,1e-4)||!near(scale[2],.8801213928,1e-4))return null;
 const [x,y,z]=axes.map(a=>a.normalize());if(Math.abs(x.y)>1e-6||Math.abs(z.y)>1e-6||Math.abs(y.y-1)>1e-6||Math.abs(x.dot(y))>1e-6||Math.abs(x.dot(z))>1e-6||Math.abs(y.dot(z))>1e-6)return null;
 const c=b.getCenter(new T.Vector3()).applyMatrix4(m),s=b.getSize(new T.Vector3()).multiplyScalar(.5).multiply(new T.Vector3(...scale as [number,number,number]));
 if(!near(c.x,1.12074,2e-4)||!near(c.z,-2.82149,2e-4)||!near(c.y-s.y,-.7,2e-4))return null;
 return {id:'g12_wardrobe1/Body_1',cx:c.x,cz:c.z,hx:s.x,hz:s.z,rotY:Math.atan2(-x.z,x.x),minY:c.y-s.y,maxY:c.y+s.y};
}

/** LowerGF scene-only default; preserve raw URL before App serialization. */
export function g12WardrobeBodyObbReleased(search:string){const key='g12WardrobeBodyObbReview',q=new URLSearchParams(search),a=q.getAll(key);return a.length===0||(a.length===1&&a[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1'));}
