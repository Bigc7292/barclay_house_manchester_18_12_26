import * as THREE from 'three';
import { configureG13LinenTexture, G13_LINEN_TILE_M } from './g13ScannedLinen';

/** Material-only, owner-specific opt-in. Exactly one valid raw query flag. */
export function g11CurtainLinenRequested(search: string, selectedPreset: string) {
  const tokens = new URLSearchParams(search).getAll('g11CurtainLinenReview');
  return selectedPreset.startsWith('g11_') && tokens.length === 1 && tokens[0] === '1' &&
    search.replace(/^\?/, '').split('&').includes('g11CurtainLinenReview=1');
}

export const G11_CURTAIN_LINEN_MAPS = {
  normal: '/review-g11-curtain-linen/rough-linen-normal-512.webp',
  roughness: '/review-g11-curtain-linen/rough-linen-roughness-512.webp',
} as const;
export type G11CurtainMapRole = keyof typeof G11_CURTAIN_LINEN_MAPS;

/** Store material state independently of the shared curtain geometry/UV/stock
 * material. Existing opaque diffuse and folded panel transforms stay untouched.
 * Both maps must finish successfully before a single material update. */
export function createG11CurtainLinenGate(
  material: THREE.MeshStandardMaterial, panelWidth: number, panelHeight: number,
  maxAnisotropy: number, isDisposed: () => boolean, onReady: () => void,
) {
  let state: 'pending' | 'ready' | 'fallback' | 'disposed' = 'pending';
  let maps: Partial<Record<G11CurtainMapRole, THREE.Texture>> = {};
  material.userData.g11CurtainLinenStatus = state;
  const dispose = () => {
    state = 'disposed';
    maps = {};
  };
  const failed = () => {
    if (state !== 'pending' || isDisposed()) return;
    state = 'fallback';
    maps = {};
    material.userData.g11CurtainLinenStatus = state;
  };
  const loaded = (role: G11CurtainMapRole, texture: THREE.Texture) => {
    if (state !== 'pending' || isDisposed() || maps[role]) return;
    configureG13LinenTexture(texture, role, maxAnisotropy);
    // UV repeat follows the existing flat, closed panel dimensions; folds
    // and animated bundling retain the original projection and geometry.
    texture.repeat.set(panelWidth / G13_LINEN_TILE_M[0], panelHeight / G13_LINEN_TILE_M[1]);
    maps[role] = texture;
    if (maps.normal && maps.roughness) {
      material.normalMap = maps.normal;
      material.roughnessMap = maps.roughness;
      material.normalScale.set(.85, .85);
      material.needsUpdate = true;
      state = 'ready';
      material.userData.g11CurtainLinenStatus = state;
      maps = {};
      onReady();
    }
  };
  return { loaded, failed, dispose };
}
