import {isVerifiedLowerGfReleaseGpu,type LowerGfRendererCapabilities} from './lowerGfRendererReleasePolicy';
const eligible=new Set(['g13_lounge','g13_kitchen','g13_bed1','g13_bed2']);
export const isG13WalkReleasePreset=(p:string)=>eligible.has(p);
const exactEntry=['space=lowergf','unit=g13','walk=1','model=project','tod=noon'] as const;
/** One-shot App-owned fresh Building->G13 gallery selection. No URL review flags,
 * no live promotion in an already mounted overview, no reusable route token. */
export function createG13FreshGalleryEntry(){
 let offered:string|null=null;
 return {
  offer(fromBuilding:boolean,project:boolean,rawSearch:string,unit:string,preset:string){
   offered=fromBuilding&&project&&rawSearch===''&&unit==='g13'&&eligible.has(preset)?preset:null;
  },
  consume(preset:string){const admitted=offered===preset;offered=null;return admitted;},
  clear(){offered=null;},
 };
}
/** Narrow public candidate: exact raw canonical direct route OR genuine one-shot
 * fresh gallery selection from bare Building entry. Existing rollback/extra/malformed
 * raw flags remain stock. Actual desktop GPU/r187 and strict session mandatory. */
export function g13WalkRuntimePointReleased(
 href:string,initialRawSearch:string|undefined,cap:LowerGfRendererCapabilities,
 preset:string,walking:boolean,projectUnit:boolean,standardView:boolean,freshGallery:boolean
):boolean{
 if(!eligible.has(preset)||!walking||!projectUnit||!standardView||cap.overview||
    !cap.buildAvailable||cap.revision!=='187'||cap.isMobile||cap.isSoftwareGl||
    !cap.parallelShaderCompile||!Number.isFinite(cap.uniformVectors)||cap.uniformVectors<1024||
    !isVerifiedLowerGfReleaseGpu(cap.gpuName))return false;
 try{
  const url=new URL(href);
  const local=url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname);
  if((!local&&url.protocol!=='https:')||url.pathname!=='/'||url.username||url.password||url.hash)return false;
  const search=initialRawSearch??url.search;
  if(freshGallery&&search==='')return true;
  if(!search.startsWith('?'))return false;
  const parts=search.slice(1).split('&'),required=[...exactEntry,'preset='+preset];
  return parts.length===required.length&&required.every(p=>parts.filter(v=>v===p).length===1);
 }catch{return false;}
}
/** Identical route/Walk lease retirement plus stock for any unproved view context. */
export function createG13WalkRuntimePointLease(admitted:boolean,onRetire:()=>void){
 let active=admitted;
 return {
  admitDraw(currentPreset:string,requestedPreset:string,walking:boolean,disposed:boolean,standardView:boolean){
   if(!active)return false;
   if(disposed||!walking||!standardView||!eligible.has(currentPreset)||!eligible.has(requestedPreset)){
    active=false;onRetire();return false;
   }
   return true;
  },
  get active(){return active;},
 };
}
