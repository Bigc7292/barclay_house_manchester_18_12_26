import * as THREE from 'three';

/** Exact Poly Haven Sofa_01 normal atlas (CC0); the existing registered diffuse
 * and packed roughness/metalness atlas, including the carved wooden frame, stay
 * unchanged. This is an opt-in one-owner trial, not a default material release. */
export const G11_SOFA_NORMAL_URL = '/review-g11-sofa-normal/Sofa_01_nor_gl_2k.jpg';
export function g11SofaNormalRequested(search: string): boolean {
  const values = new URLSearchParams(search).getAll('g11SofaNormalReview');
  const raw = search.replace(/^\?/, '').split('&');
  return values.length === 1 && values[0] === '1' && raw.includes('g11SofaNormalReview=1');
}

function dimensions(texture: THREE.Texture): [number, number] {
  const image = texture.image as {width?: number; height?: number; naturalWidth?: number; naturalHeight?: number} | undefined;
  return [image?.naturalWidth || image?.width || 0, image?.naturalHeight || image?.height || 0];
}
function hasSize(texture: THREE.Texture | null, size: number) {
  return texture !== null && dimensions(texture).every(v => v === size);
}

/** Fail closed for alternate sofa fallback, material arrays, unknown mesh or
 * atlas, already-installed/replaced owner, or a procedural proxy. */
type SofaNormalUnit = 'g11' | 'g12';
function target(group: THREE.Group, unit: SofaNormalUnit, ownsStockMaterialHooks?: (m:THREE.MeshStandardMaterial)=>boolean) {
  const slotId = unit+'_sofa', roomLabel = unit+'_living';
  if (group.name !== 'AssetSlot_'+slotId || group.userData.slotId !== slotId ||
      group.userData.assetKey !== 'sofa_main' || group.userData.roomLabel !== roomLabel) return null;
  const meshes: THREE.Mesh[] = [];
  group.traverse(obj => { if (obj instanceof THREE.Mesh) meshes.push(obj); });
  if (meshes.length !== 1) return null;
  const mesh = meshes[0];
  const original = mesh.material;
  if (mesh.name !== 'Sofa_01' || mesh.userData.slotId !== slotId ||
      mesh.userData.assetKey !== 'sofa_main' || mesh.userData.roomLabel !== roomLabel ||
      mesh.geometry.getAttribute('position')?.count !== 2708 ||
      mesh.geometry.getAttribute('normal')?.count !== 2708 ||
      mesh.geometry.getAttribute('uv')?.count !== 2708 || mesh.geometry.index?.count !== 12303 ||
      !(original instanceof THREE.MeshStandardMaterial) || original.name !== 'Sofa_01' ||
      !hasSize(original.map, 1024) || !hasSize(original.normalMap, 1024) ||
      !hasSize(original.roughnessMap, 1024) || original.roughnessMap !== original.metalnessMap ||
      original.normalMap?.colorSpace !== THREE.NoColorSpace || original.normalMap.flipY !== false ||
      original.normalMap.name !== 'Sofa_01_nor_gl' || original.map?.name !== 'Sofa_01_diff' ||
      original.roughnessMap?.name !== 'Sofa_01_metallic-Sofa_01_roughness' ||
      original.normalMap.mipmaps.length !== 0 ||
      (!(original.onBeforeCompile === THREE.Material.prototype.onBeforeCompile &&
         original.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey) &&
       ownsStockMaterialHooks?.(original)!==true)) return null;
  return {mesh, original};
}

type Owned = {dispose: () => void};
type Options = {
  load: (url: string) => Promise<THREE.Texture>;
  isDisposed: () => boolean;
  track: (resource: Owned) => void;
  ownsStockMaterialHooks?: (m:THREE.MeshStandardMaterial)=>boolean;
};

/** Only copy sampling metadata on the independently loaded candidate texture;
 * its decoded image Source is retained. Never write through the donor's shared
 * Texture or Material (or through a shared Source). Keep any active clipping
 * plane references because viewer may update plane.constant after installation. */
async function upgradeSofaNormal(group: THREE.Group, unit: SofaNormalUnit, options: Options): Promise<boolean> {
  const initial = target(group,unit,options.ownsStockMaterialHooks);
  if (!initial || options.isDisposed()) return false;
  let loaded: THREE.Texture | null = null;
  try {
    loaded = await options.load(G11_SOFA_NORMAL_URL);
    if (loaded === initial.original.normalMap || loaded === initial.original.map ||
        loaded === initial.original.roughnessMap || loaded === initial.original.metalnessMap) {
      loaded = null;
      return false;
    }
    const admitted = target(group,unit,options.ownsStockMaterialHooks);
    if (options.isDisposed() || !admitted || admitted.mesh !== initial.mesh ||
        admitted.original !== initial.original || !hasSize(loaded, 2048) || !group.parent) return false;

    const original = initial.original;
    const donor = original.normalMap!;
    // Three.Texture.copy() temporarily shares Source and sets needsUpdate,
    // which changes the donor's source version; copy sampler/UV/data metadata
    // explicitly instead. The existing decoded image and source remain private.
    if (loaded.source === donor.source) return false;
    loaded.mapping = donor.mapping;
    loaded.channel = donor.channel;
    loaded.wrapS = donor.wrapS; loaded.wrapT = donor.wrapT;
    loaded.magFilter = donor.magFilter; loaded.minFilter = donor.minFilter;
    loaded.anisotropy = donor.anisotropy;
    loaded.format = donor.format; loaded.internalFormat = donor.internalFormat;
    loaded.type = donor.type;
    loaded.offset.copy(donor.offset); loaded.repeat.copy(donor.repeat);
    loaded.center.copy(donor.center); loaded.rotation = donor.rotation;
    loaded.matrixAutoUpdate = donor.matrixAutoUpdate; loaded.matrix.copy(donor.matrix);
    loaded.generateMipmaps = donor.generateMipmaps;
    loaded.premultiplyAlpha = donor.premultiplyAlpha; loaded.flipY = donor.flipY;
    loaded.unpackAlignment = donor.unpackAlignment; loaded.colorSpace = donor.colorSpace;
    loaded.name = unit.toUpperCase()+'_Sofa_01_2k_Normal';
    loaded.needsUpdate = true;

    const material = original.clone();
    if(material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||material.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey||material.onBeforeRender!==THREE.Material.prototype.onBeforeRender){material.dispose();return false;}
    material.name = unit.toUpperCase()+'_Sofa_01_2k_Normal';
    material.clippingPlanes = original.clippingPlanes;
    material.normalMap = loaded;
    material.needsUpdate = true;
    options.track(loaded);
    options.track(material);
    initial.mesh.material = material;
    loaded = null; // resources now owned by scene disposables
    return true;
  } catch {
    return false;
  } finally {
    loaded?.dispose(); // stale/disposed/invalid candidates never replace donor
  }
}

export function upgradeG11SofaNormal(group: THREE.Group, options: Options): Promise<boolean> {
  return upgradeSofaNormal(group,'g11',options);
}

/** Separate owner-specific opt-in. Existing original G12 room layout and
 * alternate fallback remain unchanged; same verified Sofa_01 normal atlas. */
export function g12SofaNormalRequested(search: string, activePreset: string): boolean {
  const p=new URLSearchParams(search), raw=search.replace(/^\?/, '').split('&');
  const exact=(k:string,v:string)=>p.getAll(k).length===1 && p.get(k)===v && raw.includes(k+'='+v);
  const unit=activePreset==='lgf_all'?'all':
    /^(g12_overview|g12_lounge|g12_kitchen|g12_bed1|g12_bed2|g12_bath)$/.test(activePreset)?'g12':null;
  const walk=p.get('walk');
  return !!unit && exact('g12SofaNormalReview','1') && exact('space','lowergf') &&
    exact('model','project') && exact('preset',activePreset) && exact('unit',unit) &&
    (walk==='0' || (unit==='g12' && walk==='1')) && exact('walk',walk);
}
export function upgradeG12SofaNormal(group: THREE.Group, options: Options): Promise<boolean> {
  return upgradeSofaNormal(group,'g12',options);
}
