import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Rounded, filled textile cushion centred at the requested dimensions. */
export function createTwoBedCushionGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 40, 24);
  const positions = geometry.getAttribute('position');
  const signedPow = (n: number, power: number) => Math.sign(n) * Math.pow(Math.abs(n), power);
  for (let i = 0; i < positions.count; i++) {
    const sx = positions.getX(i);
    const sy = positions.getY(i);
    const sz = positions.getZ(i);
    // A squarer silhouette than an ellipsoid, with full cheeks and a pinched perimeter.
    const x = signedPow(sx, 0.48);
    const y = signedPow(sy, 0.48);
    const pinched = 1 - 0.12 * (x * x + y * y);
    const wrinkles = 1 + 0.035 * Math.sin(14 * Math.atan2(y, x)) * Math.pow(1 - Math.abs(sz), 2);
    positions.setXYZ(i, x * width / 2, y * height / 2, signedPow(sz, 0.72) * depth / 2 * pinched * wrinkles);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  // SphereGeometry duplicates seam/pole vertices for UVs. Average coincident
  // normals across both UV islands so neither creates a lighting seam.
  const normals = geometry.getAttribute('normal');
  const groups = new Map<string, number[]>();
  for (let i = 0; i < positions.count; i++) {
    const key = [positions.getX(i), positions.getY(i), positions.getZ(i)]
      .map((n) => Math.round(n * 1e5)).join(':');
    const group = groups.get(key) ?? [];
    group.push(i);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const n = new THREE.Vector3();
    for (const i of group) n.add(new THREE.Vector3(normals.getX(i), normals.getY(i), normals.getZ(i)));
    n.normalize();
    for (const i of group) normals.setXYZ(i, n.x, n.y, n.z);
  }
  normals.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export const TWO_BED_MEASURED_SOFA_DECOR_Y = 0.42;
export const TWO_BED_MEASURED_THROW_X = 0.38;
export const TWO_BED_MEASURED_CUSHIONS = [
  { x: -0.48, y: 0.155, z: -0.095, ry: 0.10, rx: -0.14, ochre: false },
  { x: -0.08, y: 0.155, z: -0.085, ry: -0.10, rx: -0.14, ochre: true },
  { x: 0.48, y: 0.155, z: -0.095, ry: -0.10, rx: -0.14, ochre: false },
] as const;

/** Explicit comparison flag. Omitted, duplicate or unknown values preserve live. */
export function isTwoBedSoftRecoveryRequested(search: string): boolean {
  const values = new URLSearchParams(search).getAll('twoBedSoftRecovery');
  return values.length === 1 && values[0] === '1';
}

/** Continuous typical-sofa throw. Local coordinates relative to the 0.42m
 * decor anchor and measured normalized Sofa_01 (seat ~0.40m, front z~0.347m). */
export function createTwoBedThrowGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.008, 0.030),
    new THREE.Vector3(0, -0.010, 0.150),
    new THREE.Vector3(0, -0.017, 0.285),
    new THREE.Vector3(0, -0.036, 0.323),
    new THREE.Vector3(0, -0.075, 0.353),
    new THREE.Vector3(0, -0.158, 0.366),
    new THREE.Vector3(0, -0.306, 0.365),
  ], false, 'centripetal');
  const across = 18;
  const along = 32;
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r <= along; r++) {
    const t = r / along;
    const p = curve.getPoint(t);
    for (let c = 0; c <= across; c++) {
      const u = c / across;
      const drape = THREE.MathUtils.smoothstep(t, 0.55, 0.92);
      const wave = Math.sin(u * Math.PI * 7 + t * 3.2) * (0.0017 + drape * 0.007);
      const hem = t ** 9 * (0.007 * Math.sin(u * Math.PI * 3) + 0.003 * Math.sin(u * 18));
      positions.push((u - 0.5) * 0.38 + 0.005 * Math.sin(t * 4 + u * Math.PI * 2), p.y + wave * (1 - drape) + hem, p.z + wave * drape);
      uv.push(u, 1 - t);
    }
  }
  for (let r = 0; r < along; r++) {
    for (let c = 0; c < across; c++) {
      const a = r * (across + 1) + c;
      const b = a + across + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** The measured Poly Haven Sofa_01 used for the textile fit; fail closed
 * for other donor shapes rather than floating decor on an alternate. */
export function isMeasuredTwoBedSofa(group: THREE.Object3D, fittedSize: THREE.Vector3): boolean {
  if (Math.abs(fittedSize.x - 1.65726) > 0.01 ||
      Math.abs(fittedSize.y - 0.84) > 0.01 ||
      Math.abs(fittedSize.z - 0.69394) > 0.01) return false;
  let matches = 0;
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && child.name === 'Sofa_01') matches++;
  });
  return matches === 1;
}

export type TypicalPlantVariant = 'plant_floor_tall' | 'plant_floor_medium' | 'plant_shelf_small';

export function isTypicalPlantVariant(key: string): key is TypicalPlantVariant {
  return key === 'plant_floor_tall' || key === 'plant_floor_medium' || key === 'plant_shelf_small';
}

/** True only for the foliage meshes of the already licensed catalogue models,
 * not pot-only fallbacks. Never mutate shared model/material assets. */
export function hasCataloguePlantFoliage(group: THREE.Object3D): boolean {
  let found = false;
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && /^potted_plant_0[124]_(?:leaves|plant)(?:[_.-].*)?$/i.test(child.name)) found = true;
  });
  return found;
}

/** Resolve only uniquely identified, explicitly listed original meshes.
 * GLTFLoader removes dots from Blender's duplicate names (Plant_leaf.001).
 * Ambiguous/missing names and non-mesh nodes are never modified. */
export function hideExplicitTwoBedLegacyMeshes(
  nodeByName: ReadonlyMap<string, readonly THREE.Object3D[]>, names: readonly string[],
): void {
  for (const name of names) {
    const matches = new Set([
      ...(nodeByName.get(name) ?? []),
      ...(nodeByName.get(THREE.PropertyBinding.sanitizeNodeName(name)) ?? []),
    ]);
    if (matches.size !== 1) continue;
    const mesh = matches.values().next().value as THREE.Mesh | undefined;
    if (mesh?.isMesh) mesh.visible = false;
  }
}

const leafGreen = new THREE.Color(0x345d35);
const leafNew = new THREE.Color(0x73934b);

function createLeaf(
  base: THREE.Vector3, angle: number, length: number, width: number,
  rise: number, curl: number, shade: number,
): THREE.BufferGeometry {
  const along = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  const across = new THREE.Vector3(-along.z, 0, along.x);
  const positions: number[] = [];
  const colors: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const rows = 11;
  const columns = 7;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const shape = Math.sin(Math.PI * t) ** 0.83;
    for (let c = 0; c < columns; c++) {
      const v = 2 * c / (columns - 1) - 1;
      // Non-flat, elliptic leaf with curved tip, raised central vein and
      // restrained waviness at the edges; no cardboard planes or box shapes.
      const side = v * width * 0.5 * shape * (1 + 0.06 * Math.sin(t * 19 + v * 2));
      const offsetY = rise * t - curl * t * t + width * shape * (0.17 * (1 - Math.abs(v)) + 0.035 * Math.sin(t * 13 + v * 4));
      const p = base.clone().addScaledVector(along, length * t).addScaledVector(across, side);
      p.y += offsetY;
      positions.push(p.x, p.y, p.z);
      const color = leafGreen.clone().lerp(leafNew, shade + 0.15 * t);
      if (c === (columns - 1) / 2) color.lerp(leafNew, 0.25);
      colors.push(color.r, color.g, color.b);
      uv.push((v + 1) / 2, t);
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < columns - 1; c++) {
      const a = r * columns + c;
      const b = a + columns;
      // Endpoint rows converge to one point: omit the collapsed triangle.
      if (r !== 0) indices.push(a, b, a + 1);
      if (r !== rows - 2) indices.push(a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mergeAndDispose(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error('Unable to merge typical plant geometry');
  return merged;
}

/**
 * Immediate and failure-safe typical two-bed greenery. Fits existing catalogue
 * envelopes/anchors and is replaced only by a foliage-bearing catalogue model.
 * One ceramic, one soil, one stem and one foliage draw; no new downloads.
 */
export function createTwoBedPlantFallback(
  variant: TypicalPlantVariant, dims: readonly [number, number, number],
): THREE.Group {
  const [w, h, d] = dims;
  const footprint = Math.min(w, d);
  const radius = footprint * (variant === 'plant_floor_tall' ? 0.31 : 0.35);
  const potH = h * (variant === 'plant_floor_tall' ? 0.25 : 0.32);
  const group = new THREE.Group();
  group.name = 'TypicalBotanicalFallback';
  const potProfile = [
    [0, 0], [0.66 * radius, 0], [0.73 * radius, potH * 0.04],
    [0.88 * radius, potH * 0.86], [radius, potH * 0.93],
    [radius, potH], [0.88 * radius, potH], [0.85 * radius, potH * 0.88],
    [0.72 * radius, potH * 0.14], [0, potH * 0.14],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 40),
    new THREE.MeshStandardMaterial({ color: 0xaea391, roughness: 0.82, metalness: 0 }));
  pot.name = 'CeramicPlanter';
  group.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, potH * 0.045, 32),
    new THREE.MeshStandardMaterial({ color: 0x453b30, roughness: 1 }));
  soil.position.y = potH * 0.89;
  soil.name = 'RecessedSoil';
  group.add(soil);

  const leafCount = variant === 'plant_floor_tall' ? 19 : variant === 'plant_floor_medium' ? 15 : 12;
  const stems: THREE.BufferGeometry[] = [];
  const leaves: THREE.BufferGeometry[] = [];
  const stemStart = new THREE.Vector3(0, potH * 0.90, 0);
  for (let i = 0; i < leafCount; i++) {
    const t = i / Math.max(1, leafCount - 1);
    const angle = i * 2.399963 + 0.14 * Math.sin(i * 1.43);
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const height = potH + (h - potH) * (0.10 + 0.73 * t);
    const stemTop = radial.clone().multiplyScalar(footprint * (0.065 + 0.025 * Math.sin(i * 1.7)));
    stemTop.y = height;
    const stalk = new THREE.QuadraticBezierCurve3(stemStart, new THREE.Vector3(0, (stemStart.y + height) * 0.57, 0), stemTop);
    stems.push(new THREE.TubeGeometry(stalk, 9, footprint * (0.009 + 0.008 * (1 - t)), 6, false));
    const length = footprint * (0.37 + 0.045 * Math.sin(i * 3.1)) * (1 - 0.30 * t);
    const width = length * (0.36 + 0.15 * Math.sin(1.6 + i * 2.8));
    leaves.push(createLeaf(stemTop, angle, length, width, h * (0.13 + 0.065 * Math.sin(i * 2.6)), h * (0.11 + 0.05 * Math.cos(i * 2.1)), 0.08 + 0.44 * t));
  }
  const stalkMesh = new THREE.Mesh(mergeAndDispose(stems),
    new THREE.MeshStandardMaterial({ color: 0x65754a, roughness: 0.79 }));
  stalkMesh.name = 'CurvedStems';
  group.add(stalkMesh);
  const foliage = new THREE.Mesh(mergeAndDispose(leaves),
    new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.68, side: THREE.DoubleSide, envMapIntensity: 0.22 }));
  foliage.name = 'SculptedBroadLeaves';
  group.add(foliage);
  group.traverse((object) => {
    if (!(object as THREE.Mesh).isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
  });
  return group;
}
