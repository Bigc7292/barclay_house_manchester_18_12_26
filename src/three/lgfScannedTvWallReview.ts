import type * as THREE from 'three';

export type ScannedTvWallUnit = 'g12'|'g13';
export const SCANNED_TV_WALL_FLAG='lgfScannedTvWallReview';
export const SCANNED_TV_WALL_MAPS={
  color:'/review-sozai-plaster/color.webp',
  normal:'/review-sozai-plaster/normal-gl.webp',
  roughness:'/review-sozai-plaster/roughness.webp',
} as const;
export type ScannedTvWallRole=keyof typeof SCANNED_TV_WALL_MAPS;
type Maps=Record<ScannedTvWallRole,THREE.Texture>;
// PaintedPlaster017 has 2:1 aspect but no published physical tile dimensions.
// Reuse the illustrative 2m x 1m G11 grain calibration, not an as-built claim.
const TILE_X=2,TILE_Y=1,FACE=5;
const SPEC={
  g12:{name:'Wall_g12_lounge_tv_screen',origin:[1.05,-1.55],rotation:-Math.PI/2,
    boxes:[[0,1.95,-.7,2.45]]},
  g13:{name:'Wall_g13_bed1_north',origin:[-10.2,1.85],rotation:0,
    boxes:[[0,3.95*.745,-.7,2.45],[3.95*.745,3.95*.968,1.45,2.45],[3.95*.968,3.95,-.7,2.45]]},
} as const;
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
export function scannedTvWallQuery(search:string,preset:string):{unit:ScannedTvWallUnit|null,blockLegacy:boolean}{
  const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
  const blockLegacy=q.has(SCANNED_TV_WALL_FLAG)&&q.has('g13PlasterReview');
  const unit=q.get('unit');
  if(blockLegacy||(unit!=='g12'&&unit!=='g13'))return {unit:null,blockLegacy};
  const expected={space:'lowergf',unit,preset:unit+'_lounge',walk:'1',model:'project',[SCANNED_TV_WALL_FLAG]:'1'};
  if(preset!==expected.preset||Object.entries(expected).some(([k,v])=>q.getAll(k).length!==1||q.get(k)!==v||!raw.includes(k+'='+v)))return {unit:null,blockLegacy};
  return {unit,blockLegacy};
}
type WallMesh=THREE.Mesh<THREE.BoxGeometry,THREE.MeshStandardMaterial|THREE.MeshStandardMaterial[]>;
type Vertex={id:number,u0:number,v0:number,u:number,v:number};
export type ScannedTvWallBinding={mesh:WallMesh,base:THREE.MeshStandardMaterial,segment:number,vertices:Vertex[]};

export function scannedTvWallGroupMatches(unit:ScannedTvWallUnit,group:THREE.Group){return group.name===SPEC[unit].name;}
/** The exact TV anchor has side=+1, toward the local -Z box face. */
export function planScannedTvWallFace(unit:ScannedTvWallUnit,group:THREE.Group,wallType:string,mesh:WallMesh,base:THREE.MeshStandardMaterial):ScannedTvWallBinding|null{
  const spec=SPEC[unit];
  const unitScale=(o:THREE.Object3D)=>near(o.scale.x,1)&&near(o.scale.y,1)&&near(o.scale.z,1);
  if(group.name!==spec.name||wallType!=='type1'||mesh.parent!==group||mesh.material!==base||
    !near(group.position.x,spec.origin[0])||!near(group.position.y,0)||!near(group.position.z,spec.origin[1])||
    !near(group.rotation.x,0)||!near(group.rotation.y,spec.rotation)||!near(group.rotation.z,0)||!unitScale(group)||
    !near(mesh.position.z,0)||!near(mesh.rotation.x,0)||!near(mesh.rotation.y,0)||!near(mesh.rotation.z,0)||!unitScale(mesh))return null;
  const g=mesh.geometry;
  if(g.type!=='BoxGeometry'||!g.parameters||!near(g.parameters.depth,.132))return null;
  const segment=spec.boxes.findIndex(([x0,x1,y0,y1])=>near(g.parameters.width,x1-x0)&&near(g.parameters.height,y1-y0)&&near(mesh.position.x,(x0+x1)/2)&&near(mesh.position.y,(y0+y1)/2));
  if(segment<0)return null;
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),idx=g.index;
  if(!p||!n||!uv||!idx||p.count!==24||n.count!==24||uv.count!==24||uv.itemSize!==2||idx.count!==36||
    g.groups.length!==6||g.groups.some((x,i)=>x.start!==i*6||x.count!==6||x.materialIndex!==i))return null;
  const ids=new Set<number>();
  const face=g.groups[FACE];
  for(let i=face.start;i<face.start+face.count;i++)ids.add(idx.getX(i));
  if(ids.size!==4)return null;
  for(const other of g.groups)if(other!==face)for(let i=other.start;i<other.start+other.count;i++)if(ids.has(idx.getX(i)))return null;
  const vertices:Vertex[]=[];
  for(const id of ids){
    const u0=uv.getX(id),v0=uv.getY(id);
    const u=-(mesh.position.x+p.getX(id))/TILE_X,v=(mesh.position.y+p.getY(id))/TILE_Y;
    if(!near(n.getX(id),0)||!near(n.getY(id),0)||!near(n.getZ(id),-1)||!near(p.getZ(id),-.066)||![u0,v0,u,v].every(Number.isFinite))return null;
    vertices.push({id,u0,v0,u,v});
  }
  return {mesh,base,segment,vertices};
}

export function completeScannedTvWallBindings(unit:ScannedTvWallUnit,bindings:(ScannedTvWallBinding|null)[]):bindings is ScannedTvWallBinding[]{
  const count=SPEC[unit].boxes.length;
  if(bindings.length!==count||bindings.some(v=>!v))return false;
  const good=bindings as ScannedTvWallBinding[];
  return new Set(good.map(v=>v.segment)).size===count&&new Set(good.map(v=>v.mesh)).size===count&&new Set(good.map(v=>v.mesh.geometry)).size===count&&new Set(good.map(v=>v.mesh.geometry.getAttribute('uv'))).size===count;
}
export function setScannedTvWallFace(binding:ScannedTvWallBinding,candidate:THREE.MeshStandardMaterial|null){
  const uv=binding.mesh.geometry.getAttribute('uv');
  for(const v of binding.vertices)uv.setXY(v.id,candidate?v.u:v.u0,candidate?v.v:v.v0);
  uv.needsUpdate=true;
  if(candidate){const mats=Array<THREE.MeshStandardMaterial>(6).fill(binding.base);mats[FACE]=candidate;binding.mesh.material=mats;}
  else binding.mesh.material=binding.base;
}
export function createScannedTvWallMapGate(commit:(maps:Maps)=>void,isDisposed:()=>boolean){
  let done=false,failed=false;const maps:Partial<Maps>={};
  return {
    fail(){if(!done)failed=true;},
    accept(role:ScannedTvWallRole,tex:THREE.Texture){
      if(done||failed||isDisposed())return false;
      const im=tex.image as {width?:number,height?:number}|null;
      if(maps[role]||im?.width!==1024||im?.height!==512){failed=true;return false;}
      maps[role]=tex;
      if(maps.color&&maps.normal&&maps.roughness){done=true;commit(maps as Maps);return true;}
      return false;
    }
  };
}
