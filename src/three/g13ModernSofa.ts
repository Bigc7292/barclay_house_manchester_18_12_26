import { prepareG13ArtisanScatters, isG13ArtisanScatterVisual } from './g13ArtisanScatter';
import { applyG13SoftMetricUv, makeG13SoftSeam, makeG13SoftShell, softSofaRole } from './g13SoftSofa';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { applyLinenMetricUv, g13DarkLinenTintLinear, linenMetricUvPlan, makeLinenCushionSeam, softenLinenScatter, type G13LinenMaps } from './g13ScannedLinen';

/** Existing measured *rendered donor* envelope, not surveyed sofa dimensions. */
export const G13_CURRENT_SOFA_ENVELOPE = [1.6572602910121705, .84, .6939381863448836] as const;
export const G13_PROTOTYPE_BLUE = 0x243652;

export function g13ModernSofaRequested(search: string) {
  const flags = new URLSearchParams(search).getAll('g13ModernSofaReview');
  return flags.length === 1 && flags[0] === '1' && search.replace(/^\?/, '').split('&').includes('g13ModernSofaReview=1');
}

export function useG13ModernSofa(id: string, enabled: boolean) {
  return enabled && id === 'g13_sofa';
}

type Disposable = { dispose(): void };
export interface ModernSofaPrototype {
  content: THREE.Group;
  colliders: THREE.Mesh[];
  resources: Disposable[];
  applyScannedLinen?: (maps: G13LinenMaps) => boolean;
}

/** Original procedural visual weave, no sampled or downloaded textile. */
function createWeaveNormal() {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  function height(x: number, y: number) {
    const a = x * Math.PI / 4, b = y * Math.PI / 4;
    return .11 * (Math.sin(a) + Math.sin(b)) + .045 * Math.sin(a) * Math.cos(b);
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const normal = new THREE.Vector3(height(x - 1, y) - height(x + 1, y), height(x, y - 1) - height(x, y + 1), 1).normalize();
    const i = (y * n + x) * 4;
    data[i] = Math.round((normal.x * .5 + .5) * 255);
    data[i + 1] = Math.round((normal.y * .5 + .5) * 255);
    data[i + 2] = Math.round((normal.z * .5 + .5) * 255);
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 24);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Authored two-seat study derived from the existing fallback layout: separate
 * cushioned seat/back pairs, softened arms, low rail and four tapered feet.
 * Fit the content (not the placement group) so seat local-space calculations
 * and furniture collision boxes remain in metres.
 */
export function makeG13ModernSofa(linenReview = false, darkLinenReview = false, softSofaReview = false, sculptedSofaReview = false, artisanScatterReview = false): ModernSofaPrototype {
  const content = new THREE.Group();
  content.name = 'G13_ModernSofa_Provisional';
  const resources: Disposable[] = [];
  const colliders: THREE.Mesh[] = [];
  const track = <T extends Disposable>(x: T): T => { resources.push(x); return x; };
  const weave = track(createWeaveNormal());
  const fabric = track(new THREE.MeshPhysicalMaterial({
    color: G13_PROTOTYPE_BLUE, metalness: 0, roughness: .93,
    normalMap: weave, normalScale: new THREE.Vector2(.22, .22),
    sheen: .72, sheenColor: new THREE.Color(0x4c6b96), sheenRoughness: .67,
    specularIntensity: .35,
  }));
  fabric.name = 'G13_Prototype_Navy_Procedural_Cloth';
  const accent = track(fabric.clone());
  accent.name = 'G13_Prototype_MidBlue_Pillow';
  accent.color.setHex(0x4b6078);
  accent.sheenColor.setHex(0x7c91ab);
  const walnut = track(new THREE.MeshStandardMaterial({ color: 0x70513a, roughness: .68, metalness: 0 }));
  walnut.name = 'G13_Prototype_WarmWood';
  const add = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, collide = true) => {
    const mesh = new THREE.Mesh(track(geo), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    content.add(mesh);
    if (collide) colliders.push(mesh);
    return mesh;
  };
  const round = (w: number, h: number, d: number, radius: number) => new RoundedBoxGeometry(w, h, d, 3, radius);
  add('Sofa_Upholstered_Base', round(1.95, .18, .78, .045), fabric, 0, .205, 0);
  add('Sofa_Back_Frame', round(1.91, .46, .15, .055), fabric, 0, .60, -.34);
  for (const side of [-1, 1] as const) {
    const suffix = side === -1 ? 'L' : 'R';
    add('Sofa_Arm_' + suffix, round(.17, .43, .83, .065), fabric, side * .934, .37, -.005);
    add('Sofa_Seat_' + suffix, round(.84, .18, .68, .055), fabric, side * .427, .35, .025);
    const back = add('Sofa_Back_Cushion_' + suffix, round(.83, .37, .16, .065), fabric, side * .422, .633, -.228);
    back.rotation.x = -.10;
    const pillow = add('Sofa_Scatter_' + suffix, round(.285, .275, .105, .047), accent, side * .68, .525, -.095, false);
    pillow.rotation.set(-.17, side * -.19, side * -.10);
    for (const depth of [-1, 1] as const) {
      const leg = add('Sofa_Tapered_Wood_Foot_' + suffix + '_' + depth,
        new THREE.CylinderGeometry(.025, .016, .112, 12), walnut, side * .824, .065, depth * .308, false);
      leg.rotation.set(depth * .075, 0, side * -.075);
    }
  }
  content.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(content), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
  // Preserve exact donor fit and placement; geometry beyond the existing
  // envelope is never silently added. All components fit together.
  content.scale.set(G13_CURRENT_SOFA_ENVELOPE[0] / size.x,
    G13_CURRENT_SOFA_ENVELOPE[1] / size.y, G13_CURRENT_SOFA_ENVELOPE[2] / size.z);
  content.position.set(-center.x * content.scale.x, -bounds.min.y * content.scale.y, -center.z * content.scale.z);
  content.updateMatrixWorld(true);
  const softShapes=new Map<THREE.Mesh,ReturnType<typeof makeG13SoftShell>>();
  const softScatterProxies:THREE.Mesh[]=[];
  if(linenReview&&darkLinenReview&&softSofaReview){
    // Material visibility, not Object3D visibility, hides exact original
    // proxy surfaces from color/depth/Measure rendering. Original mesh
    // geometry, object visibility, names and FrontSide rays stay unchanged.
    const proxyMaterial=track(new THREE.MeshBasicMaterial({visible:false,colorWrite:false,depthWrite:false,side:THREE.FrontSide}));
    proxyMaterial.name='G13_SoftSofa_Original_RaycastOnly';
    for(const source of content.children.slice()){
      if(!(source instanceof THREE.Mesh))continue;
      const role=softSofaRole(source.name,sculptedSofaReview);if(!role)continue;
      const shape=makeG13SoftShell(source,role,sculptedSofaReview);
      const visual=new THREE.Mesh(track(shape.geometry),source.material);
      visual.name='SoftVisual_'+source.name;visual.userData.g13SoftVisual=true;
      visual.position.copy(source.position);visual.quaternion.copy(source.quaternion);visual.scale.copy(source.scale);
      visual.castShadow=visual.receiveShadow=true;content.add(visual);softShapes.set(visual,shape);
      source.userData.g13SoftCollisionProxy=true;source.material=proxyMaterial;source.castShadow=source.receiveShadow=false;
      if(role==='scatter')softScatterProxies.push(source);
    }
    content.updateMatrixWorld(true);content.userData.g13SoftSofaReview=true;content.userData.g13SculptedSofaReview=sculptedSofaReview;
  }
  // Preview-only: keep the original procedural navy visual while the
  // scanned maps are loading or if any fail. All structural geometry and
  // collision coordinates remain exactly as the existing prototype.
  let applyScannedLinen: ModernSofaPrototype['applyScannedLinen'];
  if (linenReview) {
    content.userData.scannedLinenStatus = 'loading';
    const upholstery = content.children.filter((o): o is THREE.Mesh =>
      o instanceof THREE.Mesh && (o.material === fabric || o.material === accent));
    const seams: THREE.Mesh[] = [];
    const thread = track(new THREE.MeshPhysicalMaterial({
      color: 0x6884a4, roughness: .88, metalness: 0, sheen: .35, sheenColor: new THREE.Color(0xa3b7cb),
    }));
    for (const mesh of upholstery) {
      const soft=softShapes.get(mesh);
      if (soft ? (soft.sculpt?soft.role==='frame':soft.role==='arm') : !/^Sofa_(Seat_|Back_Cushion_)/.test(mesh.name)) continue;
      const seam = new THREE.Mesh(track(soft?makeG13SoftSeam(soft):makeLinenCushionSeam(mesh, mesh.name.includes('Back_Cushion'))), thread);
      seam.name = mesh.name + '_Review_StitchedEdge';
      seam.visible = false;
      seam.receiveShadow = true;
      // Sibling visual detail: never attach to a structural collider mesh,
      // because its recursive world Box3 is used by Walk collision.
      seam.position.copy(mesh.position); seam.quaternion.copy(mesh.quaternion); seam.scale.copy(mesh.scale);
      content.add(seam);
      seams.push(seam);
    }
    // Keep the previous soft scatter meshes and stitched edges as exact
    // ray/bounds targets, only hide their material. The added artist meshes
    // are purely decorative (not g13SoftVisual ray substitutes).
    if (darkLinenReview && softSofaReview && sculptedSofaReview && artisanScatterReview) {
      const artisan = prepareG13ArtisanScatters(content);
      if (artisan) {
        const hidden = track(new THREE.MeshBasicMaterial({visible:false,colorWrite:false,depthWrite:false,side:THREE.FrontSide}));
        hidden.name = 'G13_ArtisanScatter_Original_RaycastOnly';
        for (const {old,visual} of artisan) {
          old.material = hidden; old.castShadow = old.receiveShadow = false;
          const seam = seams.find(s=>s.name===old.name+'_Review_StitchedEdge');
          if (seam) { seam.material=hidden; seam.castShadow=seam.receiveShadow=false; }
          track(visual.geometry); upholstery.push(visual);
        }
        content.userData.g13ArtisanScatterReview = true;
      }
    }
    let applied = false;
    applyScannedLinen = (maps) => {
      if (applied) return true;
      const validImage = (texture: THREE.Texture) => {
        const img = texture.image as {width?:number;height?:number} | undefined;
        return img?.width === 1024 && img.height === 1026;
      };
      if (![maps.diffuse, maps.normal, maps.roughness].every(validImage) ||
          upholstery.some(mesh => (softShapes.has(mesh)||isG13ArtisanScatterVisual(mesh)) ? !mesh.geometry.getAttribute('softMetricUv') : !linenMetricUvPlan(mesh))) return false;
      for (const mesh of upholstery) {
        if (!((softShapes.has(mesh)||isG13ArtisanScatterVisual(mesh))?applyG13SoftMetricUv(mesh):applyLinenMetricUv(mesh))) return false;
        if (mesh.name.startsWith('Sofa_Scatter_')) softenLinenScatter(mesh, mesh.name.endsWith('_L') ? -1 : 1);
      }
      for(const proxy of softScatterProxies)softenLinenScatter(proxy,proxy.name.endsWith('_L')?-1:1);
      const tint = darkLinenReview ? new THREE.Color().setRGB(...g13DarkLinenTintLinear(), THREE.LinearSRGBColorSpace) : null;
      for (const mat of [fabric, accent]) {
        // Respect the official blue diffuse and linear roughness/GL normal.
        // A neutral base leaves the real scan hue visible for approval.
        mat.color.setHex(mat === fabric ? 0xffffff : 0xbfcddd);
        if (tint) mat.color.multiply(tint);
        mat.map = maps.diffuse; mat.normalMap = maps.normal; mat.roughnessMap = maps.roughness;
        mat.normalScale.set(1, 1); mat.roughness = 1;
        mat.sheen = .40; mat.sheenColor.setHex(0xc2d4e6); mat.sheenRoughness = .78;
        // Same scanned PBR maps and navy tint: the sculpted weave's broader
        // fibre sheen replaces the harder synthetic-looking highlight.
        if(darkLinenReview&&softSofaReview&&sculptedSofaReview){mat.sheen=.57;mat.sheenRoughness=.86;mat.specularIntensity=.26;mat.normalScale.set(1.08,1.08);}
        if (tint) mat.sheenColor.multiply(tint);
        mat.needsUpdate = true;
      }
      if (tint) { thread.color.multiply(tint); thread.sheenColor.multiply(tint); thread.needsUpdate = true; }
      for (const seam of seams) seam.visible = true;
      content.userData.scannedLinenReady = true;
      content.userData.scannedLinenStatus = 'ready';
      content.userData.darkLinenReview = darkLinenReview;
      applied = true;
      return true;
    };
  }
  return { content, colliders, resources, applyScannedLinen };
}
