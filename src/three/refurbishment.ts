import * as T from 'three';
import {applyRearRenderFinish, createRearRenderDetail, rearRenderName} from './rearRenderFinish';
import { finishWindowFrame, isExteriorGlazing } from './exteriorGlazing';

// Only apply finishes to existing surfaces. Enviroply documents lead grey and
// shows a dark enclosure. Renderer colours are display settings, not paint codes.
export function refurbish(model: T.Group) {
  const glazing = new Set<T.MeshStandardMaterial>();
  let rearDetail: T.DataTexture | undefined;
  const rearDone = new Set<T.MeshStandardMaterial>();
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    obj.castShadow = obj.receiveShadow = true;
    if (obj.name === 'HERO_roof_tower' && !obj.material.name.startsWith('Enclosure -')) {
      // The GLB shares its original concrete material with other walls.
      obj.material = new T.MeshStandardMaterial({ color: 0x26282c });
    }
    const m = obj.material;
    if (m instanceof T.MeshStandardMaterial && rearRenderName(m.name) && obj.geometry.getAttribute('uv') && !rearDone.has(m)) {
      rearDetail ??= createRearRenderDetail();
      // GLTFLoader creates a group for a node with multiple primitives.
      const fromBody = obj.name === 'HERO_body' || obj.parent?.name === 'HERO_body';
      applyRearRenderFinish(m, rearDetail, (fromBody && m.name === 'Concrete_block') || m.name === 'MAT_Canal_Render');
      rearDone.add(m);
    }
    if (m.name.startsWith('Roof') && m instanceof T.MeshStandardMaterial) {
      // Warm stone-grey lead (critic HOLD: pale blue-grey read white-ish).
      m.color.set('#7d7466');
      m.roughness = 0.92;
      if (obj.geometry.getAttribute('uv') && !rearDone.has(m)) {
        rearDetail ??= createRearRenderDetail();
        m.bumpMap = rearDetail;
        m.bumpScale = 0.035;
        m.roughnessMap = rearDetail;
        rearDone.add(m);
      }
    }
    if (m instanceof T.MeshStandardMaterial) {
      // Both upper faience variants inherit the limestone scan in the GLB.
      // Retain its colour and joints, but soften the relief under the glaze.
      if (m.name === 'Burmantofts_white_glazed_faience.001' ||
          m.name === 'Burmantofts_white_glazed_faience.001 / indicative ashlar joints') {
        m.roughness = 0.59;
        m.normalScale.set(0.11, 0.11);
      }
      finishWindowFrame(m);
      if (isExteriorGlazing(m.name)) glazing.add(m);
    }
  });
  return glazing;
}
