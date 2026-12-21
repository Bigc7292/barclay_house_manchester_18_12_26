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

/** A bare link opens the Maps street preset; explicit and legacy detail links still work. */
export function initialStandaloneBuilding(params: URLSearchParams): boolean {
  const space = params.get('space');
  if (space === 'building') return true;
  return space === 'map3d' && params.get('model') !== 'google' &&
    !params.has('camera') && !params.has('destination') &&
    ['entrance', 'facade', 'canal'].includes(params.get('preset') ?? '');
}