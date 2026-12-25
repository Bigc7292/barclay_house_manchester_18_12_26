import * as T from 'three';import type {WalkCollisionBox} from './walkCollision';
const near=(a:number,b:number,tol=1e-5)=>Number.isFinite(a)&&Math.abs(a-b)<=tol;
export function g12DeskTopObbRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll('g12DeskTopObbReview').length===1&&q.get('g12DeskTopObbReview')==='1'&&raw.includes('g12DeskTopObbReview=1');}
/** Exact named static Top primitive of Vinish office-desk only; preserve all
 * other primitives/colliders, radii and actual triangle rays. No pose change. */
export function g12DeskTopWalkBox(obj:T.Object3D):WalkCollisionBox|null {
 if(!(obj instanceof T.Mesh)||obj.name!=='Top'||obj.parent?.name!=='OfficeDesk'||obj.geometry.getAttribute('position')?.count!==239||obj.geometry.index?.count!==1089)return null;
 let slot:T.Object3D|null=obj.parent;while(slot&&slot.name!=='AssetSlot_g12_bed2_desk')slot=slot.parent;
 if(!slot||slot.userData.slotId!=='g12_bed2_desk'||slot.userData.assetKey!=='study_desk'||!near(slot.position.x,-1.124)||!near(slot.position.y,-.7)||!near(slot.position.z,.022)||!near(slot.rotation.y,1.7295)||!near(slot.scale.x,1)||!near(slot.scale.y,1)||!near(slot.scale.z,1))return null;
 obj.updateWorldMatrix(true,false);if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox();const b=obj.geometry.boundingBox;
 if(!b||b.isEmpty()||!near(b.min.x,-.7)||!near(b.min.y,.28)||!near(b.min.z,-.35)||!near(b.max.x,.7)||!near(b.max.y,.75)||!near(b.max.z,.35))return null;
 const m=obj.matrixWorld,axes=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(m,i)),scale=axes.map(a=>a.length());
 if(m.determinant()<=0||!near(scale[0],.75000001277,1e-4)||!near(scale[1],.9999999841,1e-4)||!near(scale[2],.7714285846,1e-4))return null;
 const [x,y,z]=axes.map(a=>a.normalize());if(Math.abs(x.y)>1e-6||Math.abs(z.y)>1e-6||Math.abs(y.y-1)>1e-6||Math.abs(x.dot(y))>1e-6||Math.abs(x.dot(z))>1e-6||Math.abs(y.dot(z))>1e-6)return null;
 const c=b.getCenter(new T.Vector3()).applyMatrix4(m),s=b.getSize(new T.Vector3()).multiplyScalar(.5).multiply(new T.Vector3(...scale as [number,number,number]));if(!near(c.x,-1.124,2e-4)||!near(c.z,.022,2e-4)||!near(c.y-s.y,-.42,2e-4))return null;
 return{id:'g12_bed2_desk/Top',cx:c.x,cz:c.z,hx:s.x,hz:s.z,rotY:Math.atan2(-x.z,x.x),minY:c.y-s.y,maxY:c.y+s.y};
}

/** LowerGF scene-only default; raw initial search preserves malformed flags. */
export function g12DeskTopObbReleased(search:string){const key='g12DeskTopObbReview',q=new URLSearchParams(search),a=q.getAll(key);return a.length===0||(a.length===1&&a[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1'));}
