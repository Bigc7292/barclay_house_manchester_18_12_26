export const views = {
  building: { label: 'Overview', eye: [-40, 39, 80], target: [0, 7.5, 0] },
  front: { label: 'Front', eye: [-6, 10, 89], target: [0, 10, 15] },
  entrance: { label: 'Entrance', eye: [1.5, 3, 29], target: [-0.3, 2.9, 15] },
  roof: { label: 'Roof', eye: [9, 101, 48], target: [0, 10, 0] },
  canal: { label: 'Canal', eye: [34, 42, -91], target: [0, 10, 0] },
};
export type BuildingView = keyof typeof views;
export function buildingView(key: string | null): BuildingView {
  return key && Object.hasOwn(views, key) ? (key as BuildingView) : 'building';
}

export const lintelReviewAsset = '/hybrid/heritage-lintel.glb';
export const entranceHistoricAsset = '/hybrid/heritage-lintel-historic.glb';
export function readLintelReview(params: URLSearchParams) {
  return params.get('space')==='building' && params.get('lintelReview')==='1';
}

export function readEntranceHistoric(params: URLSearchParams) {
  return readLintelReview(params) && params.get('entranceReference')==='1';
}
