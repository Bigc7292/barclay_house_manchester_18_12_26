import * as T from 'three';
import {getTvChannelTexture} from '../three/interactivePropsThree';
export type PrivateScreenFace='positiveX'|'negativeX'|'positiveZ'|'negativeZ';
export type PrivateWelcomeBinding={roomId:string;screenFace:PrivateScreenFace};
export function privateScreenPlacement(b:T.Box3,face:PrivateScreenFace){
 if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite))return null;
 const c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),x=face.endsWith('X'),sign=face.startsWith('positive')?1:-1,w=x?s.z:s.x,depth=x?s.x:s.z;
 if(depth<=0||depth>.03||w<.20||w>2.5||s.y<.15||s.y>1.5||depth>Math.min(w,s.y)/10)return null;
 // A normalized on-screen texture on the actual thin display face, inset from rounded edges.
 // The original visible mesh and all collision/picking remain untouched.
 if(x)c.x=sign>0?b.max.x+.0004:b.min.x-.0004;else c.z=sign>0?b.max.z+.0004:b.min.z-.0004;
 return{position:c,rotationY:x?sign*Math.PI/2:sign>0?0:Math.PI,width:w-.006,height:s.y-.006};
}
export function isPrivateWelcomeBinding(b:unknown):b is PrivateWelcomeBinding{
 if(!b||typeof b!=='object')return false;const o=b as Partial<PrivateWelcomeBinding>;
 return typeof o.roomId==='string'&&/^[a-z0-9-]+$/.test(o.roomId)&&['positiveX','negativeX','positiveZ','negativeZ'].includes(o.screenFace??'');
}
export function bindPrivateWelcomeScreen(object:T.Object3D,binding:PrivateWelcomeBinding){
 if(!(object instanceof T.Mesh))return null;const scale=object.getWorldScale(new T.Vector3());if(scale.distanceTo(new T.Vector3(1,1,1))>1e-5)return null;
 object.geometry.computeBoundingBox();const placement=object.geometry.boundingBox&&privateScreenPlacement(object.geometry.boundingBox,binding.screenFace);if(!placement)return null;
 let plane:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|null=null;
 const setOn=(powered:boolean)=>{if(powered&&!plane){const texture=getTvChannelTexture('welcome').clone();texture.needsUpdate=true;plane=new T.Mesh(new T.PlaneGeometry(placement.width,placement.height),new T.MeshBasicMaterial({map:texture,toneMapped:false}));plane.name='PrivateWelcomeTVScreen';plane.position.copy(placement.position);plane.rotation.y=placement.rotationY;object.add(plane);}
 if(plane)plane.visible=powered;};
 const dispose=()=>{if(!plane)return;plane.removeFromParent();plane.geometry.dispose();plane.material.map?.dispose();plane.material.dispose();plane=null};
 return{setOn,dispose,placement};
}
