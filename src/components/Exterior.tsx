import {shadeModel} from '../three/assetFinish';
import { surfaceDetail } from '../three/surfaceDetail';
import { nativeAsset } from '../utils/nativeReplacement';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { TimeOfDayKey } from '../data/barclayGeo';
import { refurbish } from '../three/refurbishment';
import { exteriorLights } from '../three/exteriorLighting';
import { finishExteriorPane, lightExteriorPane } from '../three/exteriorGlazing';
import { canalPreviewLocation, readCanalPreview, usePlanarCanalReflection } from '../three/canalPrototype';
import type { createCanalWater } from '../three/canalWater';
import './Exterior.css';

import { views, lintelReviewAsset, entranceHistoricAsset, type BuildingView } from '../data/buildingViews';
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
  lintelReview,
  entranceHistoric,
  onEntranceHistoric,
}: {
  view: BuildingView;
  time: TimeOfDayKey;
  onView: (v: BuildingView) => void;
  enter: () => void;
  touring: boolean;
  lintelReview: boolean;
  entranceHistoric: boolean;
  onEntranceHistoric: (v:boolean)=>void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading Barclay House…');
  const [retry, setRetry] = useState(0);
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
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setStatus('3D unavailable. Enable hardware acceleration and retry.');
      return;
    }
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
    floor.material.depthWrite = false;
    floor.receiveShadow = true;
    // Keep the strongest shadow near the model, not across the neutral stage.
    // Bounds come from the actual displayed mesh, not a new site measurement.
    // Project the existing shell base edges, including the diagonal canal side.
    const edgeLines = Array.from({length:32},()=>new T.Vector4());
    const edgeCount = {value:0};
    floor.material.onBeforeCompile = (shader) => {
      shader.uniforms.edgeLines = {value:edgeLines};
      shader.uniforms.edgeCount = edgeCount;
      shader.vertexShader = 'varying vec2 exteriorGroundXZ;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n exteriorGroundXZ = (modelMatrix * vec4(transformed, 1.0)).xz;',
      );
      shader.fragmentShader =
        'varying vec2 exteriorGroundXZ;\nuniform vec4 edgeLines[32]; uniform int edgeCount;\n' +
        shader.fragmentShader.replace('void main() {', `void main() {
          float groundDistance = 100.;
          for(int i=0;i<32;i++){
            if(i>=edgeCount) break;
            vec2 segment = edgeLines[i].zw-edgeLines[i].xy;
            vec2 p = exteriorGroundXZ-edgeLines[i].xy;
            groundDistance = min(groundDistance,length(p-segment*clamp(dot(p,segment)/max(dot(segment,segment),0.000001),0.,1.)));
          }`).replace(
          'opacity * ( 1.0 - getShadowMask() )',
          `opacity * (
            0.62 * (1.0 - getShadowMask()) * (1.0 - smoothstep(0.0, 15.0, groundDistance))
            + 0.75 * exp(-groundDistance * 1.9)
            + 0.30 * exp(-groundDistance * 0.32)
          )`,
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
    const render = () => {
      if (!frame && !disposed)
        frame = requestAnimationFrame(() => {
          frame = 0;
          renderer.render(scene, camera);
        });
    };
    const stone = new T.TextureLoader().load('/finish/limestone'+(innerWidth<700?'-m':'')+'.webp',render);
    stone.wrapS = stone.wrapT = T.RepeatWrapping;
    stone.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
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
        waterScene = createCanalWater(bounds,planar,stone);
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
      renderer.shadowMap.needsUpdate = true;
      render();
    };
    api.current = { aim, light, water: (enabled) => {waterRequested=enabled;if(selected==='canal') aim(selected);else syncWater();} };
    reduce.addEventListener('change',syncWater);
    touch.addEventListener('change',syncWater);
    document.addEventListener('visibilitychange',syncWaterClock);
    controls.addEventListener('change', render);
    const resize = () => {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      aim(selected);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const entranceVariant = lintelReview ? entranceHistoric?'historic':'current' : undefined;
    setStatus('Loading Barclay House.');
    new GLTFLoader()
      .loadAsync(entranceVariant==='historic'?entranceHistoricAsset:entranceVariant==='current'?lintelReviewAsset:nativeAsset)
      .then(async ({ scene: model }) => {
        await shadeModel(model,nativeAsset,0.26,entranceVariant);
        if (disposed) {
          release(model);
          return;
        }
        // Undo the Maps-only recentering so the standalone camera presets
        // stay in the original model coordinates.
        const origin = model.getObjectByName('Barclay_project_origin') ?? model.getObjectByName('Barclay project origin');
        if (origin) model.position.sub(origin.position);
        scene.add(model);
        const bounds = new T.Box3().setFromObject(model);
        if (!bounds.isEmpty()) {
          const body = model.getObjectByName('HERO_body');
          const base = body ? new T.Box3().setFromObject(body) : bounds;
          body?.traverse(child=>{
            if(!(child instanceof T.Mesh))return;
            const g=child.geometry, pos=g.attributes.position;
            const point=(i:number)=>new T.Vector3().fromBufferAttribute(pos,g.index?g.index.getX(i):i).applyMatrix4(child.matrixWorld);
            for(let i=0;i<(g.index?.count??pos.count) && edgeCount.value<32;i+=3){
              const low=[point(i),point(i+1),point(i+2)].filter(p=>p.y<base.min.y+0.025);
              if(low.length!==2 || low[0].distanceTo(low[1])<0.06)continue;
              edgeLines[edgeCount.value++].set(low[0].x,low[0].z,low[1].x,low[1].z);
            }
          });
          floor.position.y = base.min.y + 0.015;
          waterBounds=bounds;
          syncWater();
        }
        windows = refurbish(model);
        const treated = new Set<T.Material>();
        model.traverse(obj=>{
          if (!(obj instanceof T.Mesh)) return;
          const m = obj.material;
          if (!(m instanceof T.MeshStandardMaterial) || treated.has(m)) return;
          treated.add(m);
          if (/^(Portland_stone|Dressed stone|Rustication_channel)/.test(m.name))
            surfaceDetail(m,stone,0.64,0.67,0.0021);
          else if (m.name.startsWith('Burmantofts'))
            surfaceDetail(m,stone,0.85,0.30,0.00065);
          else if (m.name.startsWith('Concrete_block'))
            surfaceDetail(m,stone,0.42,0.41,0.0016);
        });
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
          const hash=Array.from(obj.name).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
          obj.material=variants[hash%3];
        });
        windows=new Set([...finishes.values()].flat());
        light(tod);
        setStatus('');
      })
      .catch(() => {
        if (!disposed) setStatus('Could not load the building.');
      });
    return () => {
      disposed = true;
      api.current = null;
      observer.disconnect();
      reduce.removeEventListener('change',syncWater);
      touch.removeEventListener('change',syncWater);
      document.removeEventListener('visibilitychange',syncWaterClock);
      window.clearInterval(waterTimer);
      waterScene?.dispose();
      cancelAnimationFrame(frame);
      controls.dispose();
      sun.shadow.dispose();
      release(scene);
      stone.dispose();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [retry,lintelReview,entranceHistoric]);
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
      data-lintel-review={lintelReview ? (entranceHistoric?'historic':'current') : undefined}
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
            'exterior-heading pointer-events-none rounded px-2 py-1 backdrop-blur-sm absolute top-5 left-5 sm:top-8 sm:left-9 ' +
            (time === 'night' ? 'text-white bg-zinc-950/65' : 'text-zinc-900 bg-white/70')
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
      {!touring && <div className="exterior-controls absolute bottom-6 flex w-max max-w-[96vw] flex-col items-center gap-2 whitespace-nowrap">
        <p
          className={
            'exterior-orbit-hint text-xs ' + (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          Drag to rotate · Scroll or pinch to zoom
        </p>
        {view==='entrance' && lintelReview && !status && (
          <div role="group" aria-label="Entrance reference condition"
            className="flex max-w-[94vw] flex-wrap items-center justify-center gap-1 rounded-lg bg-zinc-950/95 p-1 text-xs text-white">
            <button type="button" aria-pressed={!entranceHistoric} onClick={()=>onEntranceHistoric(false)}
              className="rounded px-2 py-2 aria-pressed:bg-zinc-700">Closed entrance</button>
            <button type="button" aria-pressed={entranceHistoric} onClick={()=>onEntranceHistoric(true)}
              className="rounded px-2 py-2 aria-pressed:bg-zinc-700">Historic photo reference</button>
            {entranceHistoric && <span className="px-2">Illustrative stair depth</span>}
          </div>
        )}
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
