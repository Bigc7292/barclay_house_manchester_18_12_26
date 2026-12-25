import type {XZ} from './independentLayout';
import type {ShellPlan,ShellWallPiece} from './independentShellPlan';
import {shellContains} from './independentShellPlan';
import * as T from 'three';
export type DaylightAperture={centerXYZ:[number,number,number];inwardXZ:XZ;directionXYZ:[number,number,number];widthM:number;heightM:number};
export function deriveDaylightAperture(plan:Pick<ShellPlan,'windows'|'floor'>):DaylightAperture|null{
 // Scope: a single exact source aperture only. Unknown or multiple window cases
 // remain on their unmodified preview path; no inferred geographic orientation.
 if(plan.windows.length!==1)return null;const p:ShellWallPiece=plan.windows[0];
 const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],w=Math.hypot(dx,dz),h=p.topY-p.baseY;
 if(!Number.isFinite(w+h)||w<=.1||h<=.1)return null;
 const mid:XZ=[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2],n:XZ=[-dz/w,dx/w];
 const probe=(sign:number)=>shellContains([mid[0]+n[0]*.5*sign,mid[1]+n[1]*.5*sign],plan.floor.perimeterXZ);
 const a=probe(1),b=probe(-1);if(a===b)return null;
 const raw=a?n:[-n[0],-n[1]],inward:XZ=[raw[0]||0,raw[1]||0],el=28*Math.PI/180;
 return{centerXYZ:[mid[0],(p.baseY+p.topY)/2,mid[1]],inwardXZ:inward,directionXYZ:[inward[0]*Math.cos(el),-Math.sin(el),inward[1]*Math.cos(el)],widthM:w,heightM:h}
}
/** A bounded shader-independent contact atlas from actual static mesh triangles.
 * It is not a baked lighting claim and never modifies collision or authored GLBs.
 * Only a floor-visible softly blurred opacity proxy; no movable mesh owners. */
export function staticContactAtlas(meshes:readonly T.Mesh[],poly:readonly XZ[],floorY:number,owners:ReadonlySet<string>){
 const lo=[Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1]))],hi=[Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))],dx=hi[0]-lo[0],dz=hi[1]-lo[1];if(!(dx>0&&dz>0))throw Error('Invalid contact bounds');
 const px=Math.min(150,1024/Math.max(dx,dz)),w=Math.ceil(dx*px),h=Math.ceil(dz*px);const silhouette=document.createElement('canvas');silhouette.width=w;silhouette.height=h;const c=silhouette.getContext('2d')!,v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];let triangles=0;const included=new Set<string>();
 c.fillStyle='black';c.beginPath();
 for(const m of meshes){const owner=m.userData.owner;if(typeof owner!=='string'||!owners.has(owner))continue;m.updateWorldMatrix(true,false);
 const p=m.geometry.getAttribute('position'),index=m.geometry.index,n=index?.count??p.count;
 for(let i=0;i+2<n;i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(m.matrixWorld);
 if(Math.min(...v.map(q=>q.y))>floorY+.72||Math.max(...v.map(q=>q.y))<floorY-.004)continue;
 const q=v.map(q=>[(q.x-lo[0])*px,(q.z-lo[1])*px]);const area=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(Math.abs(area)<.03)continue;
 if(area<0)[q[1],q[2]]=[q[2],q[1]];
 c.moveTo(...q[0] as [number,number]);c.lineTo(...q[1] as [number,number]);c.lineTo(...q[2] as [number,number]);c.closePath();triangles++;included.add(owner)
 }}
 c.fill();const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const out=canvas.getContext('2d')!;
 // Broad low-opacity grounding, tighter contact core. Pixel radius explicitly
 // derives from metres, independent of viewport/device resolution.
 out.globalAlpha=.18;out.filter='blur('+(.09*px)+'px)';out.drawImage(silhouette,0,0);
 out.globalAlpha=.11;out.filter='blur('+(.027*px)+'px)';out.drawImage(silhouette,0,0);out.filter='none';
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.NoColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
 return{tex,bounds:{lo,hi,dx,dz},triangles,owners:[...included],size:[w,h]};
}

