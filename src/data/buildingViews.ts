export const views = {
  building: { label: 'Overview', eye: [-40, 39, 80], target: [0, 7.5, 0] },
  front: { label: 'Front', eye: [-6, 10, 89], target: [0, 10, 15] },
  entrance: { label: 'Entrance', eye: [1.5, 3, 29], target: [-0.3, 2.9, 15] },
  'west-stair-review': { label: 'West stair review', eye: [-46, 18, 4], target: [-18.6, 11.9, -3.3] },
  roof: { label: 'Roof', eye: [9, 101, 48], target: [0, 10, 0] },
  canal: { label: 'Canal', eye: [34, 42, -91], target: [0, 10, 0] },
};
export type BuildingView = keyof typeof views;
export const westEscapeReviewAsset = '/hybrid/heritage-west-escape.glb';
export function readWestEscapeReview(params: URLSearchParams) {
  return params.get('space')==='building' && params.get('westEscape')==='1';
}
export function buildingView(key: string | null, westEscapeReview=false): BuildingView {
  if (key==='west-stair-review' && !westEscapeReview) return 'building';
  return key && Object.hasOwn(views, key) ? key as BuildingView : 'building';
}
