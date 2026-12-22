import * as THREE from 'three';

// Proposed G.13 finish palette only. No external maps or shared material mutations.
export type KitchenFinish = 'carcass' | 'door' | 'splashback';
const FINISH = {
  carcass: { color: [52, 57, 64], roughness: 0.57, grain: 1.0, normal: 0.16 },
  door: { color: [42, 47, 54], roughness: 0.43, grain: 1.4, normal: 0.20 },
  splashback: { color: [184, 180, 170], roughness: 0.49, grain: 2.2, normal: 0.12 },
} as const;
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
export function createG13KitchenMaps(finish: KitchenFinish, isMobile: boolean, maxAnisotropy: number) {
  const size = isMobile ? 512 : 1024;
  const spec = FINISH[finish];
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(albedo.length);
  const normal = new Uint8Array(albedo.length);
  // Small seeded periodic value-noise lattices. Anisotropic fine texture follows
  // the vertical cabinet grain; the splashback has isotropic microtexture.
  const makeNoise = (w: number, h: number, seed: number) => {
    let state = seed >>> 0;
    const lattice = new Float32Array(w * h);
    for (let i = 0; i < lattice.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      lattice[i] = state / 4294967295 * 2 - 1;
    }
    return (u: number, v: number) => {
      const x = u * w, y = v * h;
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
      const x0 = xi % w, x1 = (xi + 1) % w, y0 = yi % h, y1 = (yi + 1) % h;
      const a = lattice[y0 * w + x0], b = lattice[y0 * w + x1];
      const c = lattice[y1 * w + x0], d = lattice[y1 * w + x1];
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
  };
  const stone = finish === 'splashback';
  const seed = finish === 'carcass' ? 2719 : finish === 'door' ? 5179 : 1093;
  const coarse = makeNoise(7, 6, seed);
  const grain = makeNoise(stone ? 49 : 81, stone ? 47 : 11, seed + 7);
  const micro = makeNoise(131, 127, seed + 73);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const px = y * size + x, i = px * 4;
      const broad = coarse(u, v), fine = grain(u, v), grit = micro(u, v);
      const delta = (broad * 0.65 + fine * 0.25 + grit * 0.12) * spec.grain;
      for (let ch = 0; ch < 3; ch++) albedo[i + ch] = byte(spec.color[ch] + delta);
      albedo[i + 3] = 255;
      const r = byte((spec.roughness + 0.012 * broad + 0.006 * fine + 0.004 * grit) * 255);
      roughness[i] = roughness[i + 1] = roughness[i + 2] = r; roughness[i + 3] = 255;
      heights[px] = fine * 0.40 + grit * 0.16;
    }
  }
  // Periodic central differences give a consistent, intentionally faint tangent
  // normal at either resolution; avoid repeated sine ridges and painted shadows.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const left = heights[y * size + (x + size - 1) % size];
      const right = heights[y * size + (x + 1) % size];
      const down = heights[((y + size - 1) % size) * size + x];
      const up = heights[((y + 1) % size) * size + x];
      const nx = (left - right) * size * 0.002 * spec.normal;
      const ny = (down - up) * size * 0.002 * spec.normal;
      const len = Math.hypot(nx, ny, 1);
      normal[i] = byte(127.5 * (1 + nx / len)); normal[i + 1] = byte(127.5 * (1 + ny / len)); normal[i + 2] = byte(127.5 * (1 + 1 / len)); normal[i + 3] = 255;
    }
  }
  const makeTexture = (data: Uint8Array, srgb: boolean, suffix: string) => {
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.name = `G13_Kitchen_${finish}_${suffix}`;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = isMobile ? 1 : Math.min(4, maxAnisotropy);
    t.needsUpdate = true;
    return t;
  };
  return { albedo: makeTexture(albedo, true, 'albedo'), normal: makeTexture(normal, false, 'normal'), roughness: makeTexture(roughness, false, 'roughness') };
}

/** Independent metric XY/ZY projection on cabinetry; preserve cached source geometry. */
export function kitchenMetricUv(source: THREE.BufferGeometry, metresPerTile = 0.5) {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const p = g.getAttribute('position');
  const out = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let j = i; j < i + 3; j++) {
      let u: number, v: number;
      if (az >= ax && az >= ay) { u = p.getX(j) * (n.z < 0 ? -1 : 1); v = p.getY(j); }
      else if (ax >= ay) { u = p.getZ(j) * (n.x > 0 ? -1 : 1); v = p.getY(j); }
      else { u = p.getX(j); v = p.getZ(j) * (n.y > 0 ? -1 : 1); }
      out[2 * j] = u / metresPerTile;
      out[2 * j + 1] = v / metresPerTile;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  return g;
}

// Faces only the worktop span; full appliance slots are already excluded by topSpans.
// Existing upstand upper edge .990 m, upper cabinet underside 1.440 m, wall face -.340 m.
export const G13_SPLASHBACK = { bottom: 0.992, top: 1.438, backZ: -0.337, depth: 0.008, endInset: 0.006 } as const;
