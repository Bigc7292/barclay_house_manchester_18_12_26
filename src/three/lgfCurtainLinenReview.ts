import type * as THREE from 'three';

export type CurtainReviewRole = 'normal' | 'roughness';
export type CurtainReviewUnit = 'g11' | 'g12' | 'g13';
export type CurtainReviewScope = {
  wallId: string; unitId: string; curtainId: string;
  t0: number; t1: number; bottomY: number; topY: number;
  panelWidth: number; panelHeight: number;
};

const WEST = 6.8;
const NORTH = 18.7 * Math.hypot(1, .270053);
function opening(wallId: string, unitId: CurtainReviewUnit, t0: number, t1: number,
                 bottomY: number, topY: number, length: number): CurtainReviewScope {
  const startX = t0 * length, endX = t1 * length;
  return { wallId, unitId, t0, t1, bottomY, topY,
    curtainId: `lgf_curtain_${wallId}_${Math.round((startX + endX) / 2 * 10)}`,
    panelWidth: (endX - startX) * .53, panelHeight: topY - bottomY + .2 };
}
/** Exact stock plan and stock curtain-owner cohort; never infer ownership from broad proximity. */
export const LGF_CURTAIN_COHORT = [
  opening('ext_west_wall', 'g13', .14, .34, .35, 2.25, WEST),
  opening('ext_west_wall', 'g13', .54, .84, .2, 2.3, WEST),
  opening('ext_north_canal', 'g13', .04, .17, .1, 2.3, NORTH),
  opening('ext_north_canal', 'g13', .2, .26, .1, 2.3, NORTH),
  opening('ext_north_canal', 'g13', .32, .4, .2, 2.3, NORTH),
  opening('ext_north_canal', 'g12', .45, .54, .2, 2.3, NORTH),
  opening('ext_north_canal', 'g12', .6, .71, .2, 2.3, NORTH),
  opening('ext_north_canal', 'g11', .77, .93, .2, 2.3, NORTH),
] as const;

const presets = new Map<string, string>([
  ['lgf_all','all'],
  ...['overview','lounge','kitchen','bed','bath'].map(k=>['g11_'+k,'g11'] as const),
  ...['overview','lounge','kitchen','bed1','bed2','bath'].map(k=>['g12_'+k,'g12'] as const),
  ...['overview','lounge','kitchen','bed1','bed2','bath'].map(k=>['g13_'+k,'g13'] as const),
]);

export function hasLgfCurtainLinenFlag(search: string) {
  return new URLSearchParams(search).has('lgfCurtainLinenReview');
}
export function lgfCurtainLinenRequested(search: string, activePreset: string): boolean {
  const p = new URLSearchParams(search);
  const raw = search.replace(/^\?/, '').split('&');
  const exact = (key: string, val: string) => p.getAll(key).length === 1 &&
    p.get(key) === val && raw.includes(key+'='+val);
  const unit = presets.get(activePreset);
  const walk = p.get('walk');
  return !!unit && !p.has('g11CurtainLinenReview') &&
    exact('lgfCurtainLinenReview','1') && exact('space','lowergf') &&
    exact('model','project') && exact('preset', activePreset) && exact('unit',unit) &&
    (walk === '0' || (unit !== 'all' && walk === '1')) && exact('walk',walk);
}

function exactScope(a: CurtainReviewScope, b: CurtainReviewScope): boolean {
  return a.wallId === b.wallId && a.unitId === b.unitId && a.curtainId === b.curtainId &&
    a.t0 === b.t0 && a.t1 === b.t1 && a.bottomY === b.bottomY && a.topY === b.topY &&
    Number.isFinite(a.panelWidth) && Number.isFinite(a.panelHeight) &&
    Math.abs(a.panelWidth-b.panelWidth) < 1e-9 && Math.abs(a.panelHeight-b.panelHeight) < 1e-9;
}
export type CurtainMaterialBinding = CurtainReviewScope & { material: THREE.MeshStandardMaterial };
export function lgfCurtainCohortValid(bindings: readonly CurtainMaterialBinding[]): boolean {
  return bindings.length === LGF_CURTAIN_COHORT.length &&
    new Set(bindings.map(b=>b.material)).size === LGF_CURTAIN_COHORT.length &&
    LGF_CURTAIN_COHORT.every(expected => bindings.filter(b=>exactScope(b,expected)).length === 1);
}
/** Begin only after all eight existing opening/material bindings match the pinned plan.
 * A single immutable image pair is decoded. Texture clones share the underlying
 * Source, but own their repeat uniforms; every clone has the original closed-panel
 * metric scale. No map or material update until BOTH images are valid and all
 * independent map clones are staged. The original geometry never enters this gate. */
export function createLgfCurtainLinenGate(
  bindings: readonly CurtainMaterialBinding[], stock: THREE.MeshStandardMaterial,
  tile: readonly [number,number], maxAnisotropy: number,
  trackTexture: (t: THREE.Texture) => THREE.Texture,
  configure: (t: THREE.Texture, role: CurtainReviewRole, anisotropy: number) => unknown,
  isDisposed: () => boolean, onReady: () => void,
) {
  let state: 'pending'|'ready'|'fallback'|'disposed' = 'pending';
  let maps: Partial<Record<CurtainReviewRole,THREE.Texture>> = {};
  if (!lgfCurtainCohortValid(bindings) || bindings.some(b=>b.material===stock) ||
      tile[0] !== .2707081392676629 || tile[1] !== .27129998803138733) state='fallback';
  const failed = () => {
    if(state==='pending') { state='fallback'; maps={}; }
  };
  const dispose = () => { state='disposed'; maps={}; };
  const loaded = (role: CurtainReviewRole, texture: THREE.Texture) => {
    if(state!=='pending' || isDisposed() || maps[role]) return;
    const image=texture.image as {width?:number;height?:number}|undefined;
    if(image?.width!==512 || image?.height!==513 || texture===maps.normal || texture===maps.roughness) {
      failed(); return;
    }
    maps[role]=texture;
    if(!(maps.normal && maps.roughness)) return;
    let staged: Array<{material:THREE.MeshStandardMaterial;normal:THREE.Texture;roughness:THREE.Texture}>;
    try {
      staged=bindings.map(b=>{
        const normal=trackTexture(maps.normal!.clone()), roughness=trackTexture(maps.roughness!.clone());
        for(const [mapRole,tex] of [['normal',normal],['roughness',roughness]] as const) {
          configure(tex,mapRole,maxAnisotropy);
          tex.repeat.set(b.panelWidth/tile[0],b.panelHeight/tile[1]);
          tex.needsUpdate=true;
        }
        return {material:b.material,normal,roughness};
      });
    } catch { failed(); return; }
    // Each candidate material is a distinct clone of the same unchanged stock curtain.
    for(const s of staged) {
      s.material.normalMap=s.normal; s.material.roughnessMap=s.roughness;
      s.material.normalScale.set(.85,.85);
      s.material.needsUpdate=true;
    }
    maps={}; state='ready'; onReady();
  };
  return { loaded, failed, dispose, get state(){return state;} };
}
