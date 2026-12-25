/** Exact opt-in only during review; malformed or repeated flags fail closed. */
export function guidedGalleryRequested(search: string): boolean {
  const values = new URLSearchParams(search).getAll('guidedGallery');
  return values.length === 1 && values[0] === '1' &&
    search.replace(/^\?/, '').split('&').includes('guidedGallery=1');
}
export type GalleryDestination = 'building' | 'area' | 'apartments';
export function galleryDestination(viewMode: 'map3d' | 'interior' | 'lowergf', exterior: boolean): GalleryDestination {
  return viewMode !== 'map3d' ? 'apartments' : exterior ? 'building' : 'area';
}
