import * as THREE from 'three';

// Poly Haven White Plaster 02: current official dimensions are 1000 x 1000 mm.
// Legacy scale string conflicts; current public listing and dimensions field agree.
export const G13_PLASTER_TILE_M=1;
export const G13_PLASTER_WALL='Wall_g13_bed1_north';
export const G13_PLASTER_FACE=5;
export const G13_PLASTER_SEGMENTS=3;
export const G13_PLASTER_URLS={
  diffuse:'/review-g13-plaster/white_plaster_02_diff_1k.jpg',
  normal:'/review-g13-plaster/white_plaster_02_nor_gl_1k.jpg',
  roughness:'/review-g13-plaster/white_plaster_02_rough_1k.jpg',
} as const;
export type G13PlasterRole=keyof typeof G13_PLASTER_URLS;
export type G13PlasterMaps=Record<G13PlasterRole,THREE.Texture>;

export function g13PlasterRequested(search:string,preset:string):boolean{
 const values=new URLSearchParams(search).getAll('g13PlasterReview');
 const raw=search.replace(/^\?/, '').split('&');
 return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&
   values.length===1&&values[0]==='1'&&raw.includes('g13PlasterReview=1');
}

export function configureG13PlasterTexture(texture:THREE.Texture,role:G13PlasterRole,maxAnisotropy:number){
 texture.colorSpace=role==='diffuse'?THREE.SRGBColorSpace:THREE.NoColorSpace;
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.repeat.set(1,1);
 texture.flipY=true;
 texture.generateMipmaps=true;
 texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.magFilter=THREE.LinearFilter;
 texture.anisotropy=Math.max(1,Math.min(8,maxAnisotropy));
}

export function g13PlasterImageValid(texture:THREE.Texture):boolean{
 const image=texture.image as {naturalWidth?:number,naturalHeight?:number,width?:number,height?:number}|null|undefined;
 return !!image&&(image.naturalWidth??image.width)===1024&&(image.naturalHeight??image.height)===1024;
}

/** Commit precisely once, only after all three independent images validate.
 * Failure permanently retains original procedural material for this scene. */
export function createG13PlasterMapGate(commit:(maps:G13PlasterMaps)=>void){
 const maps:Partial<G13PlasterMaps>={};
 let failed=false,committed=false;
 return {
  fail(){if(!committed)failed=true;},
  accept(role:G13PlasterRole,texture:THREE.Texture){
   if(failed||committed)return false;
   if(!g13PlasterImageValid(texture)){failed=true;return false;}
   maps[role]=texture;
   if(maps.diffuse&&maps.normal&&maps.roughness){
    committed=true;commit(maps as G13PlasterMaps);return true;
   }
   return false;
  },
 };
}

export interface G13PlasterBinding{
 mesh:THREE.Mesh;
 original:THREE.Material;
 vertices:ReadonlyArray<{id:number,originalU:number,originalV:number,u:number,v:number}>;
}

/** The type1 bedroom partition points east, so its local -Z face looks into
 * the lounge (z < 1.85). Other five box faces and original mesh remain intact.
 * Use continuous segment-local metres, not normalized UV scaled per opening. */
export function planG13PlasterFace(mesh:THREE.Mesh,groupName:string,wallType:string):G13PlasterBinding|null{
 if(groupName!==G13_PLASTER_WALL||wallType!=='type1'||Array.isArray(mesh.material)||!(mesh.geometry instanceof THREE.BoxGeometry))return null;
 const g=mesh.geometry, pos=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=g.getAttribute('uv'),index=g.index;
 if(!pos||!normal||!uv||!index||g.groups.length!==6)return null;
 const face=g.groups.find(x=>x.materialIndex===G13_PLASTER_FACE);
 if(!face||face.count!==6)return null;
 const ids=new Set<number>();
 for(let i=face.start;i<face.start+face.count;i++)ids.add(index.getX(i));
 if(ids.size!==4)return null;
 // No selected UV vertex may be shared with another face (including bedroom).
 for(const other of g.groups)if(other!==face)for(let i=other.start;i<other.start+other.count;i++)if(ids.has(index.getX(i)))return null;
 const vertices=[...ids].map(id=>({
  id,originalU:uv.getX(id),originalV:uv.getY(id),
  u:-(mesh.position.x+pos.getX(id))/G13_PLASTER_TILE_M,
  v:(mesh.position.y+pos.getY(id))/G13_PLASTER_TILE_M,
 }));
 if(vertices.some(v=>Math.abs(normal.getX(v.id))>1e-6||Math.abs(normal.getY(v.id))>1e-6||Math.abs(normal.getZ(v.id)+1)>1e-6||!Number.isFinite(v.u)||!Number.isFinite(v.v)))return null;
 return {mesh,original:mesh.material,vertices};
}

export function setG13PlasterFace(binding:G13PlasterBinding,candidate:THREE.Material|null){
 const uv=binding.mesh.geometry.getAttribute('uv');
 for(const v of binding.vertices)uv.setXY(v.id,candidate?v.u:v.originalU,candidate?v.v:v.originalV);
 uv.needsUpdate=true;
 if(candidate){
  const materials=Array<THREE.Material>(6).fill(binding.original);
  materials[G13_PLASTER_FACE]=candidate;
  binding.mesh.material=materials;
 }else binding.mesh.material=binding.original;
}
