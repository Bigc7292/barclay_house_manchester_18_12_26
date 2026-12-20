import * as T from 'three';
import {applyRearRenderFinish, createRearRenderDetail, rearRenderName} from './rearRenderFinish';
import { finishWindowFrame } from './exteriorGlazing';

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
      applyRearRenderFinish(m, rearDetail, fromBody && m.name === 'Concrete_block');
      rearDone.add(m);
    }
    if (m.name.startsWith('Roof')) {
      m.color.set('#939ba5');
      m.roughness = 0.82;
    }
    if (m instanceof T.MeshStandardMaterial) {
      finishWindowFrame(m);
      if (m.name.startsWith('Glass')) glazing.add(m);
    }
  });
  return glazing;
}
