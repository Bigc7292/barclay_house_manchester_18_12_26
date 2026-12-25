/** Approval-bound neutral adapter. Does not import Three, allocate a scene,
 * choose a floor or fetch an asset. A later approved renderer consumes recipe. */
import {validateIndependentLayout,type IndependentLayoutV1,type XZ,type LayoutFixture,type LayoutWall,type LayoutOpening} from './independentLayout';
export interface ExactLayoutApproval {
 stage:'3d-inputs-approved';layoutId:string;revision:string;sha256:string;
 /** Receipt supplied by independently verified owner-approval service/caller,
  * not from the layout payload. This adapter does not authenticate a person. */
 receiptId:string;
}
export interface IndependentAssetCatalog {
 /** Revision/hash for the independently curated asset catalog. */
 revision:string;
 approvedAssetIds:ReadonlySet<string>;
}
export interface IndependentSceneRecipe {
 schemaVersion:1;layoutId:string;revision:string;layoutSha256:string;assetCatalogRevision:string;
 coordinateFrame:'x-right-z-down-y-up';
 floor:{perimeterXZ:readonly XZ[];roomPolygons:readonly {id:string;polygonXZ:readonly XZ[];floorY:number;ceilingY:number;kind:'enclosed'|'functional-zone'}[]};
 walls:readonly (Omit<LayoutWall,'thicknessM'|'baseY'|'topY'|'role'|'referenceLine'>&{thicknessM:number;baseY:number;topY:number;role:'perimeter'|'partition';referenceLine:'centerline'|'exterior-face'|'interior-face'})[];
 openings:readonly (Omit<LayoutOpening,'bottomY'|'topY'|'kind'>&{bottomY:number;topY:number;kind:'door'|'window'|'opening'})[];
 assets:readonly {slotId:string;roomId:string;assetId:string;positionM:readonly [number,number,number];rotYRad:number;dimensionsM:readonly [number,number,number];collidable:boolean;kind:LayoutFixture['kind']}[];
 /** No assumed lux, lights, wall finish or floor material. Later reviewed profile. */
 lighting:'not-authored';materials:'not-authored';
 qualification:'approved construction inputs only; not as-built, render, clearance or photorealism certification';
}
export type RecipeResult={ok:true;recipe:IndependentSceneRecipe}|{ok:false;issues:readonly string[]};
function canonical(v:unknown):string{
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 if(v&&typeof v==='object'){const o=v as Record<string,unknown>;return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}'}
 return JSON.stringify(v);
}
/** Fingerprint the validated normalized value; array ordering is intentional. */
export async function fingerprintIndependentLayout(input:unknown):Promise<string>{
 const v=validateIndependentLayout(input);if(!v.ok)throw Error('Cannot fingerprint invalid layout');
 if(!globalThis.crypto?.subtle)throw Error('SHA-256 unavailable; no recipe');
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(v.value)));
 return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
}
const freeze=<T>(v:T):T=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v)}return v};
/** Perimeter coverage includes explicitly split sub-segments; do not infer
 * missing segments, thickness, alignment, floor/ceiling, door swing or slots. */
function coversPerimeter(v:IndependentLayoutV1){
 const p=v.perimeter.polygonXZ;
 return p.every((a,i)=>{const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
 const projection=(x:XZ)=>((x[0]-a[0])*dx+(x[1]-a[1])*dz)/len2;
 const on=(x:XZ)=>Math.abs(dx*(x[1]-a[1])-dz*(x[0]-a[0]))<1e-7&&projection(x)>=-1e-7&&projection(x)<=1+1e-7;
 const spans=v.walls.filter(w=>w.role==='perimeter'&&on(w.startXZ)&&on(w.endXZ)).map(w=>[Math.min(projection(w.startXZ),projection(w.endXZ)),Math.max(projection(w.startXZ),projection(w.endXZ))]).sort((x,y)=>x[0]-y[0]);
 let end=0;for(const [lo,hi] of spans){if(lo>end+1e-7)return false;if(lo<end-1e-7)return false;end=hi;}return end>=1-1e-7;});
}
function hasUnknown(v:{provenance:{quality:string;uncertaintyM:number|null}}){return v.provenance.quality==='unknown'||v.provenance.quality==='estimated'&&v.provenance.uncertaintyM===null}
/** Must be called with a verified approval receipt from the application,
 * after separate 2D and 3D-input approval. Does not itself trust an owner flag. */
export async function createIndependentSceneRecipe(input:unknown,approval:ExactLayoutApproval|null,catalog:IndependentAssetCatalog):Promise<RecipeResult>{
 const parsed=validateIndependentLayout(input);if(!parsed.ok)return{ok:false,issues:parsed.issues.map(x=>x.path+': '+x.message)};
 const v=parsed.value,issues:string[]=[];
 if(v.status!=='accepted2d')issues.push('Stage 1 geometry not accepted');
 if(v.uncertainties.some(x=>x.blockingStage==='2d'||x.blockingStage==='3d'))issues.push('2D/3D blocking uncertainty unresolved');
 if(v.frame.scaleUncertaintyMPerPixel===null)issues.push('Calibration uncertainty not recorded');
 let digest='';try{digest=await fingerprintIndependentLayout(v)}catch{issues.push('Content digest unavailable')}
 if(!approval||approval.stage!=='3d-inputs-approved'||approval.layoutId!==v.layoutId||approval.revision!==v.revision||approval.sha256!==digest||typeof approval.receiptId!=='string'||!approval.receiptId.trim())issues.push('Exact separate 3D-input approval required');
 const catalogOk=typeof catalog?.revision==='string'&&!!catalog.revision.trim()&&catalog.approvedAssetIds&&typeof catalog.approvedAssetIds.has==='function';if(!catalogOk)issues.push('Approved catalog unavailable');
 if(!coversPerimeter(v))issues.push('Perimeter wall coverage missing or overlapping');
 if(hasUnknown(v.perimeter))issues.push('Perimeter provenance unresolved');
 for(const w of v.walls)if(w.thicknessM===null||w.baseY===null||w.topY===null||w.role==='unknown'||w.referenceLine==='unknown'||hasUnknown(w))issues.push('Wall unresolved: '+w.id);
 for(const r of v.rooms)if(r.floorY===null||r.ceilingY===null||r.ceilingY===undefined||hasUnknown(r))issues.push('Room floor/provenance unresolved: '+r.id);
 for(const o of v.openings)if(o.bottomY===null||o.topY===null||o.kind==='unknown'||hasUnknown(o)||(o.kind==='door'||o.kind==='opening')&&!o.connects||o.kind==='door'&&(o.hinge==='unknown'||o.swingRad===null))issues.push('Opening unresolved: '+o.id);
 for(const f of v.fixtures)if(!f.assetId||!catalogOk||!catalog.approvedAssetIds.has(f.assetId)||f.floorOffsetM===null||f.rotYRad===null||!f.dimensionsM||f.collidable===null||f.kind==='unknown'||hasUnknown(f)||(!f.collidable&&!['decoration','light'].includes(f.kind)))issues.push('Fixture unresolved or unapproved: '+f.id);
 if(issues.length)return{ok:false,issues};
 const rooms=new Map(v.rooms.map(r=>[r.id,r]));
 // Provenance remains available in the validated layout + digest. No network,
 // geometry creation, light injection or mount side effect occurs here.
 const recipe:IndependentSceneRecipe={
 schemaVersion:1,layoutId:v.layoutId,revision:v.revision,layoutSha256:digest,assetCatalogRevision:catalog.revision,coordinateFrame:'x-right-z-down-y-up',
 floor:{perimeterXZ:v.perimeter.polygonXZ,roomPolygons:v.rooms.map(r=>({id:r.id,polygonXZ:r.polygonXZ,floorY:r.floorY!,ceilingY:r.ceilingY!,kind:r.kind}))},
 walls:v.walls.map(w=>({...w,thicknessM:w.thicknessM!,baseY:w.baseY!,topY:w.topY!,role:w.role as 'perimeter'|'partition',referenceLine:w.referenceLine as 'centerline'|'exterior-face'|'interior-face'})),
 openings:v.openings.map(o=>({...o,bottomY:o.bottomY!,topY:o.topY!,kind:o.kind as 'door'|'window'|'opening'})),
 assets:v.fixtures.map(f=>({slotId:f.id,roomId:f.roomId,assetId:f.assetId!,positionM:[f.positionXZ[0],rooms.get(f.roomId)!.floorY!+f.floorOffsetM!,f.positionXZ[1]],rotYRad:f.rotYRad!,dimensionsM:f.dimensionsM!,collidable:f.collidable!,kind:f.kind})),
 lighting:'not-authored',materials:'not-authored',qualification:'approved construction inputs only; not as-built, render, clearance or photorealism certification'};
 return{ok:true,recipe:freeze(recipe)};
}
