import * as THREE from 'three';
import {useLgfSatinCabinet,type LgfSatinCabinetScope} from './lgfSatinCabinetReview';
export function worktopClearcoatScope(search:string,preset:string):LgfSatinCabinetScope|null{
 const p=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
 const exact=(key:string,value:string)=>p.getAll(key).length===1&&p.get(key)===value&&raw.includes(key+'='+value);
 if(!exact('lgfWorktopClearcoatReview','1')||!exact('space','lowergf')||!exact('model','project')||!exact('preset',preset))return null;
 const u=p.get('unit');
 if(u==='all'&&preset==='lgf_all'&&exact('unit','all')&&exact('walk','0'))return 'all';
 if((u==='g11'||u==='g12'||u==='g13')&&exact('unit',u)&&[u+'_overview',u+'_kitchen',u+'_lounge'].includes(preset)&&exact('walk',preset.endsWith('_overview')?'0':'1'))return u;
 return null;
}
export function useWorktopClearcoat(scope:LgfSatinCabinetScope|null,owner:string,isMobile:boolean,isSoftware:boolean){
 return !isMobile&&!isSoftware&&useLgfSatinCabinet(scope,owner);
}
/** Reflective surface trial on the existing illustrative quartz-like worktops.
 * No new diffuse/texture or geometry; only the stock source finish is admitted. */
export function makeWorktopClearcoat(base:THREE.MeshStandardMaterial){
 if(base.isMeshStandardMaterial!==true||(base as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial||base.color.getHex()!==0xe6e1d8||
 base.roughness!==.26||base.metalness!==.04||base.envMapIntensity!==1.1||!base.map)return null;
 const m=new THREE.MeshPhysicalMaterial();
 THREE.MeshStandardMaterial.prototype.copy.call(m,base);
 // Standard copy sets defines to STANDARD only; restore Physical shader definition.
 m.defines={STANDARD:'',PHYSICAL:''};
 m.clippingPlanes=base.clippingPlanes;
 m.clearcoat=.15;m.clearcoatRoughness=.18;m.name='GFloor_QuartzLike_Worktop_Clearcoat_Review';m.needsUpdate=true;
 return m;
}
