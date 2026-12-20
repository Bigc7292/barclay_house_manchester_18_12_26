import * as T from 'three';

// Only apply finishes to existing surfaces. Enviroply documents lead grey and
// shows a dark enclosure. Renderer colours are display settings, not paint codes.
export function refurbish(model: T.Group) {
  const glazing = new Set<T.MeshStandardMaterial>();
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    obj.castShadow = obj.receiveShadow = true;
    if (obj.name === 'HERO_roof_tower' && !obj.material.name.startsWith('Enclosure -')) {
      // The GLB shares its original concrete material with other walls.
      obj.material = new T.MeshStandardMaterial({ color: 0x26282c });
    }
    const m = obj.material;
    if (m.name.startsWith('Roof')) {
      m.color.set('#939ba5');
      m.roughness = 0.82;
    }
    if (m.name.startsWith('Glass')) {
      m.roughness = 0.22;
      m.envMapIntensity = 1.6;
      glazing.add(m);
    }
  });
  return glazing;
}
