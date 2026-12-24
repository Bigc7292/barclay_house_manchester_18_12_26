import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loftPillow, makeBeddingPileNormal, makeFluffyFootRunner, useG13BedroomSoft, validTeddyMaps, type TeddyMaps } from './g13BedroomSoftReview';

/** Measured fitted GothicBed_01 donor envelope before existing per-slot scale. Not survey. */
export const G13_BED_DONOR_ENVELOPE = [1.4023641937621703, 1.44, 1.915192777180176] as const;
export const G13_BED_NAVY = 0x24354e;
export const G13_BED_WHITE = 0xf2f0e8;
export function g13BedroomStyleRequested(search: string, preset: string): boolean {
  const values = new URLSearchParams(search).getAll('g13BedroomStyleReview');
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset) && values.length === 1 && values[0] === '1' && search.replace(/^\?/, '').split('&').includes('g13BedroomStyleReview=1');
}
export function useG13BedroomStyle(id: string, enabled: boolean): boolean {
  return enabled && (id === 'g13_bed1' || id === 'g13_bed2');
}

type Disposable = {dispose():void};
/** A continuous softly folded sheet, not stacked box geometry. x outer edge curls down;
 * z foot end also hangs down, leaving the mattress and base in the existing envelope. */
function cloth(width: number, zStart: number, zEnd: number, top: number, sideDrop: number, footDrop: number, fold: number) {
  const xs = 36, zs = 40, points: number[] = [], uv: number[] = [], indices: number[] = [];
  for(let j=0;j<=zs;j++) for(let i=0;i<=xs;i++) {
    const u=i/xs,v=j/zs, a=2*u-1, edge=Math.max(0,(Math.abs(a)-.82)/.18);
    const foot=Math.max(0,(v-.92)/.08);
    const x=a*width/2, z=zStart+(zEnd-zStart)*v;
    const ripple=fold*(.60*Math.sin(a*13+.9*Math.sin(v*7))+.40*Math.cos(v*17+a*4));
    const y=top+ripple*(.35+.65*Math.abs(a))-Math.max(sideDrop*edge*edge,footDrop*foot*foot);
    points.push(x,y,z); uv.push(u,v);
  }
  for(let j=0;j<zs;j++)for(let i=0;i<xs;i++){
    const a=j*(xs+1)+i,b=a+1,c=a+xs+1,d=c+1; indices.push(a,c,b,b,c,d);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}

/** Original source-owned style study. One grouped visual mesh keeps the donor's
 * conservative one-mesh collision envelope and real surface ray intersections.
 * No extra image requests, no catalogue or shared material mutations. */
export function makeG13BedroomStyle(id: string, softReview = false): { mesh: THREE.Mesh; resources: Disposable[]; partNames: string[]; applyTeddyMaps?: (maps:TeddyMaps)=>boolean } | null {
  if(!useG13BedroomStyle(id,true)) return null;
  const soft = useG13BedroomSoft(id,softReview);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], partNames: string[] = [];
  const navy=new THREE.MeshPhysicalMaterial({color:G13_BED_NAVY, roughness:.91, metalness:0, sheen:.58,sheenColor:new THREE.Color(0x5e7290),sheenRoughness:.78,specularIntensity:.36});
  navy.name='G13_Original_Navy_Upholstery';
  const white=new THREE.MeshPhysicalMaterial({color:G13_BED_WHITE,roughness:.87,metalness:0,sheen:.52,sheenColor:new THREE.Color(0xffffff),sheenRoughness:.85});
  white.name='G13_Original_White_Bedding';
  const throwMat=navy.clone();throwMat.name='G13_Original_Navy_Throw';throwMat.side=THREE.DoubleSide;throwMat.color.setHex(0x283a57);
  const linen=white.clone();linen.name='G13_Original_Draped_Duvet';linen.side=THREE.DoubleSide;
  const foot=new THREE.MeshStandardMaterial({color:0x504033,roughness:.72});foot.name='G13_Original_Dark_Foot';
  const resources: Disposable[]=[navy,white,throwMat,linen,foot];
  if(soft){
    const pile=makeBeddingPileNormal();resources.push(pile);throwMat.normalMap=pile;throwMat.normalScale.set(.33,.33);throwMat.sheen=.95;throwMat.sheenColor.setHex(0x8094b0);throwMat.sheenRoughness=.9;throwMat.roughness=.96;throwMat.specularIntensity=.22;

  }
  const add=(name:string,geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1));
    geo.applyMatrix4(matrix); const piece=geo.index?geo.toNonIndexed():geo; if(piece!==geo)geo.dispose();
    geometries.push(piece);materials.push(mat);partNames.push(name);
  };
  const round=(w:number,h:number,d:number,r:number)=>new RoundedBoxGeometry(w,h,d,3,r);
  add('Upholstered base',round(1.26,.24,1.77,.055),navy,0,.215,.025);
  for(const x of [-.50,.50])for(const z of [-.67,.70])add('Low foot',round(.08,.095,.08,.019),foot,x,.0475,z);
  add('Headboard backing',round(1.38,1.31,.125,.06),navy,0,.755,-.87);
  for(const side of [-1,1])add('Wing '+side,round(.13,1.15,.28,.055),navy,side*.62,.77,-.75,0,side*-.11);
  for(let i=0;i<7;i++)add('Vertical upholstered channel '+i,round(.161,1.06,.075,.035),navy,(i-3)*.171,.82,-.79);
  add('White mattress',round(1.22,.23,1.64,.063),white,0,.443,.055);
  // Same original base, four pillows and duvet; optional extra accents and
  // thicker foot runner only, per owner feedback. Keep exact original extrema.
  add('White draped duvet',cloth(1.36,-.43,.92,.578,.125,.13,.013),linen);
  for(const side of [-1,1]){
    add('Soft euro pillow '+side,round(.51,.33,.13,.057),white,side*.29,.69,-.66,-.14,side*.03,side*.06);
    add('Soft sleeping pillow '+side,round(.49,.12,.29,.052),white,side*.29,.606,-.48,.115,side*.035);
  }
  if(soft){
    // Offset sizes, seams and rotations avoid a showroom-perfect stack. The
    // original pillows remain behind, and the loose extras sit on the duvet.
    add('Extra ivory loft pillow',loftPillow(.36,.16,.23,3.1),white,-.19,.67,-.21,.15,.23,-.055);
    add('Extra navy loft pillow',loftPillow(.35,.145,.22,6.7),throwMat,.215,.653,-.17,.025,-.17,.044);
    add('Navy foot throw',makeFluffyFootRunner(id==='g13_bed1'?1.2:2.8),throwMat);
  }else{
    add('Navy foot throw',cloth(1.365,.40,.925,.604,.133,.14,.016),throwMat);
  }
  // Merge per material first: one collision mesh, only five material draws.
  const uniqueMaterials=[...new Set(materials)];
  const batches=uniqueMaterials.map(mat=>mergeGeometries(geometries.filter((_,i)=>materials[i]===mat),false));
  for(const g of geometries)g.dispose();
  if(batches.some(g=>!g)){for(const g of batches)g?.dispose();for(const r of resources)r.dispose();return null;}
  const geometry=mergeGeometries(batches as THREE.BufferGeometry[],true);
  for(const g of batches)g?.dispose();
  if(!geometry){for(const r of resources)r.dispose();return null;}
  geometry.computeBoundingBox(); const box=geometry.boundingBox!;const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  if(!size.toArray().every(v=>Number.isFinite(v)&&v>0)){geometry.dispose();for(const r of resources)r.dispose();return null;}
  geometry.translate(-center.x,-box.min.y,-center.z);
  geometry.scale(G13_BED_DONOR_ENVELOPE[0]/size.x,G13_BED_DONOR_ENVELOPE[1]/size.y,G13_BED_DONOR_ENVELOPE[2]/size.z);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();resources.push(geometry);
  const mesh=new THREE.Mesh(geometry,uniqueMaterials);mesh.name='G13_Provisional_Upholstered_Bed';mesh.castShadow=mesh.receiveShadow=true;
  let applied=false;
  const applyTeddyMaps=soft?(maps:TeddyMaps)=>{
    if(applied)return true;if(!validTeddyMaps(maps))return false;
    // Beige scanned pile is tinted toward the existing navy direction; final
    // color remains a visual-review choice, not a calibrated exact textile.
    throwMat.color.setHex(0x556a86);throwMat.map=maps.diffuse;throwMat.normalMap=maps.normal;throwMat.roughnessMap=maps.roughness;
    throwMat.normalScale.set(.85,.85);throwMat.roughness=1;throwMat.needsUpdate=true;applied=true;return true;
  }:undefined;
  return {mesh,resources,partNames,applyTeddyMaps};
}
