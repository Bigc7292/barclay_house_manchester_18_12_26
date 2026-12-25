import * as T from 'three';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
import {typicalShowerPrefetchRequested} from './typicalShowerPrefetch';
type Cap=Parameters<typeof typicalShowerPrefetchRequested>[1];
const ids=['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display'] as const;
type AuthoredId=typeof ids[number];
type Status='reserved'|'progress'|'complete'|'invalid'|'expired'|'departed'|'disposed';
export const POINT_RESERVATION_TIMEOUT_MS=65000;
const family=(id:AuthoredId)=>id==='tb_tv_display'?'tv_display':id==='tb_floor_lamp'?'floor_lamp':id==='tb_dining_pendant'?'dining_pendant':'bedside_lamp';
const finite=(n:number)=>Number.isFinite(n);
const noShadowPoint=(o:T.Object3D):o is T.PointLight=>{const l=o as T.PointLight;return l.isPointLight===true&&!l.castShadow&&l.layers.mask===1&&l.intensity>=0&&l.distance>=0&&l.decay>=0&&[l.intensity,l.distance,l.decay,...l.color.toArray(),...l.position.toArray()].every(finite);};
const visible=(o:T.Object3D)=>{for(let p:T.Object3D|null=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function typicalPointReservationRequested(href:string,cap:Cap){
 try{return typicalShowerPrefetchRequested(href,cap)&&new URL(href).search.slice(1).split('&').filter(x=>x==='typicalPointReservation=1').length===1;}catch{return false;}
}
export function authoredTypicalPointReservationIds(){
 const selected=TWOBED_FURNISHING_PLACEMENTS.filter(p=>['tv_display','floor_lamp','bedside_lamp','dining_pendant'].includes(p.assetKey)).sort((a,b)=>a.id.localeCompare(b.id));
 if(LAMP_POSITIONS.length!==6||selected.length!==ids.length||selected.map(p=>p.id).join()!==ids.join()||selected.some(p=>p.space!=='twobed'||p.assetKey!==family(p.id as AuthoredId)||MASTER_ASSET_CATALOG[p.assetKey].renderMode!==(p.assetKey==='tv_display'?'procedural':'model')))return null;
 return ids;
}
/** Review-only zero-energy count stabilizer for the exact pending real source
 * slots; no shader hooks, clone lights, swaps of live controls, or extra shadows.
 * Each reserve is a non-interactive root-child PointLight black/intensity0,
 * finite far from modeled geometry, and removed only after actual owned source
 * arrives. The final scene is stock. Unknown topology fails closed. */
export function createTypicalPointReservation(scene:T.Scene,root:T.Object3D,exterior:readonly T.PointLight[],authored:readonly T.PointLight[],report:(status:Status,detail:{pending:number;arrived:number;reason?:string})=>void=()=>{}){
 const notify=(status:Status,pending:number,arrived:number,reason?:string)=>{try{report(status,{pending,arrived,reason});}catch{}};
 const actualIds=authoredTypicalPointReservationIds(),originals:T.PointLight[]=[],otherLights:T.Light[]=[];
 scene.traverse(o=>{if((o as T.PointLight).isPointLight)originals.push(o as T.PointLight);else if((o as T.Light).isLight)otherLights.push(o as T.Light);});
 if(!actualIds||root.parent!==scene||!root.visible||authored.length!==0||exterior.length!==6||new Set(exterior).size!==6||originals.length!==6||!originals.every(l=>exterior.includes(l)&&l.parent===scene&&visible(l)&&noShadowPoint(l))||exterior.some((l,i)=>{const [x,y,z]=LAMP_POSITIONS[i];return l.position.x!==x||l.position.y!==y-.15||l.position.z!==z||l.color.getHex()!==0xffaa44||l.intensity!==0||l.distance!==22||l.decay!==1.45;})||otherLights.length!==2||otherLights.filter(l=>l.type==='HemisphereLight'&&!l.castShadow).length!==1||otherLights.filter(l=>l.type==='DirectionalLight'&&l.castShadow).length!==1||otherLights.some(l=>l.parent!==scene||!visible(l))){notify('invalid',0,0,'initial-point-topology');return null;}
 root.updateWorldMatrix(true,false);if(!root.matrixWorld.elements.every(finite)||Math.abs(root.matrixWorld.determinant())<1e-8){notify('invalid',0,0,'root-transform');return null;}
 const rootMatrix=root.matrixWorld.elements.slice(),anchorWorld=new T.Vector3(0,10000,0),local=root.worldToLocal(anchorWorld.clone());if(!local.toArray().every(finite)){notify('invalid',0,0,'zero-placement');return null;}
 const container=new T.Group();container.name='TypicalPendingPointReservation';
 const pending=new Map<AuthoredId,T.PointLight>(),arrived=new Map<AuthoredId,T.PointLight>();
 for(const id of actualIds){const l=new T.PointLight(0x000000,0,id==='tb_tv_display'?3.2:4.2,2);l.name='PendingZeroPoint_'+id;l.castShadow=false;l.position.copy(local);l.userData.pendingPointReservation=id;pending.set(id,l);container.add(l);}
 root.add(container);let enabled=true;
 const allLights=()=>{const out:T.PointLight[]=[];scene.traverse(o=>{if((o as T.PointLight).isPointLight)out.push(o as T.PointLight);});return out;};
 function dispose(status:Status='disposed',reason?:string){if(!enabled)return;enabled=false;container.removeFromParent();for(const light of pending.values())light.removeFromParent();const n=pending.size;pending.clear();notify(status,n,arrived.size,reason);}
 function validate(){
  if(!enabled)return false;
  const expected=[...exterior,...pending.values(),...arrived.values()],all=allLights(),actualOther:T.Light[]=[];scene.traverse(o=>{if((o as T.Light).isLight&&!(o as T.PointLight).isPointLight)actualOther.push(o as T.Light);});root.updateWorldMatrix(true,false);
  if(root.matrixWorld.elements.some((v,i)=>v!==rootMatrix[i])||actualOther.length!==2||!actualOther.every(l=>otherLights.includes(l)&&visible(l)&&l.parent===scene&&l.castShadow===(l.type==='DirectionalLight'))||expected.length!==13||all.length!==13||new Set(expected).size!==13||!all.every(l=>expected.includes(l)&&noShadowPoint(l)&&visible(l))||[...pending].some(([id,l])=>l.parent!==container||l.userData.pendingPointReservation!==id||l.intensity!==0||l.color.getHex()!==0||l.distance!==(id==='tb_tv_display'?3.2:4.2)||l.decay!==2||l.position.distanceTo(local)!==0)){dispose('invalid','exact-active-topology');return false;}
  return true;
 }
 function replace(rawId:string,real:T.PointLight,owner:T.Object3D){
  if(!enabled)return false;const id=rawId as AuthoredId,old=pending.get(id);
  if(!old||arrived.has(id)||real===old||exterior.includes(real)||[...arrived.values()].includes(real)||!noShadowPoint(real)||real.distance!==(id==='tb_tv_display'?3.2:4.2)||real.decay!==2||real.parent!==owner||owner.parent!==root||owner.name!=='AssetSlot_'+id||owner.userData.slotId!==id||owner.userData.assetKey!==family(id)||!visible(real)||id==='tb_tv_display'&&real.intensity!==0||id!=='tb_tv_display'&&real.userData.interactiveLampLight!==true){dispose('invalid','unexpected-mounted-light:'+rawId);return false;}
  // Existing callback has synchronously mounted original real source. Remove
  // exact matched zero reserve before returning or scheduling another draw.
  old.removeFromParent();pending.delete(id);arrived.set(id,real);
  if(!validate())return false;
  if(!pending.size){container.removeFromParent();enabled=false;notify('complete',0,arrived.size);}
  else notify('progress',pending.size,arrived.size);
  return true;
 }
 if(!validate())return null;notify('reserved',pending.size,0);
 return{replace,validate,dispose,get enabled(){return enabled;},get pending(){return pending.size;},get arrived(){return arrived.size;}};
}
