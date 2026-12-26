import {museCatalogueSource} from './musePresentationPlans';
import {BARCLAY_INTERIOR_SPACES,type InteriorSpaceId,type InteriorUnitDef,type InteriorViewpointDef} from './interiorSpaces';

/** Counts only from the approved catalogue design. Not listings, occupancy or surveyed data. */
export const GALLERY_CATEGORIES = [
  {id:'bronze',label:'Bronze studio',count:3},{id:'silver',label:'Silver studio',count:4},
  {id:'silver-premium',label:'Silver premium',count:3},{id:'gold',label:'Gold studio',count:4},
  {id:'gold-plus',label:'Gold plus',count:3},{id:'diamond',label:'Diamond studio',count:2},
  {id:'emperor',label:'Emperor studio',count:1},{id:'one-bedroom',label:'One-bedroom',count:8},
  {id:'two-bedroom',label:'Two-bedroom',count:2},
] as const;
export type GalleryCategoryId=typeof GALLERY_CATEGORIES[number]['id'];
export const GALLERY_LAYOUT_COUNT=GALLERY_CATEGORIES.reduce((total,category)=>total+category.count,0);
export function galleryLayouts(id:GalleryCategoryId) {
  const category=GALLERY_CATEGORIES.find(c=>c.id===id);
  if(!category)return [];
  // Stable slot ID is independent of the exact supplied source layout label.
  // Never infer a physical apartment or floor assignment from a source slot.
  return Array.from({length:category.count},(_,index)=>({
    id:category.id+'-'+(index+1), label:category.label+' '+museCatalogueSource(id,index)!.sourceLayout,
    sourceLayout:museCatalogueSource(id,index)!.sourceLayout, sourceId:museCatalogueSource(id,index)!.sourceId,
    category:category.label,ordinal:index+1,
    status:category.id==='bronze'&&index===1?'Prototype in private review':'Model not published',
  }));
}
export interface GalleryLiveModel {spaceId:InteriorSpaceId;unit:InteriorUnitDef;overview:InteriorViewpointDef;walk:InteriorViewpointDef|null}
export const GALLERY_LIVE_MODELS:ReadonlyArray<GalleryLiveModel>=BARCLAY_INTERIOR_SPACES.flatMap(space=>space.units.filter(unit=>unit.id!=='all').flatMap(unit=>{
  const overview=unit.viewpoints.find(view=>view.cameraMode==='orbit');
  return overview?[{spaceId:space.id,unit,overview,walk:unit.viewpoints.find(view=>view.cameraMode==='walk')??null}]:[];
}));
