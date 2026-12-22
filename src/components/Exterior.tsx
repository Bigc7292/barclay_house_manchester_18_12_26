import { applyExternalFirstReview, reviewRequested, reviewLoadConcurrency, reviewTextureSpeedRequested } from '../three/externalFirstReview';
import manifest from '../three/externalGeometryV3Manifest.json';
import { applyExteriorPatina } from '../three/exteriorPatina';
import { nativeAsset } from '../utils/nativeReplacement';
import { exteriorReleaseFiles, loadExteriorRelease } from '../three/exteriorRelease';
import { buildingPreparedRequested, canRetainPrepared, createOwnedSceneSlot, PREPARED_BUILDING_TTL_MS, PREPARED_BUILDING_MAX_BYTES } from '../three/exteriorPreparedSlot';
import { createExteriorPerf } from '../utils/exteriorPerf';
import { buildingCompileRequested, scheduleBuildingCompile } from '../three/buildingCompile';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { TimeOfDayKey } from '../data/barclayGeo';
import { refurbish } from '../three/refurbishment';
import { exteriorLights } from '../three/exteriorLighting';
import { captureExteriorMasonry, setExteriorMasonryTime } from '../three/exteriorMasonry';
import { finishExteriorPane, lightExteriorPane, exteriorPaneVariant } from '../three/exteriorGlazing';
import { canalPreviewLocation, readCanalPreview, usePlanarCanalReflection } from '../three/canalPrototype';
import type { createCanalWater } from '../three/canalWater';
import './Exterior.css';

import { views, type BuildingView } from '../data/buildingViews';
function release(root: T.Object3D) {
  const materials = new Set<T.Material>();
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      for(const material of (Array.isArray(o.material)?o.material:[o.material])) materials.add(material);
    }
  });
  materials.forEach((m) => {
    Object.values(m).forEach((t) => {
      if (t instanceof T.Texture) t.dispose();
    });
    m.dispose();
  });
}

type PreparedBuilding = {
  model:T.Group;
  windows:Set<T.MeshStandardMaterial>;
  masonry:ReturnType<typeof captureExteriorMasonry>;
  loadMode:string;
  seeded:boolean;
};
const preparedSlot=createOwnedSceneSlot<PreparedBuilding>(PREPARED_BUILDING_TTL_MS,PREPARED_BUILDING_MAX_BYTES);
const discardPrepared=(value:PreparedBuilding)=>release(value.model);
if(typeof window!=='undefined')window.addEventListener('pagehide',preparedSlot.clear);
function preparedMemory(root:T.Object3D){
  const arrays=new Set<ArrayBufferLike>(),images=new Set<object>(),mats=new Set<T.Material>();
  let bytes=0,unknown=false;
  const addArray=(view:ArrayBufferView)=>{
    if(!arrays.has(view.buffer)){arrays.add(view.buffer);bytes+=view.buffer.byteLength;}
  };
  root.traverse(o=>{
    // Foreground emits only ordinary meshes. Fail closed for unsupported shared layouts.
    if(!(o instanceof T.Mesh))return;
    if(o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh){unknown=true;return;}
    const g=o.geometry;
    for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat(),...(g.index?[g.index]:[])]){
      const array=a instanceof T.InterleavedBufferAttribute?a.data.array:a.array;
      if(!ArrayBuffer.isView(array)){unknown=true;continue;}
      addArray(array);
    }
    for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);
  });
  for(const m of mats)for(const t of Object.values(m)){
    if(!(t instanceof T.Texture))continue;
    const image=t.source.data;
    if(!image||typeof image!=='object'||Array.isArray(image)||t.isRenderTargetTexture){unknown=true;continue;}
    if(images.has(image))continue;
    images.add(image);
    if(ArrayBuffer.isView(image.data))addArray(image.data);
    else if(Number.isSafeInteger(image.width)&&Number.isSafeInteger(image.height)&&image.width>0&&image.height>0)
      bytes+=Math.ceil(image.width*image.height*4*1.34);
    else unknown=true;
  }
  // Reserve headroom for decoded scene graph objects and JS descriptors.
  return unknown?Infinity:bytes+8*1024*1024;
}

export function Exterior({
  view,
  time,
  onView,
  enter,
  touring,
}: {
  view: BuildingView;
  time: TimeOfDayKey;
  onView: (v: BuildingView) => void;
  enter: () => void;
  touring: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading Barclay HouseÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦');
  const [retry, setRetry] = useState(0);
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
    light: (t: TimeOfDayKey) => void;
    water: (enabled: boolean) => void;
  } | null>(null);
  useEffect(() => {
    const el = host.current!;
    const search=location.search;
    const perf=createExteriorPerf(search,'building');
    perf('mount');
    const caps=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
    const allowPrepared=()=>buildingPreparedRequested(search,{
      memoryGiB:caps.deviceMemory,width:innerWidth,coarse:matchMedia('(pointer: coarse)').matches,
      saveData:!!caps.connection?.saveData,visible:!document.hidden,
    });
    // Keep the distinct prepared-memory experiment OFF in the compile comparison.
    const compileFlag=new URLSearchParams(search).has('buildingCompile');
    const eligible=!compileFlag&&allowPrepared();
    const preparedKey=JSON.stringify([exteriorReleaseFiles,manifest.add,reviewRequested(search)&&reviewTextureSpeedRequested(search),reviewLoadConcurrency(search)]);
    if(!eligible)preparedSlot.clear();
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
    let prepared:PreparedBuilding|undefined;
    let contextLost=false;
    let readyForDraw=false,drawn=false,paintTick=0,compiling=false,compileUsed=false,pendingResize=false;
    const compileAttempt=new AbortController();
    const noteContextLoss=()=>{contextLost=true;compileAttempt.abort();};
    renderer.domElement.addEventListener('webglcontextlost',noteContextLoss);
    perf('renderer-setup-ready');
    const render = () => {
      if (!frame && !disposed && !compiling)
        frame = requestAnimationFrame(() => {
          frame = 0;
          if(disposed||compiling)return;
          const first=readyForDraw&&!drawn;
          if(first)perf('first-model-render-start');
          try{renderer.render(scene,camera);}
          catch(error){
            if(first){readyForDraw=false;setStatus('Could not display the building.');perf('first-model-render-failed');return;}
            throw error;
          }
          if(first&&!contextLost){
            drawn=true;
            perf('first-model-render-submitted');
            setStatus('');
            paintTick=requestAnimationFrame(()=>{
              paintTick=requestAnimationFrame(()=>{
                paintTick=0;
                if(!disposed&&!contextLost&&!document.hidden)perf('first-model-post-two-raf');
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
    const aim = (v: BuildingView) => {
      selected = v;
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
      setExteriorMasonryTime(masonry, t);
      renderer.shadowMap.needsUpdate = true;
      render();
    };
    const startModelDraw=(fromPrepared:boolean, allowCompile:boolean)=>{
      const haveExtension=compileFlag&&renderer.extensions.has('KHR_parallel_shader_compile');
      const useCompile=allowCompile&&buildingCompileRequested(search,haveExtension);
      if(compileFlag)perf('compile-capability',{extension:haveExtension,enabled:useCompile});
      const allowDraw=()=>{
        if(disposed||contextLost||compileAttempt.signal.aborted)return;
        compiling=false;
        if(pendingResize){pendingResize=false;resize();}
        readyForDraw=true;
        perf('scene-ready-for-draw',{prepared:fromPrepared});
        light(tod);
      };
      if(!useCompile){allowDraw();return;}
      compiling=true;compileUsed=true;
      cancelAnimationFrame(frame);frame=0;
      // Set the exact current light profile before Three makes cache keys. The
      // draw scheduler is paused while the single active context compiles.
      light(tod);
      scheduleBuildingCompile({
        signal:compileAttempt.signal,
        compile:()=>renderer.compileAsync(scene,camera),
        begin:()=>perf('compile-start'),
        finish:outcome=>{
          perf('compile-end',{outcome});
          // On timeout, draw normally in the same context without restarting
          // compile. The Three promise can settle later; it has no UI ownership.
          allowDraw();
        },
      });
    };
    api.current = { aim, light, water: (enabled) => {waterRequested=enabled;if(selected==='canal') aim(selected);else syncWater();} };
    reduce.addEventListener('change',syncWater);
    touch.addEventListener('change',syncWater);
    document.addEventListener('visibilitychange',syncWaterClock);
    controls.addEventListener('change', render);
    const resize = () => {
      if(disposed)return;
      if(compiling){pendingResize=true;return;}
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      aim(selected);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const load = new AbortController();
    let verifiedCanonical = true;
    const useTextureSpeed = reviewTextureSpeedRequested(location.search);
    setReviewFallback(false);
    if(!reviewRequested(location.search))renderer.domElement.dataset.externalReview='original';
    let verifiedModelBytes: ArrayBuffer | undefined;
    const attachPrepared=(model:T.Group)=>{
      scene.add(model);
      const bounds=new T.Box3().setFromObject(model);
      if(!bounds.isEmpty()){
        groundBounds.value.set(bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z);
        waterBounds=bounds;
        syncWater();
      }
    };
    const hit=eligible?preparedSlot.take(preparedKey):undefined;
    if(hit){
      perf('prepared-hit');
      prepared=hit;windows=hit.windows;masonry=hit.masonry;
      if(reviewRequested(search)){
        renderer.domElement.dataset.externalReview='ready';
        renderer.domElement.dataset.externalLoad=hit.loadMode;
        if(hit.seeded)renderer.domElement.dataset.reviewSpeed='ready';
      }
      attachPrepared(hit.model);
      startModelDraw(true,true);
    }else{
    perf('prepared-miss',{eligible});
    loadExteriorRelease(load.signal, release, useTextureSpeed ? bytes => {verifiedModelBytes=bytes;} : undefined,perf)
      .catch((error: unknown) => {
        if (disposed) throw error;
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
        attachPrepared(model);
        perf('base-attached');
        if (verifiedCanonical) {
          // Separate geometry only after the original GLB and AO sidecar have
          // passed their existing hash/layout verification. Bounds above remain
          // those of the source model, including water/footprint calculations.
          perf('baseline-overlay-start');
          const detail = await new GLTFLoader().loadAsync('/hybrid/side-rear-geometry-overlay.glb');
          perf('baseline-overlay-ready');
          if(disposed){release(detail.scene);return;}
          model.add(detail.scene);
          if(reviewRequested(location.search)){
            try {
              perf('review-overlays-start');
              const reviewConcurrency=reviewLoadConcurrency(search);
              if(useTextureSpeed){
                if(!verifiedModelBytes)throw Error('Review-speed canonical bytes missing');
                const {createReviewTextureSpeed}=await import('../three/reviewTextureSpeed');
                const speed=await createReviewTextureSpeed(verifiedModelBytes,manifest,release,load.signal);
                verifiedModelBytes=undefined;
                try {await applyExternalFirstReview(gltf,detail,speed.manifest,load.signal,release,reviewConcurrency,speed.load);}
                finally{speed.close();}
                renderer.domElement.dataset.reviewSpeed='ready';
              }else await applyExternalFirstReview(gltf,detail,manifest,load.signal,release,reviewConcurrency);
              renderer.domElement.dataset.externalLoad=String(reviewConcurrency);
              renderer.domElement.dataset.externalReview='ready';
              perf('review-overlays-ready');
            } catch (error) {
              if (disposed) return;
              renderer.domElement.dataset.externalReview='failed';
              setReviewFallback(true);
              if(useTextureSpeed)renderer.domElement.dataset.reviewSpeed='failed';
              console.warn('Isolated candidate rejected; baseline retained.',error);
            }
            if(disposed)return;
          }

        }
        verifiedModelBytes=undefined;
        perf('scene-finish-start');
        windows = refurbish(model);
        applyExteriorPatina(model);
        masonry = captureExteriorMasonry(model);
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
        const dataset=renderer.domElement.dataset;
        if(eligible&&verifiedCanonical&&(!reviewRequested(search)||dataset.externalReview==='ready')){
          prepared={model,windows,masonry,loadMode:dataset.externalLoad??'',seeded:dataset.reviewSpeed==='ready'};
        }
        perf('scene-finish-ready');
        startModelDraw(false,verifiedCanonical&&(!reviewRequested(search)||dataset.externalReview==='ready'));
      })
      .catch(() => {
        if (!disposed) setStatus('Could not load the building.');
      });
    }
    return () => {
      disposed = true;
      perf('unmount',{drawn});
      const canRetain=canRetainPrepared({configured:allowPrepared(),verified:!!prepared,drawn,contextLost,aborted:load.signal.aborted});
      load.abort();
      compileAttempt.abort();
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
      renderer.domElement.removeEventListener('webglcontextlost',noteContextLoss);
      if(prepared&&canRetain){
        const bytes=preparedMemory(prepared.model);
        if(preparedSlot.put(preparedKey,prepared,bytes,discardPrepared)){
          prepared.model.removeFromParent();
          prepared=undefined;
          perf('prepared-stored',{bytes});
        }else perf('prepared-too-large',Number.isFinite(bytes)?{bytes}:{unknownLayout:true});
      }
      sun.shadow.dispose();
      release(scene);
      env.dispose();
      renderer.dispose();
      if(eligible||compileUsed)renderer.forceContextLoss();
      renderer.domElement.remove();
    };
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
      data-exterior-controls={!touring}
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
      {!touring && (
        <div
          className={
            'exterior-heading absolute top-5 left-5 sm:top-8 sm:left-9 ' +
            (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          <p className="font-mono text-[10px] tracking-[.18em] uppercase">
            Manchester Ãƒâ€šÃ‚Â· M1 5NG
          </p>
          <h2 className="sm:hidden mt-1 font-serif text-3xl sm:text-4xl">
            Barclay House
          </h2>
          <p className="mt-1 text-xs">Project model Ãƒâ€šÃ‚Â· Roof heights provisional</p>
        </div>
      )}
      {reviewFallback&&!status&&<div role="status" className="absolute left-1/2 top-24 z-10 w-max max-w-[90vw] -translate-x-1/2 rounded bg-zinc-950/95 px-3 py-2 text-xs text-amber-200">Updated exterior unavailable; showing the previous model. <button className="underline" onClick={()=>{setStatus('Loading Barclay House.');setRetry(r=>r+1);}}>Retry</button></div>}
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
                setStatus('Loading Barclay HouseÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦');
                setRetry((r) => r + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {!touring && <div className="exterior-controls absolute bottom-6 flex w-max max-w-[96vw] flex-col items-center gap-2 whitespace-nowrap">
        <p
          className={
            'exterior-orbit-hint text-xs ' + (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          Drag to rotate Ãƒâ€šÃ‚Â· Scroll or pinch to zoom
        </p>
        {view==='canal' && !status && <div className="exterior-water-control flex max-w-[93vw] flex-wrap items-center justify-center gap-2 rounded-lg bg-zinc-950/95 px-2 py-1 text-[11px] text-white">
          <button type="button" aria-pressed={showWater} onClick={toggleWater} className="min-h-9 rounded px-3 font-medium hover:bg-zinc-700 aria-pressed:bg-zinc-700">
            Canal water study
          </button>
          {showWater && <span className="exterior-water-status px-1" role="status">{waterUnavailable?'Water study could not load. Toggle to retry.':<>
            <span className="exterior-water-detail">Illustrative banks and water level</span>
            <span className="exterior-water-compact-label">Illustrative</span>
          </>}</span>}
        </div>}
        <div className="exterior-view-dock flex flex-wrap justify-center gap-1 rounded-xl bg-zinc-950/95 p-1.5 text-xs font-medium text-white shadow-xl md:flex-nowrap">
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
