import * as THREE from 'three';
import type {LowerGfFurnitureDef} from '../data/lowerGfPlan';
export type RugScope='all'|'g11'|'g12'|'g13';
const cfg={g11:{id:'g11_rug',room:'g11_living',x:1.8,z:1.75},g12:{id:'g12_rug',room:'g12_living',x:1.55,z:1.8},g13:{id:'g13_rug',room:'g13_living',x:1.85,z:1.45}} as const;
export type RugBinding={id:string;mesh:THREE.Mesh;original:THREE.MeshStandardMaterial;x:number;z:number};
export const RUG_MAPS={normal:'/review-sozai-rug/normal-gl.jpg',roughness:'/review-sozai-rug/roughness.webp'} as const;
export type RugRole=keyof typeof RUG_MAPS;
export function woolRugQuery(search:string,preset:string):{scope:RugScope|null,blockLegacy:boolean}{
 const p=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
 const flag='lgfWoolRugReview',present=p.has(flag);
 const exact=(k:string,v:string)=>p.getAll(k).length===1&&p.get(k)===v&&raw.includes(k+'='+v);
 if(!present)return{scope:null,blockLegacy:false};
 if(p.has('sozaiRugReview')||!exact(flag,'1')||!exact('space','lowergf')||!exact('model','project')||!exact('preset',preset))return{scope:null,blockLegacy:true};
 const u=p.get('unit');
 if(u==='all'&&preset==='lgf_all'&&exact('unit','all')&&exact('walk','0'))return{scope:'all',blockLegacy:true};
 if((u==='g11'||u==='g12'||u==='g13')&&exact('unit',u)&&[u+'_lounge',u+'_overview'].includes(preset)&&exact('walk',preset.endsWith('_overview')?'0':'1'))return{scope:u,blockLegacy:true};
 return{scope:null,blockLegacy:true};
}
export function planRugBinding(scope:RugScope|null,f:LowerGfFurnitureDef,mesh:THREE.Mesh,original:THREE.MeshStandardMaterial):RugBinding|null {
 if(!scope||f.kind!=='rug'||mesh.material!==original||!(mesh.geometry instanceof THREE.ExtrudeGeometry))return null;
 const c=Object.values(cfg).find(v=>v.id===f.id);
 if(!c||f.roomId!==c.room||(scope!=='all'&&c.id!==cfg[scope].id)||!f.scale||f.scale[0]!==c.x||f.scale[1]!==1||f.scale[2]!==c.z)return null;
 return{id:f.id,mesh,original,x:c.x,z:c.z};
}
export function completeRugBindings(scope:RugScope|null,bindings:readonly RugBinding[]):boolean{
 if(!scope)return false;
 const wanted=scope==='all'?Object.values(cfg):[cfg[scope]];
 return bindings.length===wanted.length&&wanted.every(c=>bindings.filter(b=>b.id===c.id&&b.x===c.x&&b.z===c.z&&b.mesh.material===b.original).length===1);
}
function valid(t:THREE.Texture){
 const i=t.image as {naturalWidth?:number,naturalHeight?:number,width?:number,height?:number}|undefined;
 return !!i&&(i.naturalWidth??i.width)===1024&&(i.naturalHeight??i.height)===1269;
}
export function makeRugReviewMaterial(binding:RugBinding,maps:Record<RugRole,THREE.Texture>,maxAnisotropy:number){
 if(!valid(maps.normal)||!valid(maps.roughness)||binding.mesh.material!==binding.original)return null;
 const clone=(t:THREE.Texture)=>{
  const c=t.clone();c.colorSpace=THREE.NoColorSpace;c.wrapS=c.wrapT=THREE.RepeatWrapping;
  c.repeat.set(binding.x/.3148,binding.z/.3901);c.generateMipmaps=true;
  c.minFilter=THREE.LinearMipmapLinearFilter;c.magFilter=THREE.LinearFilter;c.anisotropy=Math.max(1,Math.min(8,maxAnisotropy));c.needsUpdate=true;return c;
 };
 const normal=clone(maps.normal),roughness=clone(maps.roughness),material=binding.original.clone();
 material.name=binding.id+'_WoolBoucle_Review';material.normalMap=normal;material.roughnessMap=roughness;
 material.normalScale.set(.65,.65);material.clippingPlanes=binding.original.clippingPlanes;material.needsUpdate=true;
 return{binding,material,normal,roughness};
}
