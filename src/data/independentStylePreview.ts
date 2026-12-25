import * as T from 'three';
import {shellContains,type ShellPlan} from './independentShellPlan';
import {deriveNeutralCalibration,type NeutralCalibrationInput} from './independentNeutralCalibration';
import type {XZ} from './independentLayout';
export type PrivateStyleReceipt={sageWallId:string;neutralCalibration?:NeutralCalibrationInput;cushion:{owner:string;material:string;file:string;modelSha256:string;meshCount:number}};
export function validatePrivateStyleReceipt(s:PrivateStyleReceipt,p:ShellPlan,files:readonly {id:string;sha256:string}[],models:readonly {file:string;owners:{id:string}[]}[]){
 const w=p.layout.walls.find(x=>x.id===s.sageWallId);if(!w||w.role!=='perimeter')throw Error('Style wall not a source perimeter ID');if(s.neutralCalibration)deriveNeutralCalibration(s.neutralCalibration);
 const m=models.find(x=>x.owners.some(x=>x.id===s.cushion.owner));if(!m||files.find(x=>x.id===m.file)?.sha256!==s.cushion.modelSha256||!files.some(x=>x.id===s.cushion.file)||s.cushion.meshCount!==2||!s.cushion.material)throw Error('Cushion material receipt mismatch');
}
type InteriorFace={a:XZ;b:XZ;normalXZ:XZ};
const dist=(p:XZ,a:XZ,b:XZ)=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/Math.max(1e-12,Math.hypot(b[0]-a[0],b[1]-a[1]));
export function sourceInteriorFace(plan:Pick<ShellPlan,'wallPieces'|'floor'>,id:string):InteriorFace|null{
 const pieces=plan.wallPieces.filter(w=>w.owner===id&&w.polygonXZ&&w.baseY===plan.floor.floorY&&w.topY===plan.floor.ceilingY);
 if(pieces.length!==1)return null;const w=pieces[0],poly=w.polygonXZ!,ring=plan.floor.perimeterXZ;const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],len=Math.hypot(dx,dz);if(len<.1)return null;
 const candidates:InteriorFace[]=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z);if(l<.1||Math.abs((dx*x+dz*z)/(l*len))<.9999)continue;
 if(!poly.some((p,j)=>dist(a,p,poly[(j+1)%poly.length])<1e-8&&dist(b,p,poly[(j+1)%poly.length])<1e-8))continue;
 const n:XZ=[-z/l,x/l],mid:XZ=[(a[0]+b[0])/2,(a[1]+b[1])/2],left=shellContains([mid[0]+n[0]*.02,mid[1]+n[1]*.02],ring),right=shellContains([mid[0]-n[0]*.02,mid[1]-n[1]*.02],ring);if(left!==right)candidates.push({a,b,normalXZ:left?n:[-n[0],-n[1]]})}
 return candidates.length===1?candidates[0]:null
}
/** Only tag existing interior-facing triangles on the exact source wall edge.
 * Position, UV, normal, triangles, bounds and collision unchanged. */
export function tagInteriorFace(g:T.BufferGeometry,face:InteriorFace):number{
 if(g.index)throw Error('Expected nonindexed shell geometry');const p=g.getAttribute('position'),n=g.getAttribute('normal');const dx=face.b[0]-face.a[0],dz=face.b[1]-face.a[1],l2=dx*dx+dz*dz;let count=0,start=0,prev=-1;g.clearGroups();
 for(let i=0;i<p.count;i+=3){const valid=[i,i+1,i+2].every(j=>{const at:XZ=[p.getX(j),p.getZ(j)],t=((at[0]-face.a[0])*dx+(at[1]-face.a[1])*dz)/l2;return Math.abs(n.getY(j))<.001&&n.getX(j)*face.normalXZ[0]+n.getZ(j)*face.normalXZ[1]>.999&&dist(at,face.a,face.b)<2e-6&&t>=-1e-6&&t<=1+1e-6});const k=valid?1:0;if(valid)count++;if(k!==prev){if(prev>=0)g.addGroup(start,i-start,prev);start=i;prev=k}}
 if(prev>=0)g.addGroup(start,p.count-start,prev);return count
}
export function applyPrivateCushionPattern(meshes:readonly T.Mesh[],s:PrivateStyleReceipt['cushion'],map:T.Texture):number{
 const selected=meshes.filter(x=>x.userData.owner===s.owner&&x.material instanceof T.MeshPhysicalMaterial&&x.material.name===s.material&&x.geometry.hasAttribute('uv'));
 if(selected.length!==s.meshCount)throw Error('Exact two cushion meshes required');
 const mats=new Set<T.MeshPhysicalMaterial>();for(const mesh of selected){const m=mesh.material as T.MeshPhysicalMaterial;if(m.map)throw Error('Unexpected existing cushion base map');mats.add(m)}
 map.colorSpace=T.SRGBColorSpace;map.repeat.set(1,1);map.wrapS=map.wrapT=T.RepeatWrapping;
 for(const m of mats){m.map=map;m.color.set(0xffffff);m.sheenColor.setRGB(.08,.08,.075);m.needsUpdate=true}return selected.length
}
