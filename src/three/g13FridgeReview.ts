import * as THREE from 'three';
import type { WalkCollisionBox } from '../utils/walkCollision';

export type G13Compartment = 'fridge' | 'freezer';
export const G13_FRIDGE_OPEN_RAD = -75 * Math.PI/180;
const HINGE_X=-.348, HINGE_Z=.330;
export function g13FridgeRequested(search:string,preset:string) {
  const values=new URLSearchParams(search).getAll('g13FridgeReview');
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&values.length===1&&values[0]==='1'&&search.replace(/^\?/,'').split('&').includes('g13FridgeReview=1');
}

type Tracked={dispose:()=>void};
export interface G13FridgeHandle {
  original: THREE.Mesh[];
  body: THREE.Group;
  doors: Record<G13Compartment,THREE.Group>;
  open: Record<G13Compartment,boolean>;
  openingAngles: Readonly<Record<G13Compartment,number>>;
  movingMeshes: THREE.Mesh[];
  setOpen:(which:G13Compartment,open:boolean)=>void;
  compartmentAt:(point:THREE.Vector3)=>G13Compartment;
  transitionBoxes:()=>WalkCollisionBox[];
  advance:(dt:number,walker:THREE.Vector3|null)=>{changed:boolean;continuing:boolean;completed:boolean};
  sweepClear:(which:G13Compartment,position:THREE.Vector3,radius:number)=>boolean;
}
type Triangle=number[];
// The audited donor is four primitives. Use welded connectivity, not rounded
// world AABBs or material-only splitting; the original steel body and leaves
// share coordinates at the front seam but their bevels remain disconnected.
function components(geo:THREE.BufferGeometry) {
  const p=geo.getAttribute('position'), index=geo.index;
  if(!p||!index)return [];
  const parent=Array.from({length:p.count},(_,i)=>i);
  const find=(i:number):number=>parent[i]===i?i:(parent[i]=find(parent[i]));
  const union=(a:number,b:number)=>{const aa=find(a),bb=find(b);if(aa!==bb)parent[aa]=bb;};
  const seen=new Map<string,number>();
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e6)).join(',');
    const prior=seen.get(key);if(prior!==undefined)union(i,prior);else seen.set(key,i);
  }
  for(let i=0;i<index.count;i+=3){union(index.getX(i),index.getX(i+1));union(index.getX(i),index.getX(i+2));}
  const result=new Map<number,Triangle[]>();
  for(let i=0;i<index.count;i+=3){
    const t=[index.getX(i),index.getX(i+1),index.getX(i+2)], k=find(t[0]);
    if(!result.has(k))result.set(k,[]);
    result.get(k)!.push(t);
  }
  return [...result.values()].map(tris=>{
    const box=new THREE.Box3();
    for(const tri of tris)for(const i of tri)box.expandByPoint(new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i)));
    return {tris,box};
  });
}
function subset(geo:THREE.BufferGeometry,tris:Triangle[]) {
  const g=new THREE.BufferGeometry(), flat=tris.flat();
  for(const name of Object.keys(geo.attributes)){
    const attr=geo.getAttribute(name);
    const a:number[]=[];
    for(const i of flat)for(let c=0;c<attr.itemSize;c++)a.push(attr.getComponent(i,c));
    g.setAttribute(name,new THREE.Float32BufferAttribute(a,attr.itemSize));
  }
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const close=(a:number,b:number)=>Math.abs(a-b)<.00002;
export function createG13FridgeHandle(slot:THREE.Group,track:(r:Tracked)=>void,clipPlane?:THREE.Plane,angles?:Partial<Record<G13Compartment,number>>):G13FridgeHandle|null {
  const openingAngles={fridge:angles?.fridge??G13_FRIDGE_OPEN_RAD,freezer:angles?.freezer??G13_FRIDGE_OPEN_RAD};
  if(Object.values(openingAngles).some(a=>!Number.isFinite(a)||a<G13_FRIDGE_OPEN_RAD||a>-25*Math.PI/180))return null;
  const donor:THREE.Mesh[]=[];
  slot.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&!Array.isArray(m.material))donor.push(m);});
  // Fail closed if provenance/geometry changes. Do not replace another donor.
  if(donor.length!==4||donor.some(m=>m.parent!==donor[0].parent)||!donor[0].parent)return null;
  const byName=new Map(donor.map(m=>[(m.material as THREE.Material).name,m]));
  if(!['Steel','Steel_Polished','Plastic_Black','Rubber'].every(n=>byName.has(n)))return null;
  if(donor.some(m=>!m.position.equals(new THREE.Vector3())||!m.quaternion.equals(new THREE.Quaternion())||!m.scale.equals(new THREE.Vector3(1,1,1))))return null;
  const steel=byName.get('Steel')!, polished=byName.get('Steel_Polished')!;
  const steelParts=components(steel.geometry), handleParts=components(polished.geometry);
  const casing=steelParts.find(c=>close(c.box.min.z,-.330)&&close(c.box.max.z,.275)&&close(c.box.max.y,1.8));
  const lower=steelParts.find(c=>close(c.box.min.y,.065)&&close(c.box.max.y,1.2)&&close(c.box.max.z,.330));
  const upper=steelParts.find(c=>close(c.box.min.y,1.215)&&close(c.box.max.y,1.796)&&close(c.box.max.z,.330));
  if(steelParts.length!==3||handleParts.length!==6||!casing||!lower||!upper)return null;
  const pos=steel.geometry.getAttribute('position');
  const openCase=casing.tris.filter(tri=>!tri.every(i=>pos.getZ(i)>.27499));
  if(openCase.length===casing.tris.length||openCase.length===0)return null;

  const body=new THREE.Group();body.name='G13Fridge_OpenModel';
  const doors={fridge:new THREE.Group(),freezer:new THREE.Group()};
  const movingMeshes:THREE.Mesh[]=[];
  const attach=(g:THREE.BufferGeometry,m:THREE.Material,parent:THREE.Group,moving=false)=>{
    track(g);const mesh=new THREE.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    if(moving)movingMeshes.push(mesh);return mesh;
  };
  const addSubset=(mesh:THREE.Mesh,tris:Triangle[],parent:THREE.Group,moving=false)=>{
    const g=subset(mesh.geometry,tris);
    if(moving)g.translate(-HINGE_X,0,-HINGE_Z);
    return attach(g,mesh.material as THREE.Material,parent,moving);
  };
  addSubset(steel,openCase,body);
  for(const n of ['Plastic_Black','Rubber']){
    const mesh=byName.get(n)!;
    for(const part of components(mesh.geometry))addSubset(mesh,part.tris,body);
  }
  const material=(color:number,roughness:number)=>{
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness:0,clippingPlanes:clipPlane?[clipPlane]:null});
    track(m);return m;
  };
  const liner=material(0xe9e8e0,.55),shelf=material(0xc7d8db,.24),drawer=material(0xe0e7e8,.48),trim=material(0xf5f5ee,.42);
  const box=(name:string,parent:THREE.Group,m:THREE.Material,w:number,h:number,d:number,x:number,y:number,z:number,moving=false)=>{
    const mesh=attach(new THREE.BoxGeometry(w,h,d),m,parent,moving);mesh.name=name;
    mesh.position.set(x-(moving?HINGE_X:0),y,z-(moving?HINGE_Z:0));return mesh;
  };
  // Provisional interior design; casing, door faces, handles and exact
  // normalized envelope come from the existing model, not fabricated survey data.
  box('Liner back',body,liner,.65,1.68,.018,0,.924,-.305);
  for(const x of [-.326,.326])box('Liner side',body,liner,.022,1.68,.575,x,.924,-.015);
  for(const y of [.088,1.206,1.756])box('Liner divider',body,liner,.65,.036,.575,0,y,-.015);
  for(const y of [.42,.68,.94,1.50]){
    box('Shelf',body,shelf,.62,.012,.48,0,y,-.045);
    box('Shelf rim',body,trim,.62,.024,.025,0,y,.195);
  }
  for(const [name,minY,maxY] of [['Crisper',.119,.37],['Freezer drawer',1.25,1.47]] as const){
    const y=(minY+maxY)/2;const h=maxY-minY;
    box(name+' floor',body,drawer,.59,.018,.48,0,minY,-.04);
    box(name+' front',body,drawer,.59,h,.019,0,y,.19);
    for(const x of [-.286,.286])box(name+' side',body,drawer,.018,h,.48,x,y,-.04);
    box(name+' recessed pull',body,trim,.19,.023,.023,0,maxY-.05,.208);
  }
  for(const [which,part] of [['fridge',lower],['freezer',upper]] as const){
    const pivot=doors[which];pivot.name='G13_'+which+'_hinge';pivot.position.set(HINGE_X,0,HINGE_Z);body.add(pivot);
    addSubset(steel,part.tris,pivot,true);
    for(const handle of handleParts)if((which==='fridge')===(handle.box.max.y<1.21))addSubset(polished,handle.tris,pivot,true);
    const lo=part.box.min.y, hi=part.box.max.y;
    box(which+' door liner',pivot,liner,.64,hi-lo-.035,.016,0,(lo+hi)/2,.265,true);
    for(const y of which==='fridge'?[.27,.58,.88]:[1.43]){
      box('Door bin floor',pivot,drawer,.56,.018,.085,0,y,.225,true);
      box('Door bin lip',pivot,trim,.56,.068,.015,0,y+.03,.183,true);
      for(const x of [-.272,.272])box('Door bin end',pivot,drawer,.016,.068,.085,x,y+.03,.225,true);
    }
  }
  donor[0].parent!.add(body);body.visible=false;
  const open={fridge:false,freezer:false};
  const compartments=['fridge','freezer'] as const;
  const motions:Record<G13Compartment,{from:number;to:number;elapsed:number;duration:number}|null>={fridge:null,freezer:null};
  const sweep:Record<G13Compartment,THREE.Box3>={fridge:new THREE.Box3(),freezer:new THREE.Box3()};
  // Scene placement remains fixed throughout this review. Cache full sweep once,
  // expand slightly to cover the angular sample interval; no per-frame geometry scan.
  for(const which of compartments){
    const pivot=doors[which];
    for(let i=0;i<=75;i++){pivot.rotation.y=openingAngles[which]*i/75;pivot.updateWorldMatrix(true,true);sweep[which].union(new THREE.Box3().setFromObject(pivot));}
    sweep[which].expandByScalar(.005);pivot.rotation.y=0;pivot.updateWorldMatrix(true,true);
  }
  const sweepClear=(which:G13Compartment,position:THREE.Vector3,radius:number)=>{
    const b=sweep[which];
    return position.x<b.min.x-radius||position.x>b.max.x+radius||position.z<b.min.z-radius||position.z>b.max.z+radius;
  };
  const syncVisibility=()=>{
    body.visible=open.fridge||open.freezer||motions.fridge!==null||motions.freezer!==null;
    for(const m of donor)m.visible=!body.visible;
  };
  const setOpen=(which:G13Compartment,value:boolean)=>{
    if(open[which]===value)return;
    open[which]=value;
    const from=doors[which].rotation.y,to=value?openingAngles[which]:0;
    motions[which]={from,to,elapsed:0,duration:Math.max(.08,.42*Math.abs(to-from)/Math.abs(openingAngles[which]))};
    syncVisibility();
  };
  const transitionBoxes=()=>compartments.filter(which=>motions[which]!==null).map(which=>{
    const b=sweep[which];return {id:slot.name+'_'+which+'_sweep',cx:(b.min.x+b.max.x)/2,cz:(b.min.z+b.max.z)/2,hx:(b.max.x-b.min.x)/2,hz:(b.max.z-b.min.z)/2};
  });
  const advance=(dt:number,walker:THREE.Vector3|null)=>{
    let changed=false,continuing=false,completed=false;
    for(const which of compartments){
      const motion=motions[which];if(!motion)continue;
      // Continuous per-frame clearance. If navigation unexpectedly placed the
      // walker in the reserved sweep, pause rather than moving into the walker.
      if(walker&&!sweepClear(which,walker,.36))continue;
      motion.elapsed+=Math.min(.1,Math.max(0,dt));
      const t=Math.min(1,motion.elapsed/motion.duration), eased=t*t*(3-2*t);
      doors[which].rotation.y=motion.from+(motion.to-motion.from)*eased;
      doors[which].updateWorldMatrix(true,true);changed=true;
      if(t===1){motions[which]=null;completed=true;}else continuing=true;
    }
    syncVisibility();
    return {changed,continuing,completed};
  };
  const compartmentAt=(point:THREE.Vector3):G13Compartment=>donor[0].parent!.worldToLocal(point.clone()).y>=1.2075?'freezer':'fridge';
  return {original:donor,body,doors,open,openingAngles,movingMeshes,setOpen,compartmentAt,sweepClear,transitionBoxes,advance};
}
