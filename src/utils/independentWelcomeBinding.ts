import * as T from 'three';
import {createWelcomeTv, type WelcomeTvState} from './welcomeTv';
import type {FurnishedAction} from '../data/independentFurnishingPreview';
type PlayerDeps=Parameters<typeof createWelcomeTv>[0];
export const independentWelcomeRequested=(search:string)=>{const v=new URLSearchParams(search).getAll('independentWelcomeTvReview');return v.length===1&&v[0]==='1'};
export const INDEPENDENT_SCREEN_MATERIAL='TV_SCREEN_OFF glass (independent runtime)';
/** Exact private semantic binding, fail closed: never light static casing or shared hob glass. */
export function independentWelcomeTarget(actions:FurnishedAction[],meshes:T.Mesh[]){
 const candidates=actions.filter(a=>a.kind==='tv-channel'&&a.owner==='tv-console'&&a.id==='TV_SCREEN_OFF');
 if(candidates.length!==1)throw Error('Independent Welcome TV owner binding HOLD');
 const action=candidates[0],screen=action.object;
 if(!(screen instanceof T.Mesh)||screen.name!=='TV_SCREEN_OFF'||screen.children.length||Array.isArray(screen.material)||!(screen.material instanceof T.MeshStandardMaterial)||screen.material.name!==INDEPENDENT_SCREEN_MATERIAL)throw Error('Independent Welcome TV screen material HOLD');
 if(meshes.filter(m=>m===screen).length!==1||meshes.some(m=>m!==screen&&(Array.isArray(m.material)?m.material.includes(screen.material):m.material===screen.material)))throw Error('Independent Welcome TV material isolation HOLD');
 return {action,screen,material:screen.material};
}
export function createIndependentWelcomeTexture(){
 // Same approved Welcome artwork, authored canvas, no image or music fetch.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Welcome texture unavailable');
 const grad=ctx.createLinearGradient(0,0,512,288);grad.addColorStop(0,'#102335');grad.addColorStop(1,'#08131d');
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,288);ctx.strokeStyle='#d2b67c';ctx.lineWidth=2;ctx.strokeRect(22,22,468,244);
 ctx.textAlign='center';ctx.fillStyle='#e7cd95';ctx.font='500 25px system-ui, sans-serif';ctx.fillText('Welcome to',256,100);
 ctx.fillStyle='#f8f4e9';ctx.font='600 43px system-ui, sans-serif';ctx.fillText('Barclay House',256,155);
 ctx.fillStyle='#d0d6d8';ctx.font='17px system-ui, sans-serif';ctx.fillText('Manchester',256,199);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function createIndependentWelcomeBinding(actions:FurnishedAction[],meshes:T.Mesh[],roomAllowed:()=>boolean,deps:Omit<PlayerDeps,'onState'> & {onState:(s:WelcomeTvState)=>void;createTexture?:()=>T.Texture}){
 const {action,material}=independentWelcomeTarget(actions,meshes);
 const off={map:material.map,emissiveMap:material.emissiveMap,color:material.color.clone(),emissive:material.emissive.clone(),intensity:material.emissiveIntensity};
 let texture:T.Texture|null=null,disposed=false;
 const restore=()=>{material.map=off.map;material.emissiveMap=off.emissiveMap;material.color.copy(off.color);material.emissive.copy(off.emissive);material.emissiveIntensity=off.intensity;material.needsUpdate=true;action.open=false};
 const controller=createWelcomeTv({...deps,onState:state=>{
  if(disposed)return;
  if(state.powered){material.map=texture;material.emissiveMap=texture;material.color.setHex(0xffffff);material.emissive.setHex(0xffffff);material.emissiveIntensity=1.1;material.needsUpdate=true;action.open=true}
  else restore();
  deps.onState(state);
 }});
 return {action,getState:controller.getState,
  toggle:(trusted:boolean)=>{if(disposed||!trusted||!roomAllowed())return false;if(!controller.isPowered()&&!texture){try{texture=(deps.createTexture??createIndependentWelcomeTexture)()}catch{return false}}void controller.toggle();return true},
  checkRoom:()=>{if(controller.isPowered()&&!roomAllowed())controller.stop()},
  stop:()=>{if(controller.isPowered())controller.stop()},
  dispose:()=>{if(disposed)return;disposed=true;controller.dispose();restore();texture?.dispose();texture=null},
 };
}
