import { Group, PointLight, Vector3, type Object3D } from 'three';
import { LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS, MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
const isAncestorVisible=(node:Object3D)=>{for(let p:Object3D|null=node;p;p=p.parent)if(!p.visible)return false;return true;};

/** Only the existing loader branches that actually register dynamic PointLights. */
export function lowerGfDynamicPointLightSlots(): string[] {
  const slots: string[] = [];
  for (const furniture of LOWER_GF_FURNITURE) {
    const rule = LOWER_GF_CORE_REPLACEMENTS[furniture.kind];
    if (!rule || MASTER_ASSET_CATALOG[rule.assetKey].renderMode !== 'model') continue;
    rule.decorProps?.forEach((prop, index) => {
      if (prop.assetKey === 'tv_display' ||
          (prop.assetKey === 'bedside_lamp' && MASTER_ASSET_CATALOG[prop.assetKey].renderMode === 'model')) {
        slots.push(`${furniture.id}_prop_${index}`);
      }
    });
  }
  for (const extra of LOWER_GF_EXTRA_PLACEMENTS) {
    // G12 wall sconce retains the exact floor-lamp ID in the current scene.
    if (extra.id==='g12_floor_lamp') {slots.push(extra.id);continue;}
    if ((extra.assetKey === 'floor_lamp' || extra.assetKey === 'dining_pendant') &&
        MASTER_ASSET_CATALOG[extra.assetKey].renderMode === 'model') slots.push(extra.id);
  }
  if (new Set(slots).size !== slots.length) throw Error('Duplicate LowerGF dynamic light slot');
  return slots;
}

/**
 * Preserve the actual logical light (including its own visible flag) for controls.
 * Layer mask zero excludes it from every render camera; independent visible,
 * shadowless proxies keep the exact scheduled point-light count. Before a draw
 * copy the real world pose and radiometric properties or zero under hidden parent.
 */
export function createPointLightReservation(root: Group, slots: readonly string[]) {
  if (new Set(slots).size !== slots.length) throw Error('Duplicate point-light reservation');
  const entries = new Map<string,{proxy:PointLight; logical?:PointLight; originalMask?:number}>();
  const world = new Vector3();
  let active = true;
  let abortReason: string | null = null;
  for (const id of slots) {
    const proxy = new PointLight(0xffffff, 0, 1, 2);
    proxy.name = `ReservedPointLight_${id}`;
    proxy.castShadow = false;
    proxy.position.set(0,1000,0);
    root.add(proxy);
    entries.set(id,{proxy});
  }
  const abort = (reason: string) => {
    if (!active) return;
    active = false; abortReason = reason;
    for (const entry of entries.values()) {
      if (entry.logical && entry.originalMask !== undefined) entry.logical.layers.mask = entry.originalMask;
      entry.proxy.removeFromParent();
      entry.proxy.dispose();
    }
  };
  const sync = (): boolean => {
    if (!active) return false;
    root.updateWorldMatrix(true,false);
    for (const {proxy,logical} of entries.values()) {
      if (!logical) continue; // failed or not-yet-loaded furnishing emits zero
      if (logical.castShadow || logical.layers.mask !== 0 || !logical.parent) {
        abort('Unexpected light shadow, layer, or parent change'); return false;
      }
      logical.getWorldPosition(world);
      root.worldToLocal(world);
      if (![world.x, world.y, world.z, logical.intensity, logical.distance, logical.decay, logical.color.r, logical.color.g, logical.color.b].every(Number.isFinite)) {
        abort('Non-finite logical light'); return false;
      }
      proxy.position.copy(world);
      proxy.color.copy(logical.color);
      proxy.intensity = isAncestorVisible(logical) ? logical.intensity : 0;
      proxy.distance = logical.distance;
      proxy.decay = logical.decay;
    }
    return true;
  };
  return {
    get active() {return active;},
    get abortReason() {return abortReason;},
    get bound() {return Array.from(entries.values()).filter(e=>e.logical).length;},
    get proxies() {return active ? Array.from(entries.values()).map(e=>e.proxy) : [];},
    bind(id: string, logical: PointLight): boolean {
      if (!active) return false;
      const entry=entries.get(id);
      if (!entry || entry.logical || !logical.isPointLight || logical.castShadow || logical.layers.mask !== 1 || !logical.parent ||
          Array.from(entries.values()).some(e=>e.logical===logical)) {
        abort(`Unexpected point-light slot: ${id}`); return false;
      }
      entry.logical=logical;
      entry.originalMask=logical.layers.mask;
      logical.layers.disableAll();
      return sync();
    },
    sync,
    dispose() {abort('disposed');},
  };
}
export type PointLightReservation = ReturnType<typeof createPointLightReservation>;
/** Match Three's visible+layers condition for normal and mirror cameras. */
export function isLightInCameraLayers(light: Object3D, camera: Object3D): boolean {
  return isAncestorVisible(light) && light.layers.test(camera.layers);
}
