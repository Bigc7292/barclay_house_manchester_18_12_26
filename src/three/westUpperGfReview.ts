import type { ReviewAsset, ReviewManifest } from './externalFirstReview';
// Scoped existing-drawing correction only in the verified standalone west route.
// Default on after approval; explicit zero and malformed/duplicate values revert to prior, never Maps/native.
export function westUpperGfReviewRequested(search:string,westReady:boolean){
 const f=new URLSearchParams(search).getAll('westUpperGfReview');
 return westReady&&(f.length===0||(f.length===1&&f[0]==='1'));
}
export const oldWall:ReviewAsset={url:'/review-west-corner/west-first-bay-wall-apertures-fixture.glb',bytes:519576,sha256:'82777b425adb9f292c9239d3c8b88d4a9666027c8022594a7ee06eb625f3feaa'};
export const reviewWall:ReviewAsset={url:'/review-west-upper-gf/west-three-upper-gf-wall-v2.glb',bytes:570112,sha256:'9f11a472d0d11275d7a9b22f2adc0c0db4d634f5053d677dc736b1948727db78'};
export const reviewGlazing:ReviewAsset={url:'/review-west-upper-gf/west-three-upper-gf-glazing-v1.glb',bytes:2869036,sha256:'f0f1d86b412642a96395365a46d7cae7d65de54f6093d8faf219ea7ff9507e62'};
export function withWestUpperGfReview(base:ReviewManifest):ReviewManifest {
 const walls=base.add.filter(a=>a.url===oldWall.url);
 if(walls.length!==1||walls[0].bytes!==oldWall.bytes||walls[0].sha256!==oldWall.sha256||base.add.some(a=>a.url===reviewWall.url||a.url===reviewGlazing.url))throw Error('West upper GF source package mismatch');
 // All existing masks, first-bay and stone-shade scope remain unchanged.
 return {...base,add:base.add.flatMap(a=>a.url===oldWall.url?[reviewWall,reviewGlazing]:[a])};
}
// applyExternalFirstReview verifies and prepares all assets/masks before mutation.
// Only exact opt-in failure can retry the exact prior corrected package.
export async function applyWestUpperGfOptIn(base:ReviewManifest,apply:(manifest:ReviewManifest)=>Promise<void>,signal:AbortSignal):Promise<'ready'|'rejected'>{
 try{await apply(withWestUpperGfReview(base));return 'ready';}
 catch(error){signal.throwIfAborted();await apply(base);return 'rejected';}
}
