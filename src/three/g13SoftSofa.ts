import { sculptGrid, sculptUpholsteryPoint, type SculptUpholsteryRole } from './g13SculptedUpholstery';
import * as THREE from 'three';
import { G13_LINEN_TILE_M, g13DarkLinenRequested } from './g13ScannedLinen';

export function g13SoftSofaRequested(search:string,preset:string){
  const flags=new URLSearchParams(search).getAll('g13SoftSofaReview');
  const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
  const canonical=/^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&q.getAll('space').length===1&&q.get('space')==='lowergf'&&raw.includes('space=lowergf')&&q.getAll('unit').length===1&&q.get('unit')==='g13'&&raw.includes('unit=g13');
  // Existing legacy direct Lounge canary remains available; widening to other rooms requires canonical G13 identity.
  const legacyLounge=preset==='g13_lounge'&&!q.has('space')&&!q.has('unit');
  return (canonical||legacyLounge)&&g13DarkLinenRequested(search,preset)&&flags.length===1&&flags[0]==='1'&&search.replace(/^\?/,'').split('&').includes('g13SoftSofaReview=1');
}
export function g13SculptedSofaRequested(search:string,preset:string){
  const q=new URLSearchParams(search),flags=q.getAll('g13SculptedSofaReview'),raw=search.replace(/^\?/,'').split('&');
  return g13SoftSofaRequested(search,preset)&&q.getAll('space').length===1&&q.get('space')==='lowergf'&&raw.includes('space=lowergf')&&q.getAll('unit').length===1&&q.get('unit')==='g13'&&raw.includes('unit=g13')&&flags.length===1&&flags[0]==='1'&&raw.includes('g13SculptedSofaReview=1');
}
export const isG13SoftCollisionProxy=(o:THREE.Object3D)=>o.userData.g13SoftCollisionProxy===true;
export const isG13SoftVisual=(o:THREE.Object3D)=>o.userData.g13SoftVisual===true;
export function g13SoftPickColliders(colliders:THREE.Object3D[],visuals:THREE.Object3D[]){
  return visuals.length?colliders.filter(o=>!isG13SoftCollisionProxy(o)).concat(visuals):colliders;
}

export type SoftRole=SculptUpholsteryRole;
export const SOFT_GRID=14;
interface Plane {normal:THREE.Vector3;offset:number}
/** Convex source RoundedBox triangles are the conservative visual hull. Keep
 * all original colliders as-is; new shapes are inside those actual planes. */
export function softHullPlanes(geo:THREE.BufferGeometry):Plane[]{
  const p=geo.getAttribute('position'),index=geo.index,planes:Plane[]=[],keys=new Set<string>();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
  const count=index?.count??p.count;
  for(let i=0;i<count;i+=3){
    a.fromBufferAttribute(p,index?index.getX(i):i);b.fromBufferAttribute(p,index?index.getX(i+1):i+1);c.fromBufferAttribute(p,index?index.getX(i+2):i+2);
    const normal=new THREE.Vector3().crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));
    if(normal.lengthSq()<1e-18)continue;normal.normalize();let offset=normal.dot(a);
    if(offset<0){normal.negate();offset=-offset;}
    const k=[...normal.toArray(),offset].map(x=>Math.round(x*1e7)).join(',');
    if(!keys.has(k)){keys.add(k);planes.push({normal,offset});}
  }
  return planes;
}
function contain(v:THREE.Vector3,planes:readonly Plane[]){
  let t=1;for(const h of planes){const d=h.normal.dot(v);if(d>h.offset&&d>0)t=Math.min(t,h.offset/d);}
  return v.multiplyScalar(t);
}
export function softSofaRole(name:string,sculpt=false):SoftRole|null{
  if(sculpt&&name==='Sofa_Upholstered_Base')return 'base';
  if(sculpt&&name==='Sofa_Back_Frame')return 'frame';
  if(/^Sofa_Seat_[LR]$/.test(name))return 'seat';
  if(/^Sofa_Back_Cushion_[LR]$/.test(name))return 'back';
  if(/^Sofa_Arm_[LR]$/.test(name))return 'arm';
  if(/^Sofa_Scatter_[LR]$/.test(name))return 'scatter';
  return null;
}
function puffySurface(half:THREE.Vector3,planes:readonly Plane[],role:SoftRole,side:number,d:THREE.Vector3,sculpt=false){
  if(sculpt)return contain(sculptUpholsteryPoint(half,role,side,d),planes).multiplyScalar(.9995);
  // Broad stuffed panel (not sphere), with rolled sides and a small smooth
  // asymmetric compression where sewn fabric is loaded. No random noise.
  const e={seat:4.4,back:3.8,arm:3.7,scatter:2.75,base:4.4,frame:3.8}[role];
  const a=d.clone().divideScalar(Math.max(Math.abs(d.x),Math.abs(d.y),Math.abs(d.z)));
  const q=a.clone().multiplyScalar(Math.pow(Math.pow(Math.abs(a.x),e)+Math.pow(Math.abs(a.y),e)+Math.pow(Math.abs(a.z),e),-1/e)).multiply(half);
  const gauss=(x:number,width:number)=>Math.exp(-x*x/(width*width));
  const gap=role==='seat'?.006*gauss(a.x-side*.45,.16)*gauss(a.z-.66,.28)*Math.max(0,a.y)**2:
    role==='back'?.007*gauss(a.x+side*.53,.18)*gauss(a.y+.58,.24)*Math.max(0,a.z)**2:
    role==='arm'?.004*gauss(a.z-side*.36,.30)*Math.max(0,a.y)**2:
    .006*gauss(a.x-side*.38,.23)*gauss(a.y+.40,.38)*Math.max(0,a.z)**2;
  contain(q,planes);
  if(gap>0)q.multiplyScalar(Math.max(0,1-gap/Math.max(q.length(),.01)));
  // A tiny hull inset allows stitch vertices to stay inside the source envelope.
  return q.multiplyScalar(.9995);
}
function smoothNormalsAcrossCharts(g:THREE.BufferGeometry,keys:string[]){
  const p=g.getAttribute('position'),idx=g.index!,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
  const sum=new Map<string,THREE.Vector3>();
  for(let i=0;i<idx.count;i+=3){const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];a.fromBufferAttribute(p,ids[0]);b.fromBufferAttribute(p,ids[1]);c.fromBufferAttribute(p,ids[2]);const n=new THREE.Vector3().crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));for(const k of ids.map(id=>keys[id])){let s=sum.get(k);if(!s){s=new THREE.Vector3();sum.set(k,s);}s.add(n);}}
  const normals=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const n=sum.get(keys[i])!.clone().normalize();n.toArray(normals,i*3);}g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
}
/** Build a smooth six-chart visual shell from the old structural part. The
 * chart source grid retains UV correspondence; create physically scaled UVs
 * below only after maps are ready. */
export function makeG13SoftShell(source:THREE.Mesh,role:SoftRole,sculpt=false){
  source.geometry.computeBoundingBox();const bb=source.geometry.boundingBox!,half=bb.getSize(new THREE.Vector3()).multiplyScalar(.5),planes=softHullPlanes(source.geometry),side=source.name.endsWith('_L')?-1:1;
  const gridSegments=sculpt?sculptGrid(role):SOFT_GRID;
  const sourceGrid=new THREE.BoxGeometry(2,2,2,gridSegments,gridSegments,gridSegments),p=sourceGrid.getAttribute('position'),uv=sourceGrid.getAttribute('uv');
  const keys:string[]=[];
  for(let i=0;i<p.count;i++){const d=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i));keys.push(d.toArray().map(v=>Math.round(v*1e6)).join(','));const q=puffySurface(half,planes,role,side,d,sculpt);p.setXYZ(i,q.x,q.y,q.z);}
  smoothNormalsAcrossCharts(sourceGrid,keys);p.needsUpdate=true;
  // Lengths measured along each deformed chart row/column in fitted model
  // metres (rotation included). Adjacent chart seams are intended seams.
  source.updateWorldMatrix(true,false);
  const n=gridSegments+1,chartSize=n*n,metric=new Float32Array(p.count*2);
  const v=(i:number)=>new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(source.matrixWorld);
  for(let face=0;face<6;face++){
    const grid:number[][]=Array.from({length:n},()=>Array(n).fill(-1));
    for(let i=face*chartSize;i<(face+1)*chartSize;i++)grid[Math.round(uv.getY(i)*gridSegments)][Math.round(uv.getX(i)*gridSegments)]=i;
    for(let y=0;y<n;y++){let sum=0;for(let x=0;x<n;x++){const i=grid[y][x];if(x)sum+=v(i).distanceTo(v(grid[y][x-1]));metric[i*2]=sum/G13_LINEN_TILE_M[0];}}
    for(let x=0;x<n;x++){let sum=0;for(let y=0;y<n;y++){const i=grid[y][x];if(y)sum+=v(i).distanceTo(v(grid[y-1][x]));metric[i*2+1]=sum/G13_LINEN_TILE_M[1];}}
  }
  // Record a secondary vertex attribute (not a texture or network asset) for
  // the later scanned-map switch. Default procedural UV stays normalized.
  sourceGrid.setAttribute('softMetricUv',new THREE.BufferAttribute(metric,2));sourceGrid.computeBoundingBox();sourceGrid.computeBoundingSphere();
  const geometry=sculpt?sourceGrid:sourceGrid.toNonIndexed();if(!sculpt)sourceGrid.dispose();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return{geometry,half,planes,role,side,sculpt};
}
export function applyG13SoftMetricUv(mesh:THREE.Mesh){
  if(mesh.userData.scannedLinenMetricUv)return true;
  const metric=mesh.geometry.getAttribute('softMetricUv'),uv=mesh.geometry.getAttribute('uv');if(!metric||!uv||metric.count!==uv.count)return false;
  const hash=[...mesh.name].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
  for(let i=0;i<uv.count;i++)uv.setXY(i,metric.getX(i)+(hash%97)/97,metric.getY(i)+((hash>>>8)%89)/89);
  uv.needsUpdate=true;mesh.userData.scannedLinenMetricUv=true;return true;
}
/** Continuous narrow stitched piping actually follows the lofted shell, not
 * a straight rectangular loop. Clamp all tube vertices to source hull. */
export function makeG13SoftSeam(shape:ReturnType<typeof makeG13SoftShell>){
  const {half,planes,role,side,sculpt}=shape;
  const points:THREE.Vector3[]=[];
  const segments=sculpt?76:56;
  for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a);
    const d=role==='seat'||role==='base'?new THREE.Vector3(c,sculpt?.60:.28,s):role==='arm'?new THREE.Vector3(side*.45,c,s):new THREE.Vector3(c,s,sculpt?.32:.23);
    // Leave the stitch center pressed into the fabric, not floating above it.
    const p=puffySurface(half,planes,role,side,d,sculpt);p.multiplyScalar(Math.max(0,1-.0005/Math.max(.01,p.length())));points.push(p);
  }
  const curve=new THREE.CatmullRomCurve3(points,true,'centripetal');
  const geometry=new THREE.TubeGeometry(curve,segments,sculpt?.00145:.00125,4,true),pos=geometry.getAttribute('position');
  // For deeply tailored panels, the analytic crease curve and final triangle
  // surface can differ by a few mm. Project each ring center onto that actual
  // indexed surface, preserving the narrow tube rather than floating it.
  if(sculpt){
    const mat=new THREE.MeshBasicMaterial(),shell=new THREE.Mesh(shape.geometry,mat),ray=new THREE.Raycaster();
    shell.updateMatrixWorld(true);
    for(let ring=0;ring<=segments;ring++){
      const c=curve.getPointAt(ring/segments),dir=c.clone().normalize();ray.set(dir.clone().multiplyScalar(3),dir.clone().negate());
      const hit=ray.intersectObject(shell,false)[0];if(!hit)continue;
      const delta=hit.point.clone().addScaledVector(dir,-.00045).sub(c);
      for(let j=0;j<=4;j++){const i=ring*5+j,p=new THREE.Vector3().fromBufferAttribute(pos,i).add(delta);pos.setXYZ(i,p.x,p.y,p.z);}
    }
    mat.dispose();
  }
  for(let i=0;i<pos.count;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i);contain(p,planes);pos.setXYZ(i,p.x,p.y,p.z);}
  pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}
