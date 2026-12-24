import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { coffeeMetricUv, validCoffeeImage, G13_COFFEE_MAPS, type CoffeeMaps, type CoffeeRole } from './g13CoffeeStyle';

/** Exact prior ClassicConsole_01 fitted envelope, not surveyed furniture. */
export const G13_MEDIA_ENVELOPE = [1.152142, .708652, .440] as const;
export function g13MediaStyleRequested(search: string, preset: string) {
  const q = new URLSearchParams(search);
  const one = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value;
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset) &&
    one('space', 'lowergf') && one('unit', 'g13') && one('g13MediaStyleReview', '1') &&
    search.replace(/^\?/, '').split('&').includes('g13MediaStyleReview=1');
}
export const useG13MediaStyle = (id: string, enabled: boolean) => enabled && id === 'g13_tv';

type OakSubscriber = { ready: (maps: CoffeeMaps) => void; failed: () => void };
type OakLoader = (role: CoffeeRole, loaded: (texture: THREE.Texture) => void, failure: () => void) => void;

/** Scene-local, lazy three-map cache shared by the opted-in coffee and console.
 * Texture ownership remains with the scene's existing disposal set. */
export function createG13SceneOakCache(load: OakLoader, isDisposed: () => boolean) {
  let state: 'idle' | 'loading' | 'ready' | 'failed' | 'disposed' = 'idle';
  let subscribers: OakSubscriber[] = [];
  const maps: Partial<CoffeeMaps> = {};
  const notify = (s: OakSubscriber) => {
    if (isDisposed() || state === 'disposed') return;
    if (state === 'ready') {
      try { s.ready(maps as CoffeeMaps); } catch { s.failed(); }
    } else if (state === 'failed') s.failed();
  };
  const settle = (next: 'ready' | 'failed') => {
    if (state !== 'loading' || isDisposed()) return;
    state = next;
    const listeners = subscribers; subscribers = [];
    for (const s of listeners) notify(s);
  };
  const failure = () => settle('failed');
  const accept = (role: CoffeeRole, texture: THREE.Texture) => {
    if (state !== 'loading' || isDisposed() || maps[role]) return;
    if (!validCoffeeImage(texture)) { failure(); return; }
    maps[role] = texture;
    if (maps.diffuse && maps.normal && maps.roughness) settle('ready');
  };
  return {
    subscribe(s: OakSubscriber) {
      if (isDisposed() || state === 'disposed') return;
      if (state === 'ready' || state === 'failed') { notify(s); return; }
      subscribers.push(s);
      if (state !== 'idle') return;
      state = 'loading';
      for (const role of Object.keys(G13_COFFEE_MAPS) as CoffeeRole[]) {
        if (state !== 'loading') break;
        try { load(role, texture => accept(role, texture), failure); } catch { failure(); }
      }
    },
    dispose() { state = 'disposed'; subscribers = []; },
  };
}

/** Design study only. All visible colliders fit the old model's bounds.
 * Cabinet top stays at the original fitted height; existing TV support remains unchanged. */
export function makeG13MediaStyle(maps: CoffeeMaps) {
  if (!maps.diffuse || !maps.normal || !maps.roughness || ![maps.diffuse, maps.normal, maps.roughness].every(validCoffeeImage)) return null;
  const [w, h, d] = G13_MEDIA_ENVELOPE;
  const group = new THREE.Group();
  group.name = 'AssetSlot_g13_tv';
  Object.assign(group.userData, {
    assetKey: 'tv_console', slotId: 'g13_tv', roomLabel: 'g13_living',
    specTitle: 'G.13 media cabinet style study', provisionalModernMedia: true,
    mediaCabinetDimsM: [...G13_MEDIA_ENVELOPE],
  });
  const resources: { dispose(): void }[] = [];
  const colliders: THREE.Mesh[] = [];
  const track = <T extends { dispose(): void }>(r: T): T => { resources.push(r); return r; };
  const dispose = () => resources.forEach(r => r.dispose());
  try {
    const oak = track(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: maps.diffuse, normalMap: maps.normal, roughnessMap: maps.roughness,
      roughness: 1, metalness: 0, normalScale: new THREE.Vector2(.25, .25),
    }));
    oak.name = 'G13_Media_IllustrativeOakCC0';
    const dark = track(new THREE.MeshStandardMaterial({ color: 0x242424, roughness: .56, metalness: .35 }));
    dark.name = 'G13_Media_SatinBlackLegs';
    const add = (name: string, dims: readonly [number, number, number], mat: THREE.Material,
      x: number, y: number, z: number, radius: number) => {
      const geo = track(new RoundedBoxGeometry(...dims, 2, radius));
      if (mat === oak && !coffeeMetricUv(geo, ...dims)) throw Error('media metric UV');
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = name; mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.assetKey = 'tv_console'; mesh.userData.slotId = 'g13_tv';
      mesh.userData.roomLabel = 'g13_living';
      group.add(mesh); colliders.push(mesh);
      return mesh;
    };
    const legH = .16, topH = .026, bodyH = h - legH - topH;
    const top = add('Media_Oak_FlatTop', [w, topH, d], oak, 0, h-topH/2, 0, .003);
    add('Media_Oak_Carcass', [w-.012, bodyH, d-.028], oak, 0, legH+bodyH/2, -.006, .003);
    const seam = .003, frontW = (w-.020-seam)/2, frontH = bodyH-.010;
    for (const sign of [-1, 1]) {
      add('Media_Oak_FlushFront', [frontW, frontH, .018], oak,
        sign*(frontW/2+seam/2), legH+bodyH/2, d/2-.013, .002);
    }
    for (const x of [-w/2+.050, w/2-.050]) for (const z of [-d/2+.045, d/2-.045]) {
      add('Media_SlimDarkLeg', [.022, legH, .022], dark, x, legH/2, z, .003);
    }
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3()), tol = 1e-5;
    if (box.isEmpty() || Math.abs(size.x-w)>tol || Math.abs(size.y-h)>tol || Math.abs(size.z-d)>tol ||
      Math.abs(box.min.y)>tol || Math.abs(center.x)>tol || Math.abs(center.z)>tol) throw Error('media envelope');
    return { group, top, colliders, resources, size: new THREE.Vector3(w,h,d), dispose };
  } catch { dispose(); return null; }
}
export type G13MediaPrototype = NonNullable<ReturnType<typeof makeG13MediaStyle>>;

/** One atomic choice; no alternate mounting or duplicate decorator on late callback.
 * Attach must rollback before returning false; decorator invokes the existing core path exactly once.
 */
export function createG13MediaChoice(options: {
  isDisposed: () => boolean;
  prepare: (maps: CoffeeMaps) => G13MediaPrototype | null;
  attach: (p: G13MediaPrototype) => boolean;
  finish: (p: G13MediaPrototype) => void;
  donor: () => void;
}) {
  let chosen = false;
  const failed = () => {
    if (chosen || options.isDisposed()) return;
    chosen = true;
    options.donor();
  };
  const ready = (maps: CoffeeMaps) => {
    if (chosen || options.isDisposed()) return;
    let prototype: G13MediaPrototype | null;
    try { prototype = options.prepare(maps); } catch { failed(); return; }
    if (!prototype) { failed(); return; }
    if (options.isDisposed()) { prototype.dispose(); return; }
    let attached = false;
    try { attached = options.attach(prototype); } catch { /* attach must rollback before failure */ }
    if (!attached) { prototype.dispose(); failed(); return; }
    chosen = true;
    options.finish(prototype);
  };
  return { ready, failed };
}
