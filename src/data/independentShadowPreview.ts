import * as T from 'three';
import type {XZ} from './independentLayout';
export type FittedShadow={left:number;right:number;bottom:number;top:number;near:number;far:number;texelM:[number,number];bias:number;normalBias:number;radius:number};
export function fitPrivateDirectionalShadow(poly:readonly XZ[],floorY:number,ceilingY:number,eye:T.Vector3,target:T.Vector3,mapSize=1024):FittedShadow|null{
 if(poly.length<3||!(ceilingY>floorY)||eye.distanceToSquared(target)<1e-8||mapSize!==1024)return null;
 // Same position/target/up convention as the Three directional shadow camera.
 const c=new T.OrthographicCamera();c.position.copy(eye);c.lookAt(target);c.updateMatrixWorld(true);
 const bounds=new T.Box3();for(const p of poly)for(const y of [floorY,ceilingY+.04])bounds.expandByPoint(new T.Vector3(p[0],y,p[1]).applyMatrix4(c.matrixWorldInverse));
 if(bounds.isEmpty()||![...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))return null;
 const margin=.30,left=bounds.min.x-margin,right=bounds.max.x+margin,bottom=bounds.min.y-margin,top=bounds.max.y+margin,near=Math.max(.1,-bounds.max.z-margin),far=-bounds.min.z+margin;
 if(!(far>near)||near>=-bounds.max.z)return null;
 const texelM:[number,number]=[(right-left)/mapSize,(top-bottom)/mapSize],radius=Math.min(5,Math.max(1,.020/Math.max(...texelM)));
 return{left,right,bottom,top,near,far,texelM,bias:-.0015/(far-near),normalBias:.004,radius}
}
