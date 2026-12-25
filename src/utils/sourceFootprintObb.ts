/** Private pipeline opt-in conservative oriented fixture envelope.
 * No runtime call sites are changed. On HOLD, retain the existing conservative
 * source footprint/AABB and report the unresolved input. Never resize a body. */
import type {WalkCollisionBox} from './walkCollision';
export type FootprintXZ = readonly [number,number];
export type SourceObbRequest = {
  id:string;
  sourcePolygon:readonly FootprintXZ[];
  floorY:number;
  qualification:'source-trace'|'fitted-mesh';
  /** Transformed world XZ vertices or an exact convex hull of all emitted
   * visual mesh vertices, not just a guessed model bounding rectangle. */
  actualMeshHullXZ?:readonly FootprintXZ[];
};
export type SourceObbResult =
  | {ok:true;box:WalkCollisionBox;proof:{qualification:SourceObbRequest['qualification'];sourceVertices:number;sourceEdges:number;actualMeshHullVertices:number;minimumSourceMarginM:number;minimumActualMeshMarginM:number|null;fixedPaddingM:number}}
  | {ok:false;reason:string;fallback:'existing-conservative-footprint'};
const HOLD=(reason:string):SourceObbResult=>({ok:false,reason,fallback:'existing-conservative-footprint'});
const EPS=1e-8, PAD=.001;
const finite=(p:unknown):p is FootprintXZ=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1000);
const edge=(a:FootprintXZ,b:FootprintXZ)=>[b[0]-a[0],b[1]-a[1]] as const;
const cross=(a:FootprintXZ,b:FootprintXZ)=>a[0]*b[1]-a[1]*b[0];
const dot=(a:FootprintXZ,b:FootprintXZ)=>a[0]*b[0]+a[1]*b[1];
/** Positive margin means the point lies inside the rectangle. Matches the
 * native Three.js yaw sign convention in circleBoxPenetration. */
export function sourceObbPointMargin(q:FootprintXZ,b:WalkCollisionBox):number{
 const c=Math.cos(b.rotY??0),s=Math.sin(b.rotY??0),x=q[0]-b.cx,z=q[1]-b.cz;
 return Math.min(b.hx-Math.abs(c*x-s*z),b.hz-Math.abs(s*x+c*z));
}
/** A convex near-orthogonal quadrilateral is eligible. Reject concave,
 * self-intersecting, degenerate and unknown contours. The rectangle is fitted
 * by projection of ALL source vertices, then independently checked; convexity
 * guarantees every linear edge lies in it. Fitted-mesh mode also verifies
 * every supplied exact hull vertex. No asset or coordinate leaves this call. */
export function createSourceObb(r:SourceObbRequest):SourceObbResult{
 if(!r||typeof r.id!=='string'||!r.id.trim()||!Number.isFinite(r.floorY)||Math.abs(r.floorY)>1000||
   !['source-trace','fitted-mesh'].includes(r.qualification)||!Array.isArray(r.sourcePolygon)||r.sourcePolygon.length!==4||!r.sourcePolygon.every(finite))return HOLD('invalid source polygon or transform');
 const p=r.sourcePolygon,edges=p.map((a,i)=>edge(a,p[(i+1)%4])),lengths=edges.map(e=>Math.hypot(...e));
 if(lengths.some(l=>l<.005))return HOLD('degenerate edge');
 const turns=edges.map((e,i)=>cross(e,edges[(i+1)%4]));
 if(turns.some(t=>Math.abs(t)<EPS)||!turns.every(t=>Math.sign(t)===Math.sign(turns[0])))return HOLD('concave or self-intersecting contour');
 // Approximation tolerance permits digitised near-rectangles, not arbitrary
 // skew geometry. Projection remains conservative even at the tolerance.
 if(edges.some((e,i)=>Math.abs(dot(e,edges[(i+1)%4])/(lengths[i]*lengths[(i+1)%4]))>.35))return HOLD('not an approximately orthogonal quadrilateral');
 const hull=r.actualMeshHullXZ;
 if(r.qualification==='fitted-mesh'&&(!Array.isArray(hull)||hull.length<3))return HOLD('missing actual mesh hull');
 if(hull!==undefined&&(!Array.isArray(hull)||hull.length<3||hull.length>500000||!hull.every(finite)))return HOLD('invalid actual mesh hull');
 let best:WalkCollisionBox|undefined,bestArea=Infinity;
 for(const e of edges){
  const theta=Math.atan2(e[1],e[0]),c=Math.cos(theta),s=Math.sin(theta),u=p.map(q=>[c*q[0]+s*q[1],-s*q[0]+c*q[1]]);
  const lo=[Math.min(...u.map(q=>q[0])),Math.min(...u.map(q=>q[1]))],hi=[Math.max(...u.map(q=>q[0])),Math.max(...u.map(q=>q[1]))],hx=(hi[0]-lo[0])/2+PAD,hz=(hi[1]-lo[1])/2+PAD;
  const x=(hi[0]+lo[0])/2,z=(hi[1]+lo[1])/2,area=4*hx*hz;
  if(area<bestArea){bestArea=area;best={id:r.id+'/source-obb',cx:c*x-s*z,cz:s*x+c*z,hx,hz,rotY:-theta,minY:r.floorY,maxY:r.floorY+1.55};}
 }
 if(!best||![best.cx,best.cz,best.hx,best.hz,best.rotY].every(Number.isFinite))return HOLD('non-finite enclosure');
 const sourceMargin=Math.min(...p.map(q=>sourceObbPointMargin(q,best!)));
 if(sourceMargin<0)return HOLD('source vertex not contained');
 // Check all mesh points without spread/call-stack growth. The convex box
 // contains their convex hull as soon as every emitted hull vertex is inside.
 let meshMargin=Infinity;
 if(hull)for(const q of hull)meshMargin=Math.min(meshMargin,sourceObbPointMargin(q,best));
 if(hull&&meshMargin<0)return HOLD('actual mesh hull outside source enclosure');
 return {ok:true,box:best,proof:{qualification:r.qualification,sourceVertices:4,sourceEdges:4,actualMeshHullVertices:hull?.length??0,minimumSourceMarginM:sourceMargin,minimumActualMeshMarginM:hull?meshMargin:null,fixedPaddingM:PAD}};
}
