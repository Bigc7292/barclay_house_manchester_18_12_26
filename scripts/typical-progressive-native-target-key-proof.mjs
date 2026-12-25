import * as T from 'three';
import assert from 'node:assert/strict';
import {WebGLLights} from 'three/src/renderers/webgl/WebGLLights.js';
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {exactTypicalPointCompileContexts,exactPcfDirectionalDepthMaterial,exactTypicalMirrorTargets} from '../src/three/typicalProgressiveNativeTargetsProof.ts';
import {LAMP_POSITIONS} from '../src/data/barclayGeo.ts';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
const ids=['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display'];
const source=new T.Scene(),root=new T.Group(),sun=new T.DirectionalLight(0xffe0b0,1.1),hemi=new T.HemisphereLight(0xdbe7ff,0x9d8976,.44);
sun.castShadow=true;sun.position.set(1,20,12);source.add(root,sun,hemi);source.fog=new T.FogExp2(0x18181b,.008);
for(const [x,y,z] of LAMP_POSITIONS){const p=new T.PointLight(0xffaa44,0,22,1.45);p.position.set(x,y-.15,z);source.add(p);}
let pendant;for(const [i,id] of ids.entries()){const slot=new T.Group();slot.name='AssetSlot_'+id;slot.userData.slotId=id;slot.userData.assetKey=id==='tb_tv_display'?'tv_display':id==='tb_dining_pendant'?'dining_pendant':id==='tb_floor_lamp'?'floor_lamp':'bedside_lamp';slot.position.set(i*.1,.2,-1);root.add(slot);const p=new T.PointLight(id==='tb_tv_display'?0xffcc88:0xffbe76,id==='tb_dining_pendant'?4.6:0,id==='tb_tv_display'?3.2:4.2,2);p.userData.interactiveLampLight=id!=='tb_tv_display';slot.add(p);if(id==='tb_dining_pendant'){pendant=slot;slot.visible=false;}}
const slot=new T.Group();slot.name='AssetSlot_tb_bath_mirror';slot.userData.slotId='tb_bath_mirror';slot.userData.assetKey='wall_mirror_bath';root.add(slot);
const mirror=new Reflector(new T.PlaneGeometry(),{textureWidth:512,textureHeight:512});mirror.name='MirrorReflectorPane';mirror.userData.isMirrorReflector=true;slot.add(mirror);
const camera=new T.PerspectiveCamera(),targets=exactTypicalMirrorTargets(source,root,camera);assert.equal(targets.length,1);assert.equal(targets[0].target,mirror.getRenderTarget());
const contexts=exactTypicalPointCompileContexts(source,root,pendant);assert.equal(contexts.currentCount,12);
const renderer={getRenderTarget:()=>activeTarget,isWebGLRenderer:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,xr:{enabled:false},shadowMap:{enabled:true,type:T.PCFShadowMap},state:{buffers:{depth:{getReversed:()=>false}}}};
let activeTarget=null;
const ext={has:n=>n==='KHR_parallel_shader_compile'},programs=WebGLPrograms(renderer,{get:x=>x},ext,{precision:'highp',logarithmicDepthBuffer:false},{},{numPlanes:1,numIntersection:0});
const map=new T.Texture();map.channel=1;const clip=new T.Plane(new T.Vector3(0,-1,0),20);
const standard=new T.MeshStandardMaterial({map,clippingPlanes:[clip],clipShadows:true,side:T.DoubleSide}),physical=new T.MeshPhysicalMaterial({map,clearcoat:.3,clippingPlanes:[clip],clipShadows:true,side:T.DoubleSide}),depth=exactPcfDirectionalDepthMaterial(standard);
const geometry=new T.BoxGeometry(),materials=[standard,physical,depth],mirrorTarget=targets[0].target;
const shadowTarget=new T.WebGLRenderTarget(1024,1024);shadowTarget.depthTexture=new T.DepthTexture(1024,1024,T.UnsignedIntType);
function snapshot(s,material,target,cam){
 activeTarget=target;s.updateMatrixWorld(true);cam.updateMatrixWorld(true);const lights=[];s.traverseVisible(o=>{if(o.isLight)lights.push(o);});const l=WebGLLights(ext);l.setup(lights);l.setupView(lights,cam);
 const obj=new T.Mesh(geometry,material);obj.receiveShadow=true;obj.castShadow=true;
 const p=programs.getParameters(material,l.state,lights.filter(x=>x.castShadow),s,obj,[]);
 return{key:programs.getProgramCacheKey(p),pointCount:p.numPointLights,output:p.outputColorSpace,tone:p.toneMapping,shadows:p.numDirLightShadows,pointUniforms:l.state.point.map(u=>[u.position.toArray(),u.color.toArray(),u.distance,u.decay])};
}
let comparisons=0;const keys=[];
for(const [walk,context] of [[false,contexts.orbit],[true,contexts.walk]]){
 pendant.visible=walk;
 for(const material of materials){
  const variants=material===depth?[[shadowTarget,contexts.shadowLight.shadow.camera]]:[[null,camera],[mirrorTarget,targets[0].camera]];
  for(const [target,cam] of variants){
   const a=snapshot(source,material,target,cam),b=snapshot(context,material,target,cam);
   assert.equal(a.key,b.key);assert.deepEqual(a.pointUniforms,b.pointUniforms);assert.equal(a.pointCount,walk?13:12);assert.equal(a.shadows,1);
   assert.equal(a.output,target?T.LinearSRGBColorSpace:T.SRGBColorSpace);assert.equal(a.tone,target?T.NoToneMapping:T.ACESFilmicToneMapping);comparisons++;
   keys.push({mode:walk?'walk13':'orbit12',material:material.type,target:target===null?'screen':target===mirrorTarget?'existingMirror':'representativeShadow',key:a.key});
  }
 }
}
pendant.visible=false;assert.equal(contexts.pendant.parent,pendant);assert.equal(contexts.pendant.intensity,4.6);
for(const material of [standard,physical]){const a=keys.filter(x=>x.material===material.type);assert.equal(new Set(a.map(x=>x.key)).size,4);}
console.log(JSON.stringify({r187RepresentativeNativeRawKeyComparisons:comparisons,pointUniformsExact:true,sourceCloneContextsExact:true,actualExistingMirrorTarget:mirrorTarget.width===512&&mirrorTarget.height===512,noSourceVisibilityOrLightMutationByHelper:true,screenMirrorAndPointVariantDistinct:true,keys},null,2));
