import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {footprintBoxes,shellContains,type ShellPlan} from './independentShellPlan';
import {validatePrivateStyleReceipt,type PrivateStyleReceipt} from './independentStylePreview';
import {verifyContactAtlasReceipt,type ContactAtlasReceipt} from './independentDaylightPreview';
import type {XZ} from './independentLayout';
import {isPrivateWelcomeBinding,type PrivateWelcomeBinding} from './independentWelcomePreview';
export type AssetFile={id:string;sha256:string;bytes:number};
export type FurnishedManifest={schema:1;layoutSha256:string;geometrySha256:string;fitSha256:string;files:AssetFile[];fits:{id:string;sourceFootprintXZ:XZ[];fittedFootprintXZ:XZ[]}[];models:{file:string;positionXYZ:[number,number,number];yaw:number;owners:{id:string;node:string|null;boundsXYZ?:number[][];actions?:{node:string;kind:string;openRad?:number;openOffsetXZ?:XZ;openScaleAlongTrack?:number;welcome?:PrivateWelcomeBinding}[]}[]}[];style?:PrivateStyleReceipt;contactAtlas?:ContactAtlasReceipt;reviewPose?:{eyeXYZ:[number,number,number];targetXYZ:[number,number,number]};lights:{id:string;positionXYZ:[number,number,number];targetXYZ:[number,number,number];lumenTarget:number}[]};
export const hash=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export async function verifyFurnishedManifest(raw:string,expected:string,plan:ShellPlan):Promise<FurnishedManifest>{
 if(await hash(new TextEncoder().encode(raw).buffer)!==expected)throw Error('Furnishing manifest digest mismatch');
 const m=JSON.parse(raw) as FurnishedManifest;
 if(m.schema!==1||m.layoutSha256!==plan.digest||m.geometrySha256!==plan.geometryDigest||!(/^[a-f0-9]{64}$/.test(m.fitSha256)))throw Error('Furnishing approval scope mismatch');
 const ids=new Set<string>();for(const f of m.files){if(!/^[a-z0-9-]+$/.test(f.id)||ids.has(f.id)||!(/^[a-f0-9]{64}$/.test(f.sha256))||!Number.isInteger(f.bytes)||f.bytes<1||f.bytes>20e6)throw Error('Invalid file receipt');ids.add(f.id)}
 const fits=new Set<string>();for(const f of m.fits){const original=plan.fixtures.find(x=>x.id===f.id);if(!original||fits.has(f.id)||JSON.stringify(original.footprintXZ)!==JSON.stringify(f.sourceFootprintXZ)||f.fittedFootprintXZ.length<3||f.fittedFootprintXZ.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('Fit source mismatch '+f.id);fits.add(f.id)}
 if(fits.size!==plan.fixtures.length)throw Error('Incomplete physical fit');
 const owners=new Set<string>();for(const model of m.models){if(!ids.has(model.file)||!Number.isFinite(model.yaw)||model.positionXYZ.length!==3||!model.positionXYZ.every(Number.isFinite))throw Error('Invalid model binding');for(const o of model.owners){if(owners.has(o.id)||(!fits.has(o.id)&&!o.boundsXYZ))throw Error('Unknown/duplicate owner '+o.id);owners.add(o.id);for(const a of o.actions??[]){if(a.welcome!==undefined&&(!isPrivateWelcomeBinding(a.welcome)||a.kind!=="tv-channel"||o.id!=="tv"||!plan.layout.rooms.some(r=>r.id===a.welcome!.roomId)))throw Error("Invalid private welcome binding")}}}
 if([...fits].some(id=>!owners.has(id)&&!['hob','sink'].includes(id)))throw Error('Missing fitted visual owner');
 if(m.lights.length!==4||m.lights.some(l=>!l.positionXYZ.every(Number.isFinite)||!l.targetXYZ.every(Number.isFinite)||l.lumenTarget<=0||l.lumenTarget>1000))throw Error('Unexpected light topology');
 if(m.style)validatePrivateStyleReceipt(m.style,plan,m.files,m.models);if(m.contactAtlas)verifyContactAtlasReceipt(m.contactAtlas,plan,m.files,m.models);if(m.reviewPose){const {eyeXYZ:e,targetXYZ:t}=m.reviewPose;if(e.length!==3||t.length!==3||![...e,...t].every(Number.isFinite)||!shellContains([e[0],e[2]],plan.floor.perimeterXZ)||e[1]<plan.floor.floorY+1.5||e[1]>plan.floor.ceilingY)throw Error('Invalid private review camera')}
 return m
}
export function fittedPlan(plan:ShellPlan,m:FurnishedManifest):ShellPlan{
 return {...plan,fixtures:plan.fixtures.map(f=>{const p=m.fits.find(x=>x.id===f.id)!.fittedFootprintXZ;return {...f,footprintXZ:p,boxes:f.boxes.length?footprintBoxes(f.id,p,plan.floor.floorY):[]}})}
}
export async function fetchVerified(f:AssetFile):Promise<ArrayBuffer>{const r=await fetch('/private-asset/'+f.id,{cache:'no-store'});if(!r.ok)throw Error('Missing asset '+f.id);const b=await r.arrayBuffer();if(b.byteLength!==f.bytes||await hash(b)!==f.sha256)throw Error('Unverified asset '+f.id);return b}
function inPoly(p:XZ,q:readonly XZ[]){if(shellContains(p,q))return true;return q.some((a,i)=>{const b=q[(i+1)%q.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)<.002})}
export type FurnishedAction={id:string;owner:string;object:T.Object3D;kind:string;open:boolean;target:number;originalPosition:T.Vector3;originalScale:T.Vector3;originalYaw:number;openOffsetXZ?:XZ;welcome?:PrivateWelcomeBinding};
export async function loadFurnishing(m:FurnishedManifest,plan:ShellPlan){
 const group=new T.Group(),actions:FurnishedAction[]=[],meshes:T.Mesh[]=[],loader=new GLTFLoader();
 const bytes=new Map(await Promise.all(m.files.map(async f=>[f.id,await fetchVerified(f)] as const)));
 for(const model of m.models){const gltf=await loader.parseAsync(bytes.get(model.file)!,'');const g=gltf.scene;g.position.fromArray(model.positionXYZ);g.rotation.y=model.yaw;group.add(g);group.updateMatrixWorld(true);
 const seen=new Set<T.Mesh>();for(const o of model.owners){const node=o.node?g.getObjectByName(o.node):g;if(!node)throw Error('Missing visual owner '+o.id);node.userData.owner=o.id;
 const fit=m.fits.find(x=>x.id===o.id),v=new T.Vector3();let n=0;
 node.traverse(x=>{if(!(x instanceof T.Mesh))return;if(seen.has(x))throw Error('Duplicate mesh owner');seen.add(x);x.userData.owner=o.id;meshes.push(x);x.castShadow=true;x.receiveShadow=true;const p=x.geometry.getAttribute('position');for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(x.matrixWorld);if(!Number.isFinite(v.x+v.y+v.z)||v.y<plan.floor.floorY-.003||v.y>plan.floor.ceilingY+.003)throw Error('Invalid mesh height '+o.id);if(fit&&!inPoly([v.x,v.z],fit.fittedFootprintXZ))throw Error('Mesh outside fitted owner '+o.id);if(!fit&&o.boundsXYZ&&v.toArray().some((w,j)=>w<o.boundsXYZ![0][j]-.003||w>o.boundsXYZ![1][j]+.003))throw Error('Mesh outside accepted bounds '+o.id);n++}});if(!n)throw Error('Empty owner '+o.id);
 for(const a of o.actions??[]){const object=node.getObjectByName(a.node);if(!object)throw Error('Unknown interaction '+a.node);actions.push({id:a.node,owner:o.id,object,kind:a.kind,open:false,target:a.openRad??a.openScaleAlongTrack??0,originalPosition:object.position.clone(),originalScale:object.scale.clone(),originalYaw:object.rotation.y,openOffsetXZ:a.openOffsetXZ,welcome:a.welcome})}
 }g.traverse(x=>{if(x instanceof T.Mesh&&!seen.has(x))throw Error('Unowned mesh '+x.name)})}
 const maps=new Map<string,T.Texture>();for(const f of m.files.filter(f=>f.id.startsWith('map-'))){const bitmap=await createImageBitmap(new Blob([bytes.get(f.id)!]));const t=new T.Texture(bitmap);t.colorSpace=f.id.endsWith('-diff')?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;maps.set(f.id,t)}
 return{group,actions,meshes,maps};
}
