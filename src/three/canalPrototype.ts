export const CANAL_PREVIEW_PARAM = 'water';

export function readCanalPreview(search: string): boolean {
  const values = new URLSearchParams(search).getAll(CANAL_PREVIEW_PARAM);
  return values.length === 1 && values[0] === '1';
}

// The study belongs only to the currently active standalone Canal view, not to
// Maps, interiors or the other Building presets. Preserve all unrelated flags.
export function canalPreviewForView(search: string, standaloneCanal: boolean): boolean {
  return standaloneCanal && readCanalPreview(search);
}

export function scopeCanalPreview(params: URLSearchParams, standaloneCanal: boolean): void {
  if (!canalPreviewForView(params.toString(), standaloneCanal)) params.delete(CANAL_PREVIEW_PARAM);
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
