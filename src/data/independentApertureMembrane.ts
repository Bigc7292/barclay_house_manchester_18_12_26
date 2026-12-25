import * as T from 'three';
import type {XZ} from './independentLayout';
type FaceSegment={a:XZ;b:XZ};
const lineDist=(p:XZ,a:XZ,b:XZ)=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/Math.max(1e-15,Math.hypot(b[0]-a[0],b[1]-a[1]));
/** Source polygon topology may contain a hole whose long sides coincide with
 * its outer boundary to machine precision. Earcut caps are fine but Extrude
 * emits duplicate, zero-thickness vertical membranes. Only those coincident
 * edge spans are eligible for repair; true finite wall thickness untouched. */
export function exactMembraneSegments(outer:readonly XZ[],holes:readonly (readonly XZ[])[]):FaceSegment[]{
 const out:FaceSegment[]=[],rings=[outer,...holes];for(let ri=0;ri<rings.length;ri++){const h=rings[ri];for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])<.00001)continue;
 for(let rj=0;rj<rings.length;rj++){if(ri===rj)continue;const other=rings[rj];for(let j=0;j<other.length;j++){const x=other[j],y=other[(j+1)%other.length],dx=y[0]-x[0],dz=y[1]-x[1],l2=dx*dx+dz*dz;if(l2<1e-12)continue;const t=(p:XZ)=>((p[0]-x[0])*dx+(p[1]-x[1])*dz)/l2;if(lineDist(a,x,y)<1e-8&&lineDist(b,x,y)<1e-8&&t(a)>=-1e-8&&t(a)<=1+1e-8&&t(b)>=-1e-8&&t(b)<=1+1e-8){const same=(p:XZ,q:XZ)=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8;if(!out.some(z=>same(z.a,a)&&same(z.b,b)||same(z.a,b)&&same(z.b,a)))out.push({a,b});break}}}
 }}return out
}
type Vertex={p:number[];n:number[];uv:number[]};
function clip(poly:Vertex[],t:(v:Vertex)=>number,bound:number,keepAbove:boolean){const result:Vertex[]=[];const inside=(q:number)=>keepAbove?q>=bound-1e-9:q<=bound+1e-9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ta=t(a),tb=t(b),ia=inside(ta),ib=inside(tb);if(ia)result.push(a);if(ia!==ib){const k=(bound-ta)/(tb-ta),mix=(x:number[],y:number[])=>x.map((v,j)=>v+(y[j]-v)*k);result.push({p:mix(a.p,b.p),n:mix(a.n,b.n),uv:mix(a.uv,b.uv)})}}return result}
export function repairExactMembrane(g:T.BufferGeometry,outer:readonly XZ[],holes:readonly (readonly XZ[])[]):{geometry:T.BufferGeometry;segments:number;affectedTriangles:number}{
 const segments=exactMembraneSegments(outer,holes);if(!segments.length)return{geometry:g,segments:0,affectedTriangles:0};
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv');if(g.index||!p||!n||!uv)throw Error('Unexpected exact extrusion vertex layout');const pos:number[]=[],norm:number[]=[],tex:number[]=[];let count=0;const emit=(v:Vertex)=>{pos.push(...v.p);norm.push(...v.n);tex.push(...v.uv)};
 for(let i=0;i<p.count;i+=3){const tri=[i,i+1,i+2].map(j=>({p:[p.getX(j),p.getY(j),p.getZ(j)],n:[n.getX(j),n.getY(j),n.getZ(j)],uv:[uv.getX(j),uv.getY(j)]}));let polys=[tri],changed=false;
 for(const s of segments){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l2=dx*dx+dz*dz,t=(v:Vertex)=>((v.p[0]-s.a[0])*dx+(v.p[2]-s.a[1])*dz)/l2;
 // Only exact vertical extrusion side triangles whose XZ points lie on
 // coincident source line. Caps and perpendicular jambs unaffected.
 if(tri.some(v=>Math.abs(v.n[1])>.001||lineDist([v.p[0],v.p[2]],s.a,s.b)>2e-6))continue;
 if(Math.min(...tri.map(t))>=1-1e-8||Math.max(...tri.map(t))<=1e-8||Math.max(...tri.map(t))-Math.min(...tri.map(t))<1e-8)continue;
 count++;changed=true;polys=polys.flatMap(q=>[clip(q,t,0,false),clip(q,t,1,true)].filter(z=>z.length>=3))
 }
 if(!changed){tri.forEach(emit);continue}for(const q of polys)for(let j=1;j+1<q.length;j++){const a=q[0],b=q[j],c=q[j+1],va=new T.Vector3(...b.p as [number,number,number]).sub(new T.Vector3(...a.p as [number,number,number])),vb=new T.Vector3(...c.p as [number,number,number]).sub(new T.Vector3(...a.p as [number,number,number]));if(va.cross(vb).lengthSq()<1e-18)continue;emit(a);emit(b);emit(c)}
 }
 const fixed=new T.BufferGeometry();fixed.setAttribute('position',new T.Float32BufferAttribute(pos,3));fixed.setAttribute('normal',new T.Float32BufferAttribute(norm,3));fixed.setAttribute('uv',new T.Float32BufferAttribute(tex,2));fixed.computeBoundingBox();fixed.computeBoundingSphere();return{geometry:fixed,segments:segments.length,affectedTriangles:count}
}
