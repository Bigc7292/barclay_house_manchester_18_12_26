import type {IndependentLayoutV1,XZ} from './independentLayout';
export type ExactWall={id:string;role:string;startXZ:XZ;endXZ:XZ;polygonXZ:XZ[]|null;thicknessM:number;baseY:number;topY:number};
export type ExactOpening={id:string;wallId:string;kind:string;t0:number;t1:number;bottomY:number;topY:number;hinge:string;swingRad:number|null;leafHingeXZ?:XZ;leafWidthM?:number;closedYawRad?:number;doorLeafThicknessM?:number};
export type ShellSolidLayer={baseY:number;topY:number;polygons:readonly {outerXZ:readonly XZ[];holesXZ:readonly (readonly XZ[])[]}[];areaM2:number};
export type ExactGeometry={layoutId:string;walls:ExactWall[];openings:ExactOpening[];inner:XZ[];solidLayers:ShellSolidLayer[]};
const EPS=1e-7;
const cross=(a:XZ,b:XZ,p:XZ)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
export const signedArea=(p:readonly XZ[])=>p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*a[1],0)/2;
export function shellContains(p:XZ,poly:readonly XZ[]){let state=false;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(Math.abs(cross(a,b,p))<EPS&&p[0]>=Math.min(a[0],b[0])-EPS&&p[0]<=Math.max(a[0],b[0])+EPS&&p[1]>=Math.min(a[1],b[1])-EPS&&p[1]<=Math.max(a[1],b[1])+EPS)return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])state=!state}return state}
const point=(v:unknown):v is XZ=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1000);
const ring=(v:unknown):v is XZ[]=>Array.isArray(v)&&v.length>=3&&v.length<=256&&v.every(point)&&Math.abs(signedArea(v))>EPS;
const close=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
const matchesRing=(a:readonly XZ[],b:readonly XZ[])=>a.length===b.length&&a.every((p,i)=>close(p[0],b[i][0])&&close(p[1],b[i][1]));
function convex(poly:XZ[]){let sign=0;for(let i=0;i<poly.length;i++){const c=cross(poly[i],poly[(i+1)%poly.length],poly[(i+2)%poly.length]);if(Math.abs(c)>EPS){if(sign&&sign!==Math.sign(c))return false;sign=Math.sign(c)}}return sign!==0}
export async function digestRaw(raw:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('')}
/** Only the privately approved byte-exact supplement supplies real wall layers.
 * No reconstruction from inferred thickness when source polygons are present. */
export async function verifiedExactGeometry(raw:string,neutralRaw:string|null,v:IndependentLayoutV1,approvedSha:string|undefined):Promise<{g:ExactGeometry;digest:string}>{
 if(typeof raw!=='string'||raw.length>2_000_000||!globalThis.crypto?.subtle||neutralRaw===null)throw Error('Bounded exact raw neutral and geometry required');
 const digest=await digestRaw(raw);if(approvedSha!==digest)throw Error('Exact private shell geometry digest mismatch');
 const g=JSON.parse(raw),outer=g.perimeterOuterXZ,inner=g.perimeterInnerXZ;
 if(g.schema!=='private-shell-supplement-v1'||g.layoutId!==v.layoutId||g.revision!==v.revision||g.neutralFileSha256!==await digestRaw(neutralRaw)||!ring(outer)||!matchesRing(outer,v.perimeter.polygonXZ)||!ring(inner)||!inner.every((p:XZ)=>shellContains(p,outer)))throw Error('Exact geometry neutral/perimeter mismatch');
 if(!Array.isArray(g.centerlineWalls)||g.centerlineWalls.length!==v.walls.length||new Set(g.centerlineWalls.map((w:any)=>w.id)).size!==g.centerlineWalls.length||!Array.isArray(g.openings)||g.openings.length!==v.openings.length||new Set(g.openings.map((o:any)=>o.id)).size!==g.openings.length)throw Error('Exact geometry ID/count mismatch');
 const walls:ExactWall[]=g.centerlineWalls.map((w:any)=>{const n=v.walls.find(x=>x.id===w.id);if(!n||!point(w.startXZ)||!point(w.endXZ)||Math.hypot(w.startXZ[0]-w.endXZ[0],w.startXZ[1]-w.endXZ[1])<EPS||(w.footprintXZ===null?n.role!=='partition':!ring(w.footprintXZ)||!convex(w.footprintXZ)||!w.footprintXZ.every((p:XZ)=>shellContains(p,outer)))||!close(w.thicknessM,n.thicknessM!))throw Error('Exact wall mismatch '+w.id);return{id:w.id,role:n.role,startXZ:w.startXZ,endXZ:w.endXZ,polygonXZ:w.footprintXZ,thicknessM:w.thicknessM,baseY:n.baseY!,topY:n.topY!}});
 const openings:ExactOpening[]=g.openings.map((o:any)=>{const n=v.openings.find(x=>x.id===o.id),w=walls.find(x=>x.id===o.wallId);if(!n||!w||o.wallId!==n.wallId||o.kind!==n.kind||!Array.isArray(o.physicalCenterlineSpanXZ)||o.physicalCenterlineSpanXZ.length!==2||!o.physicalCenterlineSpanXZ.every(point)||!close(o.bottomY,n.bottomY!)||!close(o.topY,n.topY!)||o.hinge!==n.hinge||o.swingRad!==n.swingRad)throw Error('Exact opening mismatch '+o.id);
 const a=w.startXZ,b=w.endXZ,dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,ts=o.physicalCenterlineSpanXZ.map((p:XZ)=>{if(Math.abs(cross(a,b,p))>EPS)throw Error('Opening not on exact centerline '+o.id);return ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2}).sort((x:number,y:number)=>x-y);
 if(ts[0]<-EPS||ts[1]>1+EPS||ts[1]<=ts[0]||!close((ts[1]-ts[0])*Math.sqrt(l2),o.openingSpanM))throw Error('Exact opening span invalid '+o.id);
 if(o.kind==='door'&&(!point(o.leafHingeXZ)||!Number.isFinite(o.leafWidthM)||o.leafWidthM<=0||o.leafWidthM>3||!Number.isFinite(o.closedYawRad)||!Number.isFinite(o.doorLeafThicknessM)||o.doorLeafThicknessM<=0||o.doorLeafThicknessM>.2))throw Error('Explicit supplemental door leaf geometry required '+o.id);
 return{id:o.id,wallId:o.wallId,kind:o.kind,t0:Math.max(0,ts[0]),t1:Math.min(1,ts[1]),bottomY:o.bottomY,topY:o.topY,hinge:o.hinge,swingRad:o.swingRad,leafHingeXZ:o.leafHingeXZ,leafWidthM:o.leafWidthM,closedYawRad:o.closedYawRad,doorLeafThicknessM:o.doorLeafThicknessM};
 });
 const layers=(a:any):ShellSolidLayer[]=>{if(!Array.isArray(a)||!a.length||a.length>32)throw Error('Invalid exact wall layers');return a.map((l:any)=>{if(!Number.isFinite(l.baseY)||!Number.isFinite(l.topY)||l.topY<=l.baseY||!Array.isArray(l.polygons)||!l.polygons.length||l.polygons.length>32||!Number.isFinite(l.areaM2))throw Error('Invalid layer');let area=0;for(const p of l.polygons){if(!ring(p.outerXZ)||!Array.isArray(p.holesXZ)||!p.holesXZ.every(ring)||!p.outerXZ.every((x:XZ)=>shellContains(x,outer))||p.holesXZ.some((h:XZ[])=>!h.every(x=>shellContains(x,p.outerXZ))))throw Error('Invalid layer polygon');area+=Math.abs(signedArea(p.outerXZ))-p.holesXZ.reduce((sum:number,h:XZ[])=>sum+Math.abs(signedArea(h)),0)}if(!close(area,l.areaM2))throw Error('Layer area mismatch');return l})};
 const perimeter=layers(g.perimeterWallLayerSolids),partition=layers(g.partitionLayerSolids);
 if(!close(Math.abs(signedArea(inner))-partition[0].areaM2,g.sourceNetAreaM2))throw Error('Exact net area mismatch');
 return{g:{layoutId:g.layoutId,walls,openings,inner,solidLayers:[...perimeter,...partition]},digest};
}
