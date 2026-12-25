import * as T from 'three';import assert from 'node:assert/strict';
import {WebGLLights} from 'three/src/renderers/webgl/WebGLLights.js';import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {createTypicalPointReservation,authoredTypicalPointReservationIds} from '../src/three/typicalPointReservation.ts';import {LAMP_POSITIONS} from '../src/data/barclayGeo.ts';
const renderer={getRenderTarget:()=>null,isWebGLRenderer:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,xr:{enabled:false},shadowMap:{enabled:true,type:T.PCFShadowMap},state:{buffers:{depth:{getReversed:()=>false}}}};
const ext={has:n=>n==='KHR_parallel_shader_compile'},cache=WebGLPrograms(renderer,{get:x=>x},ext,{precision:'highp',logarithmicDepthBuffer:false},{},{numPlanes:1,numIntersection:0}),geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial(),obj=new T.Mesh(geometry,material),camera=new T.PerspectiveCamera();camera.updateMatrixWorld(true);
function fixture(){
 const scene=new T.Scene(),root=new T.Group(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();sun.castShadow=true;scene.add(root,sun,hemi);
 const exterior=LAMP_POSITIONS.map(([x,y,z])=>{const l=new T.PointLight(0xffaa44,0,22,1.45);l.position.set(x,y-.15,z);scene.add(l);return l;});
 const setup=WebGLLights(ext);
 function snapshot(){scene.updateMatrixWorld(true);const lights=[];scene.traverseVisible(o=>{if(o.isLight)lights.push(o)});setup.setup(lights);setup.setupView(lights,camera);const state=setup.state,p=cache.getParameters(material,state,[sun],scene,obj,[]);return{count:p.numPointLights,key:cache.getProgramCacheKey(p),shadow:p.numPointLightShadows,uniforms:state.point.map(l=>({position:l.position.toArray(),color:l.color.toArray(),distance:l.distance,decay:l.decay}))};}
 const mount=id=>{const slot=new T.Group();slot.name='AssetSlot_'+id;slot.userData.slotId=id;slot.userData.assetKey=id==='tb_tv_display'?'tv_display':id==='tb_dining_pendant'?'dining_pendant':id==='tb_floor_lamp'?'floor_lamp':'bedside_lamp';root.add(slot);const l=new T.PointLight(0xffbe76,id==='tb_dining_pendant'?4.6:0,id==='tb_tv_display'?3.2:4.2,2);l.position.set(.2,.7,-1);l.userData.interactiveLampLight=id!=='tb_tv_display';slot.add(l);return{slot,l}};
 return{scene,root,exterior,snapshot,mount};
}
const stock=fixture(),reserved=fixture(),res=createTypicalPointReservation(reserved.scene,reserved.root,reserved.exterior,[]);assert.ok(res?.enabled);
const pre=reserved.snapshot();assert.equal(pre.count,13);assert.equal(pre.shadow,0);const zero=pre.uniforms.filter(u=>u.position[1]===10000);assert.equal(zero.length,7);for(const u of zero)assert.deepEqual(u.color,[0,0,0]);
for(const u of zero)for(let i=0;i<250;i++){const x=(i%17)-8,y=(i%5),z=(i%31)-15,d=new T.Vector3(...u.position).sub(new T.Vector3(x,y,z)),length=d.length(),direction=d.normalize().toArray(),falloff=1/Math.max(Math.pow(length,u.decay),.01)*Math.pow(Math.max(0,Math.min(1,1-Math.pow(length/u.distance,4))),2);assert.ok(direction.every(Number.isFinite)&&Number.isFinite(falloff));assert.deepEqual(u.color.map(v=>v*falloff),[0,0,0]);}
const stockKeys=new Set([stock.snapshot().key]),reservedKeys=new Set([pre.key]);
for(const id of authoredTypicalPointReservationIds()){const a=stock.mount(id),b=reserved.mount(id);assert.equal(res.replace(id,b.l,b.slot),true);const s=stock.snapshot(),r=reserved.snapshot();stockKeys.add(s.key);reservedKeys.add(r.key);assert.equal(r.count,13);assert.equal(r.shadow,0);}
const lastS=stock.snapshot(),lastR=reserved.snapshot();assert.equal(stockKeys.size,8);assert.equal(reservedKeys.size,1);assert.equal(lastR.key,lastS.key);assert.deepEqual(lastR.uniforms,lastS.uniforms);assert.equal(res.enabled,false);
console.log(JSON.stringify({actualWebGLLightsZeroUniforms:zero.length,finiteZeroContributionChecks:1750,stockDistinctPointCountKeys:stockKeys.size,reservedDistinctKeys:reservedKeys.size,finalRawProgramKeyExact:true,finalUniformsExact:true,shadowCountUnchanged:true}));
