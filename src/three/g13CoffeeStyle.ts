import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Existing fitted CoffeeTable_01 render envelope, not surveyed furniture. */
export const G13_COFFEE_ENVELOPE = [1.139756, .387246, .720] as const;
export const G13_COFFEE_TILE_M = 1;
export const G13_COFFEE_MAPS = {
  diffuse: '/review-g13-coffee/oak_veneer_03_diff_1k.jpg',
  normal: '/review-g13-coffee/oak_veneer_03_nor_gl_1k.jpg',
  roughness: '/review-g13-coffee/oak_veneer_03_rough_1k.jpg',
} as const;
export type CoffeeRole = keyof typeof G13_COFFEE_MAPS;
export type CoffeeMaps = Record<CoffeeRole, THREE.Texture>;

export function g13CoffeeStyleRequested(search: string, preset: string) {
  const values = new URLSearchParams(search).getAll('g13CoffeeStyleReview');
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset) &&
    values.length === 1 && values[0] === '1' && search.replace(/^\?/, '').split('&').includes('g13CoffeeStyleReview=1');
}
export const useG13CoffeeStyle = (id: string, enabled: boolean) => enabled && id === 'g13_ctable';

export function configureCoffeeTexture(tex: THREE.Texture, role: CoffeeRole, anisotropy: number) {
  tex.colorSpace = role === 'diffuse' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  return tex;
}
export function validCoffeeImage(tex: THREE.Texture) {
  const im = tex.image as {naturalWidth?: number; naturalHeight?: number; width?: number; height?: number} | undefined;
  return !!im && (im.naturalWidth ?? im.width) === 1024 && (im.naturalHeight ?? im.height) === 1024;
}
/** No partial-map state: a failure leaves the labelled scalar study. */
export function coffeeMapGate(apply: (maps: CoffeeMaps) => void) {
  let failed = false, done = false;
  const maps: Partial<CoffeeMaps> = {};
  return {
    fail() { if (!done) failed = true; },
    accept(role: CoffeeRole, texture: THREE.Texture) {
      if (failed || done) return false;
      if (!validCoffeeImage(texture)) { failed = true; return false; }
      maps[role] = texture;
      if (!maps.diffuse || !maps.normal || !maps.roughness) return false;
      done = true; apply(maps as CoffeeMaps); return true;
    },
  };
}

/** Apply physical metres to the face UVs of a rounded box, preserving face
 * orientation/normal tangents. Grain runs along the long X direction. */
export function coffeeMetricUv(geo: THREE.BufferGeometry, w: number, h: number, d: number) {
  const uv = geo.getAttribute('uv');
  if (!uv || geo.index || geo.groups.length !== 6) return false;
  const sizes = [[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for (const group of geo.groups) {
    if (group.materialIndex === undefined) return false;
    const dims = sizes[group.materialIndex];
    if (!dims) return false;
    for (let i=group.start; i<group.start+group.count; i++) {
      uv.setXY(i, uv.getX(i)*dims[0]/G13_COFFEE_TILE_M, uv.getY(i)*dims[1]/G13_COFFEE_TILE_M);
    }
  }
  uv.needsUpdate = true;
  return true;
}

export function makeG13CoffeeStyle() {
  const [w,h,d] = G13_COFFEE_ENVELOPE;
  const topH = .032, rail = .022, leg = .022;
  const group = new THREE.Group();
  group.name = 'G13_ModernCoffee_Provisional';
  group.userData.surfaceStatus = 'scalar-prototype';
  const resources: {dispose():void}[] = [];
  const track = <T extends {dispose():void}>(r:T):T => { resources.push(r); return r; };
  const wood = track(new THREE.MeshStandardMaterial({color:0xe1be93, roughness:.65, metalness:0}));
  wood.name = 'G13_Coffee_IllustrativeOak';
  const metal = track(new THREE.MeshStandardMaterial({color:0x242424, metalness:.35, roughness:.56}));
  metal.name = 'G13_Coffee_SatinBlackFrame';
  const add = (name:string, geo:THREE.BufferGeometry, mat:THREE.Material, x:number,y:number,z:number) => {
    const mesh = new THREE.Mesh(track(geo), mat);
    mesh.name = name; mesh.position.set(x,y,z); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const geo = new RoundedBoxGeometry(w, topH, d, 2, .004);
  const uvReady = coffeeMetricUv(geo,w,topH,d);
  const top = add('Coffee_Oak_ThinTop',geo,wood,0,h-topH/2,0);
  const lx=w/2-.038, lz=d/2-.038, bearing=h-topH;
  for (const x of [-lx,lx]) for (const z of [-lz,lz]) {
    add('Coffee_Black_Leg',new RoundedBoxGeometry(leg,bearing,leg,1,.003),metal,x,bearing/2,z);
  }
  for (const z of [-lz,lz]) {
    add('Coffee_Black_LongRail',new RoundedBoxGeometry(2*lx,rail,rail,1,.003),metal,0,bearing-rail/2,z);
  }
  for (const x of [-lx,lx]) {
    add('Coffee_Black_EndRail',new RoundedBoxGeometry(rail,rail,2*lz,1,.003),metal,x,bearing-rail/2,0);
  }
  const apply = (maps:CoffeeMaps) => {
    if (!uvReady || !Object.values(maps).every(validCoffeeImage)) return false;
    // No multiplicative tint on the photographed diffuse; preserve its tone.
    wood.color.setHex(0xffffff); wood.map=maps.diffuse; wood.normalMap=maps.normal;
    wood.roughnessMap=maps.roughness; wood.roughness=1;
    wood.normalScale.set(.25,.25); wood.needsUpdate=true;
    group.userData.surfaceStatus='cc0-oak-veneer03'; return true;
  };
  return {group, top, resources, apply, uvReady};
}
