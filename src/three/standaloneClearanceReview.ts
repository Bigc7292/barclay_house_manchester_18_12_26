import type {WalkCollisionBox} from '../utils/walkCollision';
import {TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
export function standaloneClearanceRequested(search:string){
 const v=new URLSearchParams(search).getAll('standaloneClearanceReview');
 return v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes('standaloneClearanceReview=1');
}
export const STANDALONE_CLEARANCE_GROUPS=[
 ['tb_bed2_wardrobe','tb_bed2_mirror'],
 ['tb_dining_table','tb_dining_chair_0','tb_dining_chair_1','tb_dining_chair_2','tb_dining_chair_3','tb_dining_pendant'],
] as const;
export function standaloneClearanceOffset(id:string):readonly [number,number] | null{
 if(id==='tb_bed2_wardrobe')return [.73,-.20];
 if(id==='tb_bed2_mirror')return [.73,0];
 if(STANDALONE_CLEARANCE_GROUPS[1].some(x=>x===id))return [-.05,.25];
 return null;
}
export function standaloneClearanceBox(b:WalkCollisionBox):WalkCollisionBox{
 const o=standaloneClearanceOffset(b.id);return o?{...b,cx:b.cx+o[0],cz:b.cz+o[1]}:b;
}
export function originalStandalonePlacement(id:string){return TWOBED_FURNISHING_PLACEMENTS.find(p=>p.id===id);}
