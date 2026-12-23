import * as THREE from 'three';
import {northFacadeZ} from '../data/lowerGfPlan';

type LightEntry={object:THREE.Light;type:string;shadow:boolean;layers:number};
type ExchangeEvent={t:number;kind:string;reason?:string;before?:number;after?:number;donorIntensity?:number;donorVisible?:boolean;targetIntensity?:number;targetVisible?:boolean};
const TARGET_SLOT='g13_tv_prop_0';
const CLUSTERS=[[-6.2,2.22,-.1],[1.8,2.22,.1],[7.5,2.22,-.6]] as const;
const P=(o:THREE.Object3D|undefined|null,x:number,y:number,z:number)=>!!o&&o.position.x===x&&o.position.y===y&&o.position.z===z;
const ownPoint=(l:THREE.PointLight|undefined)=>!!l&&l.isPointLight===true&&l.type==='PointLight'&&l.layers.mask===1&&!l.castShadow&&l.children.length===0;
const zero=(l:THREE.PointLight)=>Number.isFinite(l.intensity)&&l.intensity===0;
function visibleLights(scene:THREE.Scene,camera:THREE.Camera):LightEntry[]{
  const out:LightEntry[]=[];
  scene.traverseVisible(o=>{const l=o as THREE.Light;if(l.isLight&&l.layers.test(camera.layers))out.push({object:l,type:l.type,shadow:l.castShadow,layers:l.layers.mask});});
  return out;
}
const pointSet=(v:LightEntry[])=>v.filter(x=>(x.object as THREE.PointLight).isPointLight).map(x=>x.object);
function sameSet(a:THREE.Light[],b:THREE.Light[]){return a.length===b.length&&a.every(x=>b.includes(x));}
function replaceOnly(before:LightEntry[],after:LightEntry[],from:THREE.PointLight,to:THREE.PointLight){
  if(before.length!==after.length)return false;
  const a=before.find(x=>x.object===from),b=after.find(x=>x.object===to);
  if(!a||!b||a.type!==b.type||a.type!=='PointLight'||a.shadow||b.shadow||a.layers!==b.layers)return false;
  return !before.some(x=>x.object===to)&&!after.some(x=>x.object===from)&&
    before.filter(x=>x.object!==from).every(x=>after.some(y=>y.object===x.object&&y.type===x.type&&y.shadow===x.shadow&&y.layers===x.layers));
}
export function createEarlyExteriorSlotExchange({scene,camera,root,exterior,interior,clock=()=>performance.now(),diagnostics=true}:
 {scene:THREE.Scene;camera:THREE.Camera;root:THREE.Group;exterior:readonly THREE.PointLight[];interior:readonly THREE.PointLight[];clock?:()=>number;diagnostics?:boolean}) {
  const donor=exterior[0],east=exterior[1],base=[...interior,...exterior],events:ExchangeEvent[]=[];
  let borrowed:THREE.PointLight|null=null,borrowedSignature:LightEntry[]|null=null,tod:string|null=null,disabledReason:string|null=null,borrows=0,returns=0,restores=0;
  const event=(kind:string,reason?:string,before?:number,after?:number,target?:THREE.PointLight)=>{if(diagnostics&&events.length<128)events.push({t:clock(),kind,reason,before,after,donorIntensity:configured?donor.intensity:undefined,donorVisible:configured?donor.visible:undefined,targetIntensity:target?.intensity,targetVisible:target?.visible});};
  // Exact a4 source identities: two original exterior points, central towpath
  // (not the procedural structure child later hidden by its model) and east;
  // three clustered interior points. Never discover/choose an arbitrary light.
  const sourceIdentity=()=>{
    if(exterior.length!==2||interior.length!==3||new Set(base).size!==5||!base.every(ownPoint)||camera.layers.mask!==1||root.parent!==scene)return false;
    const tow=donor.parent?.parent, eastParent=east.parent;
    const towYaw=-Math.atan2(northFacadeZ(10)-northFacadeZ(-12),22);
    return donor.color.getHex()===0xffa648&&east.color.getHex()===0xffa648&&
      donor.distance===15.5&&donor.decay===1.4&&east.distance===15.5&&east.decay===1.4&&
      P(donor,0,2.98,.48)&&P(east,0,2.98,.48)&&
      P(donor.parent,0,.07,-.68)&&donor.parent?.rotation.y===0&&
      P(tow,-1,-.82,northFacadeZ(-1)-.95)&&tow?.rotation.y===towYaw&&tow?.parent===root&&
      P(eastParent,14.35,-.14,3.65)&&eastParent?.rotation.y===-Math.PI*.68&&eastParent?.parent===root&&
      interior.every((l,i)=>l.parent===root&&P(l,CLUSTERS[i][0],CLUSTERS[i][1],CLUSTERS[i][2])&&l.distance===11.5&&l.decay===1.35);
  };
  const configured=sourceIdentity()&&base.every(l=>l.visible)&&sameSet(pointSet(visibleLights(scene,camera)),base);
  if(!configured)disabledReason='source-identity-or-point-count';
  const daylight=()=>tod==='noon'||tod==='morning';
  function validTarget(light:THREE.PointLight){
    return ownPoint(light)&&light.parent?.userData?.slotId===TARGET_SLOT&&light.parent?.userData?.assetKey==='tv_display'&&
      P(light,0,.36,.28)&&light.distance===3.2&&light.decay===2&&Number.isFinite(light.intensity)&&(light.intensity===0||light.intensity===1.75);
  }
  function restore(reason:string):boolean {
    let changed=false;
    if(borrowed){if(!donor.visible||!borrowed.visible)changed=true;donor.visible=true;borrowed.visible=true;borrowed=null;borrowedSignature=null;if(diagnostics)restores++;event('restore',reason);}
    if(disabledReason===null)disabledReason=reason;
    return changed;
  }
  function setTimeOfDay(key:string){
    tod=key;
    if(!daylight()||(configured&&!zero(donor)))restore('tod-nonzero-or-unsupported');
    else if(borrowed)restore('lighting-update-during-exchange'); // includes same-TOD main-light toggle
  }
  function borrow(light:THREE.PointLight):boolean{
    if(disabledReason||borrowed)return false;
    if(!configured||!daylight()||!sourceIdentity()||!zero(donor)||!donor.visible||!validTarget(light)||light.intensity!==1.75||light.visible){restore('borrow-ineligible');return false;}
    const before=visibleLights(scene,camera);
    if(!sameSet(pointSet(before),base)){restore('unexpected-point-set');return false;}
    // Synchronous change of the two existing light visibility flags only.
    // No render, delay, intensity change, transform or extra light.
    donor.visible=false;light.visible=true;
    const after=visibleLights(scene,camera),expected=base.filter(x=>x!==donor).concat(light);
    if(!replaceOnly(before,after,donor,light)||!sameSet(pointSet(after),expected)){
      donor.visible=true;light.visible=true;restore('shader-count-or-shadow-state');return false;
    }
    borrowed=light;borrowedSignature=after;if(diagnostics)borrows++;event('borrow',undefined,pointSet(before).length,pointSet(after).length,light);return true;
  }
  function returnSlot(light:THREE.PointLight):boolean{
    if(borrowed!==light)return false;
    if(disabledReason||!daylight()||!sourceIdentity()||!zero(donor)||donor.visible||!validTarget(light)||!zero(light)||!light.visible){restore('return-ineligible');return false;}
    const before=visibleLights(scene,camera),expected=base.filter(x=>x!==donor).concat(light);
    if(!sameSet(pointSet(before),expected)||!sameBorrowedSignature(before)){restore('return-point-set');return false;}
    light.visible=false;donor.visible=true;
    const after=visibleLights(scene,camera);
    if(!replaceOnly(before,after,light,donor)||!sameSet(pointSet(after),base)){
      light.visible=true;donor.visible=true;restore('return-shader-count-or-shadow-state');return false;
    }
    borrowed=null;borrowedSignature=null;if(diagnostics)returns++;event('return',undefined,pointSet(before).length,pointSet(after).length,light);return true;
  }
  const sameBorrowedSignature=(actual:LightEntry[])=>!!borrowedSignature&&actual.length===borrowedSignature.length&&borrowedSignature.every(x=>actual.some(y=>x.object===y.object&&x.type===y.type&&x.shadow===y.shadow&&x.layers===y.layers));
  function validate(){
    if(!borrowed)return;
    if(!daylight()||!sourceIdentity()||!zero(donor)||donor.visible||!validTarget(borrowed)||borrowed.intensity!==1.75||!borrowed.visible||
      !sameSet(pointSet(visibleLights(scene,camera)),base.filter(x=>x!==donor).concat(borrowed))||!sameBorrowedSignature(visibleLights(scene,camera)))restore('pre-render-invariant');
  }
  return {configured,borrow,returnSlot,restore,validate,setTimeOfDay,isBorrowed:(light:THREE.PointLight)=>borrowed===light,
    snapshot(){return{configured,disabledReason,tod,borrowed:!!borrowed,borrows,returns,restores,donor:configured?{identity:'central-towpath',visible:donor.visible,intensity:donor.intensity,castShadow:donor.castShadow}:null,events:events.slice()}}};
}
export type EarlyExteriorSlotExchange=ReturnType<typeof createEarlyExteriorSlotExchange>;
