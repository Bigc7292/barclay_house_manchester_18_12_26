import * as THREE from 'three';
export type SkirtScope='all'|'g11'|'g12'|'g13';
const targets:Readonly<Record<Exclude<SkirtScope,'all'>,{name:string,len:number}>>={
 g11:{name:'Wall_g11_bath_north',len:2.4364451735555273},
 g12:{name:'Wall_g12_lounge_tv_screen',len:1.95},
 g13:{name:'Wall_g13_bed1_east',len:2.95},
};
export function skirtingReviewScope(search:string,preset:string):SkirtScope|null{
 const p=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
 const exact=(k:string,v:string)=>p.getAll(k).length===1&&p.get(k)===v&&raw.includes(k+'='+v);
 if(!exact('lgfSkirtingEdgeReview','1')||!exact('space','lowergf')||!exact('model','project')||!exact('preset',preset))return null;
 const u=p.get('unit');
 if(u==='all'&&preset==='lgf_all'&&exact('unit','all')&&exact('walk','0'))return 'all';
 if((u==='g11'||u==='g12'||u==='g13')&&exact('unit',u)&&
  [u+'_overview',u+'_lounge',u+'_bath',u+'_bed1',u+'_bed'].includes(preset)&&exact('walk',preset.endsWith('_overview')?'0':'1'))return u;
 return null;
}
export function makeLgfSkirtingEdge(scope:SkirtScope|null,name:string,x0:number,x1:number,thick:number):THREE.BufferGeometry|null{
 if(!scope||!Number.isFinite(x0)||!Number.isFinite(x1)||Math.abs(x0)>1e-8||Math.abs(thick-.132)>1e-8)return null;
 const allowed=scope==='all'?Object.values(targets):[targets[scope]];
 if(!allowed.some(t=>t.name===name&&Math.abs(t.len-(x1-x0))<1e-7))return null;
 const len=x1-x0,halfDepth=(thick+.016)/2,halfHeight=.085/2,chamfer=.0015;
 const shape=new THREE.Shape();
 shape.moveTo(-halfDepth,-halfHeight);shape.lineTo(halfDepth,-halfHeight);
 shape.lineTo(halfDepth,halfHeight-chamfer);shape.lineTo(halfDepth-chamfer,halfHeight);
 shape.lineTo(-halfDepth+chamfer,halfHeight);shape.lineTo(-halfDepth,halfHeight-chamfer);shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false});
 geo.rotateY(Math.PI/2);geo.translate(-len/2,0,0);return geo;
}
