import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { noExteriorLoadMark, type ExteriorLoadMark } from './exteriorLoadProfile';
import { currentExteriorModel } from '../data/exteriorAssets';

// Model is shared with native Maps; the AO files are standalone-only.
export const exteriorReleaseFiles = {
  model: currentExteriorModel,
  ao: ['/stage/plain.ao.bin', 'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde'],
  layout: ['/stage/plain.ao.json', 'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415'],
} as const;

const pbrNames = [
  'MAT_Arch_Rustication',
  'MAT_Facade_Limestone',
  'MAT_Mullions_DarkSteel',
  'MAT_Canal_Render',
] as const;
const meshCount = 65;
const vertexCount = 138206;

export function applyExteriorReleaseAO(scene: T.Object3D, layout: unknown, bytes: Uint8Array) {
  if (!layout || typeof layout !== 'object') throw new Error('Exterior AO layout is absent');
  const expected = layout as { assetHash?: string; byteLength?: number; counts?: number[] };
  const meshes: T.Mesh[] = [];
  scene.traverse((object) => { if (object instanceof T.Mesh) meshes.push(object); });

  // Validate pairing and vertex order before assigning any colors. The baked colors
  // are indexed by primitive/vertex order, never reusable across different GLBs.
  if (expected.assetHash !== exteriorReleaseFiles.model[1] ||
      bytes.length !== vertexCount || expected.byteLength !== vertexCount ||
      meshes.length !== meshCount || !Array.isArray(expected.counts) ||
      expected.counts.length !== meshes.length ||
      expected.counts.some((n, i) => !Number.isSafeInteger(n) || n <= 0 ||
        n !== meshes[i].geometry.getAttribute('position')?.count) ||
      expected.counts.reduce((sum, n) => sum + n, 0) !== bytes.length) {
    throw new Error('Exterior AO and model do not match');
  }

  const found = new Set<string>();
  for (const {geometry, material} of meshes) {
    if (!(material instanceof T.MeshStandardMaterial) || !pbrNames.some((name) => name === material.name)) continue;
    if (!material.map || !material.normalMap || !material.roughnessMap ||
        !geometry.getAttribute('normal') || !geometry.getAttribute('uv') ||
        !geometry.getAttribute('tangent')) {
      throw new Error('Exterior PBR attributes are incomplete');
    }
    found.add(material.name);
  }
  if (found.size !== pbrNames.length) throw new Error('Exterior PBR materials are incomplete');

  let offset = 0;
  const painted = new Set<T.BufferGeometry>();
  for (const mesh of meshes) {
    const {geometry, material} = mesh;
    const count = geometry.getAttribute('position').count;
    const start = offset;
    offset += count;
    if (!(material instanceof T.MeshStandardMaterial) || painted.has(geometry) ||
        geometry.hasAttribute('color') || material.transparent || material.alphaTest > 0 ||
        /glass|glazing|backdrop|emissive|leaves|lamp_light|screen|mirror/i.test(material.name)) continue;

    const color = new Uint8Array(count * 3);
    const strength = material.aoMap ? 0.26 * 0.48 : 0.26;
    for (let i = 0; i < count; i++) {
      color.fill(Math.round(255 - (255 - bytes[start + i]) * strength), i * 3, i * 3 + 3);
    }
    geometry.setAttribute('color', new T.Uint8BufferAttribute(color, 3, true));
    material.vertexColors = true;
    material.needsUpdate = true;
    painted.add(geometry);
  }
}

async function fetchVerified([url, hash]: readonly [string, string], signal: AbortSignal, mark:ExteriorLoadMark, name:string) {
  mark(name+'-fetch-start');
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Standalone exterior asset HTTP ' + response.status);
  const bytes = await response.arrayBuffer();
  mark(name+'-bytes');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(digest, (n) => n.toString(16).padStart(2, '0')).join('');
  mark(name+'-sha');
  if (actual !== hash) throw new Error('Unexpected standalone exterior asset');
  return bytes;
}

/** Start the existing three verified transfers without waiting for renderer/PMREM setup. */
export function prefetchExteriorRelease(signal:AbortSignal,mark:ExteriorLoadMark=noExteriorLoadMark){
  return Promise.all([
    fetchVerified(exteriorReleaseFiles.model, signal,mark,'core'),
    fetchVerified(exteriorReleaseFiles.ao, signal,mark,'ao'),
    fetchVerified(exteriorReleaseFiles.layout, signal,mark,'layout'),
  ]);
}
export async function loadExteriorRelease(
  signal: AbortSignal,
  dispose: (scene: T.Object3D) => void,
  mark:ExteriorLoadMark=noExteriorLoadMark,
  prepared?:ReturnType<typeof prefetchExteriorRelease>,
) {
  const [model, ao, metadata] = await (prepared??prefetchExteriorRelease(signal,mark));
  signal.throwIfAborted();
  const layout: unknown = JSON.parse(new TextDecoder().decode(metadata));
  mark('core-parse-start');
  const gltf = await new GLTFLoader().parseAsync(model, '/stage/');
  mark('core-parse-end');
  try {
    signal.throwIfAborted();
    applyExteriorReleaseAO(gltf.scene, layout, new Uint8Array(ao));
    mark('core-ao-applied');
    return gltf;
  } catch (error) {
    dispose(gltf.scene);
    throw error;
  }
}
