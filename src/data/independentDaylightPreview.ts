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
export type ContactAtlasReceipt={id:string;bounds:{lo:number[];hi:number[];dx:number;dz:number};triangles:number;owners:string[];size:number[];sourceModelSha256:Record<string,string>};
export function verifyContactAtlasReceipt(a:ContactAtlasReceipt,plan:Pick<ShellPlan,'floor'|'fixtures'>,files:readonly {id:string;sha256:string}[],models:readonly {file:string}[]){
 const poly=plan.floor.perimeterXZ,lo=[Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1]))],hi=[Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))];
 const equal=(a:number[],b:number[])=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-8);
 if(a.id!=='map-static-contact'||!files.some(f=>f.id===a.id)||!equal(a.bounds.lo,lo)||!equal(a.bounds.hi,hi)||!equal([a.bounds.dx,a.bounds.dz],[hi[0]-lo[0],hi[1]-lo[1]])||!Number.isInteger(a.triangles)||a.triangles<=0||a.size.length!==2||a.size.some(x=>!Number.isInteger(x)||x<1||x>1024)||!a.owners.length||a.owners.some(id=>!plan.fixtures.some(f=>f.id===id)))throw Error('Invalid offline contact atlas receipt');
 if(models.some(m=>a.sourceModelSha256[m.file]!==files.find(f=>f.id===m.file)?.sha256)||Object.keys(a.sourceModelSha256).length!==models.length)throw Error('Offline contact atlas source model mismatch');
}
/** A single verified offline atlas image decode; no runtime triangle traversal,
 * tessellation or multi-path Canvas raster on the interaction thread. */
export function offlineContactTexture(source:T.Texture,a:ContactAtlasReceipt){
 if(!(source.image instanceof ImageBitmap)||source.image.width!==a.size[0]||source.image.height!==a.size[1])throw Error('Offline contact atlas image dimensions mismatch');
 const c=document.createElement('canvas');c.width=a.size[0];c.height=a.size[1];const ctx=c.getContext('2d')!;ctx.drawImage(source.image,0,0);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.NoColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
 return{tex,...a};
}
