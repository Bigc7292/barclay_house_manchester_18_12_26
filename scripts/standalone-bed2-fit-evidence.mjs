// CPU-only exact source geometry evaluation. Requires a private actual
// standalone V5 ledger (never commit raw user evidence). This is not a native
// walkthrough, only source-connected stance + fitted donor hinge/ray proof.
import fs from 'node:fs';import path from 'node:path';import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../src/data/furnishingManifest.ts';
import {hideExplicitTwoBedLegacyMeshes} from '../src/three/twoBedSoftFurnishings.ts';
import {authoredWardrobeLeaves,availableWardrobeAngle} from '../src/three/authoredWardrobe.ts';
import {wardrobeMeshObstacle,setWardrobeAngle} from '../src/three/g13Wardrobe.ts';
import {sourceEdge,insideShell,roomAt,penetrators} from '../src/qa/standaloneWalkPlanner.ts';
import {exactStandaloneBed2Walls,standaloneClearanceOffset,standaloneClearanceYaw} from '../src/three/standaloneClearanceReview.ts';
globalThis.ProgressEvent??=class{};
const root=process.env.TYPICAL_ASSET_ROOT??'public',ledgerPath=process.env.BH_STANDALONE_LEDGER;
if(!ledgerPath)throw Error('Set BH_STANDALONE_LEDGER to actual private V5 evidence JSON');
async function load(file){
 const f=path.join(root,file.replace(/^\//,'')),bytes=fs.readFileSync(f),ext=file.endsWith('.gltf'),n=ext?0:bytes.readUInt32LE(12),j=JSON.parse(ext?bytes.toString():bytes.subarray(20,20+n).toString());
 for(const m of j.materials??[]){for(const k of Object.keys(m))if(/texture/i.test(k))delete m[k];if(m.pbrMetallicRoughness)for(const k of Object.keys(m.pbrMetallicRoughness))if(/texture/i.test(k))delete m.pbrMetallicRoughness[k];delete m.extensions;}
 delete j.images;delete j.textures;delete j.samplers;let input;
 if(ext){for(const b of j.buffers)b.uri='data:application/octet-stream;base64,'+fs.readFileSync(path.join(path.dirname(f),b.uri)).toString('base64');input=JSON.stringify(j);}else{const data=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-data.length%4)%4,32),chunk=Buffer.alloc(8),head=Buffer.from(bytes.subarray(0,12));chunk.writeUInt32LE(data.length+pad.length,0);chunk.writeUInt32LE(0x4e4f534a,4);const binary=bytes.subarray(20+n);head.writeUInt32LE(12+8+data.length+pad.length+binary.length,8);const out=Buffer.concat([head,chunk,data,pad,binary]);input=out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);}
 return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(input,'')).scene;
}
const scene=await load('twobed_v5.glb');scene.updateMatrixWorld(true);
const nodes=new Map();scene.traverse(o=>{const a=nodes.get(o.name)??[];a.push(o);nodes.set(o.name,a);});
if(!exactStandaloneBed2Walls(nodes))throw Error('Actual source wall identities changed');
const slots=new Map();
for(const p of TWOBED_FURNISHING_PLACEMENTS.filter(x=>x.roomLabel==='Bedroom 2')){
 const spec=MASTER_ASSET_CATALOG[p.assetKey];if(spec.renderMode!=='model'||!spec.url)continue;
 const raw=await load(spec.url);raw.rotation.y+=spec.yawOffsetRad;raw.updateMatrixWorld(true);const size=new THREE.Box3().setFromObject(raw).getSize(new THREE.Vector3()),d=p.targetDimsOverride??spec.targetDimsM;
 if(spec.fitMode==='exact_box')raw.scale.multiply(new THREE.Vector3(d[0]/size.x,d[1]/size.y,d[2]/size.z));else raw.scale.multiplyScalar(spec.fitMode==='height'?d[1]/size.y:Math.min(d[0]/size.x,d[1]/size.y,d[2]/size.z));
 raw.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(raw),c=b.getCenter(new THREE.Vector3());
 raw.position.set(-c.x,spec.anchorMode==='top_center'?-b.max.y:spec.anchorMode==='center'?-c.y:-b.min.y,spec.anchorMode==='back_center'?-b.min.z:-c.z);
 const s=new THREE.Group();s.name='AssetSlot_'+p.id;s.position.fromArray(p.position);s.rotation.y=p.rotY;if(p.scale)s.scale.fromArray(p.scale);s.add(raw);scene.add(s);s.updateMatrixWorld(true);slots.set(p.id,s);
 hideExplicitTwoBedLegacyMeshes(nodes,p.replacesTwoBedNodes??[]);
}
const ward=slots.get('tb_bed2_wardrobe'),mirror=slots.get('tb_bed2_mirror'),leaves=authoredWardrobeLeaves(ward,'tb_bed2_wardrobe');if(!leaves||!mirror)throw Error('source donor identity failed');
const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
const own=o=>{for(let q=o;q;q=q.parent)if(q===ward)return true;return false;};
const body=JSON.parse(fs.readFileSync(ledgerPath,'utf-8')).steps.find(x=>x.op==='initial settled actual pose');
if(!body||!body.staticDoorBoxes||!body.boxes.some(x=>x.id==='standalone_named_bath'))throw Error('Expected actual V5 source world');
const rawBoxes=[...body.boxes,...body.staticDoorBoxes],baseBath=rawBoxes.find(x=>x.id==='standalone_named_bath'),bathH=[-1.5011940884,3.2545238630],bathYaw=.0872664775;
const baselineBoxes=rawBoxes.map(b=>b===baseBath?{...b,cx:bathH[0]+b.hx*Math.cos(bathYaw),cz:bathH[1]-b.hx*Math.sin(bathYaw),rotY:bathYaw}:b);
function flood(w){
 const step=.1,start=[body.pose.p[0],body.pose.p[2]],sx=Math.round(start[0]/step),sz=Math.round(start[1]/step),key=(x,z)=>x+','+z,Q=[{x:sx,z:sz,p:start}],seen=new Set([key(sx,sz)]),out=[];
 for(let i=0;i<Q.length;i++){const q=Q[i];if(roomAt(q.p)==='bed2'&&!penetrators(q.p,w).length&&q.p[0]>=-.1&&q.p[0]<=1.6&&q.p[1]<-2.0&&q.p[1]>-3.25)out.push(q.p);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=q.x+dx,z=q.z+dz,k=key(x,z),p=[x*step,z*step];if(seen.has(k)||!insideShell(p)||!sourceEdge(q.p,p,w)||!sourceEdge(p,q.p,w))continue;seen.add(k);Q.push({x,z,p});}}
 return out;
}
function rays(eye,leaf){
 const hit=[];const sign=leaf.side==='left'?-1:1,ray=new THREE.Raycaster();
 for(const x of [.10,.20,.30,.40])for(const y of [1.43,1.48,1.54,1.59,1.61]){
  const t=leaf.pivot.parent.localToWorld(new THREE.Vector3(sign*x,y,-.016)),vec=t.clone().sub(eye);ray.set(eye,vec.clone().normalize());ray.far=vec.length()+.03;
  const h=ray.intersectObjects(meshes,false).find(x=>visible(x.object)&&(!x.object.material?.transparent||x.object.material.opacity>.25));if(h&&own(h.object)&&['Body_2','Body_3'].includes(h.object.name)&&['Walnut','Chrome'].includes(h.object.material.name))hit.push(h.object.name);
 }return hit.length;
}
const wo=standaloneClearanceOffset('tb_bed2_wardrobe'),mo=standaloneClearanceOffset('tb_bed2_mirror');
const desired=[.12+wo[0],-1.62+wo[1]],newMirror=[1.22+mo[0],.34,-1.48+mo[1]],newMirrorYaw=standaloneClearanceYaw('tb_bed2_mirror');
const candidates=[{name:'actual-v5',xz:[.85,-1.82],mirror:[1.95,.34,-1.48],yaw:Math.PI},{name:'measured-wall-fit',xz:desired,mirror:newMirror,yaw:newMirrorYaw}];
for(const [x,z] of [[.88,-1.72],[.91,-1.74],[.94,-1.74],[.82,-1.73],[.82,-1.82],[.78,-1.76],[.78,-1.82],[.90,-1.78]])candidates.push({name:'alternative',xz:[x,z],mirror:newMirror,yaw:newMirrorYaw});
const out=[];
for(const variant of candidates){
 const [x,z]=variant.xz;ward.position.set(x,0,z);ward.updateWorldMatrix(true,true);mirror.position.fromArray(variant.mirror);mirror.rotation.y=variant.yaw;mirror.updateWorldMatrix(true,true);
 const wallC=[1.3882737159729004,-1.3571479320526123],wallYaw=.12565029994405258,normal=[-Math.sin(wallYaw),-Math.cos(wallYaw)],corners=[[-.9417299365/2,.29],[.9417299365/2,.29]];
 const wallClear=Math.min(...corners.map(([dx,dz])=>(x+dx-wallC[0])*normal[0]+(z+dz-wallC[1])*normal[1]-.12012085329105841/2));
 if(wallClear<.005){out.push({...variant,wallClear,rejected:'wall'});continue;}
 const boxes=baselineBoxes.map(b=>b.id==='tb_bed2_wardrobe'?{...b,cx:x,cz:z,hz:Math.max(b.hz,.29)}:b),world={boxes};
 const stances=flood(world);if(!stances.length){out.push({...variant,wallClear,rejected:'no connected stances'});continue;}
 const region=new THREE.Box3(new THREE.Vector3(x-1.2,0,z-1.2),new THREE.Vector3(x+1.2,2,z+1.2));
 const obs=meshes.filter(o=>!own(o)&&visible(o)&&new THREE.Box3().setFromObject(o).intersectsBox(region)).map(o=>wardrobeMeshObstacle(o));
 const result={...variant,wallClear,stances:stances.length,leaves:{},mirrorStances:[]};
 for(const leaf of leaves){
  const found=[];
  for(const p of stances){
   const eye=new THREE.Vector3(p[0],1.5,p[1]);if(eye.distanceTo(new THREE.Vector3(x,1.5,z))>1.65)continue;
   const angle=availableWardrobeAngle(leaf,obs,eye);if(angle<.15)continue;
   setWardrobeAngle(leaf,angle);const n=rays(eye,leaf);setWardrobeAngle(leaf,0);if(n)found.push({p,angle:angle*180/Math.PI,n});
  }result.leaves[leaf.side]=found.sort((a,b)=>b.n-a.n).slice(0,4);
 }
 const center=new THREE.Box3().setFromObject(mirror).getCenter(new THREE.Vector3()),ray=new THREE.Raycaster();
 for(const p of stances){const eye=new THREE.Vector3(p[0],1.5,p[1]),vec=center.clone().sub(eye);ray.set(eye,vec.clone().normalize());ray.far=vec.length()+.035;const h=ray.intersectObjects(meshes,false).find(x=>visible(x.object)&&(!x.object.material?.transparent||x.object.material.opacity>.25));if(h){for(let a=h.object;a;a=a.parent){if(a===mirror){result.mirrorStances.push(p);break;}}}}
 out.push(result);
}
const json=JSON.stringify(out,null,2);
if(process.env.BH_STANDALONE_FIT_OUTPUT)fs.writeFileSync(process.env.BH_STANDALONE_FIT_OUTPUT,json);
for(const o of out)console.log(JSON.stringify({...o,mirrorStances:o.mirrorStances?.length}));
const chosen=out.find(o=>o.name==='measured-wall-fit');if(!chosen?.leaves?.left?.some(x=>x.angle>=64.9)||!chosen?.leaves?.right?.some(x=>x.angle>=64.9)||!chosen?.mirrorStances?.length)throw Error('Source candidate no longer meets both exact internal view and mirror gate');
