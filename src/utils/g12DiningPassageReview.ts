/** Scoped layout review for one proven physical dining-table obstruction.
 * Preserve source console, furniture identities, sizes, child chair/decor layout,
 * real collision and matching ceiling pendant. */
export const G12_DINING_SHIFT_M=.16;
export const G12_DINING_ORIGINAL_X=2.82;
export const G12_DINING_SHIFT_SOUTH_M=.20;
export const G12_DINING_ORIGINAL_Z=1.02;
export const G12_DINING_REVIEW_Z=G12_DINING_ORIGINAL_Z+G12_DINING_SHIFT_SOUTH_M;
export const G12_DINING_REVIEW_X=G12_DINING_ORIGINAL_X+G12_DINING_SHIFT_M;
export function g12DiningPassageRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll('g12DiningPassageReview').length===1&&q.get('g12DiningPassageReview')==='1'&&raw.includes('g12DiningPassageReview=1');}
export const G12_KITCHEN_DINING_X=3.6;
export const G12_KITCHEN_DINING_Z=.8;
/** Strict separate review; default and rollback retain proven earlier table/pendant. */
export function g12KitchenDiningRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&'),key='g12KitchenDiningReview';return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll(key).length===1&&q.get(key)==='1'&&raw.includes(key+'=1');}
/** Release only the verified final table location in the mounted LowerGF scene.
 * An explicit 0 or malformed/duplicate value retains the prior placement. */
export function g12KitchenDiningReleased(search:string){return new URLSearchParams(search).getAll('g12KitchenDiningReview').length===0||g12KitchenDiningRequested(search);}
export function g12DiningPassagePosition(id:string,enabled:boolean,kitchenReview=false):readonly [number,number,number]|null {return enabled&&id==='g12_dining'?[g12DiningPendantX(true,kitchenReview),-.7,g12DiningPendantZ(true,kitchenReview)]:null;}
export function g12DiningPendantX(enabled:boolean,kitchenReview=false){return enabled?(kitchenReview?G12_KITCHEN_DINING_X:G12_DINING_REVIEW_X):G12_DINING_ORIGINAL_X;}

export function g12DiningPendantZ(enabled:boolean,kitchenReview=false){return enabled?(kitchenReview?G12_KITCHEN_DINING_Z:G12_DINING_REVIEW_Z):G12_DINING_ORIGINAL_Z;}

/** LowerGF scene-only default; preserve raw URL before App serialization. */
export function g12DiningPassageReleased(search:string){const key='g12DiningPassageReview',q=new URLSearchParams(search),a=q.getAll(key);return a.length===0||(a.length===1&&a[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1'));}

/** Keep the original planter out of the verified shifted chair and appliance sweep.
 * This correction belongs to the final dining option only; legacy rollback remains exact. */
/** Independent, strict review of one plant on the kitchen-side stair partition. */
export function g12PlantNookRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&'),key='g12PlantNookReview';return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll(key).length===1&&q.get(key)==='1'&&raw.includes(key+'=1');}
/** Mounted LowerGF defaults to the verified wall-side planter; explicit 0 or invalid retains prior corrected layout. */
export function g12PlantNookReleased(search:string){return new URLSearchParams(search).getAll('g12PlantNookReview').length===0||g12PlantNookRequested(search);}
export function g12KitchenDiningPlantPosition(id:string,enabled:boolean,kitchenReview=false,nookReview=false):readonly [number,number,number]|null {return enabled&&kitchenReview&&id==='g12_plant_lounge'?(nookReview?[2.585,-.7,3.195]:[3.725,-.7,1.825]):null;}
