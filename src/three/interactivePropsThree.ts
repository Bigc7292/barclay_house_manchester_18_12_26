import * as THREE from 'three';
import {
  classifyInteractiveUserData,
  type TvChannelId,
} from './interactiveProps';

const tvTexCache = new Map<Exclude<TvChannelId, 'off'>, THREE.CanvasTexture>();
let canalBackdropTexCache: THREE.CanvasTexture | null = null;

export function getTvChannelTexture(channel: Exclude<TvChannelId, 'off'>): THREE.CanvasTexture {
  const existing = tvTexCache.get(channel);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;

  if (channel === 'welcome') {
    const grad=ctx.createLinearGradient(0,0,512,288);grad.addColorStop(0,'#102335');grad.addColorStop(1,'#08131d');
    ctx.fillStyle=grad;ctx.fillRect(0,0,512,288);ctx.strokeStyle='#d2b67c';ctx.lineWidth=2;ctx.strokeRect(22,22,468,244);
    ctx.textAlign='center';ctx.fillStyle='#e7cd95';ctx.font='500 25px system-ui, sans-serif';ctx.fillText('Welcome to',256,100);
    ctx.fillStyle='#f8f4e9';ctx.font='600 43px system-ui, sans-serif';ctx.fillText('Barclay House',256,155);
    ctx.fillStyle='#d0d6d8';ctx.font='17px system-ui, sans-serif';ctx.fillText('Manchester',256,199);
  } else if (channel === 'music') {
    // Quiet on-screen indicator only: audio is supplied by the visitor.
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 27px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCAL AUDIO', 256, 144);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Music playback', 256, 175);
  } else if (channel === 'ambient') {
    const grad = ctx.createLinearGradient(0, 0, 512, 288);
    grad.addColorStop(0, '#141e2e');
    grad.addColorStop(0.55, '#2b394d');
    grad.addColorStop(1, '#3b2922');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 288);

    const glow = ctx.createRadialGradient(256, 138, 12, 256, 138, 220);
    glow.addColorStop(0, 'rgba(255, 200, 128, 0.52)');
    glow.addColorStop(0.55, 'rgba(116, 162, 214, 0.22)');
    glow.addColorStop(1, 'rgba(20, 30, 46, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 288);

    ctx.strokeStyle = 'rgba(255, 228, 185, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 22, 464, 244);

    ctx.fillStyle = 'rgba(255, 244, 228, 0.85)';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('CH 1 · GALLERY AMBIENT', 42, 60);
  } else if (channel === 'canal') {
    const sky = ctx.createLinearGradient(0, 0, 0, 175);
    sky.addColorStop(0, '#0f1b33');
    sky.addColorStop(0.6, '#273c66');
    sky.addColorStop(1, '#8c5347');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 175);

    // Manchester brick mill silhouettes & glowing windows
    ctx.fillStyle = '#1b1d26';
    ctx.fillRect(20, 76, 110, 99);
    ctx.fillRect(150, 58, 140, 117);
    ctx.fillRect(320, 82, 172, 93);

    ctx.fillStyle = 'rgba(255, 198, 112, 0.88)';
    for (let x = 34; x < 475; x += 24) {
      if ((x > 130 && x < 152) || (x > 290 && x < 322)) continue;
      for (let y = 92; y < 160; y += 22) {
        if ((x + y) % 3 !== 0) {
          ctx.fillRect(x, y, 10, 12);
        }
      }
    }

    // Canal water + shimmering reflections
    const water = ctx.createLinearGradient(0, 175, 0, 288);
    water.addColorStop(0, '#13243b');
    water.addColorStop(1, '#09111d');
    ctx.fillStyle = water;
    ctx.fillRect(0, 175, 512, 113);

    ctx.fillStyle = 'rgba(255, 196, 116, 0.35)';
    for (let r = 0; r < 18; r++) {
      const rx = 36 + ((r * 57) % 420);
      const ry = 186 + (r % 6) * 15;
      ctx.fillRect(rx, ry, 28 + (r % 3) * 14, 3);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('CH 2 · ROCHDALE CANAL LIVE', 28, 36);
  } else {
    ctx.fillStyle = '#0d141f';
    ctx.fillRect(0, 0, 512, 288);

    const accent = ctx.createLinearGradient(0, 0, 512, 0);
    accent.addColorStop(0, '#f59e0b');
    accent.addColorStop(1, '#22d3ee');
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 8);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('CH 3 · BARCLAY HOUSE M1 5NG', 36, 54);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('14°C  Clear', 36, 124);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('35 Whitworth St West · Manchester', 36, 166);
    ctx.fillText('Oxford Road Station · 2 min walk', 36, 198);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.fillRect(36, 224, 440, 36);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('LOW CARBON APARTMENT CONTROLS ACTIVE', 52, 248);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  tvTexCache.set(channel, tex);
  return tex;
}

export function getCanalBackdropTexture(): THREE.CanvasTexture {
  if (canalBackdropTexCache) return canalBackdropTexCache;

  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Manchester sky (tinted smoothly by time-of-day backdropTint)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
  sky.addColorStop(0, '#78a8d4');
  sky.addColorStop(0.65, '#b8d4ea');
  sky.addColorStop(1, '#dce7f0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.62);

  // Soft clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  for (let cx = 70; cx < w; cx += 190) {
    ctx.beginPath();
    ctx.ellipse(cx, 54 + ((cx * 7) % 34), 76, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far-bank Manchester brick mills, warehouses & castlefield viaduct arches
  for (let x = 0; x < w; x += 108) {
    const bH = 74 + ((x * 19) % 62);
    ctx.fillStyle = x % 324 === 0 ? '#5c4b47' : x % 216 === 0 ? '#74483c' : '#653d34';
    ctx.fillRect(x, h * 0.58 - bH, 98, bH + 14);

    // Mill multi-pane windows
    ctx.fillStyle = 'rgba(220, 232, 242, 0.42)';
    for (let wx = x + 12; wx < x + 86; wx += 18) {
      for (let wy = Math.round(h * 0.58 - bH + 14); wy < Math.round(h * 0.55); wy += 18) {
        ctx.fillRect(wx, wy, 9, 11);
      }
    }
  }

  // Masonry canal basin retaining wall & towpath foliage
  ctx.fillStyle = '#36543d';
  for (let tx = 20; tx < w; tx += 92) {
    ctx.beginPath();
    ctx.ellipse(tx, h * 0.59, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5f5951';
  ctx.fillRect(0, h * 0.6, w, 16);

  // Rochdale Canal water band with calm masonry & sky reflections
  const water = ctx.createLinearGradient(0, h * 0.64, 0, h);
  water.addColorStop(0, '#365466');
  water.addColorStop(0.5, '#2b4758');
  water.addColorStop(1, '#1e3340');
  ctx.fillStyle = water;
  ctx.fillRect(0, h * 0.64, w, h * 0.36);

  ctx.fillStyle = 'rgba(215, 230, 240, 0.22)';
  for (let i = 0; i < 46; i++) {
    const rx = (i * 83) % (w - 50);
    const ry = h * 0.66 + (i % 7) * 16;
    ctx.fillRect(rx, ry, 26 + (i % 4) * 14, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  canalBackdropTexCache = tex;
  return tex;
}

export function createPleatedCurtainGeometry(
  width: number,
  height: number,
  folds = 6
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, Math.max(12, folds * 8), 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / width + 0.5;
    const v = 0.5 - y / height; // 0 at top header, 1 at floor hem
    const wave = Math.sin(u * Math.PI * 2 * folds) * (0.024 + 0.011 * v);
    const flare = 1 + v * 0.05;
    pos.setXYZ(i, x * flare, y, wave);
  }
  geo.computeVertexNormals();
  return geo;
}

export function remapTwoBedBackdropUVs(
  mesh: THREE.Mesh,
  yBottom = 0.45,
  yTop = 2.78
): void {
  const geom = mesh.geometry;
  const pos = geom.attributes.position;
  if (!pos) return;

  mesh.updateWorldMatrix(true, false);
  const worldPos: THREE.Vector3[] = [];
  const tmp = new THREE.Vector3();
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let cx = 0;
  let cz = 0;

  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    worldPos.push(tmp.clone());
    minX = Math.min(minX, tmp.x);
    maxX = Math.max(maxX, tmp.x);
    minZ = Math.min(minZ, tmp.z);
    maxZ = Math.max(maxZ, tmp.z);
    cx += tmp.x;
    cz += tmp.z;
  }

  if (!worldPos.length) return;
  cx /= worldPos.length;
  cz /= worldPos.length;

  // Principal horizontal tangent vector along the window plane
  let maxDistSq = -1;
  let tx = maxX - minX;
  let tz = maxZ - minZ;
  for (let i = 0; i < worldPos.length; i++) {
    for (let j = i + 1; j < worldPos.length; j++) {
      const dx = worldPos[j].x - worldPos[i].x;
      const dz = worldPos[j].z - worldPos[i].z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxDistSq) {
        maxDistSq = dSq;
        tx = dx;
        tz = dz;
      }
    }
  }
  const tLen = Math.hypot(tx, tz) || 1;
  tx /= tLen;
  tz /= tLen;

  // Orient tangent Left -> Right as viewed from inside the apartment (origin 0,0)
  if (cz * tx - cx * tz > 0) {
    tx = -tx;
    tz = -tz;
  }

  let minProj = Infinity;
  let maxProj = -Infinity;
  const projs = worldPos.map((p) => {
    const d = (p.x - cx) * tx + (p.z - cz) * tz;
    minProj = Math.min(minProj, d);
    maxProj = Math.max(maxProj, d);
    return d;
  });
  const span = Math.max(0.1, maxProj - minProj);
  const ySpan = Math.max(0.1, yTop - yBottom);

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < worldPos.length; i++) {
    const u = THREE.MathUtils.clamp((projs[i] - minProj) / span, 0, 1);
    const v = THREE.MathUtils.clamp((worldPos[i].y - yBottom) / ySpan, 0, 1);
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export interface InteractiveTvHandle {
  id: string;
  unitId: 'g13' | 'g12' | 'g11' | 'twobed';
  label: string;
  screenMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  ledMat: THREE.MeshStandardMaterial | null;
  bounceLight: THREE.PointLight;
  channel: TvChannelId;
}

export function applyTvChannelState(handle: InteractiveTvHandle, channel: TvChannelId) {
  handle.channel = channel;
  if (channel === 'off') {
    handle.screenMat.map = null;
    handle.screenMat.emissiveMap = null;
    handle.screenMat.color.setHex(0x090c10);
    handle.screenMat.emissive.setHex(0x000000);
    handle.screenMat.emissiveIntensity = 0;
    handle.screenMat.needsUpdate = true;

    if (handle.ledMat) {
      handle.ledMat.color.setHex(0xff6b5c);
      handle.ledMat.emissive.setHex(0xff4433);
      handle.ledMat.emissiveIntensity = 0.85;
      handle.ledMat.needsUpdate = true;
    }
    handle.bounceLight.intensity = 0;
    return;
  }

  const tex = getTvChannelTexture(channel);
  handle.screenMat.map = tex;
  handle.screenMat.emissiveMap = tex;
  handle.screenMat.color.setHex(0xffffff);
  handle.screenMat.emissive.setHex(0xffffff);
  handle.screenMat.emissiveIntensity = channel === 'weather' ? 0.95 : 1.1;
  handle.screenMat.needsUpdate = true;

  if (handle.ledMat) {
    handle.ledMat.color.setHex(0xcbe8ff);
    handle.ledMat.emissive.setHex(0x67e8f9);
    handle.ledMat.emissiveIntensity = 1.05;
    handle.ledMat.needsUpdate = true;
  }

  handle.bounceLight.color.setHex(
    channel === 'ambient' ? 0xffcc88 : channel === 'canal' ? 0x8dbdff : 0xbae6fd
  );
  handle.bounceLight.intensity = 1.75;
}

export interface InteractiveLampHandle {
  id: string;
  unitId: 'g13' | 'g12' | 'g11' | 'twobed';
  label: string;
  group: THREE.Object3D;
  light: THREE.PointLight;
  bulbMesh: THREE.Mesh;
  bulbMat: THREE.MeshStandardMaterial;
  shadeMaterials: Array<{
    mat: THREE.MeshStandardMaterial;
    baseEmissive: number;
    baseEmissiveIntensity: number;
  }>;
  on: boolean;
  manualOverride: boolean;
}

const MAIN_CEILING_LAMP_IDS = new Set(['g13_dining_pendant','g12_dining_pendant','g11_dining_pendant','tb_dining_pendant']);
export const isMainCeilingLamp = (handle:Pick<InteractiveLampHandle,'id'>) => MAIN_CEILING_LAMP_IDS.has(handle.id);
export const accentLampHandles = <T extends Pick<InteractiveLampHandle,'id'>>(handles:readonly T[]) => handles.filter(h=>!isMainCeilingLamp(h));
export function syncLampCircuits(handles:readonly InteractiveLampHandle[], mainOn:boolean, accentDefaultOn:boolean) {
  for (const handle of handles) {
    if (isMainCeilingLamp(handle)) { if(handle.on!==mainOn) applyLampState(handle,mainOn); }
    else if (!handle.manualOverride && handle.on!==accentDefaultOn) applyLampState(handle,accentDefaultOn);
  }
}

export function registerLampInteractiveGroup(opts: {
  id: string;
  unitId: 'g13' | 'g12' | 'g11' | 'twobed';
  label: string;
  group: THREE.Object3D;
  bulbLocalPos: [number, number, number];
  initialOn: boolean;
  lightIntensityOn?: number;
}): InteractiveLampHandle {
  const { id, unitId, label, group, bulbLocalPos, initialOn } = opts;

  group.userData.interactiveKind = 'lamp';
  group.userData.interactiveId = id;
  group.userData.interactiveLabel = label;

  // Private source-only Lower GF bedside review; never expose through query or UI.
  const privateLowerGfBedsideArmReview: boolean = true;
  let lowerGfNonEmitter: THREE.Material | undefined;
  const exactBedsideOwner = unitId === 'g11' ? id === 'g11_bed_ns_prop_0'
    : unitId === 'g12' ? (id === 'g12_bed1_ns_prop_0' || id === 'g12_bed2_ns_prop_0')
    : unitId === 'g13' ? (id === 'g13_bed1_ns_w_prop_0' || id === 'g13_bed1_ns_e_prop_0' || id === 'g13_bed2_ns_prop_0')
    : false;
  if (privateLowerGfBedsideArmReview && exactBedsideOwner &&
      group.name === `AssetSlot_${id}` && group.userData.slotId === id &&
      group.userData.assetKey === 'bedside_lamp') {
    const donorMaterials = new Set<THREE.Material>();
    group.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material])) donorMaterials.add(m);
      }
    });
    const body = [...donorMaterials].find(m => m.name === 'desk_lamp_arm_01');
    const emitter = [...donorMaterials].find(m => m.name === 'desk_lamp_arm_01_light');
    if (donorMaterials.size === 2 && body instanceof THREE.MeshStandardMaterial &&
        emitter instanceof THREE.MeshStandardMaterial && body.emissive.getHex() === 0 &&
        emitter.emissive.getHex() !== 0) lowerGfNonEmitter = body;
  }

  const shadeMaterials: InteractiveLampHandle['shadeMaterials'] = [];
  const clonedCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();

  group.traverse((obj) => {
    obj.userData.interactiveKind = 'lamp';
    obj.userData.interactiveId = id;
    obj.userData.interactiveLabel = label;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;

    const cloneStd = (m: THREE.Material): THREE.Material => {
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;
      const cached = clonedCache.get(m);
      if (cached) return cached;
      // Actual Chandelier_01 emits only from its lamp material, not the baked metal frame.
      const isMain = isMainCeilingLamp({id});
      const mainEmitter = /^(lamps_classic_chandelier_1|Chandelier_03_glass|modern_ceiling_lamp_01_glass|modern_ceiling_globe)$/i.test(m.name);
      if (isMain && !mainEmitter) return m;
      if (group.userData.provisionalG12WallSconce && m.name!=='G12_WallSconce_Opal') return m;
      const c = m.clone();
      clonedCache.set(m, c);
      // Treat warm/light fabrics, shades, or already-emissive lamp materials as glow-capable
      const hsl = { h: 0, s: 0, l: 0 };
      c.color.getHSL(hsl);
      const isShadeOrBulb =
        c.emissiveIntensity > 0 ||
        /shade|bulb|lamp|glass|fabric|linen|cream|white/i.test(c.name) ||
        hsl.l > 0.45;
      if (isShadeOrBulb) {
        shadeMaterials.push({
          mat: c,
          baseEmissive: c.emissive.getHex() || 0xffbe6b,
          baseEmissiveIntensity: m === lowerGfNonEmitter ? 0 : Math.max(c.emissiveIntensity, isMain ? 2.4 : 0.72),
        });
      }
      return c;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(cloneStd);
    } else {
      mesh.material = cloneStd(mesh.material);
    }
  });

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d8,
    emissive: 0xffbc68,
    emissiveIntensity: initialOn ? 2.4 : 0.0,
    roughness: 0.25,
    metalness: 0.0,
  });
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), bulbMat);
  bulbMesh.position.set(bulbLocalPos[0], bulbLocalPos[1], bulbLocalPos[2]);
  bulbMesh.userData.interactiveKind = 'lamp';
  bulbMesh.userData.interactiveId = id;
  bulbMesh.userData.interactiveLabel = label;
  group.add(bulbMesh);

  const light = new THREE.PointLight(0xffbe76, initialOn ? (opts.lightIntensityOn ?? 3.8) : 0, 4.2, 2);
  light.castShadow = false;
  light.position.set(bulbLocalPos[0], bulbLocalPos[1], bulbLocalPos[2]);
  light.userData.interactiveLampLight = true;
  light.userData.onIntensity = opts.lightIntensityOn ?? 3.8;
  group.add(light);

  const handle: InteractiveLampHandle = {
    id,
    unitId,
    label,
    group,
    light,
    bulbMesh,
    bulbMat,
    shadeMaterials,
    on: initialOn,
    manualOverride: false,
  };
  applyLampState(handle, initialOn);
  return handle;
}

export function applyLampState(handle: InteractiveLampHandle, on: boolean) {
  handle.on = on;
  const onIntensity =
    typeof handle.light.userData.onIntensity === 'number' ? handle.light.userData.onIntensity : 3.8;
  handle.light.intensity = on ? onIntensity : 0;
  handle.bulbMat.emissiveIntensity = on ? 2.4 : 0.0;
  handle.bulbMat.color.setHex(on ? 0xfff6e2 : 0xbdb9b0);
  handle.bulbMat.needsUpdate = true;

  for (const sm of handle.shadeMaterials) {
    sm.mat.emissive.setHex(on ? 0xffbc68 : 0x000000);
    sm.mat.emissiveIntensity = on ? sm.baseEmissiveIntensity : 0;
    sm.mat.needsUpdate = true;
  }
}

export interface InteractiveCurtainHandle {
  id: string;
  unitId: 'g13' | 'g12' | 'g11' | 'twobed';
  label: string;
  panels: Array<{
    mesh: THREE.Object3D;
    closedX: number;
    openX: number;
    curFactor: number;
  }>;
  open: boolean;
}

export function applyCurtainState(handle: InteractiveCurtainHandle, open: boolean) {
  handle.open = open;
}

export function animateCurtains(handles: InteractiveCurtainHandle[], dt: number): boolean {
  let moving = false;
  const step = Math.min(1, dt * 11.5);
  for (const handle of handles) {
    const target = handle.open ? 1 : 0;
    for (const panel of handle.panels) {
      const diff = target - panel.curFactor;
      if (Math.abs(diff) > 0.005) {
        panel.curFactor += diff * step;
        moving = true;
      } else {
        panel.curFactor = target;
      }
      panel.mesh.position.x = panel.closedX + (panel.openX - panel.closedX) * panel.curFactor;
      panel.mesh.scale.x = 1 - 0.78 * panel.curFactor;
    }
  }
  return moving;
}

export type InteractiveHitResult =
  | { kind: 'door'; doorIdx: number; distance: number }
  | { kind: 'wardrobe'; side: 'left' | 'right'; distance: number; wardrobeId?:string }
  | { kind: 'fridge'; unitId:'g13'|'g12'|'g11'; compartment?:'fridge'|'freezer'; point:THREE.Vector3; distance:number }
  | { kind: 'tv'; interactiveId: string; distance: number }
  | { kind: 'lamp'; interactiveId: string; distance: number }
  | { kind: 'curtain'; interactiveId: string; distance: number };

export function resolveInteractiveHit(
  hits: THREE.Intersection[],
  isObjectVisible: (obj: THREE.Object3D) => boolean,
  maxInteractiveDist: number
): InteractiveHitResult | null {
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i];
    if (!isObjectVisible(hit.object) || hit.distance > maxInteractiveDist) continue;

    let cur: THREE.Object3D | null = hit.object;
    for (let depth = 0; cur && depth < 6; depth++) {
      if (cur.userData.doorIdx !== undefined) {
        return {
          kind: 'door',
          doorIdx: cur.userData.doorIdx as number,
          distance: hit.distance,
        };
      }

      if(cur.userData.g13WardrobeSide === 'left' || cur.userData.g13WardrobeSide === 'right') {
        return {kind:'wardrobe',side:cur.userData.g13WardrobeSide,distance:hit.distance,...(typeof cur.userData.sharedWardrobeId==='string'?{wardrobeId:cur.userData.sharedWardrobeId}:{})};
      }
      if(['g13','g12','g11'].includes(cur.userData.sharedFridgeUnit)){
        const compartment=cur.userData.sharedFridgeCompartment;
        return {kind:'fridge',unitId:cur.userData.sharedFridgeUnit,
          ...(compartment==='fridge'||compartment==='freezer'?{compartment}:{}),point:hit.point.clone(),distance:hit.distance};
      }
      const propKind = classifyInteractiveUserData(cur.userData);
      if (propKind === 'tv' || propKind === 'lamp' || propKind === 'curtain') {
        const id =
          (cur.userData.interactiveId as string | undefined) ??
          (cur.userData.slotId as string | undefined) ??
          cur.name;
        return { kind: propKind, interactiveId: id, distance: hit.distance };
      }
      cur = cur.parent;
    }

    const mesh = hit.object as THREE.Mesh;
    const mat = !Array.isArray(mesh.material) ? mesh.material : null;
    const isTransparentGlass = Boolean(mat && mat.transparent && mat.opacity <= 0.25);
    if (isTransparentGlass) {
      continue;
    }

    // Opaque non-interactive wall/floor/furniture blocks clicks behind it
    return null;
  }

  return null;
}
