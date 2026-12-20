import { nativeAsset } from '../utils/nativeReplacement';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { TimeOfDayKey } from '../data/barclayGeo';
import { refurbish } from '../three/refurbishment';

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
}: {
  view: BuildingView;
  time: TimeOfDayKey;
  onView: (v: BuildingView) => void;
  enter: () => void;
  touring: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading Barclay House…');
  const [retry, setRetry] = useState(0);
  const api = useRef<{
    aim: (v: BuildingView) => void;
    light: (t: TimeOfDayKey) => void;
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
    const sky = new T.HemisphereLight(0xf6faff, 0xdac9b8, 1.6);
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
    sun.shadow.bias = -0.00012;
    const floor = new T.Mesh(
      new T.PlaneGeometry(300, 300),
      new T.ShadowMaterial({ opacity: 0.13 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.48;
    floor.receiveShadow = true;
    const entry=new T.PointLight(0xffcc89,0,6,2);
    entry.position.set(-0.3,3.4,16.7);
    scene.add(sun, sky, floor, entry);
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
    const aim = (v: BuildingView) => {
      selected = v;
      const preset = views[v];
      controls.target.fromArray(preset.target);
      camera.position
        .fromArray(preset.eye)
        .sub(controls.target)
        .multiplyScalar(Math.max(1, 1.06 / camera.aspect))
        .add(controls.target);
      controls.update();
      render();
    };
    const light = (t: TimeOfDayKey) => {
      tod = t;
      const night = t === 'night',
        gold = t === 'golden';
      sun.position.set(t === 'morning' ? 50 : -46, gold ? 17 : 57, 49);
      sun.color.set(night ? 0x9cbcff : gold ? 0xffcf99 : t==='morning'?0xeaf3ff:0xfff8ed);
      sun.intensity = night ? 0.85 : 2.3;
      sky.intensity = night ? 0.35 : gold ? 1 : 1.55;
      scene.environmentIntensity = night ? 0.12 : 0.36;
      entry.intensity=night?14:gold?3:0;
      windows.forEach((m) => {
        m.emissiveIntensity=night ? (m.userData.lightLevel ?? 0.5) : 0.3;
        m.emissiveMap = m.map;
        m.emissive.set(night ? 0xffb45e : gold ? 0x644229 : 0);
      });
      renderer.shadowMap.needsUpdate = true;
      render();
    };
    api.current = { aim, light };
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
    new GLTFLoader()
      .loadAsync(nativeAsset)
      .then(({ scene: model }) => {
        if (disposed) {
          release(model);
          return;
        }
        // Undo the Maps-only recentering so the standalone camera presets
        // stay in the original model coordinates.
        const origin = model.getObjectByName('Barclay_project_origin') ?? model.getObjectByName('Barclay project origin');
        if (origin) model.position.sub(origin.position);
        scene.add(model);
        windows = refurbish(model);
        // Reuse three finishes per glazing material, keeping pane variation stable between visits.
        const finishes=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial[]>();
        model.traverse(obj=>{
          if(!(obj instanceof T.Mesh) || !windows.has(obj.material)) return;
          const source=obj.material;
          let variants=finishes.get(source);
          if(!variants){
            variants=[source,source.clone(),source.clone()];
            variants.forEach((m,i)=>{
              m.userData.lightLevel=[0.05,0.52,1.4][i];
              m.roughness=[0.19,0.23,0.27][i];
            });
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
      cancelAnimationFrame(frame);
      controls.dispose();
      sun.shadow.dispose();
      release(scene);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [retry]);
  useEffect(() => api.current?.aim(view), [view, retry]);
  useEffect(() => api.current?.light(time), [time, retry]);
  const bg = {
    morning: '#d5e4ec',
    noon: '#e1e5e4',
    golden: '#ecd0ac',
    night: '#233347',
  }[time];
  return (
    <section
      data-scene-ready={!status}
      className="absolute inset-0"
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
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        aria-label="Barclay House 3D model"
      />
      {!touring && (
        <div
          className={
            'absolute top-5 left-5 sm:top-8 sm:left-9 ' +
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
      {!touring && <div className="absolute bottom-6 left-1/2 flex w-max max-w-[96vw] -translate-x-1/2 flex-col items-center gap-2 whitespace-nowrap">
        <p
          className={
            'text-xs ' + (time === 'night' ? 'text-white' : 'text-zinc-900')
          }
        >
          Drag to rotate · Scroll or pinch to zoom
        </p>
        <div className="flex flex-wrap justify-center gap-1 rounded-xl bg-zinc-950/95 p-1.5 text-xs font-medium text-white shadow-xl md:flex-nowrap">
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
