import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TIME_OF_DAY_PRESETS, type TimeOfDayKey } from '../data/barclayGeo';
import { LOWER_GF_PRESETS } from '../data/lowerGfPlan';
import {releasedInteriorFeature} from '../utils/releasedInterior';
import {sharedUnitInteractionsRequested} from '../utils/sharedUnitInteractions';
import {g13WardrobeRequested} from './g13Wardrobe';
import {g13SculptedSofaRequested,g13SoftSofaRequested} from './g13SoftSofa';
import {g13ModernSofaRequested} from './g13ModernSofa';
import {g13DarkLinenRequested,g13LinenRequested} from './g13ScannedLinen';
import {g13CoffeeStyleRequested} from './g13CoffeeStyle';
import {g13MediaStyleRequested} from './g13MediaStyle';
import {g13PlasterRequested} from './g13PlasterReview';
import {g13FridgeRequested} from './g13FridgeReview';
import {g13BedroomStyleRequested} from './g13BedroomStyleReview';
import {g13BedroomSoftRequested} from './g13BedroomSoftReview';
import {g13ShowerRequested} from './g13ShowerReview';
import {g13GroundingReviewRequested} from './g13Grounding';
import { buildLowerGfScene, type LowerGfSceneResources } from './buildLowerGfScene';
import { resolveSolarAngleAndKey, attachClipPlaneToRoot } from './viewerHelpers';
import { accentLampHandles, syncLampCircuits, applyLampState } from './interactivePropsThree';
import type { WorkerSceneState } from './lowerGfWorkerProtocol';
import {createScenePreparationTracker} from './lowerGfScenePreparation';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {LOWER_GF_CORE_REPLACEMENTS,LOWER_GF_EXTRA_PLACEMENTS,MASTER_ASSET_CATALOG} from '../data/furnishingManifest';

/** Isolated renderer-ownership experiment, not a replacement for the full viewer.
 * Same actual buildLowerGfScene, default feature flags, desktop render quality,
 * material maps, initial camera, lighting values and authored lamp circuits.
 * No KHR trial and no mirror/quality changes. */
export function createLowerGfWorkerScene(
  canvas: HTMLCanvasElement | OffscreenCanvas, search:string, width:number,height:number,dpr:number,
  initial:WorkerSceneState, report: (message:unknown)=>void
) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
  if(/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)){renderer.dispose();throw Error('Desktop physical GPU required for matched demo');}
  const isMobile=false,isSoftwareGl=false;
  renderer.setPixelRatio(Math.min(dpr||1,1.5,Math.max(.85,Math.sqrt(2800000/(width*height)))));
  renderer.setSize(width,height,false);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.84;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.localClippingEnabled=true;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const clipPlane=new THREE.Plane(new THREE.Vector3(0,-1,0),20);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x18181b);
  const fog=new THREE.FogExp2(0x18181b,.011);scene.fog=fog;
  const pmrem=new THREE.PMREMGenerator(renderer);
  const envTarget=pmrem.fromScene(new RoomEnvironment(),.04);
  scene.environment=envTarget.texture;scene.environmentIntensity=.28;pmrem.dispose();
  const camera=new THREE.PerspectiveCamera(44,width/height,.03,180);
  const hemi=new THREE.HemisphereLight(0xffdcb8,0x8f7458,.38);scene.add(hemi);
  const sunLight=new THREE.DirectionalLight(0xfff4e0,1.25);
  sunLight.castShadow=true;sunLight.shadow.mapSize.set(1024,1024);
  sunLight.shadow.camera.left=-16;sunLight.shadow.camera.right=16;sunLight.shadow.camera.top=11;sunLight.shadow.camera.bottom=-11;
  sunLight.shadow.camera.near=1;sunLight.shadow.camera.far=54;sunLight.shadow.bias=-.0005;sunLight.shadow.normalBias=.02;sunLight.shadow.radius=2;
  scene.add(sunLight);
  const fillLight=new THREE.DirectionalLight(0xdcebff,.28);
  fillLight.position.set(-4,7,-14);fillLight.castShadow=false;scene.add(fillLight);
  let currentMainLightsOn=true,disposed=false,initialized=false,queued=false,assetChanges=0;
  let state=initial,seq=0,timer:ReturnType<typeof setTimeout>|undefined;
  const flags=new URLSearchParams(search).getAll('firstFrame');
  const prepareFirst=flags.length===1&&flags[0]==='allPrepared';
  let prepareTimeout:ReturnType<typeof setTimeout>|undefined,prepared=false,startPermitted=false,holdReported=false;
  const preparation=prepareFirst?createScenePreparationTracker(preparationChanged):undefined;
  function preparationChanged(){
    if(!initialized||disposed||!preparation)return;
    const p=preparation.snapshot();
    if(p.lateOrDuplicate||p.failed){holdPreparation('Preparation transaction failure or violation');return;}
    if(p.ready&&!prepared){
      prepared=true;if(prepareTimeout!==undefined)clearTimeout(prepareTimeout);
      const expected=expectedLightHandles();
      const actualLamps=resources.lampHandles.map(x=>x.id).sort(),actualTv=resources.tvHandles.map(x=>x.id).sort();
      if(JSON.stringify(actualLamps)!==JSON.stringify(expected.lamps)||JSON.stringify(actualTv)!==JSON.stringify(expected.tv)){
        holdPreparation('Exact authored lights/TV registration mismatch');return;
      }
      report({kind:'prepared',slotIds:p.records.filter(x=>x.kind==='slot').map(x=>x.id).sort(),textureCount:p.records.filter(x=>x.kind==='texture').length,actualLamps,actualTv});
      // Host releases the first render with its latest bounded state snapshot.
    }
  }
  function holdPreparation(message:string){
    if(holdReported)return;holdReported=true;
    report({kind:'error',message,ledger:preparation?.snapshot()});dispose();
  }
  function assetChanged(){assetChanges++;if(initialized)requestRender();}
    const resources: LowerGfSceneResources = buildLowerGfScene({
      ...(preparation?{scenePreparation:preparation}:{}),
      getMainLightsOn:()=>currentMainLightsOn,
      g13GroundingReview: g13GroundingReviewRequested(search)||releasedInteriorFeature(search,'g13GroundingReview'),
      g13BlueSofa: releasedInteriorFeature(search,'g13BlueSofa'),
      g13ModernSofaReview: g13ModernSofaRequested(search),
      g13LinenReview: g13LinenRequested(search, 'lgf_all'),
      g13DarkLinenReview: g13DarkLinenRequested(search, 'lgf_all'),
      g13SoftSofaReview: g13SoftSofaRequested(search, 'lgf_all'),
      g13SculptedSofaReview: g13SculptedSofaRequested(search, 'lgf_all'),
      g13PlasterReview: g13PlasterRequested(search, 'lgf_all'),
      g13CoffeeStyleReview: g13CoffeeStyleRequested(search, 'lgf_all')||releasedInteriorFeature(search,'g13CoffeeStyleReview'),
      g13MediaStyleReview: g13MediaStyleRequested(search, 'lgf_all')||releasedInteriorFeature(search,'g13MediaStyleReview'),
      g13WardrobeReview: g13WardrobeRequested(search,'lgf_all')||releasedInteriorFeature(search,'g13WardrobeReview'),
      g13BedroomStyleReview: g13BedroomStyleRequested(search, 'lgf_all')||releasedInteriorFeature(search,'g13BedroomStyleReview'),
      g13BedroomSoftReview: g13BedroomSoftRequested(search, 'lgf_all')||releasedInteriorFeature(search,'g13BedroomSoftReview'),
      g13FridgeReview: g13FridgeRequested(search,'lgf_all')||releasedInteriorFeature(search,'g13FridgeReview'),
      sharedUnitInteractions:sharedUnitInteractionsRequested(search),
      g13ShowerReview: g13ShowerRequested(search, 'lgf_all')||releasedInteriorFeature(search,'g13ShowerReview'),
      isMobile,
      isSoftwareGl,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      clipPlane,
      onTextureLoad: assetChanged,
      onAsyncAssetLoaded: assetChanged,
      isDisposed: () => disposed,
    });

  scene.add(resources.root);
  resources.setWallTypeOverlay(false);attachClipPlaneToRoot(resources.root,clipPlane);
  resources.ceilingMesh.visible=false;
    const lgfLightingProfiles: Record<
      TimeOfDayKey,
      {
        exposure: number;
        sun: number;
        hemi: number;
        fill: number;
        env: number;
        rect: number;
        rectColor: number;
        point: number;
        emissive: number;
        extLight: number;
        streetEmissive: number;
        streetPool: number;
        backdropScale: number;
      }
    > = {
      noon: {
        exposure: 0.84,
        sun: 1.25,
        hemi: 0.42,
        fill: 0.28,
        env: 0.3,
        rect: 0.75,
        rectColor: 0xe3efff,
        point: 3.4,
        emissive: 0.75,
        extLight: 0.0,
        streetEmissive: 0.0,
        streetPool: 0.0,
        backdropScale: 0.82,
      },
      morning: {
        exposure: 0.82,
        sun: 1.0,
        hemi: 0.38,
        fill: 0.26,
        env: 0.28,
        rect: 0.65,
        rectColor: 0xffe9cf,
        point: 3.8,
        emissive: 1.0,
        extLight: 0.0,
        streetEmissive: 0.0,
        streetPool: 0.0,
        backdropScale: 0.8,
      },
      golden: {
        exposure: 0.8,
        sun: 0.9,
        hemi: 0.34,
        fill: 0.22,
        env: 0.24,
        rect: 0.55,
        rectColor: 0xffcf99,
        point: 5.6,
        emissive: 1.45,
        extLight: 6.5,
        streetEmissive: 1.85,
        streetPool: 0.22,
        backdropScale: 0.78,
      },
      night: {
        exposure: 0.84,
        sun: 0.34,
        hemi: 0.24,
        fill: 0.14,
        env: 0.16,
        rect: 0.22,
        rectColor: 0x5c7ca8,
        point: 9.5,
        emissive: 2.25,
        extLight: 17.0,
        streetEmissive: 3.6,
        streetPool: 0.45,
        backdropScale: 0.46,
      },
    };

    const applyTimeOfDay = (todKey: TimeOfDayKey, customHour: number | null) => {
      const { effectiveKey, elevDeg, azimDeg } = resolveSolarAngleAndKey(todKey, customHour);
      const tod = TIME_OF_DAY_PRESETS[effectiveKey];
      const profile = lgfLightingProfiles[effectiveKey];
      const elev = (Math.max(10, elevDeg) * Math.PI) / 180;
      const azim = (azimDeg * Math.PI) / 180;
      const dist = 26;
      sunLight.position.set(
        Math.sin(azim) * Math.cos(elev) * dist,
        Math.sin(elev) * dist,
        -Math.cos(azim) * Math.cos(elev) * dist
      );
      sunLight.color.setHex(tod.sunColor);
      sunLight.intensity = currentMainLightsOn
        ? profile.sun
        : profile.sun * (effectiveKey === 'night' ? 0.55 : 0.42);

      hemi.color.setHex(tod.hemiSky);
      hemi.groundColor.setHex(tod.hemiGround);
      hemi.intensity = currentMainLightsOn ? profile.hemi : profile.hemi * 0.24;

      scene.environmentIntensity = currentMainLightsOn ? profile.env : profile.env * 0.24;
      (scene.background as THREE.Color).setHex(tod.sceneBg);
      fog.color.setHex(tod.sceneBg);
      renderer.toneMappingExposure = profile.exposure;

      fillLight.color.setHex(profile.rectColor);
      fillLight.intensity = currentMainLightsOn ? profile.fill : profile.fill * 0.22;

      for (const em of resources.emissiveMaterials) {
        em.emissiveIntensity = profile.emissive;
      }

      for (const cm of resources.ceilingLightMaterials) {
        cm.color.setHex(currentMainLightsOn ? 0xfff5e4 : 0x26282c);
        cm.emissiveIntensity = currentMainLightsOn ? Math.max(1.4, profile.emissive * 1.55) : 0;
        cm.needsUpdate = true;
      }

      for (const sm of resources.streetLampMaterials) {
        sm.emissiveIntensity = profile.streetEmissive;
      }

      for (const sp of resources.streetPoolMaterials) {
        sp.opacity = profile.streetPool;
      }

      for (const pl of resources.pointLights) {
        pl.color.setHex(tod.pointColor);
        pl.intensity = currentMainLightsOn ? profile.point : 0;
      }

      for (const el of resources.exteriorLights) {
        el.intensity = profile.extLight;
      }

      for (const bd of resources.backdropMaterials) {
        bd.color.setHex(tod.backdropTint).multiplyScalar(profile.backdropScale);
      }

      const lampsDefaultOn = effectiveKey === 'golden' || effectiveKey === 'night';
      syncLampCircuits(resources.lampHandles,currentMainLightsOn,lampsDefaultOn);

    };


  let lastLighting: Pick<WorkerSceneState,'tod'|'main'|'lamps'>|undefined;
  function applyState(){
    currentMainLightsOn=state.main;
    const lightingChanged=!lastLighting||lastLighting.tod!==state.tod||lastLighting.main!==state.main;
    if(lightingChanged)applyTimeOfDay(state.tod,null);
    if(state.lamps!==null)for(const l of accentLampHandles(resources.lampHandles)){
      if(!l.manualOverride||lastLighting?.lamps!==state.lamps){l.manualOverride=true;applyLampState(l,state.lamps);}
    }
    lastLighting={tod:state.tod,main:state.main,lamps:state.lamps};
    const p=LOWER_GF_PRESETS.lgf_all;
    const target=new THREE.Vector3(...p.t);
    const offset=new THREE.Vector3(...p.p).sub(target);
    const spherical=new THREE.Spherical().setFromVector3(offset);
    spherical.theta+=state.yaw;spherical.phi=THREE.MathUtils.clamp(spherical.phi+state.pitch,.05,Math.PI*.485);
    camera.position.copy(target).add(offset.setFromSpherical(spherical).multiplyScalar(state.zoom));
    camera.fov=p.f;camera.lookAt(target);camera.updateProjectionMatrix();
  }
  function requestRender(){
    if(disposed||queued||prepareFirst&&(!prepared||!startPermitted))return;
    queued=true;
    timer=setTimeout(()=>{
      queued=false;if(disposed)return;
      try{
        applyState();
        const begin=performance.now();
        renderer.render(scene,camera);
        // This is a renderer return, not display presentation or full asset settle.
        report({kind:'render-returned',seq,renderMs:performance.now()-begin,assetChanges,programs:renderer.info.programs?.length,
          drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lamps:resources.lampHandles.length,tv:resources.tvHandles.length});
      }catch(e){report({kind:'error',message:String(e)});dispose();}
    },0);
  }
  function dispose(){if(disposed)return;disposed=true;if(timer!==undefined)clearTimeout(timer);if(prepareTimeout!==undefined)clearTimeout(prepareTimeout);resources.dispose();envTarget.dispose();renderer.dispose();}
  canvas.addEventListener('webglcontextlost', (e:Event)=>{e.preventDefault();report({kind:'error',message:'Context lost'});dispose();},{once:true});
  initialized=true;
  report({kind:'initialized',gpu,prepareFirst});
  if(preparation){
    prepareTimeout=setTimeout(()=>holdPreparation('Prepared first frame deadline: actual slot/texture closure not reached'),30000);
    preparation.seal();
  }else requestRender();
  return {apply(nextSeq:number,next:WorkerSceneState){
    if(disposed||nextSeq<=seq)return;
    seq=nextSeq;state=next;report({kind:'accepted',seq});requestRender();
  },startPreparedFrame(nextSeq:number,next:WorkerSceneState){
    if(disposed||!prepareFirst||!prepared||startPermitted||nextSeq<seq)return;
    startPermitted=true;seq=nextSeq;state=next;report({kind:'accepted',seq});requestRender();
  },dispose};
}

export function expectedLightHandles(){
  const tv:string[]=[],lamps:string[]=[];
  for(const furn of LOWER_GF_FURNITURE){
    const rule=LOWER_GF_CORE_REPLACEMENTS[furn.kind];
    if(!rule||MASTER_ASSET_CATALOG[rule.assetKey].renderMode!=='model')continue;
    rule.decorProps?.forEach((p,i)=>{
      if(p.assetKey==='tv_display')tv.push(furn.id+'_prop_'+i);
      if(p.assetKey==='bedside_lamp'&&MASTER_ASSET_CATALOG[p.assetKey].renderMode==='model')lamps.push(furn.id+'_prop_'+i);
    });
  }
  for(const extra of LOWER_GF_EXTRA_PLACEMENTS)if(extra.id==='g12_floor_lamp'||(extra.assetKey==='floor_lamp'||extra.assetKey==='dining_pendant')&&MASTER_ASSET_CATALOG[extra.assetKey].renderMode==='model')lamps.push(extra.id);
  return {tv:tv.sort(),lamps:lamps.sort()};
}
