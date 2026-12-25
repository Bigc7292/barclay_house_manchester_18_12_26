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
export function g12DiningPassagePosition(id:string,enabled:boolean):readonly [number,number,number]|null {return enabled&&id==='g12_dining'?[G12_DINING_REVIEW_X,-.7,G12_DINING_REVIEW_Z]:null;}
export function g12DiningPendantX(enabled:boolean){return enabled?G12_DINING_REVIEW_X:G12_DINING_ORIGINAL_X;}

export function g12DiningPendantZ(enabled:boolean){return enabled?G12_DINING_REVIEW_Z:G12_DINING_ORIGINAL_Z;}

/** LowerGF scene-only default; preserve raw URL before App serialization. */
export function g12DiningPassageReleased(search:string){const key='g12DiningPassageReview',q=new URLSearchParams(search),a=q.getAll(key);return a.length===0||(a.length===1&&a[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1'));}
