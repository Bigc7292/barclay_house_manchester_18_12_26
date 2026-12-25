import { buildingEarlyReleaseRequested } from '../three/buildingEarlyRelease';
import {BUILDING_HUD_RESET_EVENT,preserveBuildingHudPose,resetBuildingHudInput} from '../utils/buildingHud';
import { applyExternalFirstReview, reviewRequested, reviewLoadConcurrency, reviewTextureSpeedRequested } from '../three/externalFirstReview';
import { startExteriorReviewManifest, loadBaseReviewManifest } from '../three/exteriorReviewManifest';
import { westCornerReviewRequested, loadVerifiedWestOverlay } from '../three/westCornerReviewRoute';
import { entranceGraniteReviewVariant, installGraniteLintelReview } from '../three/entranceGraniteReview';
import { graniteJambReviewRequested, installGraniteJambReview } from '../three/entranceGraniteJambReview';
import { westUpperGfReviewRequested, applyWestUpperGfOptIn } from '../three/westUpperGfReview';
import { type ReviewManifest, type verifiedAsset } from '../three/externalFirstReview';
import { applyWestPlaneShadeTime, installLowerMatteShadeReview, shadeReviewRequested } from '../three/lowerMatteShadeReview';
import { frontTwinOrielRequested, frontOrielCentreRequested, installFrontTwinOrielReview } from '../three/frontTwinOrielReview';
import { applyExteriorPatina } from '../three/exteriorPatina';
import { installSideRearPaletteReview, sideRearPaletteRequested } from '../three/sideRearPaletteReview';
import { nativeAsset } from '../utils/nativeReplacement';
import { loadExteriorRelease, requestExteriorReleaseBytes, exteriorReleaseFiles } from '../three/exteriorRelease';
import { browserBuildingCoreDiskSession, buildingCoreDiskRequested, BUILDING_CORE_DISK_CAP, type BuildingCoreDiskSession } from '../three/buildingCoreDiskReview';
import { buildingCompileRequested, scheduleBuildingCompile } from '../three/buildingCompile';
import { createExteriorPerf, exteriorPerfRequested } from '../utils/exteriorPerf';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw, ChevronUp, ChevronDown } from 'lucide-react';
import type { TimeOfDayKey } from '../data/barclayGeo';
import { refurbish } from '../three/refurbishment';
import { exteriorLights } from '../three/exteriorLighting';
import { captureExteriorMasonry, setExteriorMasonryTime } from '../three/exteriorMasonry';
import { finishExteriorPane, lightExteriorPane, exteriorPaneVariant } from '../three/exteriorGlazing';
import { canalPreviewLocation, readCanalPreview, usePlanarCanalReflection } from '../three/canalPrototype';
import type { createCanalWater } from '../three/canalWater';
import './Exterior.css';

import { configureEntranceOrbit, constrainEntrancePose, entranceOrbitRequested } from '../three/entranceOrbit';
import { buildingTiltMaxPolar, buildingTiltRequested, constrainBuildingTilt, validTiltBounds } from '../three/buildingTilt';
import { explicitTiltRequested, shouldResetExteriorViewport, stepExteriorLook, type VerticalLook } from '../three/exteriorTiltControls';
import { createCanvasDoubleTap, explicitZoomRequested, stepExteriorZoom, type ExteriorZoom } from '../three/exteriorZoomControls';
import { views, type BuildingView } from '../data/buildingViews';
function release(root: T.Object3D) {
  const materials = new Set<T.Material>();
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      materials.add(o.material);
    }
  });
  materials.forEach((m) => {
    Object.values(m).forEach((t) => {
      if (t instanceof T.Texture) t.dispose();
    });
    m.dispose();
  });
}

export function Exterior({
  view,
  time,
  onView,
  enter,
  touring,
  hudHidden=false,
  onFirstPresented,
}: {
  view: BuildingView;
  time: TimeOfDayKey;
  onView: (v: BuildingView) => void;
  enter: () => void;
  touring: boolean;
  hudHidden?:boolean;
  onFirstPresented?:()=>void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const firstPresentedRef=useRef(onFirstPresented);firstPresentedRef.current=onFirstPresented;
  const [status, setStatus] = useState('Loading Barclay House…');
  const [retry, setRetry] = useState(0);
  const [tiltUiEnabled] = useState(() => explicitTiltRequested(location.search));
  const [tiltAvailable, setTiltAvailable] = useState(false);
  const [zoomUiEnabled] = useState(() => explicitZoomRequested(location.search));
  const [zoomAvailable,setZoomAvailable] = useState(false);
  const touringRef = useRef(touring); touringRef.current = touring;
  const hudHiddenRef=useRef(hudHidden);hudHiddenRef.current=hudHidden;
  const [tiltFeedback, setTiltFeedback] = useState('');
  const westRejected = useRef(false);
  const [reviewFallback,setReviewFallback]=useState(false);
  const [showWater, setShowWater] = useState(() => readCanalPreview(location.search));
  const [waterUnavailable, setWaterUnavailable] = useState(false);
  const toggleWater = () => {
    const next = !showWater;
    window.history.replaceState(window.history.state, '', canalPreviewLocation(window.location.href,next));
    setWaterUnavailable(false);
    setShowWater(next);
  };
  const api = useRef<{
    aim: (v: BuildingView) => void;
    look: (direction: VerticalLook) => void;
    zoom: (direction: ExteriorZoom) => void;
    light: (t: TimeOfDayKey) => void;
    water: (enabled: boolean) => void;
  } | null>(null);
  useEffect(() => {
    const el = host.current!;
    const search=location.search;
    const trace=exteriorPerfRequested(search);
    const perf=createExteriorPerf(search,'building');
    perf('mount');
    const caps=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
    const desktopRequest=()=>buildingCompileRequested(search,{
      memoryGiB:caps.deviceMemory,width:innerWidth,coarse:matchMedia('(pointer: coarse)').matches,
      saveData:!!caps.connection?.saveData,visible:!document.hidden,
    });
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setStatus('3D unavailable. Enable hardware acceleration and retry.');
      return;
    }
    perf('renderer-created');
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.25 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    el.append(renderer.domElement);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, 0.2, 500);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.maxPolarAngle = Math.PI / 2;
    controls.minDistance = 7;
    controls.maxDistance = 240;
    controls.enablePan = false;
    const sky = new T.HemisphereLight();
    const sun = new T.DirectionalLight();
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
    Object.assign(sun.shadow.camera, {
      left: -38,
      right: 38,
      top: 38,
      bottom: -38,
      near: 1,
      far: 180,
    });
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 2.5;
    sun.shadow.bias = -0.00012;
    const canalSky = new T.DirectionalLight(0xc7d9ee, 0);
    canalSky.position.set(7, 34, -42);
    const floor = new T.Mesh(
      new T.PlaneGeometry(300, 300),
      new T.ShadowMaterial({ opacity: 0.13 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.48;
    floor.receiveShadow = true;
    // Keep the strongest shadow near the model, not across the neutral stage.
    // Bounds come from the actual displayed mesh, not a new site measurement.
    const groundBounds = { value: new T.Vector4() };
    floor.material.onBeforeCompile = (shader) => {
      shader.uniforms.groundBounds = groundBounds;
      shader.vertexShader = 'varying vec2 exteriorGroundXZ;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n exteriorGroundXZ = (modelMatrix * vec4(transformed, 1.0)).xz;',
      );
      shader.fragmentShader =
        'varying vec2 exteriorGroundXZ;\nuniform vec4 groundBounds;\n' +
        shader.fragmentShader.replace(
          'opacity * ( 1.0 - getShadowMask() )',
          'opacity * ( 1.0 - getShadowMask() ) * (1.0 - smoothstep(0.0, 12.0, length(exteriorGroundXZ - clamp(exteriorGroundXZ, groundBounds.xy, groundBounds.zw))))',
        );
    };

    const entry=new T.PointLight(0xffcc89,0,6,2);
    entry.position.set(-0.3,3.4,16.7);
    scene.add(sun, sky, canalSky, floor, entry);
    const load = new AbortController();
    let coreDisk:BuildingCoreDiskSession|undefined;
    const useTextureSpeed = reviewTextureSpeedRequested(search);
    const westRequested = westCornerReviewRequested(search, true) && !westRejected.current;
    const initializeCoreDisk=()=>{
      if(buildingCoreDiskRequested(search,westRequested&&westUpperGfReviewRequested(search,westRequested))){
        coreDisk=browserBuildingCoreDiskSession({sha256:exteriorReleaseFiles.model[1],bytes:BUILDING_CORE_DISK_CAP},s=>{renderer.domElement.dataset.buildingCoreDiskState=s;});
        renderer.domElement.dataset.buildingCoreDiskReview=coreDisk?'active':'unavailable';
      }
    };
    const early=buildingEarlyReleaseRequested(search,{width:innerWidth,coarse:matchMedia('(pointer: coarse)').matches,visible:!document.hidden,saveData:!!caps.connection?.saveData});
    if(early)initializeCoreDisk();
    if(early)perf('model-byte-requests-early');
    const earlyBytes=early?requestExteriorReleaseBytes(load.signal,coreDisk):undefined;
    // If any synchronous setup step fails, abandon the early byte request.
    // Existing render error and fallback behavior is otherwise untouched.
    try {
    const pm = new T.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pm.fromScene(room);
    scene.environment = env.texture;
    room.dispose();
    pm.dispose();
    let disposed = false,
      frame = 0,
      selected: BuildingView = 'building',
      tod: TimeOfDayKey = 'noon';
    let windows = new Set<T.MeshStandardMaterial>();
    let masonry: ReturnType<typeof captureExteriorMasonry> = new Map();
    let applyMasonryTime = setExteriorMasonryTime;
    let compiling=false,compileUsed=false,modelDrawable=false,drawn=false;
    let pendingResize=false,paintTick=0,contextLost=false;
    const compileAttempt=new AbortController();
    const onContextLost=()=>{
      contextLost=true;
      compileAttempt.abort();
      if(compileUsed&&!disposed)setStatus('3D unavailable. Enable hardware acceleration and retry.');
    };
    renderer.domElement.addEventListener('webglcontextlost',onContextLost);
    perf('renderer-setup-ready');
    const render = () => {
      if (!frame && !disposed && !compiling)
        frame = requestAnimationFrame(() => {
          frame = 0;
          if(disposed||compiling)return;
          const first=modelDrawable&&!drawn;
          if(first)perf('first-model-render-start');
          try{renderer.render(scene,camera);}
          catch(error){
            if(first&&compileUsed){modelDrawable=false;perf('first-model-render-failed');setStatus('Could not load the building.');return;}
            throw error;
          }
          if(first&&!contextLost){
            drawn=true;
            coreDisk?.afterFirstDraw();
            perf('first-model-render-submitted');
            if(compileUsed)setStatus('');
            if(!trace&&!firstPresentedRef.current)return;
            paintTick=requestAnimationFrame(()=>{
              paintTick=requestAnimationFrame(()=>{
                paintTick=0;
                if(!disposed&&!contextLost&&!document.hidden){perf('first-model-post-two-raf');firstPresentedRef.current?.();}
              });
            });
          }
        });
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touch = window.matchMedia('(pointer: coarse)');
    let waterRequested = false;
    let waterBounds: T.Box3 | null = null;
    let waterScene: ReturnType<typeof createCanalWater> | null = null;
    let waterPlanar = false;
    let waterVersion = 0;
    let waterTimer = 0;
    const syncWaterClock = () => {
      window.clearInterval(waterTimer);
      waterTimer = 0;
      if (!waterScene || !waterPlanar || document.hidden || disposed) return;
      const start = performance.now();
      waterTimer = window.setInterval(() => {
        waterScene?.setTime((performance.now()-start) / 1000);
        render();
      }, 1000/12);
    };
    const syncWater = () => {
      const version = ++waterVersion;
      const wanted = !disposed && waterRequested && selected==='canal' && !!waterBounds;
      const planar = usePlanarCanalReflection(el.clientWidth,reduce.matches,touch.matches);
      if(waterScene && (!wanted || planar!==waterPlanar)){
        waterScene.dispose();
        waterScene=null;
        delete renderer.domElement.dataset.canalWater;
        syncWaterClock();
        render();
      }
      if (!wanted || waterScene) return;
      const bounds = waterBounds!;
      void import('../three/canalWater').then(({createCanalWater}) => {
        if (disposed || version!==waterVersion) return;
        waterScene = createCanalWater(bounds,planar);
        waterPlanar = planar;
        renderer.domElement.dataset.canalWater = planar ? 'reflective' : 'static';
        waterScene.setLight(tod);
        scene.add(waterScene.cluster);
        syncWaterClock();
        render();
      }).catch(() => {
        if (!disposed && version===waterVersion) setWaterUnavailable(true);
      });
    };
    const entranceRequested = entranceOrbitRequested(search);
    let entranceVerified = false, entranceActive = false;
    const tiltRequested = buildingTiltRequested(search);
    let tiltBounds: T.Box3 | null = null, tiltActive = false;
    let zoomBounds: T.Box3 | null = null;
    let clearDoubleTap = () => {};
    const aim = (v: BuildingView) => {
      selected = v;
      clearDoubleTap();
      const wantsEntrance = entranceRequested && entranceVerified && v === 'entrance';
      if (wantsEntrance || entranceActive) entranceActive = configureEntranceOrbit(controls,v,wantsEntrance);
      const wantsTilt = tiltRequested && !!tiltBounds && v!=='entrance';
      if (wantsTilt) controls.maxPolarAngle = buildingTiltMaxPolar;
      else if (tiltActive && !entranceActive) controls.maxPolarAngle = Math.PI/2;
      tiltActive = wantsTilt;
      if (tiltUiEnabled) setTiltAvailable(entranceActive || tiltActive);
      if (zoomUiEnabled) setZoomAvailable(!!zoomBounds);
      if (tiltUiEnabled || zoomUiEnabled) setTiltFeedback('');
      const preset = views[v];
      controls.target.fromArray(preset.target);
      if (v==='canal' && waterRequested) controls.target.set(0,4,-11);
      camera.position
        .fromArray(preset.eye)
        .sub(controls.target)
        .multiplyScalar(Math.max(1, 1.06 / camera.aspect))
        .add(controls.target);
      controls.update();
      syncWater();
      render();
    };
    const light = (t: TimeOfDayKey) => {
      tod = t;
      const profile = exteriorLights[t];
      sun.position.fromArray(profile.sun);
      sun.color.setHex(profile.sunColor);
      sun.intensity = profile.direct;
      sky.color.setHex(profile.skyColor);
      sky.groundColor.setHex(profile.groundColor);
      sky.intensity = profile.hemisphere;
      canalSky.intensity = profile.canalFill;
      scene.environmentIntensity = profile.environment;
      floor.material.opacity = profile.contactShadow;
      entry.intensity = profile.entrance;
      waterScene?.setLight(t);
      windows.forEach(m => lightExteriorPane(m,t));
      applyMasonryTime(masonry, t);
      renderer.shadowMap.needsUpdate = true;
      render();
    };
    const look = (direction: VerticalLook) => {
      if (!tiltUiEnabled || (!entranceActive && !tiltActive) || compiling || disposed) return;
      const result = stepExteriorLook(camera,controls.target,direction,controls.minPolarAngle,controls.maxPolarAngle,() => {
        if (entranceActive) constrainEntrancePose(camera,controls.target);
        else if (tiltActive && tiltBounds) constrainBuildingTilt(camera,controls.target,tiltBounds);
      },tiltActive ? tiltBounds ?? undefined : undefined);
      if (result==='moved') { controls.update(); setTiltFeedback(''); render(); }
      else setTiltFeedback(direction==='up' && camera.position.y<=.650001 ? 'At ground-level limit. Zoom closer to look higher.' : 'At safe tilt limit. Zoom out or change direction.');
    };
    const zoom = (direction: ExteriorZoom) => {
      if (!zoomUiEnabled || !zoomBounds || compiling || disposed || touringRef.current) return;
      clearDoubleTap();
      const result = stepExteriorZoom(camera,controls.target,direction,controls.minDistance,controls.maxDistance,()=>{
        if (entranceActive) constrainEntrancePose(camera,controls.target);
        else if (tiltActive && tiltBounds) constrainBuildingTilt(camera,controls.target,tiltBounds);
      },entranceActive ? undefined : zoomBounds);
      if (result==='moved') { controls.update(); setTiltFeedback(''); render(); }
      else setTiltFeedback(direction==='in'?'At closest safe zoom. Rotate or look up for more detail.':(camera.position.distanceTo(controls.target)>=controls.maxDistance-1e-6?'At furthest zoom. Reset the view to start again.':'At safe zoom limit. Reset the view.'));
    };
    const doubleTap = createCanvasDoubleTap(()=>zoom('in'));
    clearDoubleTap = () => doubleTap.cancel();
    const contact = (e:PointerEvent) => ({id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp});
    const onTapDown = (e:PointerEvent) => { if(e.isTrusted&&e.pointerType==='touch') doubleTap.down(contact(e)); };
    const onTapMove = (e:PointerEvent) => { if(e.isTrusted&&e.pointerType==='touch') doubleTap.move(contact(e)); };
    const onTapUp = (e:PointerEvent) => { if(e.isTrusted&&e.pointerType==='touch') doubleTap.up(contact(e)); };
    const onOutsideTapDown = (e:PointerEvent) => { if(e.isTrusted&&e.pointerType==='touch'&&e.target!==renderer.domElement)clearDoubleTap(); };
    if (zoomUiEnabled) {
      renderer.domElement.addEventListener('pointerdown',onTapDown);
      renderer.domElement.addEventListener('pointermove',onTapMove);
      renderer.domElement.addEventListener('pointerup',onTapUp);
      renderer.domElement.addEventListener('pointercancel',clearDoubleTap);
      window.addEventListener('blur',clearDoubleTap);
      window.addEventListener('pointerdown',onOutsideTapDown,true);
    }
    api.current = { aim, look, zoom, light, water: (enabled) => {waterRequested=enabled;if(selected==='canal') aim(selected);else syncWater();} };
    const heldHudPointers=new Set<number>();
    const rememberHudPointer=(e:PointerEvent)=>heldHudPointers.add(e.pointerId);
    const forgetHudPointer=(e:PointerEvent)=>heldHudPointers.delete(e.pointerId);
    const onResetHud=()=>resetBuildingHudInput(controls,renderer.domElement,heldHudPointers,clearDoubleTap);
    renderer.domElement.addEventListener('pointerdown',rememberHudPointer,true);
    window.addEventListener('pointerup',forgetHudPointer,true);
    window.addEventListener('pointercancel',forgetHudPointer,true);
    window.addEventListener(BUILDING_HUD_RESET_EVENT,onResetHud);
    reduce.addEventListener('change',syncWater);
    touch.addEventListener('change',syncWater);
    document.addEventListener('visibilitychange',syncWaterClock);
    if (tiltUiEnabled || zoomUiEnabled) controls.addEventListener('start', () => setTiltFeedback(''));
    controls.addEventListener('change', () => { if (entranceActive) constrainEntrancePose(camera,controls.target); else if (tiltActive && tiltBounds) constrainBuildingTilt(camera,controls.target,tiltBounds); render(); });
    let previousPortrait: boolean | null = null,previousHudHidden=hudHiddenRef.current;
    const resize = () => {
      if(disposed)return;
      if(compiling){pendingResize=true;return;}
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      if (zoomUiEnabled) clearDoubleTap();
      renderer.setSize(el.clientWidth, el.clientHeight);
      const portrait = matchMedia('(orientation: portrait)').matches;
      const reset = !tiltUiEnabled || (!entranceActive && !tiltActive) || shouldResetExteriorViewport(previousPortrait,portrait);
      const preserveHudPose=preserveBuildingHudPose(previousHudHidden,hudHiddenRef.current);
      previousHudHidden=hudHiddenRef.current;previousPortrait = portrait;
      if(preserveHudPose){render();return;}
      if (reset) aim(selected);
      else {
        if (entranceActive) constrainEntrancePose(camera,controls.target);
        else if (tiltActive && tiltBounds) constrainBuildingTilt(camera,controls.target,tiltBounds);
        controls.update(); render();
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    let verifiedCanonical = true;
    perf('model-load-start');
    if(!early)initializeCoreDisk();
    let westReady = false;
    setReviewFallback(westRejected.current);
    if(westRequested)renderer.domElement.dataset.westCornerReview='loading';
    if(!reviewRequested(location.search))renderer.domElement.dataset.externalReview='original';
    let verifiedModelBytes: ArrayBuffer | undefined;
    // Speed: start the west overlay, its manifest and the texture-speed chunk
    // in parallel with the canonical model instead of in series after it.
    // Verification order and visibility gates below are unchanged; these
    // promises are only awaited at their original points.
    const westOverlayPromise = westRequested ? loadVerifiedWestOverlay(load.signal) : null;
    westOverlayPromise?.catch(() => {});
    const reviewManifestPromise = startExteriorReviewManifest(reviewRequested(location.search),westRequested);
    reviewManifestPromise?.catch(() => {});
    const textureSpeedPromise = useTextureSpeed ? import('../three/reviewTextureSpeed') : null;
    textureSpeedPromise?.catch(() => {});
    loadExteriorRelease(load.signal, release, useTextureSpeed ? bytes => {verifiedModelBytes=bytes;} : undefined,coreDisk,earlyBytes)
      .catch((error: unknown) => {
        if (disposed) throw error;
        if(westRequested)throw error; // retry the exact canonical route, never a partial west scene
        load.abort();
        verifiedCanonical = false;
        if(reviewRequested(location.search)) { renderer.domElement.dataset.externalReview='failed';setReviewFallback(true); }
        console.warn('Barclay House: loading the previous standalone exterior.');
        return new GLTFLoader().loadAsync(nativeAsset);
      })
      .then(async (gltf) => {
        const {scene:model}=gltf;
        if (disposed) {
          release(model);
          return;
        }
        // Undo the Maps-only recentering so the standalone camera presets
        // stay in the original model coordinates.
        const origin = model.getObjectByName('Barclay_project_origin') ?? model.getObjectByName('Barclay project origin');
        if (origin) model.position.sub(origin.position);
        if(westRequested)model.visible=false; // Never draw a partly prepared west review.
        scene.add(model);
        const bounds = new T.Box3().setFromObject(model);
        if (!bounds.isEmpty()) {
          groundBounds.value.set(bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z);
          waterBounds=bounds;
          syncWater();
        }
        if (verifiedCanonical) {
          // Separate geometry only after the original GLB and AO sidecar have
          // passed their existing hash/layout verification. Bounds above remain
          // those of the source model, including water/footprint calculations.
          const detail = westOverlayPromise ? await westOverlayPromise : await new GLTFLoader().loadAsync('/hybrid/side-rear-geometry-overlay.glb');
          if(disposed){release(detail.scene);return;}
          model.add(detail.scene);
          if(reviewRequested(location.search)){
            try {
              const selectedManifest=(await (reviewManifestPromise??loadBaseReviewManifest())).default;
              const reviewConcurrency=reviewLoadConcurrency(location.search);
              const gfReview=westUpperGfReviewRequested(location.search,westRequested);
              const applySelected=async(base:ReviewManifest,loader?:typeof verifiedAsset)=>{
                const apply=(m:ReviewManifest)=>applyExternalFirstReview(gltf,detail,m,load.signal,release,reviewConcurrency,loader);
                if(!gfReview){await apply(base);return;}
                renderer.domElement.dataset.westUpperGfReview='loading';
                const result=await applyWestUpperGfOptIn(base,apply,load.signal);
                renderer.domElement.dataset.westUpperGfReview=result;
                if(result==='rejected')setReviewFallback(true);
              };
              if(useTextureSpeed){
                if(!verifiedModelBytes)throw Error('Review-speed canonical bytes missing');
                const {createReviewTextureSpeed}=await textureSpeedPromise!;
                const speed=await createReviewTextureSpeed(verifiedModelBytes,selectedManifest,release,load.signal);
                verifiedModelBytes=undefined;
                try {await applySelected(speed.manifest,speed.load);}
                finally{speed.close();}
                renderer.domElement.dataset.reviewSpeed='ready';
              }else await applySelected(selectedManifest);
              renderer.domElement.dataset.externalLoad=String(reviewConcurrency);
              renderer.domElement.dataset.externalReview='ready';
              westReady=westRequested;
            } catch (error) {
              if (disposed) return;
              if(westRequested)throw error;
              renderer.domElement.dataset.externalReview='failed';
              setReviewFallback(true);
              if(useTextureSpeed)renderer.domElement.dataset.reviewSpeed='failed';
              console.warn('Isolated candidate rejected; baseline retained.',error);
            }
            if(disposed)return;
          }

        }
        verifiedModelBytes=undefined;
        perf('assets-ready',{verified:verifiedCanonical});
        windows = refurbish(model);
        applyExteriorPatina(model);
        if(westReady){
          const graniteVariant=entranceGraniteReviewVariant(location.search,westReady);
          if(graniteVariant){const granite=installGraniteLintelReview(model,graniteVariant);if(graniteJambReviewRequested(location.search,graniteVariant)){installGraniteJambReview(model,granite);renderer.domElement.dataset.entranceGraniteJambReview='ready';}renderer.domElement.dataset.entranceGraniteReview='ready';renderer.domElement.dataset.entranceGraniteVariant=String(graniteVariant);}
          const review=await import('../three/westCornerMasonryReview');
          if(disposed)return;
          if(shadeReviewRequested(location.search)) installLowerMatteShadeReview(model);
          if(sideRearPaletteRequested(location.search,verifiedCanonical&&renderer.domElement.dataset.westUpperGfReview==='ready')){try{const scoped=installSideRearPaletteReview(model);renderer.domElement.dataset.sideRearPaletteReview='ready';renderer.domElement.dataset.sideRearPaletteTriangles=String(scoped.triangles);}catch(e){renderer.domElement.dataset.sideRearPaletteReview='rejected';console.warn('Side/rear palette review rejected',e);}}
          masonry=review.captureExteriorMasonry(model);
            if(frontTwinOrielRequested(location.search,westReady)){try{installFrontTwinOrielReview(model,frontOrielCentreRequested(location.search));renderer.domElement.dataset.frontTwinOrielReview='ready';}catch(e){console.warn('Front twin oriel review rejected',e);renderer.domElement.dataset.frontTwinOrielReview='rejected';}}
          applyMasonryTime=(materials,time)=>{review.setExteriorMasonryTime(materials,time);applyWestPlaneShadeTime(materials,time);};
          renderer.domElement.dataset.westCornerReview='ready';
        }else masonry = captureExteriorMasonry(model);
        // Reuse three finishes per glazing material, keeping pane variation stable between visits.
        const finishes=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial[]>();
        model.traverse(obj=>{
          if(!(obj instanceof T.Mesh) || !windows.has(obj.material)) return;
          const source=obj.material;
          let variants=finishes.get(source);
          if(!variants){
            variants=[source,source.clone(),source.clone()];
            variants.forEach(finishExteriorPane);
            finishes.set(source,variants);
          }
          obj.material=variants[exteriorPaneVariant(source.name,obj.name)];
        });
        windows=new Set([...finishes.values()].flat());
        if ((tiltRequested || zoomUiEnabled) && verifiedCanonical && westReady) { const verifiedBounds = new T.Box3().setFromObject(model); if (validTiltBounds(verifiedBounds)) { if(tiltRequested)tiltBounds=verifiedBounds; if(zoomUiEnabled)zoomBounds=verifiedBounds; if(selected!=='entrance') aim(selected); else if(zoomUiEnabled && !entranceRequested)setZoomAvailable(!!zoomBounds); } }
        if (entranceRequested && verifiedCanonical && westReady) { entranceVerified=true; if(selected==='entrance') aim(selected); }
        if(coreDisk&&renderer.domElement.dataset.westUpperGfReview!=='ready'){
          // If the selected verified package rejected, don't persist on fallback.
          coreDisk.dispose();coreDisk=undefined;renderer.domElement.dataset.buildingCoreDiskReview='fallback';
        }
        if(westReady)model.visible=true; // All selected assets, masks, and local material identities passed.
        const desktop=verifiedCanonical&&desktopRequest();
        const extension=desktop&&renderer.extensions.has('KHR_parallel_shader_compile');
        perf('compile-capability',{desktop,extension,enabled:desktop&&extension});
        if(!extension){
          // Exact current main path on opt-out, mobile, fallback or unsupported contexts.
          modelDrawable=true;
          light(tod);
          setStatus('');
          return;
        }
        compileUsed=true;compiling=true;
        cancelAnimationFrame(frame);frame=0;
        light(tod);
        scheduleBuildingCompile({
          signal:compileAttempt.signal,
          compile:()=>renderer.compileAsync(scene,camera),
          begin:()=>perf('compile-start'),
          finish:outcome=>{
            if(disposed||contextLost||compileAttempt.signal.aborted)return;
            perf('compile-end',{outcome});
            compiling=false;
            if(pendingResize){pendingResize=false;resize();}
            modelDrawable=true;
            light(tod);
          },
        });
      })
      .catch(() => {
        if(disposed)return;
        if(westRequested){
          // Recreate scene, not a partly mutated review. One automatic retry on V3.
          westRejected.current=true;
          renderer.domElement.dataset.westCornerReview='rejected';
          setStatus('Loading Barclay House…');
          setRetry(r=>r+1);
          return;
        }
        setStatus('Could not load the building.');
      });
    return () => {
      disposed = true;
      coreDisk?.dispose();
      perf('unmount',{drawn});
      load.abort();
      compileAttempt.abort();
      renderer.domElement.removeEventListener('webglcontextlost',onContextLost);
      renderer.domElement.removeEventListener('pointerdown',rememberHudPointer,true);
      window.removeEventListener('pointerup',forgetHudPointer,true);
      window.removeEventListener('pointercancel',forgetHudPointer,true);
      window.removeEventListener(BUILDING_HUD_RESET_EVENT,onResetHud);
      renderer.domElement.removeEventListener('pointerdown',onTapDown);
      renderer.domElement.removeEventListener('pointermove',onTapMove);
      renderer.domElement.removeEventListener('pointerup',onTapUp);
      renderer.domElement.removeEventListener('pointercancel',clearDoubleTap);
      window.removeEventListener('blur',clearDoubleTap); window.removeEventListener('pointerdown',onOutsideTapDown,true); clearDoubleTap();
      api.current = null;
      observer.disconnect();
      reduce.removeEventListener('change',syncWater);
      touch.removeEventListener('change',syncWater);
      document.removeEventListener('visibilitychange',syncWaterClock);
      window.clearInterval(waterTimer);
      waterScene?.dispose();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(paintTick);
      controls.dispose();
      sun.shadow.dispose();
      release(scene);
      env.dispose();
      renderer.dispose();
      if(compileUsed)renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    } catch(error) {
      load.abort();
      coreDisk?.dispose();
      throw error;
    }
  }, [retry]);
  useEffect(() => api.current?.aim(view), [view, retry]);
  useEffect(() => api.current?.light(time), [time, retry]);
  useEffect(() => api.current?.water(showWater && !touring), [showWater,touring,retry]);
  const bg = {
    morning: '#d5e4ec',
    noon: '#e1e5e4',
    golden: '#ecd0ac',
    night: '#233347',
  }[time];
  return (
    <section
      data-scene-ready={!status}
      data-exterior-controls={!touring&&!hudHidden}
      className="exterior-layout absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse at 50% 38%, ' +
          bg +
          ', ' +
          (time === 'night' ? '#0d1724' : '#b3babb') +
          ')',
      }}
    >
      <div
        ref={host}
        className="exterior-viewport absolute inset-0 cursor-grab active:cursor-grabbing"
        aria-label="Barclay House 3D model"
      />
      {!touring && !hudHidden && (
        <div
          className={
            'exterior-heading absolute top-5 left-5 sm:top-8 sm:left-9 ' + (tiltUiEnabled ? 'pointer-events-none ' : '') +
            (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          <p className="font-mono text-[10px] tracking-[.18em] uppercase">
            Manchester · M1 5NG
          </p>
          <h2 className="sm:hidden mt-1 font-serif text-3xl sm:text-4xl">
            Barclay House
          </h2>
          <p className="mt-1 text-xs">Project model · Roof heights provisional</p>
        </div>
      )}
      {reviewFallback&&!status&&<div role="status" className="absolute left-1/2 top-24 z-10 w-max max-w-[90vw] -translate-x-1/2 rounded bg-zinc-950/95 px-3 py-2 text-xs text-amber-200">Updated exterior unavailable; showing the previous model. <button className="underline" onClick={()=>{setStatus('Loading Barclay House…');setRetry(r=>r+1);}}>Retry</button></div>}
      {status && (
        <div
          role="status"
          className="absolute top-1/2 left-1/2 -translate-1/2 rounded bg-zinc-950 p-4 text-sm"
        >
          {status}
          {!status.startsWith('Loading') && (
            <button
              className="ml-3 text-amber-300"
              onClick={() => {
                setStatus('Loading Barclay House…');
                setRetry((r) => r + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {!touring && !hudHidden && <div className={'exterior-controls absolute bottom-6 flex w-max max-w-[96vw] flex-col items-center gap-2 whitespace-nowrap' + (tiltUiEnabled ? ' pointer-events-none' : '')}>
        <p
          className={
            'exterior-orbit-hint text-xs ' + (tiltUiEnabled ? 'pointer-events-none ' : '') + (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          {zoomUiEnabled && zoomAvailable ? (tiltUiEnabled && tiltAvailable ? 'Drag up to look up · Pinch or tap + to zoom' : 'Drag to rotate · Pinch or tap + to zoom') : (tiltUiEnabled && tiltAvailable ? 'Drag up to look up · Pinch or scroll to zoom' : 'Drag to rotate · Scroll or pinch to zoom')}
        </p>
        {((tiltUiEnabled && tiltAvailable) || (zoomUiEnabled && zoomAvailable)) && !status && <div className="exterior-tilt-controls pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-lg bg-zinc-950/95 p-1 text-xs font-medium text-white">
          {tiltUiEnabled && tiltAvailable && <><button type="button" className="flex min-h-11 items-center gap-1 rounded px-3 hover:bg-zinc-700 focus-visible:outline focus-visible:outline-amber-400" onClick={()=>api.current?.look('up')}><ChevronUp size={16} aria-hidden="true" />Look up</button>
          <button type="button" className="flex min-h-11 items-center gap-1 rounded px-3 hover:bg-zinc-700 focus-visible:outline focus-visible:outline-amber-400" onClick={()=>api.current?.look('down')}><ChevronDown size={16} aria-hidden="true" />Look down</button></>}
          {zoomUiEnabled && zoomAvailable && <div className="flex items-center gap-1" aria-label="Zoom controls"><button type="button" aria-label="Zoom out" title="Zoom out" className="min-h-11 min-w-11 rounded text-lg hover:bg-zinc-700 focus-visible:outline focus-visible:outline-amber-400" onClick={()=>api.current?.zoom('out')}>−</button><span aria-hidden="true">Zoom</span><button type="button" aria-label="Zoom in" title="Zoom in" className="min-h-11 min-w-11 rounded text-lg hover:bg-zinc-700 focus-visible:outline focus-visible:outline-amber-400" onClick={()=>api.current?.zoom('in')}>+</button></div>}
          {tiltFeedback && <span role="status" className="basis-full whitespace-normal px-2 py-1 text-center text-amber-200">{tiltFeedback}</span>}
        </div>}
        {view==='canal' && !status && <div className="exterior-water-control pointer-events-auto flex max-w-[93vw] flex-wrap items-center justify-center gap-2 rounded-lg bg-zinc-950/95 px-2 py-1 text-[11px] text-white">
          <button type="button" aria-pressed={showWater} onClick={toggleWater} className="min-h-9 rounded px-3 font-medium hover:bg-zinc-700 aria-pressed:bg-zinc-700">
            Canal water study
          </button>
          {showWater && <span className="exterior-water-status px-1" role="status">{waterUnavailable?'Water study could not load. Toggle to retry.':<>
            <span className="exterior-water-detail">Illustrative banks and water level</span>
            <span className="exterior-water-compact-label">Illustrative</span>
          </>}</span>}
        </div>}
        <div className="exterior-view-dock pointer-events-auto flex flex-wrap justify-center gap-1 rounded-xl bg-zinc-950/95 p-1.5 text-xs font-medium text-white shadow-xl md:flex-nowrap">
          <div className="flex flex-wrap justify-center">
            {(Object.keys(views) as BuildingView[]).map((k) => (
              <button
                key={k}
                aria-pressed={view === k}
                className="rounded-lg px-2 py-3 hover:bg-zinc-800 aria-pressed:bg-zinc-700 sm:px-4"
                onClick={() => {
                  onView(k);
                  api.current?.aim(k);
                }}
              >
                {views[k].label}
              </button>
            ))}
            <button
              className="px-2"
              title="Reset to overview" aria-label="Reset to overview"
              onClick={() => {onView('building');api.current?.aim('building')}}
            >
              <RotateCcw size={15} />
            </button>
          </div>
          <button
            className="flex grow items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-zinc-950 hover:bg-amber-300"
            onClick={enter}
          >
            Explore interiors <ArrowRight size={15} />
          </button>
        </div>
      </div>}
    </section>
  );
}
