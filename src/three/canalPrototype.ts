export const CANAL_PREVIEW_PARAM = 'water';

export function readCanalPreview(search: string): boolean {
  return new URLSearchParams(search).get(CANAL_PREVIEW_PARAM) === '1';
}

export function canalPreviewLocation(href: string, enabled: boolean): URL {
  const url = new URL(href);
  if (enabled) url.searchParams.set(CANAL_PREVIEW_PARAM, '1');
  else url.searchParams.delete(CANAL_PREVIEW_PARAM);
  return url;
}

// An illustrative stage, not survey data. Dimensions are an art direction
// choice; the building bounds only keep this separate from the shared mesh.
export function canalPrototypeLayout(minX: number, maxX: number, rearZ: number) {
  const width = Math.min(67, Math.max(40, maxX-minX+11));
  const x = (minX+maxX)/2;
  const near = rearZ-3.0;
  const span = 12;
  return { width, x, near, far:near-span, span, waterY:-0.90, deckY:-0.47 };
}

export function usePlanarCanalReflection(width: number, reducedMotion: boolean, coarsePointer: boolean) {
  return width >= 800 && !reducedMotion && !coarsePointer;
}
