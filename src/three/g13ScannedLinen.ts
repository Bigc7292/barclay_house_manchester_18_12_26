import * as THREE from 'three';

// Poly Haven rough_linen, physical dimensions from official API in millimetres.
export const G13_LINEN_TILE_M = [0.2707081392676629, 0.27129998803138733] as const;
export const G13_LINEN_MAP_URLS = {
  diffuse: '/review-g13-linen/rough-linen-diff-1k-q96.webp',
  normal: '/review-g13-linen/rough-linen-nor-gl-1k.webp',
  roughness: '/review-g13-linen/rough-linen-rough-1k.webp',
} as const;
export type LinenMapRole = keyof typeof G13_LINEN_MAP_URLS;
export type G13LinenMaps = Record<LinenMapRole, THREE.Texture>;

export function g13LinenRequested(search: string, selectedPreset: string) {
  const values = new URLSearchParams(search).getAll('g13LinenReview');
  const modern = new URLSearchParams(search).getAll('g13ModernSofaReview');
  const raw = search.replace(/^\?/, '').split('&');
  return selectedPreset.startsWith('g13_') && modern.length === 1 && modern[0] === '1' && raw.includes('g13ModernSofaReview=1') &&
    values.length === 1 && values[0] === '1' && raw.includes('g13LinenReview=1');
}

export function configureG13LinenTexture(texture: THREE.Texture, role: LinenMapRole, maxAnisotropy: number) {
  texture.colorSpace = role === 'diffuse' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  // Ordinary top-down web image; GL tangent-space normal Y retained.
  texture.flipY = true;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return texture;
}

// RoundedBoxGeometry's six disjoint non-indexed face groups retain its
// authored UV orientation. Scale each face by the *fitted* mesh-axis metres,
// rather than a shared repeat that makes arm and cushion weave different sizes.
export const LINEN_FACE_AXES = [[2,1],[2,1],[0,2],[0,2],[0,1],[0,1]] as const;
export function linenMetricUvPlan(mesh: THREE.Mesh) {
  const uv = mesh.geometry.getAttribute('uv');
  if (!uv || mesh.geometry.index || mesh.geometry.groups.length !== 6) return null;
  mesh.geometry.computeBoundingBox();
  if (!mesh.geometry.boundingBox) return null;
  mesh.updateWorldMatrix(true, false);
  const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
  const meters = size.map((v, i) => v * new THREE.Vector3().setFromMatrixColumn(mesh.matrixWorld, i).length());
  const groups = mesh.geometry.groups.map(group => {
    const axes = LINEN_FACE_AXES[group.materialIndex ?? -1];
    if (!axes) return null;
    return {start: group.start, count: group.count, repeatU: meters[axes[0]] / G13_LINEN_TILE_M[0],
      repeatV: meters[axes[1]] / G13_LINEN_TILE_M[1]};
  });
  if (groups.some(g => !g)) return null;
  return groups as Array<{start:number;count:number;repeatU:number;repeatV:number}>;
}

/** Apply metric UVs exactly once after all three scanned maps are ready. */
export function applyLinenMetricUv(mesh: THREE.Mesh) {
  if (mesh.userData.scannedLinenMetricUv) return true;
  const plan = linenMetricUvPlan(mesh);
  if (!plan) return false;
  const uv = mesh.geometry.getAttribute('uv');
  // Offset repeat phase per named part to avoid cloned marks; never stretch.
  const hash = [...mesh.name].reduce((n,c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const offsetU=(hash%97)/97, offsetV=((hash>>>8)%89)/89;
  for(const g of plan) for(let i=g.start;i<g.start+g.count;i++) {
    uv.setXY(i,uv.getX(i)*g.repeatU+offsetU,uv.getY(i)*g.repeatV+offsetV);
  }
  uv.needsUpdate = true;
  mesh.userData.scannedLinenMetricUv = true;
  return true;
}

/** Source-owned stitched seam along the rounded cushion edge. New stitch
 * visual is separate from unchanged structural collidable cushion mesh. */
export function makeLinenCushionSeam(mesh: THREE.Mesh, vertical: boolean) {
  mesh.geometry.computeBoundingBox();
  const size=mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
  const w=size.x/2, h=(vertical?size.y:size.z)/2;
  const radius=vertical?.055:.046;
  const points:THREE.Vector3[]=[];
  // Centred seam at middle cross-section, path follows rounded corners.
  for(const [cx,cy,start] of [[w-radius,h-radius,0],[-w+radius,h-radius,90],[-w+radius,-h+radius,180],[w-radius,-h+radius,270]]) {
    for(let i=0;i<7;i++){
      const a=(start+i*90/6)*Math.PI/180;
      const x=cx+(radius-.001)*Math.cos(a), y=cy+(radius-.001)*Math.sin(a);
      points.push(vertical?new THREE.Vector3(x,y,0):new THREE.Vector3(x,0,y));
    }
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true,'centripetal'),40,.0018,4,true);
}

/** Slight inward crease/settling in non-collidable decorative pillows only.
 * Structural seat/arm/back geometry and their collision bounds are unchanged.
 * Update existing smooth normals using the local deformation Jacobian. */
export function softenLinenScatter(mesh: THREE.Mesh, side: -1 | 1) {
  const g=mesh.geometry,pos=g.getAttribute('position'),norm=g.getAttribute('normal');
  g.computeBoundingBox();const bb=g.boundingBox!,size=bb.getSize(new THREE.Vector3()),center=bb.getCenter(new THREE.Vector3());
  const hx=size.x/2,hy=size.y/2,hz=size.z/2;
  const d=(x:number,y:number,z:number)=>{
    const nx=(x-center.x)/hx,ny=(y-center.y)/hy,nz=(z-center.z)/hz;
    return .0055 * Math.max(0,1-nx*nx)*Math.max(0,1-ny*ny) *
      (.42+.32*side*nx+.18*ny) * Math.max(0,nz)**2;
  };
  const e=.0001;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),dx=(d(x+e,y,z)-d(x-e,y,z))/(2*e),dy=(d(x,y+e,z)-d(x,y-e,z))/(2*e),dz=(d(x,y,z+e)-d(x,y,z-e))/(2*e);
    const nz=norm.getZ(i)/(1-dz);
    const n=new THREE.Vector3(norm.getX(i)+dx*nz,norm.getY(i)+dy*nz,nz).normalize();
    pos.setZ(i,z-d(x,y,z));norm.setXYZ(i,n.x,n.y,n.z);
  }
  pos.needsUpdate=true;norm.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
}
/** Optional artistic dark-blue material, never photo-calibrated/as-built.
 * Mean is measured from the exact local q96 diffuse derivative, in sRGB
 * code values. Multiply in linear space so texture variation is retained. */
export const G13_LINEN_DIFFUSE_MEAN_SRGB8 = [145.4517800832775,171.23874097507544,205.17596780786775] as const;
export const G13_DARK_LINEN_ART_TARGET_SRGB8 = [36,54,82] as const;
export const G13_DARK_LINEN_BLEND = .90;
const srgbLinear = (x:number) => x<=.04045 ? x/12.92 : Math.pow((x+.055)/1.055,2.4);
export function g13DarkLinenTintLinear() {
  return G13_LINEN_DIFFUSE_MEAN_SRGB8.map((v,i) => 1-G13_DARK_LINEN_BLEND +
    G13_DARK_LINEN_BLEND*Math.min(1,srgbLinear(G13_DARK_LINEN_ART_TARGET_SRGB8[i]/255)/srgbLinear(v/255))) as [number,number,number];
}
export function g13DarkLinenRequested(search:string, selectedPreset:string) {
  const dark = new URLSearchParams(search).getAll('g13DarkLinenReview');
  return g13LinenRequested(search,selectedPreset) && dark.length===1 && dark[0]==='1' &&
    search.replace(/^\?/,'').split('&').includes('g13DarkLinenReview=1');
}
