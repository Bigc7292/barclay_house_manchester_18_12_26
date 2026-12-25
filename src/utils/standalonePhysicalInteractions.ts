import {standaloneReleasedFeature} from './standaloneReleaseFlags';
import {findTwoBedRoomAt} from '../data/twoBedPlan';
export function standalonePhysicalInteractionsRequested(search:string){
 return standaloneReleasedFeature(search,'standalonePhysicalInteractions');
}
export type StandalonePhysicalRoom='bed1'|'bed2'|'living'|'kitchen'|'hall'|'store'|'bath'|null;
export function standalonePhysicalRoom(x:number,z:number,walking:boolean,flying:boolean):StandalonePhysicalRoom{
 if(!walking||flying||!Number.isFinite(x)||!Number.isFinite(z))return null;
 return (findTwoBedRoomAt(x,z)?.id??null) as StandalonePhysicalRoom;
}
export function standaloneWardrobeId(room:StandalonePhysicalRoom){
 return room==='bed1'?'tb_bed1_wardrobe':room==='bed2'?'tb_bed2_wardrobe':null;
}
// The authored refrigerator is in the open-plan room, at [3.27, 0, 1.10],
// north of the illustrative Kitchen polygon. Keep the same 3.2m range.
export function standaloneFridgeRoom(room:StandalonePhysicalRoom){return room==='living'||room==='kitchen';}
