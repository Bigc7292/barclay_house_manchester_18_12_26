import type {XZ} from './independentLayout';
import type {WalkCollisionBox} from '../utils/walkCollision';
/** Conservative rotated source collision. Local orthogonal cells only if
 * repeated edge direction validates and a dense segment proof covers it;
 * otherwise enclosing oriented rectangle (never smaller than source). */
export function orientedFootprintBoxes(id:string,poly:readonly XZ[],floorY:number):WalkCollisionBox[]{
 const axes=poly.map((a,i)=>{const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return{angle:Math.atan2(dz,dx),l}}).filter(x=>x.l>1e-6);
 if(!axes.length)throw Error('Degenerate fixture '+id);
 const project=(angle:number)=>{const u=Math.cos(angle),v=Math.sin(angle);return poly.map(p=>[u*p[0]+v*p[1],-v*p[0]+u*p[1]] as XZ)};
 const dims=(q:readonly XZ[])=>[Math.min(...q.map(x=>x[0])),Math.max(...q.map(x=>x[0])),Math.min(...q.map(x=>x[1])),Math.max(...q.map(x=>x[1]))] as const;
 const options=axes.map(a=>{const q=project(a.angle),d=dims(q);return{...a,q,d,area:(d[1]-d[0])*(d[3]-d[2])}}).sort((a,b)=>a.area-b.area);
 const best=options[0],angle=best.angle,u=Math.cos(angle),v=Math.sin(angle);
 const box=(a:number,b:number,c:number,d:number,i:number):WalkCollisionBox=>{const x=(a+b)/2,z=(c+d)/2;return{id:id+'/rotated-footprint-'+i,cx:u*x-v*z,cz:v*x+u*z,hx:(b-a)/2,hz:(d-c)/2,rotY:-angle,minY:floorY,maxY:floorY+1.55}};
 // Subdivide using every actual projected vertex coordinate. A cell is
 // retained whenever the original polygon has positive area within it.
 // This over-approximates slanted edges but never fills the empty corner
 // of an L merely because its enclosing rectangle overlaps that corner.
 const unique=(v:number[])=>v.sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-7);
 const xs=unique(best.q.map(p=>p[0])),zs=unique(best.q.map(p=>p[1]));
 const clip=(p:XZ[],axis:0|1,k:number,ge:boolean):XZ[]=>{const o:XZ[]=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],aa=(ge?a[axis]>=k:a[axis]<=k),bb=(ge?b[axis]>=k:b[axis]<=k);if(aa)o.push(a);if(aa!==bb){const t=(k-a[axis])/(b[axis]-a[axis]);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
 const area=(p:readonly XZ[])=>Math.abs(p.reduce((sum,a,i)=>sum+a[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*a[1],0))/2;
 if(xs.length*zs.length<=512){type Cell={a:number;b:number;c:number;d:number};const cells:Cell[]=[];
 for(let j=0;j<zs.length-1;j++){let run:Cell|null=null;for(let i=0;i<xs.length-1;i++){const a=xs[i],b=xs[i+1],c=zs[j],d=zs[j+1],cut=clip(clip(clip(clip(best.q,0,a,true),0,b,false),1,c,true),1,d,false),take=area(cut)>1e-12;if(take){if(run)run.b=b;else run={a,b,c,d}}else if(run){cells.push(run);run=null}}if(run)cells.push(run)}
 const merged:Cell[]=[];for(const c of cells){const prev=merged.find(x=>Math.abs(x.a-c.a)<1e-7&&Math.abs(x.b-c.b)<1e-7&&Math.abs(x.d-c.c)<1e-7);if(prev)prev.d=c.d;else merged.push({...c})}
 // Clipped cells mathematically cover each positive-area piece; explicitly
 // prove all source boundary samples survive tiny floating tolerances.
 const pad=1e-6,covered=(p:XZ)=>merged.some(k=>p[0]>=k.a-pad&&p[0]<=k.b+pad&&p[1]>=k.c-pad&&p[1]<=k.d+pad);let safe=merged.length>0&&merged.length<=32;
 for(let i=0;i<best.q.length&&safe;i++){const a=best.q[i],b=best.q[(i+1)%best.q.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.008);for(let j=0;j<=n;j++){const t=j/Math.max(1,n);if(!covered([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])){safe=false;break}}}
 if(safe)return merged.map((k,i)=>box(k.a-pad,k.b+pad,k.c-pad,k.d+pad,i))
 }
 return[box(best.d[0],best.d[1],best.d[2],best.d[3],0)]
}
