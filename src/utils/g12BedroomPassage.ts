/** Review-only narrow passages in the G.12 authored model. Nothing is removed
 * from the analytic wall, furniture, closed-door or mesh collision masks. */
export interface WalkClearance {
  wallRadius: number;
  furnitureRadius: number;
  raySide: number;
  rayFront: number;
  raySideFront: number;
}
const STANDARD: WalkClearance = Object.freeze({wallRadius:.36,furnitureRadius:.34,raySide:.22,rayFront:.38,raySideFront:.30});
const BED1: WalkClearance = Object.freeze({wallRadius:.28,furnitureRadius:.28,raySide:.18,rayFront:.28,raySideFront:.22});
const BED2: WalkClearance = Object.freeze({wallRadius:.30,furnitureRadius:.30,raySide:.18,rayFront:.30,raySideFront:.24});
const G12_WALK_PRESETS = new Set(['g12_lounge','g12_kitchen','g12_bed1','g12_bed2','g12_bath']);
export const g12BedroomPassageRequested = (search: string) => new URLSearchParams(search).get('g12BedroomPassageReview') === '1';
function inBed1Approach(x:number,z:number) {return x>=.8&&x<=2.5&&z>=-3&&z<=-.6;}
function inBed2Approach(x:number,z:number) {return x>=-1.4&&x<=.6&&z>=-1.9&&z<=.7;}
/** Both endpoints must lie in the same measured approach zone; crossing its
 * boundary retains standard clearance. Rectangle is convex, so every substep
 * is also within the zone. The G.12-only review flag is intentionally opt-in. */
export function resolveG12WalkClearance(enabled:boolean,preset:string,x:number,z:number,dx:number,dz:number):WalkClearance {
  if(!enabled||!G12_WALK_PRESETS.has(preset)||![x,z,dx,dz].every(Number.isFinite))return STANDARD;
  if(inBed1Approach(x,z)&&inBed1Approach(x+dx,z+dz))return BED1;
  if(inBed2Approach(x,z)&&inBed2Approach(x+dx,z+dz))return BED2;
  return STANDARD;
}
