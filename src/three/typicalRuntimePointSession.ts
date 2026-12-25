import * as T from 'three';
import {LAMP_POSITIONS,INTERIOR_PRESETS} from '../data/barclayGeo';
import {TWOBED_FURNISHING_PLACEMENTS,MASTER_ASSET_CATALOG} from '../data/furnishingManifest';
import {createGuardedRuntimePointSession,type RuntimePointNotice} from './typicalRuntimePointGuardedSession';

/** Exact standalone direct Walk or Dollhouse entry on local desktop physical GPU.
 * Once mounted, the scope remains through Walk/Orbit, ceiling and light changes;
 * the per-frame guard always revalidates actual source objects and camera. */
export function typicalRuntimePointRequested(href:string,cap:{isMobile:boolean;isSoftwareGl:boolean;uniformVectors:number;preset:string;walk:boolean;unifiedOutputBuild?:boolean;nestedOutputBuild?:boolean;opaqueOutputBuild?:boolean}){
 if(cap.isMobile||cap.isSoftwareGl||!Number.isFinite(cap.uniformVectors)||cap.uniformVectors<256)return false;
 try{
  const u=new URL(href),q=u.searchParams;
  if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/'||u.username||u.password||u.hash)return false;
  const preset=q.get('preset'),walk=q.get('walk'),tod=q.get('tod');
  if(preset!==cap.preset||walk!==(cap.walk?'1':'0')||!preset||!Object.hasOwn(INTERIOR_PRESETS,preset)||
   (preset==='interior')===cap.walk||!['morning','noon','golden','night'].includes(tod??''))return false;
  const expected=['space=interior','model=project','typicalRuntimePoints=1',`preset=${preset}`,`walk=${walk}`,`tod=${tod}`];
  if(q.has('typicalUnifiedOutput')){if(!cap.unifiedOutputBuild||q.get('typicalUnifiedOutput')!=='1')return false;expected.push('typicalUnifiedOutput=1');}
  if(q.has('typicalNestedOutput')){if(!cap.unifiedOutputBuild||!cap.nestedOutputBuild||q.get('typicalUnifiedOutput')!=='1'||q.get('typicalNestedOutput')!=='1')return false;expected.push('typicalNestedOutput=1');}
  if(q.has('typicalOpaqueOutput')){if(!cap.unifiedOutputBuild||!cap.nestedOutputBuild||!cap.opaqueOutputBuild||q.get('typicalUnifiedOutput')!=='1'||q.get('typicalNestedOutput')!=='1'||q.get('typicalOpaqueOutput')!=='1')return false;expected.push('typicalOpaqueOutput=1');}
  if(q.get('mode')==='pro')expected.push('mode=pro');else if(q.has('mode'))return false;
  const raw=u.search.slice(1).split('&');
  return raw.length===expected.length&&expected.every(part=>raw.filter(r=>r===part).length===1);
 }catch{return false;}
}

/** Exact actual runtime families owned by typical apartment placements. The
 * desktop and mobile GLB + all 63 possible catalogue primary/alternate donors
 * contain zero punctual lights; progressive lamp/TV handles are the only
 * other points after the six permanent exterior street points. */
export function expectedTypicalRuntimeLightIds(){
 const lamps=TWOBED_FURNISHING_PLACEMENTS.filter(p=>['floor_lamp','bedside_lamp','dining_pendant'].includes(p.assetKey)&&MASTER_ASSET_CATALOG[p.assetKey].renderMode==='model').map(p=>p.id).sort();
 const tv=TWOBED_FURNISHING_PLACEMENTS.filter(p=>p.assetKey==='tv_display').map(p=>p.id).sort();
 return {lamps,tv};
}
export function expectedTypicalMirrorIds(){return TWOBED_FURNISHING_PLACEMENTS.filter(p=>['wall_mirror_full','wall_mirror_bath'].includes(p.assetKey)).map(p=>p.id).sort();}
export function createTypicalRuntimePointSession(report:(notice:RuntimePointNotice)=>void){
 const {lamps,tv}=expectedTypicalRuntimeLightIds(),mirrorIds=expectedTypicalMirrorIds();
 if(mirrorIds.join('/')!=='tb_bath_mirror/tb_bed1_mirror/tb_bed2_mirror/tb_hall_mirror'||lamps.length!==6||tv.length!==1||LAMP_POSITIONS.length!==6||T.REVISION!=='187'||
  !T.ShaderChunk.lights_fragment_begin.includes('NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0'))throw Error('Unknown authored typical light topology/physical shader guard');
 return createGuardedRuntimePointSession({pointCount:0,exteriorCount:6,lampIds:lamps,tvIds:tv,directionalCount:1,identityGuard:{hemisphereCount:1},outputReflectorIds:mirrorIds,cacheSuffix:'|BH-typical-runtime-points-v1'},report);
}
