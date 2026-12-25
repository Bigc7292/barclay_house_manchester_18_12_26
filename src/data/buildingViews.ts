export const views = {
  building: { label: 'Overview', eye: [-48, 53, 90], target: [0, 9, 0] },
  front: { label: 'Front', eye: [-6, 10, 89], target: [0, 10, 15] },
  entrance: { label: 'Entrance', eye: [1.5, 3, 29], target: [-0.3, 2.9, 15] },
  roof: { label: 'Roof', eye: [9, 101, 48], target: [0, 10, 0] },
  canal: { label: 'Canal', eye: [34, 42, -91], target: [0, 10, 0] },
};
export type BuildingView = keyof typeof views;
export function buildingView(key: string | null): BuildingView {
  return key && Object.hasOwn(views, key) ? (key as BuildingView) : 'building';
}

/** Only a bare/no-view-intent landing changes. Keep every legacy view-bearing link.
 * Explicit zero and malformed/repeated override values retain old Maps landing. */
export function initialBuildingFirst(params: URLSearchParams): boolean {
  const flags=params.getAll('buildingFirst');
  if(flags.length>1||(flags.length===1&&flags[0]!=='1'))return false;
  if(params.has('space')||params.get('model')==='google')return false;
  for(const [key,value] of params){
    if(key==='buildingFirst'||key==='tod'||key==='guidedGallery'||key==='lq'||key==='gclid'||key==='fbclid'||key.startsWith('utm_')||(key==='model'&&value==='project'))continue;
    return false;
  }
  return true;
}
/** Explicit Building presets and the established legacy Maps details remain unchanged. */
export function initialBuildingView(params:URLSearchParams):BuildingView {
  return initialBuildingFirst(params)?'front':buildingView(params.get('preset')==='facade'?'front':params.get('preset'));
}
export function initialStandaloneBuilding(params: URLSearchParams): boolean {
  const space = params.get('space');
  if (space === 'building') return true;
  if(initialBuildingFirst(params))return true;
  return space === 'map3d' && params.get('model') !== 'google' &&
    !params.has('camera') && !params.has('destination') &&
    ['entrance', 'facade', 'canal'].includes(params.get('preset') ?? '');
}
