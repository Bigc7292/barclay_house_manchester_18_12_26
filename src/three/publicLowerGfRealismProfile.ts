import type { ScannedTvWallUnit } from './lgfScannedTvWallReview';
/** Public release candidate, pending native acceptance. Owner-scoped and independent
 * of entry route, camera, active preset and all review query parameters.
 * The caller is exclusively ThreeLowerGfViewer; existing protected bedding
 * rollback is respected. Revert exact release commit to restore stock. */
export function publicLowerGfRealismProfile(originalDuvetPillowsRelease:boolean){
 return {
  lowerGfSozaiWoodFloorReview:true,
  g11SozaiPlasterReview:true,
  g11SozaiRugReview:false,
  lgfWoolRugScope:'all',
  g11CurtainLinenReview:false,
  lgfCurtainLinenReview:true,
  g11SatinCabinetReview:false,
  lgfSatinCabinetScope:'all',
  lgfWorktopClearcoatScope:'all',
  lgfSkirtingEdgeScope:'all',
  g11SofaNormalReview:true,
  g12SofaNormalReview:true,
  g13PlasterReview:false,
  scannedTvWallUnit:null,
  scannedTvWallUnits: ['g12','g13'] as readonly ScannedTvWallUnit[],
  g11CottonQuiltReview:originalDuvetPillowsRelease,
  g12CottonQuiltReview:originalDuvetPillowsRelease,
 } as const;
}
