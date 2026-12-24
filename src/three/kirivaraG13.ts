import * as THREE from 'three';
import { createContactShadowTexture, createWallAoTexture } from './ultraRoomCandidate';

/**
 * Kirivara Sprint 1 candidate — G.13 kitchen/living materials + lighting.
 * Opt-in ONLY via `?kirivara=1`; `?kirivara=0` (or absent) is the current
 * behaviour byte-for-byte. Colin confirms visually before any live push;
 * critic cannot PASS alone (see docs/qa/kirivara-g13-sprint1-2026-12-24.md).
 *
 * Scope: G.13 living/kitchen surfaces only. No geometry/layout change, no
 * other rooms, no exterior/Maps. Collision, Walk, joystick/toggles and
 * loading priority are untouched — decals added here are visual only and
 * never collidable.
 */
export function isKirivaraCandidate(search: string): boolean {
  try {
    const values = new URLSearchParams(search).getAll('kirivara');
    return values.length === 1 && values[0] === '1';
  } catch {
    return false;
  }
}

/** Full G.13 unit bounds (all rooms, levels -0.700/0.000). */
export const KIRIVARA_G13_BOUNDS = {
  minX: -10.3,
  maxX: -1.4,
  minZ: -4.2,
  maxZ: 4.9,
  maxY: 2.6,
} as const;

/** Poly Haven CC0 PBR sets imported for Sprint 1 (see LICENCES.md +
 * docs/qa/kirivara-materials-manifest.json for URLs/hashes/derivations).
 * Shipped under /tex/kirivara/<surface>_{d,n,r}[_m].jpg; desktop total
 * 1.23MiB, mobile 0.23MiB (budgets 1.5/0.8MB). KTX2 conversion still owed. */
export const KIRIVARA_TEXTURE_SETS = [
  { surface: 'floor', slug: 'laminate_floor_02', use: 'G.13 living floor, ~190mm planks' },
  { surface: 'plaster', slug: 'beige_wall_001', use: 'G.13 walls + kitchen unit fine grain' },
  { surface: 'stone', slug: 'marble_01', use: 'worktop/island (single-tile crop, grout removed)' },
  { surface: 'tile', slug: 'floor_tiles_04', use: 'kitchen splashback' },
  { surface: 'teddy', slug: 'curly_teddy_natural', use: 'sofa/cushions bouclé fabric' },
  { surface: 'rug', slug: 'hessian_380', use: 'rug + throw weave' },
  { surface: 'curtain', slug: 'rough_linen', use: 'curtains (diffuse graded warm ivory)' },
  { surface: 'wood', slug: 'kitchen_wood', use: 'walnut furniture/coffee table grain' },
] as const;

/** Blue multiplier for near-white teddy diffuse: Barclay website sofa is blue (Colin 2026-12-24). Cream diffuse x this = deep blue fabric, PBR maps retained. */
export const KIRIVARA_SOFA_TINT = 0x3a5f8a;

export function inKirivaraG13(x: number, y: number, z: number): boolean {
  const b = KIRIVARA_G13_BOUNDS;
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y <= b.maxY;
}

export interface KirivaraLightingProfile {
  exposure: number;
  sun: number;
  hemi: number;
  fill: number;
  env: number;
  rect: number;
  rectColor: number;
  point: number;
  emissive: number;
  extLight: number;
  streetEmissive: number;
  streetPool: number;
  backdropScale: number;
}

/**
 * Kirivara TOD profiles: softer daylight (sun carries, hemi/env fill),
 * night sun = 0 with warm practicals only (brief requirement; current
 * night profile keeps sun 0.34). Exterior/street values preserved.
 */
export const KIRIVARA_LIGHTING: Record<
  'morning' | 'noon' | 'golden' | 'night',
  KirivaraLightingProfile
> = {
  morning: {
    exposure: 0.84, sun: 0.85, hemi: 0.34, fill: 0.16, env: 0.38,
    rect: 0.5, rectColor: 0xffe3c2, point: 0.7, emissive: 0.25,
    extLight: 0, streetEmissive: 0, streetPool: 0, backdropScale: 0.98,
  },
  noon: {
    exposure: 0.74, sun: 1.0, hemi: 0.22, fill: 0.12, env: 0.18,
    rect: 0.38, rectColor: 0xe3efff, point: 0.6, emissive: 0.2,
    extLight: 0, streetEmissive: 0, streetPool: 0, backdropScale: 0.82,
  },
  golden: {
    exposure: 0.85, sun: 0.78, hemi: 0.44, fill: 0.22, env: 0.34, // lift sofa/contact detail out of near-black (hemi/fill, env<morning gate kept)
    rect: 0.55, rectColor: 0xffbe78, point: 1.9, emissive: 0.8,
    extLight: 6.5, streetEmissive: 1.85, streetPool: 0.22, backdropScale: 0.6, // darker amber sky vs Morning
  },
  night: {
    exposure: 0.88, sun: 0, hemi: 0.1, fill: 0.04, env: 0.1,
    rect: 0, rectColor: 0x5c7ca8, point: 6.8, emissive: 2.1,
    extLight: 17.0, streetEmissive: 3.6, streetPool: 0.45, backdropScale: 0.46,
  },
};

/** Per-TOD HDRI source scene for PMREM (512 in viewer): morning = cool
 * sky + pale warm window panel; golden = deep warm low panel + amber
 * bounce; noon neutral bright; night dim blue + warm practical glow.
 * Distinct Morning vs Golden is a playbook gate; a single neutral
 * RoomEnvironment for all TOD failed it. */
export function createKirivaraHdriScene(
  tod: 'morning' | 'noon' | 'golden' | 'night',
): THREE.Scene {
  const scene = new THREE.Scene();
  const conf = {
    morning: { sky: [1.4, 1.7, 2.1], win: [5.0, 4.0, 2.9], floor: [1.2, 1.0, 0.75], side: [1.7, 1.75, 1.8] },
    noon: { sky: [0.8, 0.9, 1.05], win: [3.4, 3.3, 3.0], floor: [0.55, 0.48, 0.38], side: [0.85, 0.85, 0.85] },
    golden: { sky: [1.1, 1.0, 1.3], win: [6.0, 3.4, 1.5], floor: [1.5, 1.0, 0.6], side: [1.8, 1.4, 1.0] },
    night: { sky: [0.08, 0.12, 0.22], win: [0.25, 0.35, 0.6], floor: [0.3, 0.2, 0.12], side: [0.45, 0.3, 0.18] },
  }[tod];
  const panel = (rgb: number[], w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );
    (m.material as THREE.MeshBasicMaterial).color.setRGB(rgb[0], rgb[1], rgb[2]);
    m.position.set(...pos); m.lookAt(0, 0, 0); scene.add(m);
  };
  panel(conf.sky, 30, 12, [0, 10, 0]); // sky/ceiling bounce
  panel(conf.win, 16, 7, [0, 2.5, -12]); // north glazing key
  panel(conf.floor, 24, 24, [0, -6, 0]); // floor bounce
  panel(conf.side, 14, 7, [-12, 2, 0]); // west fill
  panel(conf.side, 14, 7, [12, 2, 2]); // east fill
  panel(conf.floor, 20, 8, [0, 2, 12]); // south wall bounce
  return scene;
}

/**
 * Window portal RectAreaLights for the G.13 north/west glazing (max 3,
 * brief cap). Positions sit just inside the glass, aimed into the room.
 * Caller must init RectAreaLightUniformsLib and drive intensity from TOD.
 */
export function createKirivaraPortals(): THREE.RectAreaLight[] {
  const portals: THREE.RectAreaLight[] = [];
  // North canal glazing over sofa/dining (wall runs along northFacadeZ slope).
  const north = new THREE.RectAreaLight(0xe3efff, 0, 4.6, 1.9);
  north.position.set(-8.4, 0.75, -2.25);
  north.lookAt(-8.4, 0.1, 0.5);
  north.name = 'KirivaraPortal_North';
  portals.push(north);
  // Kitchen north-east glazing.
  const kitchen = new THREE.RectAreaLight(0xe3efff, 0, 2.2, 1.9);
  kitchen.position.set(-5.4, 0.75, -2.9);
  kitchen.lookAt(-5.2, 0.1, -0.5);
  kitchen.name = 'KirivaraPortal_Kitchen';
  portals.push(kitchen);
  // West glazing.
  const west = new THREE.RectAreaLight(0xe3efff, 0, 2.6, 1.9);
  west.position.set(-10.05, 0.75, -0.6);
  west.lookAt(-7.5, 0.1, -0.4);
  west.name = 'KirivaraPortal_West';
  portals.push(west);
  return portals;
}

export interface KirivaraContactPlacement {
  id: string;
  position: readonly [number, number, number];
  rotY: number;
  dims: readonly [number, number];
}

/** Baked-style contact shadows under G.13 living furniture. Visual only. */
export function createKirivaraContactShadows(
  placements: readonly KirivaraContactPlacement[],
  floorY = -0.7,
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  group.name = 'Kirivara_ContactShadows';
  const tex = createContactShadowTexture();
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.85, depthWrite: false, // grounded contact shadows (critic HOLD fix)
    polygonOffset: true, polygonOffsetFactor: -1, toneMapped: true,
  });
  placements.forEach((p, i) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `KirivaraContact_${p.id}`;
    mesh.scale.set(p.dims[0] + 0.40, 1, p.dims[1] + 0.40); // tighter defined contact edge
    mesh.position.set(p.position[0], floorY + 0.006 + i * 0.0005, p.position[2]);
    mesh.rotation.y = p.rotY;
    mesh.renderOrder = 2;
    mesh.userData.kirivaraDecal = true;
    mesh.userData.collidable = false;
    group.add(mesh);
  });
  return { group, disposables: [tex, geo, mat] };
}

/** Wall/floor junction AO along G.13 living solid walls. Visual only. */
export function createKirivaraWallAo(): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  group.name = 'Kirivara_WallAo';
  const tex = createWallAoTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.70, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, toneMapped: true,
  });
  const disposables: Array<{ dispose: () => void }> = [tex, mat];
  const strip = (len: number, x: number, z: number, rotY: number) => {
    const geo = new THREE.PlaneGeometry(len, 0.5);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, -0.7 + 0.25, z);
    mesh.rotation.y = rotY;
    mesh.renderOrder = 2;
    mesh.userData.kirivaraDecal = true;
    mesh.userData.collidable = false;
    group.add(mesh);
  };
  // South partition face (bed1/living wall z=1.85), facing north into room.
  strip(5.9, -7.2, 1.83, Math.PI);
  // West wall face (x=-10.2), facing east.
  strip(4.4, -10.18, -0.4, Math.PI / 2);
  // Kitchen east wall / unit run junction (x~-4.1), facing west.
  strip(3.2, -4.08, -0.7, -Math.PI / 2);
  // North glazing sill line over sofa/dining, facing south into room.
  strip(5.2, -8.2, -2.52, 0);
  return { group, disposables };
}

/**
 * Instance-local polish for a mounted G.13 living/kitchen donor slot:
 * clones materials (catalogue cache never mutated), lifts env response,
 * tames roughness toward the Cycles target, and swaps sofa fabric to the
 * Poly Haven curly_teddy_natural CC0 set when supplied (donor Sofa_01 is
 * single-material, so its small wood parts take the fabric too — reads as
 * a fully upholstered bouclé sofa; Colin to confirm visually). Geometry/transforms/names untouched.
 */
export function polishKirivaraSlotMaterials(
  root: THREE.Object3D,
  sets: {
    teddy: { d: THREE.Texture; n: THREE.Texture; r: THREE.Texture };
    wood: { d: THREE.Texture; n: THREE.Texture; r: THREE.Texture };
  } | null,
  disposables: Array<{ dispose: () => void }>,
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const src = mesh.material as THREE.MeshStandardMaterial;
    if (!src || !('roughness' in src)) return;
    const mat = src.clone();
    disposables.push(mat);
    const name = `${src.name} ${mesh.name}`;
    if (sets && /cushion|fabric|boucle|sofa/i.test(name)) {
      // Shared textures, not clones: a clone made before the image loads can
      // stay black in the viewer (coffee table proved it).
      mat.map = sets.teddy.d; mat.normalMap = sets.teddy.n;
      mat.roughnessMap = sets.teddy.r; mat.aoMap = null; mat.vertexColors = false;
      mat.normalScale.set(0.85, 0.85);
      // curly_teddy_natural diffuse averages near-white cream (233,211,187);
      // untinted it blew out white. Blue tint per Barclay website reference
      // (Colin 2026-12-24); documented derivation.
      mat.color.set(KIRIVARA_SOFA_TINT);
      mat.roughness = 1; // teddy roughnessMap 0.86-0.98
      mat.envMapIntensity = 0.5;
      const phys = mat as THREE.MeshPhysicalMaterial;
      if ('sheen' in phys) { phys.sheen = 1; phys.sheenRoughness = 0.42; phys.sheenColor = new THREE.Color(0x7fa3cc); }
    } else if (sets && /coffee|table|walnut|wood|timber/i.test(name)) {
      mat.map = sets.wood.d; mat.normalMap = sets.wood.n;
      mat.roughnessMap = sets.wood.r; mat.aoMap = null; mat.metalness = 0; mat.vertexColors = false;
      mat.normalScale.set(0.45, 0.45);
      mat.color.set(0xd8bfa4); // documented warm tint, matches walnut variant
      mat.roughness = 0.6;
    } else if (/glass/i.test(name)) {
      mat.roughness = Math.min(src.roughness ?? 0.1, 0.06);
      mat.envMapIntensity = 1.5;
    } else if (/metal|steel|chrome|brass|handle|tap/i.test(name)) {
      mat.metalness = Math.max(src.metalness ?? 0, 0.85);
      mat.roughness = Math.min(Math.max(src.roughness ?? 0.3, 0.18), 0.32);
      mat.envMapIntensity = 1.25;
    } else {
      mat.roughness = Math.max(0.12, (src.roughness ?? 1) * 0.92);
    }
    if (!/glass|cushion|fabric|boucle|sofa/i.test(name)) {
      mat.envMapIntensity = Math.max(src.envMapIntensity ?? 0.38, 0.55);
    }
    mat.needsUpdate = true;
    mesh.material = mat;
  });
}


/** Large-scale oak tone variation (procedural canvas, tileable-ish blotches).
 * Multiplied over the continuous floor slab at low opacity so planks vary
 * in tone across kitchen+living without a material break or tiling repeat. */
export function createKirivaraFloorVariationTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(196,178,152)';
  ctx.fillRect(0, 0, size, size);
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 260; i++) {
    const x = rand() * size, y = rand() * size, r = 30 + rand() * 130;
    const warm = rand() > 0.45;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, warm ? 'rgba(150,118,78,0.35)' : 'rgba(120,112,100,0.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    // wrap copies for tiling
    for (const dx of [-size, size]) for (const dy of [-size, size]) {
      ctx.save(); ctx.translate(dx, dy); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Shared G13MaterialLibrary (KirivaraMaterials): single source of truth.
 * Floor: ONE continuous slab over g13_living polygon (kitchen+living are
 * the same room polygon), world-space UV so planks never break at the
 * kitchen/living junction. No per-room overlays, no other rooms. */
export const KirivaraMaterials = {
  textureSets: KIRIVARA_TEXTURE_SETS,
  lighting: KIRIVARA_LIGHTING,
  sofaTint: KIRIVARA_SOFA_TINT,
  floor: { roomId: 'g13_living', uvPerMetre: 0.22, repeat: 3, tileMetres: 1.52, plankMm: 190 },
  hdri: { source: 'createKirivaraHdriScene per-TOD PMREM (viewer)', envIntensity: 'profile.env' },
  bake: { contactShadows: 'createKirivaraContactShadows', wallAo: 'createKirivaraWallAo' },
} as const;
export const G13MaterialLibrary = KirivaraMaterials;
