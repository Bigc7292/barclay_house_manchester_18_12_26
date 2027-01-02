import * as THREE from 'three';
import { configureCoffeeTexture } from './g13CoffeeStyle';

export function g11SatinCabinetRequested(search:string,preset:string) {
  const values=new URLSearchParams(search).getAll('g11SatinCabinetReview');
  return preset.startsWith('g11_') && values.length===1 && values[0]==='1' &&
    search.replace(/^\?/,'').split('&').includes('g11SatinCabinetReview=1');
}
/** Only the two pre-existing door fronts of the G11 south (hob) run. */
export const useG11SatinCabinet=(enabled:boolean,id:string)=>enabled&&id==='g11_kitchen_south';

export const G11_SATIN_CABINET_MAPS = {
  normal:'/review-g11-satin-cabinet/veneer-micronormal-512.webp',
  roughness:'/review-g11-satin-cabinet/veneer-satin-roughness-512.webp',
} as const;
export type CabinetMapRole=keyof typeof G11_SATIN_CABINET_MAPS;

/** Inspect the actual unmodified stock extruded door front. Its default
 * WorldUVGenerator projects local x (u) and negative local y (v) in metres.
 * Only a supported nondegenerate planar front qualifies. No UV write. */
export function validCabinetFrontMetricUv(geo:THREE.BufferGeometry) {
  const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv'),norm=geo.getAttribute('normal');
  if(!pos||!uv||!norm||pos.count!==uv.count||pos.count!==norm.count||geo.index) return false;
  let zMax=-Infinity;
  for(let i=0;i<pos.count;i++)zMax=Math.max(zMax,pos.getZ(i));
  let originU:number|undefined,originV:number|undefined;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,n=0;
  for(let i=0;i<pos.count;i++){
    if(Math.abs(pos.getZ(i)-zMax)>1e-4||norm.getZ(i)<.99)continue;
    const x=pos.getX(i),y=pos.getY(i),u=uv.getX(i)-x,v=uv.getY(i)+y;
    if(![x,y,u,v].every(Number.isFinite))return false;
    if(originU===undefined){originU=u;originV=v;}
    if(Math.abs(u-originU)>2e-5||Math.abs(v-originV!)>2e-5)return false;
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++;
  }
  return n>=6&&maxX-minX>.25&&maxY-minY>.5;
}

export function createG11SatinCabinetGate(material:THREE.MeshStandardMaterial,
  maxAnisotropy:number,isDisposed:()=>boolean,onReady:()=>void) {
  let state:'pending'|'ready'|'fallback'|'disposed'='pending';
  let maps:Partial<Record<CabinetMapRole,THREE.Texture>>={};
  material.userData.g11SatinCabinetStatus=state;
  const fail=()=>{
    if(state!=='pending'||isDisposed())return;
    state='fallback'; maps={};material.userData.g11SatinCabinetStatus=state;
  };
  const loaded=(role:CabinetMapRole,texture:THREE.Texture)=>{
    if(state!=='pending'||isDisposed()||maps[role])return;
    const image=texture.image as {naturalWidth?:number;naturalHeight?:number;width?:number;height?:number}|undefined;
    if(!image||(image.naturalWidth??image.width)!==512||(image.naturalHeight??image.height)!==512){fail();return;}
    // Preserve stock geometry's physical 1 UV-unit per metre; the verified
    // donor veneer tile is 1m. Noncolor maps only, no new wood diffuse.
    configureCoffeeTexture(texture,role,maxAnisotropy);
    maps[role]=texture;
    if(maps.normal&&maps.roughness){
      material.normalMap=maps.normal;
      material.roughnessMap=maps.roughness;
      material.normalScale.set(.18,.18);
      material.roughness=.58;
      material.metalness=0;
      material.needsUpdate=true;
      state='ready'; maps={};material.userData.g11SatinCabinetStatus=state;onReady();
    }
  };
  return {loaded,fail,dispose(){state='disposed';maps={};}};
}
