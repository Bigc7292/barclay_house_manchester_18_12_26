import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
import type {loadNormalizedMasterAsset} from './barclayAssetLoader';
type LoadArgs=Parameters<typeof loadNormalizedMasterAsset>[0];
type Cap={preset:string;walk:boolean;isMobile:boolean;isSoftwareGl:boolean;saveData?:boolean;effectiveType?:string};

const exactEntry=['space=interior','preset=interior','model=project','tod=noon','typicalDollhouseShowerPrefetch=1'];
const donorUrl='/models/barclay-house/bathrooms/vinish-bathroom/bathroom/shower-enclosure.glb';

/** Strict local direct Dollhouse experiment. Never prefetch other rooms, remote URLs,
 * mobile/software, data-saving/slow connection, or extra conflicting queries. */
export function typicalDollhouseShowerPrefetchRequested(href:string,cap:Cap){
 if(cap.preset!=='interior'||cap.walk||cap.isMobile||cap.isSoftwareGl||cap.saveData||['slow-2g','2g'].includes(cap.effectiveType??''))return false;
 try{const u=new URL(href);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/'||u.username||u.password||u.hash)return false;
 const raw=u.search.slice(1).split('&'),expected=raw.includes('walk=0')?[...exactEntry,'walk=0']:exactEntry;return raw.length===expected.length&&expected.every(x=>raw.filter(y=>x===y).length===1);
 }catch{return false;}
}

/** Same single-flight normalized master identity and max anisotropy used by
 * the actual authored slot. Manifest drift is a no-op, never a second asset. */
export function typicalDollhouseShowerPrefetchArgs():LoadArgs|null{
 const placements=TWOBED_FURNISHING_PLACEMENTS.filter(p=>p.id==='tb_shower');if(placements.length!==1)return null;
 const p=placements[0],s=MASTER_ASSET_CATALOG.shower_enclosure,dims=p.targetDimsOverride??s.targetDimsM;
 if(p.assetKey!=='shower_enclosure'||p.space!=='twobed'||p.roomLabel!=='Bathroom'||s.renderMode!=='model'||s.url!==donorUrl||s.alternateUrls.length||s.format!=='glb'||dims.join()!= '0.92,2.12,0.92'||s.fitMode!=='uniform_box'||s.anchorMode!=='bottom_center'||s.yawOffsetRad!==0||p.replacesTwoBedNodes?.join()!=='Shower_glass_wall,Shower_head,Shower_tray')return null;
 return{url:s.url,alternateUrls:s.alternateUrls,targetDimsM:dims,fitMode:s.fitMode,anchorMode:s.anchorMode,yawOffsetRad:s.yawOffsetRad,maxAnisotropy:4};
}

type Reporter=(status:'requested'|'ready'|'failed')=>void;
/** Fire and forget only; existing master cache coalesces the later real mount.
 * No scene, renderer, slot or collision mutation. Do not dispose the unused
 * shared clone; it has no parent and references cache-owned buffers/textures. */
export function startTypicalDollhouseShowerPrefetch(href:string,cap:Cap,load:(args:LoadArgs)=>Promise<unknown>,report:Reporter=()=>{}):boolean{
 if(!typicalDollhouseShowerPrefetchRequested(href,cap))return false;const args=typicalDollhouseShowerPrefetchArgs();if(!args)return false;
 const notify=(status:Parameters<Reporter>[0])=>{try{report(status);}catch{/* diagnostics must not block ordinary loading */}};
 notify('requested');
 try{void load(args).then(()=>notify('ready'),()=>notify('failed'));}catch{notify('failed');}
 return true;
}
