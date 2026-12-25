import { bindInteriorPointerOwner, interiorPointerOwnerRequested } from '../utils/interiorPointerOwner';
import { typicalWalkBoxes,typicalUnitInteractionsRequested,typicalFridgeSweepBlockers,typicalFridgeWalkBoxes,typicalSeatPlan } from '../three/typicalUnitInteractions';
import { authoredWardrobeLeaves,availableWardrobeAngle } from '../three/authoredWardrobe';
import { wardrobeMeshObstacle,wardrobeSweepClear,setWardrobeAngle,createWardrobeObstacleCache,type WardrobeLeaf,type WardrobeSide,type WardrobeObstacle } from '../three/g13Wardrobe';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import { createG13FridgeHandle,type G13FridgeHandle,type G13Compartment } from '../three/g13FridgeReview';
import { createLocalTvAudio,type LocalAudioState } from '../utils/localTvAudio';
import {createWelcomeTv,welcomeTvReleased,insideWelcomeRoom,welcomeTvAvailability} from '../utils/welcomeTv';
import {TWO_BED_ROOMS} from '../data/twoBedPlan';
import { seatPathClear,seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,type SeatPhase,type SeatPoint } from '../utils/g13Seat';
import { createSceneTapTracker } from '../three/sceneTap';
import { placementCollisionBox, walkMoveBlocked, type WalkCollisionBox } from '../utils/walkCollision';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  INTERIOR_PRESETS,
  APARTMENT_DOORS,
  LAMP_POSITIONS,
  TIME_OF_DAY_PRESETS,
  type InteriorPresetKey,
  type TimeOfDayKey,
} from '../data/barclayGeo';
import {
  MASTER_ASSET_CATALOG,
  TWOBED_FURNISHING_PLACEMENTS,
  type MasterAssetKey,
} from '../data/furnishingManifest';
import { disposeMirrorReflectors, mountFurnishingSlot } from '../three/barclayAssetLoader';
import {typicalProgressivePreviewRouteEligible,typicalProgressivePreviewEnabled,createTypicalGeometryPreview,createProgressiveQualityGate,type PreviewStage,type NativePassProof} from '../three/typicalProgressivePreview';
import {nativeScreenTopology} from '../three/typicalProgressiveNativeScreen';
import {warmExactTypicalNativePasses,nativePreparedKeysReady} from '../three/typicalProgressiveNativePassWarm';
import { createTwoBedCushionGeometry, createTwoBedThrowGeometry, isMeasuredTwoBedSofa, isTwoBedSoftRecoveryRequested, TWO_BED_MEASURED_SOFA_DECOR_Y, TWO_BED_MEASURED_THROW_X, TWO_BED_MEASURED_CUSHIONS, createTwoBedPlantFallback, hasCataloguePlantFoliage, hideExplicitTwoBedLegacyMeshes, isTypicalPlantVariant } from '../three/twoBedSoftFurnishings';
import { createProceduralCurtainTexture, createProceduralRugTexture } from '../three/lowerGfTextures';
import { inspectAtNdc, type InspectSpecResult } from '../three/inspectSpecs';
import {
  MeasureTool3D,
  type MeasureLockMode,
  type MeasureSnapshot,
  type MeasureToolMode,
  type MeasureUnit,
} from '../three/measureTool';
import {
  attachClipPlaneToRoot,
  loadSavedMeasures,
  resolveSolarAngleAndKey,
  saveMeasures,
} from '../three/viewerHelpers';
import {
  TV_CHANNEL_LABELS,
  nextTvChannel,
  resolveWindowBackdropSide,
  type TvChannelId,
} from '../three/interactiveProps';
import {
  animateCurtains,
  applyCurtainState,
  applyLampState,
  accentLampHandles,isMainCeilingLamp,syncLampCircuits,
  applyTvChannelState,
  createPleatedCurtainGeometry,
  getCanalBackdropTexture,
  registerLampInteractiveGroup,
  remapTwoBedBackdropUVs,
  resolveInteractiveHit,
  type InteractiveCurtainHandle,
  type InteractiveLampHandle,
  type InteractiveTvHandle,
} from '../three/interactivePropsThree';
import { InspectSpecCard } from './InspectSpecCard';
import { InteriorMiniMap } from './InteriorMiniMap';
import { MeasureHudOverlay } from './MeasureHudOverlay';
import { RoomInteractiveControls } from './RoomInteractiveControls';
import { INTERIOR_HUD_RESET_EVENT } from '../utils/interiorHud';
import { SectionSunPanel } from './SectionSunPanel';

const STORAGE_KEY_TWOBED_MEASURES = 'barclay_measures_twobed_v1';

interface ThreeBarclayViewerProps {
  activePreset: InteriorPresetKey;
  presetNonce: number;
  walkMode: boolean;
  hudControlsEnabled?: boolean;
  hudHidden?: boolean;
  measureMode: boolean;
  inspectMode: boolean;
  sectionPanelOpen: boolean;
  sectionHeightM: number | null;
  solarHour: number | null;
  timeOfDay: TimeOfDayKey;
  isMobile: boolean;
  onWalkModeChange: (walk: boolean) => void;
  onMeasureModeChange: (measure: boolean) => void;
  onInspectModeChange: (inspect: boolean) => void;
  onSectionPanelOpenChange: (open: boolean) => void;
  onSectionHeightChange: (heightM: number | null) => void;
  onSolarHourChange: (hour: number | null) => void;
  onActivePresetChange?: (preset: InteriorPresetKey) => void;
}

interface CarvedDoor {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  openRotY: number;
  closedRotY: number;
  curRotY: number;
  open: boolean;
}

export function ThreeBarclayViewer({
  activePreset,
  presetNonce,
  walkMode,
  hudControlsEnabled = false,
  hudHidden = false,
  measureMode,
  inspectMode,
  sectionPanelOpen,
  sectionHeightM,
  solarHour,
  timeOfDay,
  isMobile,
  onWalkModeChange,
  onMeasureModeChange,
  onInspectModeChange,
  onSectionPanelOpenChange,
  onSectionHeightChange,
  onSolarHourChange,
  onActivePresetChange,
}: ThreeBarclayViewerProps) {
  const hudHiddenRef = useRef(hudHidden);
  hudHiddenRef.current = hudHidden;
  const [walkControlsCollapsed,setWalkControlsCollapsed] = useState(false);
  const collapseWalkControls=()=>{window.dispatchEvent(new Event(INTERIOR_HUD_RESET_EVENT));setWalkControlsCollapsed(v=>!v);};
  const containerRef = useRef<HTMLDivElement | null>(null);
  const joyRingRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const labelDomMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const miniMapMarkerRef = useRef<SVGGElement | null>(null);

  const [loadMsg, setLoadMsg] = useState<string>('Loading Two Bed apartment…');
  const [loadPct, setLoadPct] = useState<number>(0);
  const [modelsReady, setModelsReady] = useState<boolean>(false);
  const [progressiveUi,setProgressiveUi]=useState<{stage:PreviewStage;loaded:number;total:number;reason?:string}|null>(null);
  const progressiveFallbackRef=useRef<(()=>void)|null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [doorHint, setDoorHint] = useState<string | null>(null);
  const [tvChannel, setTvChannel] = useState<TvChannelId>('off');
  const welcomeTvEnabled=welcomeTvReleased(typeof window==='undefined'?'':window.location.search);
  const [welcomeSelected,setWelcomeSelected]=useState(false);
  const [welcomeTvReady,setWelcomeTvReady]=useState(false);
  const welcomeAvailability=welcomeTvAvailability(welcomeTvEnabled,welcomeTvReady);
  const unitInteractionsEnabled=typicalUnitInteractionsRequested(typeof window==='undefined'?'':window.location.search);
  const [fridgeAvailable,setFridgeAvailable]=useState<readonly G13Compartment[]>([]);
  const [fridgeState,setFridgeState]=useState({fridge:false,freezer:false});
  const [wardrobeLeavesUi,setWardrobeLeavesUi]=useState<readonly {id:string;side:WardrobeSide;open:boolean}[]>([]);
  const [seatAvailable,setSeatAvailable]=useState(false);
  const [seatPhase,setSeatPhase]=useState<SeatPhase>('standing');
  const [audioState,setAudioState]=useState<LocalAudioState>('empty');
  const [lampsOn, setLampsOn] = useState<boolean>(false);
  const [mainLightsOn, setMainLightsOn] = useState<boolean>(true);
  const [curtainsOpen, setCurtainsOpen] = useState<boolean>(true);
  const [inspectSpec, setInspectSpec] = useState<InspectSpecResult | null>(null);
  const [measureToolMode, setMeasureToolMode] = useState<MeasureToolMode>('distance');
  const [measureLockMode, setMeasureLockMode] = useState<MeasureLockMode>('free');
  const [measureUnit, setMeasureUnit] = useState<MeasureUnit>('m');
  const [measureSnapCorners, setMeasureSnapCorners] = useState<boolean>(true);
  const [measureSnapshot, setMeasureSnapshot] = useState<MeasureSnapshot>({
    toolMode: 'distance',
    snapKind: null,
    hasPendingStart: false,
    pendingStart: null,
    livePreview: null,
    liveAreaPreview: null,
    segments: [],
    areas: [],
  });

  const callbacksRef = useRef({
    onWalkModeChange,
    onMeasureModeChange,
    onInspectModeChange,
    onActivePresetChange,
  });
  callbacksRef.current = {
    onWalkModeChange,
    onMeasureModeChange,
    onInspectModeChange,
    onActivePresetChange,
  };
  const timeOfDayRef = useRef<TimeOfDayKey>(timeOfDay);
  timeOfDayRef.current = timeOfDay;
  const solarHourRef = useRef<number | null>(solarHour);
  solarHourRef.current = solarHour;
  const sectionHeightRef = useRef<number | null>(sectionHeightM);
  sectionHeightRef.current = sectionHeightM;
  const measureModeRef = useRef<boolean>(measureMode);
  measureModeRef.current = measureMode;
  const inspectModeRef = useRef<boolean>(inspectMode);
  inspectModeRef.current = inspectMode;
  const measureToolModeRef = useRef<MeasureToolMode>(measureToolMode);
  measureToolModeRef.current = measureToolMode;
  const measureLockModeRef = useRef<MeasureLockMode>(measureLockMode);
  measureLockModeRef.current = measureLockMode;
  const measureSnapCornersRef = useRef<boolean>(measureSnapCorners);
  measureSnapCornersRef.current = measureSnapCorners;

  const joyVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const turnRateRef = useRef<number>(0);
  const sceneApiRef = useRef<{
    applyInteriorPreset: (k: InteriorPresetKey) => void;
    setWalkMode: (on: boolean) => void;
    applyTimeOfDay: (tod: TimeOfDayKey, customHour: number | null) => void;
    setSectionHeight: (heightM: number | null) => void;
    turnBy: (yawDeltaRad: number) => void;
    toggleNearestDoor: () => void;
    cycleActiveTv: () => void;
    toggleFridge:(which:G13Compartment)=>void;
    toggleWardrobe:(side:WardrobeSide)=>void;
    toggleSeat:()=>void;
    selectAudio:(file:File)=>void;
    clearAudio:()=>void;
    toggleActiveLamps: () => void;
    toggleMainLights: () => void;
    toggleCurtains: () => void;
    pokeWalk: () => void;
    setMeasureEnabled: (on: boolean) => void;
    setMeasureToolMode: (mode: MeasureToolMode) => void;
    setMeasureLockMode: (mode: MeasureLockMode) => void;
    setMeasureSnapCorners: (snap: boolean) => void;
    completeMeasureArea: () => void;
    undoMeasure: () => void;
    removeMeasureSegment: (id: string) => void;
    removeMeasureArea: (id: string) => void;
    clearMeasures: () => void;
    syncMeasureLabels: () => void;
  } | null>(null);

  useEffect(() => {
    const host = containerRef.current;if(welcomeTvEnabled){setWelcomeTvReady(false);setWelcomeSelected(false);}
    if (!host) return;

    let disposed = false;
    setFridgeAvailable([]);setFridgeState({fridge:false,freezer:false});setWardrobeLeavesUi([]);setSeatAvailable(false);setSeatPhase('standing');setAudioState('empty');
    let initRafId = 0;
    let cleanupFn: (() => void) | null = null;

    const initScene = () => {
      if (disposed) return;

      const probe = (() => {
        try {
          const c = document.createElement('canvas');
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          if (!gl) return { hasWebGL: false, isSoftwareGl: true };
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param));
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return {
            hasWebGL: true,
            isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
          };
        } catch {
          return { hasWebGL: false, isSoftwareGl: false };
        }
      })();

      if (!probe.hasWebGL) {
        setWebglError(
          'This browser or device does not have WebGL enabled, so the Two Bed apartment 3D view cannot run.'
        );
        return;
      }

      const isSoftwareGl = probe.isSoftwareGl;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isMobile && !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch (e) {
        setWebglError(
          `Could not start WebGL renderer (${e instanceof Error ? e.message : 'unknown error'}).`
        );
        return;
      }

      let flying = false;
      let fp = false;
      let yaw = 0;
      let pitch = 0;
      let currentPreset: InteriorPresetKey = activePreset;
      let ceilMesh: THREE.Object3D | null = null;
      let rafId = 0;
      let swTimerId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let scheduleFrame = (_continuing?: boolean) => {};
      const requestRender = () => {
        scheduleFrame(false);
      };

    const dprMax = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.5, Math.max(0.85, Math.sqrt(2800000 / (innerWidth * innerHeight))));
    renderer.setPixelRatio(dprMax);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    const clipPlane = new THREE.Plane(
      new THREE.Vector3(0, -1, 0),
      sectionHeightRef.current ?? 20
    );
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Narrow direct Dollhouse release, exact supported route only. Explicit zero
    // retains original native renderer; no other speed experiments combine.
    const progressiveRoute=typicalProgressivePreviewRouteEligible(window.location.href,{preset:activePreset,walk:walkMode});
    const progressiveConnection=progressiveRoute?(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection:undefined;
    const progressiveTrial=progressiveRoute&&typicalProgressivePreviewEnabled(window.location.href,{preset:activePreset,walk:walkMode,isMobile,isSoftwareGl,parallelCompile:!!renderer.getContext().getExtension('KHR_parallel_shader_compile'),secureContext:window.isSecureContext,saveData:progressiveConnection?.saveData,effectiveType:progressiveConnection?.effectiveType});
    const progressiveGate=progressiveTrial?createProgressiveQualityGate():null;
    const progressiveView=progressiveTrial?createTypicalGeometryPreview():null;
    const progressiveExpected=progressiveTrial?new Set(TWOBED_FURNISHING_PLACEMENTS.filter(p=>MASTER_ASSET_CATALOG[p.assetKey]?.renderMode==='model'||p.assetKey==='tv_display').map(p=>p.id)):null;
    const progressiveLoaded=new Set<string>(),progressiveOwnedDepth=progressiveTrial?new Set<THREE.Material>():null;let progressivePreparedProof:NativePassProof|null=null,progressivePreparedInput=0,progressiveRootReady=false,progressiveDeadline=0,progressiveTimer=0,progressiveWarmScheduled=false,progressiveFirstRaf=0,progressiveSecondRaf=0,progressiveLastInput=0,progressiveRetryTimer=0,progressiveWarmAttempts=0,progressiveStableToken='',progressiveStableSince=0,progressivePreparedToken='',progressiveLastCheck=0;
    const noteProgressiveInput=(e:Event)=>{if(e.type!=='pointermove'||(e as PointerEvent).buttons!==0)progressiveLastInput=performance.now();};
    if(progressiveTrial){for(const type of ['pointerdown','pointermove','pointerup','keydown','wheel'])window.addEventListener(type,noteProgressiveInput,{capture:true,passive:true});}
    const showProgressive=()=>{
      if(!progressiveGate||disposed)return;
      const stage=progressiveGate.stage,loaded=progressiveLoaded.size,total=progressiveExpected?.size??0,reason=progressiveGate.reason;
      renderer.domElement.dataset.typicalProgressiveQuality=stage;renderer.domElement.dataset.typicalProgressiveSlots=loaded+'/'+total;
      setProgressiveUi({stage,loaded,total,reason});
    };
    const fallbackProgressive=(reason:string)=>{
      if(!progressiveGate||progressiveGate.stockPermitted)return;
      progressiveGate.fallback(reason);progressiveView?.dispose();showProgressive();requestRender();
    };
    if(progressiveGate){progressiveFallbackRef.current=()=>fallbackProgressive('manual-standard-request');showProgressive();}

    scene.background = new THREE.Color(0x18181b);
    const fog = new THREE.FogExp2(0x18181b, 0.008);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.3;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, 1, 0.03, 200);
    const maybePrepareProgressive=()=>{
      if(!progressiveGate||!progressiveExpected||!progressiveGate.previewReturnedAtLeastOnce||progressiveGate.stockPermitted||progressiveGate.stage==='incomplete'||progressiveLoaded.size!==progressiveExpected.size||![...progressiveExpected].every(id=>progressiveLoaded.has(id)))return;
      const now=performance.now();if(progressiveRetryTimer||progressiveWarmScheduled&&!progressivePreparedToken)return;
      if(now-progressiveLastInput<350){progressiveRetryTimer=window.setTimeout(()=>{progressiveRetryTimer=0;requestRender();},Math.ceil(350-(now-progressiveLastInput)));return;}
      if(progressivePreparedToken&&now-progressiveLastCheck<120)return;progressiveLastCheck=now;let token:string;
      try{token=nativeScreenTopology(scene,camera);}catch{renderer.domElement.dataset.typicalProgressiveNative='semantic-snapshot-failed';return;}
      if(progressiveWarmScheduled){
        if(!progressivePreparedToken||progressivePreparedToken===token)return;
        progressiveWarmScheduled=false;progressivePreparedToken='';
      }
      if(progressiveWarmAttempts>=5||now>=progressiveDeadline)return;
      if(progressiveStableToken!==token){progressiveStableToken=token;progressiveStableSince=now;}
      const quiet=Math.max(350-(now-progressiveStableSince),350-(now-progressiveLastInput));
      if(quiet>0){if(!progressiveRetryTimer)progressiveRetryTimer=window.setTimeout(()=>{progressiveRetryTimer=0;requestRender();},Math.ceil(quiet));return;}
      progressiveWarmScheduled=true;progressiveWarmAttempts++;const inputEpoch=progressiveLastInput;
      progressiveFirstRaf=requestAnimationFrame(()=>{progressiveSecondRaf=requestAnimationFrame(()=>{
        if(disposed||progressiveGate.stockPermitted||progressiveGate.stage==='incomplete')return;
        progressiveGate.preparing();showProgressive();
        const yieldToInput=async()=>{
          do{await new Promise<void>(resolve=>window.setTimeout(resolve,20));}while(!disposed&&!progressiveGate.stockPermitted&&progressiveGate.stage!=='incomplete'&&performance.now()<progressiveDeadline&&performance.now()-progressiveLastInput<150);
        };
        if(!interiorRoot||!ceilMesh||ceilingPendantSlots.length!==1||!progressiveOwnedDepth||!welcomeTvEnabled||tvHandles.length!==1){renderer.domElement.dataset.typicalProgressiveNative='native-source-refs-unproven';return;}
        void warmExactTypicalNativePasses({renderer,source:scene,root:interiorRoot,ceiling:ceilMesh,pendant:ceilingPendantSlots[0],camera,ownedDepth:progressiveOwnedDepth,welcomeHandle:tvHandles[0],deadline:progressiveDeadline,alive:()=>!disposed&&!progressiveGate.stockPermitted&&progressiveGate.stage!=='incomplete'&&progressiveLastInput===inputEpoch,yieldToInput,
          onBatch:(pass,done,total)=>{if(!disposed){renderer.domElement.dataset.typicalProgressiveWarm=done+'/'+total;renderer.domElement.dataset.typicalProgressivePass=pass;}}
        }).then(result=>{
          if(disposed||progressiveGate.stockPermitted||progressiveGate.stage==='incomplete')return;
          renderer.domElement.dataset.typicalProgressiveNative=result.reason;renderer.domElement.dataset.typicalProgressiveKeys=String(result.keys.length);renderer.domElement.dataset.typicalProgressiveAttempts=String(progressiveWarmAttempts);
          renderer.domElement.dataset.typicalProgressivePasses=String(Object.keys(result.passes).length);
          if(result.proof){
            progressivePreparedToken=result.proof.topology;
            if(result.proof.rawKeys&&nativePreparedKeysReady(renderer,result.proof.rawKeys)&&progressiveGate.admit(result.proof,nativeScreenTopology(scene,camera))){
              progressivePreparedProof=result.proof;progressivePreparedInput=inputEpoch;requestRender();
            }else {progressivePreparedToken='';progressiveWarmScheduled=false;progressiveStableToken='';requestRender();}
          }
          else if(result.reason==='stale-or-deadline'&&performance.now()<progressiveDeadline&&progressiveWarmAttempts<5){
            progressiveWarmScheduled=false;progressiveStableToken='';if(!progressiveRetryTimer)progressiveRetryTimer=window.setTimeout(()=>{progressiveRetryTimer=0;requestRender();},400);
          }
        },()=>{if(!disposed)renderer.domElement.dataset.typicalProgressiveNative='native-preparation-rejected';});
      });});
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.1;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 1.2;
    controls.maxDistance = 32;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.1;
    controls.panSpeed = 0.9;
    controls.addEventListener('change', requestRender);

    const hemi = new THREE.HemisphereLight(0xffdcb8, 0x8f7458, 0.44);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.1);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 48;
      sunLight.shadow.camera.left = -7.5;
      sunLight.shadow.camera.right = 7.5;
      sunLight.shadow.camera.top = 7.5;
      sunLight.shadow.camera.bottom = -7.5;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const bakeTintUniform = { value: new THREE.Vector3(0.76, 0.76, 0.75) };
    const pointLights: THREE.PointLight[] = [];
    const streetLights: THREE.PointLight[] = [];
    const streetLampGlobeMat = new THREE.MeshStandardMaterial({
      color: 0xffebb8,
      emissive: 0xffb348,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const streetLampGlobeGeo = new THREE.SphereGeometry(0.18, 12, 10);
    for (const [lx, ly, lz] of LAMP_POSITIONS) {
      const globe = new THREE.Mesh(streetLampGlobeGeo, streetLampGlobeMat);
      globe.name = 'ExteriorStreetLamp';
      globe.position.set(lx, ly, lz);
      scene.add(globe);

      const sl = new THREE.PointLight(0xffaa44, 0, 22, 1.45);
      sl.position.set(lx, ly - 0.15, lz);
      sl.castShadow = false;
      scene.add(sl);
      streetLights.push(sl);
    }
    const backdropMaterials: THREE.MeshBasicMaterial[] = [];
    const artMaterials: THREE.MeshBasicMaterial[] = [];

    const texLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const tx = (url: string, srgb: boolean, rep?: number) => {
      const t = texLoader.load(url, () => requestRender());
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = isMobile || isSoftwareGl ? 1 : 8;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
      if (rep) t.repeat.set(rep, rep);
      loadedTextures.push(t);
      return t;
    };

    const streetBackdropTex = tx('/tex/whitworth.jpg', true);
    streetBackdropTex.wrapS = THREE.ClampToEdgeWrapping;
    streetBackdropTex.wrapT = THREE.ClampToEdgeWrapping;
    const canalBackdropTex = getCanalBackdropTexture();
    const mSuffix = isMobile ? '_m' : '';
    const fabTex = {
      d: tx(`/tex/teddy_d${mSuffix}.jpg`, true, 2.2),
      n: tx(`/tex/teddy_n${mSuffix}.jpg`, false, 2.2),
      r: tx(`/tex/teddy_r${mSuffix}.jpg`, false, 2.2),
    };
    const oakTex = {
      n: tx(`/tex/oak_n${mSuffix}.jpg`, false, 3),
      r: tx(`/tex/oak_r${mSuffix}.jpg`, false, 3),
    };

    const carvedDoors: CarvedDoor[] = [];
    const collidableWalls: THREE.Object3D[] = [];
    // Analytic collision volumes (93a975d raycast missed single-sided
    // partition/furniture faces and the Living->Bed2 east gap).
    const walkBoxes=typicalWalkBoxes();
    const ceilingPendantSlots: THREE.Object3D[] = [];
    const interactiveMeshes: THREE.Object3D[] = [];
    const tvHandles: InteractiveTvHandle[] = [];
    let fridge:G13FridgeHandle|null=null;
    let fridgeSafe:readonly G13Compartment[]=[];
    let sofaSlot:THREE.Group|null=null;
    let fridgeSlot:THREE.Group|null=null;
    const measuredAppliances=new Map<string,WalkCollisionBox>();
    const wardrobeLeaves:WardrobeLeaf[]=[];
    const loadedSlots=new Set<string>();
    let wardrobeRevision=0;
    const wardrobeCache=createWardrobeObstacleCache();
    let interiorRoot:THREE.Object3D|null=null;
    const syncWardrobeUi=()=>setWardrobeLeavesUi(wardrobeLeaves.map(l=>({id:l.wardrobeId!,side:l.side,open:l.target>.001})));
    const fridgeObstacleBoxes=()=>walkBoxes.map(o=>measuredAppliances.get(o.id)??o);
    const refreshFridge=()=>{
      if(!fridgeSlot)return;
      if(!fridge)fridge=createG13FridgeHandle(fridgeSlot,r=>extraDisposables.push(r),clipPlane,{fridge:-30*Math.PI/180});
      if(!fridge)return;
      const actualReady=['tb_sofa','tb_bar_stool_0','tb_bar_stool_1'].every(id=>measuredAppliances.has(id));
      fridgeSafe=(['fridge','freezer'] as const).filter(which=>(which==='freezer'||actualReady)&&typicalFridgeSweepBlockers(fridge!,which,fridgeObstacleBoxes()).length===0);
      setFridgeAvailable(fridgeSafe);
    };
    let interactionRevision=0;
    let seatPhaseLocal:SeatPhase='standing';
    let seatRestore:{position:THREE.Vector3;quaternion:THREE.Quaternion;target:THREE.Vector3;fov:number}|null=null;
    let clearSeatForNavigation=()=>{};
    let clearAudioForNavigation=()=>{};
    const updateSeatPhase=(p:SeatPhase)=>{seatPhaseLocal=p;setSeatPhase(p);};
    const lampHandles: InteractiveLampHandle[] = [];
    const curtainHandles: InteractiveCurtainHandle[] = [];
    const extraDisposables: Array<{ dispose: () => void }> = [];
    const downlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffc680,
      emissiveIntensity: 1.8,
      roughness: 0.3,
      metalness: 0.0,
    });
    extraDisposables.push(downlightMat);
    let currentMainLightsOn = true;
    let measureTargets: THREE.Object3D[] = [];
    let hintTimerId = 0;

    let hydrationComplete = false;
    const measureTool = new MeasureTool3D({
      onChange: (snap) => {
        if (!disposed) {
          setMeasureSnapshot(snap);
          if (hydrationComplete) {
            saveMeasures(STORAGE_KEY_TWOBED_MEASURES, measureTool.exportState());
          }
        }
      },
      onRequestRender: requestRender,
    });
    measureTool.setEnabled(measureModeRef.current);
    measureTool.setToolMode(measureToolModeRef.current);
    measureTool.setLockMode(measureLockModeRef.current);
    measureTool.setSnapCorners(measureSnapCornersRef.current);
    const savedMeasures = loadSavedMeasures(STORAGE_KEY_TWOBED_MEASURES);
    if (savedMeasures) measureTool.importState(savedMeasures);
    hydrationComplete = true;
    scene.add(measureTool.group);

    const prepInterior = (root: THREE.Object3D) => {
      interiorRoot=root;
      root.updateMatrixWorld(true);
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) {
          const light = obj as THREE.PointLight;
          if (light.isLight) {
            light.castShadow = false;
            light.color.set(0xffb060);
            light.intensity = 9;
            light.decay = 2;
            light.distance = 4.6;
            pointLights.push(light);
          }
          return;
        }

        if (/^Downlight_/i.test(mesh.name) && !/trim/i.test(mesh.name)) {
          mesh.material = downlightMat;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          return;
        }

        if (/^Ceiling/.test(mesh.name)) {
          ceilMesh = mesh;
        }

        const singleMat = !Array.isArray(mesh.material) ? mesh.material : null;
        const matName = singleMat?.name || '';

        if (/BAKED/.test(mesh.name) || /BAKED/.test(matName)) {
          const origMat = singleMat as THREE.MeshStandardMaterial | null;
          const mp = origMat?.map ?? null;
          if (mp) {
            mp.colorSpace = THREE.SRGBColorSpace;
            mp.anisotropy = isMobile ? 1 : 8;
          }
          const m = new THREE.MeshBasicMaterial({ map: mp, toneMapped: true });
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uTodTint = bakeTintUniform;
            sh.fragmentShader =
              'uniform vec3 uTodTint;\n' +
              sh.fragmentShader.replace(
                '#include <map_fragment>',
                `#include <map_fragment>
                 diffuseColor.rgb*=vec3(0.64,0.59,0.52)*uTodTint;
                 float L=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
                 float hot=smoothstep(0.48,0.88,L);
                 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.82,0.70)*uTodTint*min(L,0.78),hot*0.62);`
              );
          };
          m.customProgramCacheKey = () => 'bake-knee-tod-v2';
          mesh.material = m;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          return;
        }

        if (/^Art_/.test(matName)) {
          const origMat = singleMat as THREE.MeshStandardMaterial | null;
          const mp = origMat?.map ?? null;
          if (mp) {
            mp.colorSpace = THREE.SRGBColorSpace;
            mp.anisotropy = 4;
          }
          const artMat = new THREE.MeshBasicMaterial({
            map: mp,
            color: 0xbab2a6,
            toneMapped: true,
          });
          artMaterials.push(artMat);
          mesh.material = artMat;
          return;
        }

        if (/backdrop/i.test(mesh.name)) {
          const side = resolveWindowBackdropSide(mesh.name);
          remapTwoBedBackdropUVs(mesh, 0.45, 2.78);
          const bdMat = new THREE.MeshBasicMaterial({
            map: side === 'canal' ? canalBackdropTex : streetBackdropTex,
            toneMapped: true,
            side: THREE.DoubleSide,
          });
          backdropMaterials.push(bdMat);
          mesh.material = bdMat;
          return;
        }

        if (/window/i.test(mesh.name) && /glass/i.test(mesh.name)) {
          mesh.material = isSoftwareGl
            ? new THREE.MeshStandardMaterial({
                name: 'Window_glass',
                color: 0xffffff,
                transparent: true,
                opacity: 0.14,
                roughness: 0.06,
                metalness: 0.05,
                envMapIntensity: 0.65,
                depthWrite: false,
                side: THREE.DoubleSide,
              })
            : new THREE.MeshPhysicalMaterial({
                name: 'Window_glass',
                color: 0xf4f9ff,
                transparent: true,
                opacity: 0.14,
                roughness: 0.05,
                metalness: 0.04,
                clearcoat: 1.0,
                clearcoatRoughness: 0.05,
                envMapIntensity: 0.8,
                depthWrite: false,
                side: THREE.DoubleSide,
              });
          return;
        }

        if (singleMat) {
          const mat = singleMat as THREE.MeshStandardMaterial;
          if (/velvet/i.test(matName)) {
            mesh.material = new THREE.MeshPhysicalMaterial({
              name: matName,
              map: fabTex.d,
              normalMap: fabTex.n,
              roughnessMap: fabTex.r,
              color: 0x1c2c4a,
              roughness: 1,
              metalness: 0,
              sheen: 0.78,
              sheenRoughness: 0.6,
              sheenColor: new THREE.Color(0x4b6a96),
              envMapIntensity: 0.22,
            });
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mat.dispose();
            return;
          } else if (/boucle/i.test(matName)) {
            mesh.material = new THREE.MeshPhysicalMaterial({
              name: matName,
              map: fabTex.d,
              normalMap: fabTex.n,
              roughnessMap: fabTex.r,
              color: 0xdccbb4,
              roughness: 1,
              metalness: 0,
              sheen: 0.7,
              sheenRoughness: 0.68,
              sheenColor: new THREE.Color(0xede2d4),
              envMapIntensity: 0.2,
            });
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mat.dispose();
            return;
          } else if (/oak|Floor_light/i.test(matName)) {
            mat.normalMap = oakTex.n;
            mat.roughnessMap = oakTex.r;
            mat.roughness = 1;
            mat.metalness = 0;
            mat.envMapIntensity = 0.26;
            mat.normalScale.set(0.65, 0.65);
            mat.needsUpdate = true;
          } else if (matName === 'TV_screen') {
            mat.color.set(0x101820);
            mat.roughness = 0.14;
            mat.metalness = 0.05;
            mat.envMapIntensity = 0.75;
          } else {
            mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 1, 0.38);
          }
          mesh.castShadow = !/^Ceiling/.test(mesh.name);
          mesh.receiveShadow = !/^Ceiling/.test(mesh.name);
          const phys = mat as unknown as THREE.MeshPhysicalMaterial;
          if ('clearcoat' in phys && phys.clearcoat > 0) {
            phys.clearcoat = 0;
            phys.needsUpdate = true;
          }
        }
      });

      // Carve apartment doors out of baked interior mesh so they swing open/closed cleanly
      let bakedMesh: THREE.Mesh | null = null;
      const byName = root.getObjectByName('BAKED_interior');
      if (byName && (byName as THREE.Mesh).isMesh) {
        bakedMesh = byName as THREE.Mesh;
      } else {
        root.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!bakedMesh && m.isMesh && !/^Ceiling/.test(m.name)) {
            const mat = !Array.isArray(m.material) ? m.material : null;
            if (/BAKED/.test(m.name) || /BAKED/.test(mat?.name || '')) {
              bakedMesh = m;
            }
          }
        });
      }

      if (bakedMesh && bakedMesh.geometry) {
        const srcGeo = bakedMesh.geometry.index
          ? bakedMesh.geometry.toNonIndexed()
          : bakedMesh.geometry;
        const g = new THREE.BufferGeometry();
        const getters = ['getX', 'getY', 'getZ', 'getW'] as const;
        for (const attrName of Object.keys(srcGeo.attributes)) {
          const attr = srcGeo.attributes[attrName];
          const itemSize = attr.itemSize;
          const out = new Float32Array(attr.count * itemSize);
          for (let i = 0; i < attr.count; i++) {
            for (let c = 0; c < itemSize; c++) {
              out[i * itemSize + c] = (
                attr[getters[c]] as (idx: number) => number
              )(i);
            }
          }
          g.setAttribute(attrName, new THREE.BufferAttribute(out, itemSize));
        }
        g.applyMatrix4(bakedMesh.matrixWorld);

        const posAttr = g.attributes.position;
        const triCount = Math.floor(posAttr.count / 3);
        const owner = new Int8Array(triCount).fill(-1);
        const v = new THREE.Vector3();
        const hv = new THREE.Vector3();

        APARTMENT_DOORS.forEach((doorDef, di) => {
          hv.fromArray(doorDef.hinge);
          const c = Math.cos(-doorDef.openRotY);
          const s = Math.sin(-doorDef.openRotY);
          for (let t = 0; t < triCount; t++) {
            if (owner[t] >= 0) continue;
            let ok = true;
            for (let k = 0; k < 3 && ok; k++) {
              v.fromBufferAttribute(posAttr, t * 3 + k).sub(hv);
              const lx = v.x * c + v.z * s;
              const lz = -v.x * s + v.z * c;
              ok =
                lx > -0.012 &&
                lx < doorDef.w + 0.012 &&
                Math.abs(lz) < 0.035 &&
                v.y > 0.004 &&
                v.y < 2.096;
            }
            if (ok) owner[t] = di;
          }
        });

        const buildSubset = (want: number) => {
          const ng = new THREE.BufferGeometry();
          for (const attrName of Object.keys(g.attributes)) {
            const attr = g.attributes[attrName];
            const itemSize = attr.itemSize;
            const arr: number[] = [];
            for (let t = 0; t < triCount; t++) {
              if (owner[t] === want) {
                for (let j = 0; j < 3; j++) {
                  for (let e = 0; e < itemSize; e++) {
                    arr.push(attr.array[(t * 3 + j) * itemSize + e]);
                  }
                }
              }
            }
            ng.setAttribute(attrName, new THREE.BufferAttribute(new Float32Array(arr), itemSize));
          }
          return ng;
        };

        const bakedMat = bakedMesh.material;
        const restMesh = new THREE.Mesh(buildSubset(-1), bakedMat);
        restMesh.name = 'BAKED_interior_rest';
        bakedMesh.parent?.remove(bakedMesh);
        scene.add(restMesh);

        APARTMENT_DOORS.forEach((doorDef, di) => {
          const dg = buildSubset(di);
          const cnt = dg.attributes.position.count / 3;
          if (!cnt) {
            dg.dispose();
            return;
          }
          const pivot = new THREE.Group();
          pivot.position.fromArray(doorDef.hinge);
          dg.translate(-doorDef.hinge[0], -doorDef.hinge[1], -doorDef.hinge[2]);
          const doorMesh = new THREE.Mesh(dg, bakedMat);
          doorMesh.name = doorDef.name;
          doorMesh.userData.doorIdx = di;
          pivot.add(doorMesh);
          scene.add(pivot);
          carvedDoors.push({
            pivot,
            mesh: doorMesh,
            openRotY: doorDef.openRotY,
            closedRotY: doorDef.closedRotY,
            curRotY: doorDef.openRotY,
            open: true,
          });
        });

        g.dispose();
      }

      // Collect collidable wall & furniture meshes
      const nodeByName = new Map<string, THREE.Object3D[]>();
      root.traverse((o) => {
        if (!o.name) return;
        const nodes = nodeByName.get(o.name) ?? [];
        nodes.push(o);
        nodeByName.set(o.name, nodes);
      });
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m !== ceilMesh && !/backdrop/i.test(m.name)) {
          collidableWalls.push(m);
        }
      });

      // Procedural soft furnishings preserved alongside 3D GLB/GLTF catalogue:
      // bedroom area rugs, sofa scatter cushions/throw, and arched-window linen sheers.
      const softGroup = new THREE.Group();
      softGroup.name = 'TwoBed_ProceduralSoftFurnishings';
      root.add(softGroup);

      const trackExtra = <T extends { dispose: () => void }>(d: T): T => {
        extraDisposables.push(d);
        return d;
      };
      const tagAssetSlot = (
        slot: THREE.Group,
        slotId: string,
        assetKey: MasterAssetKey,
        roomLabel: string
      ) => {
        slot.name = `AssetSlot_${slotId}`;
        slot.userData.slotId = slotId;
        slot.userData.assetKey = assetKey;
        slot.userData.roomLabel = roomLabel;
        slot.userData.specTitle = MASTER_ASSET_CATALOG[assetKey].itemName;
        slot.traverse((child) => {
          child.userData.slotId = slotId;
          child.userData.assetKey = assetKey;
          child.userData.roomLabel = roomLabel;
        });
      };

      const rugTex = trackExtra(
        createProceduralRugTexture(isMobile || isSoftwareGl ? 1 : 4, isMobile)
      );
      const rugMat = trackExtra(
        new THREE.MeshStandardMaterial({
          map: rugTex,
          color: 0xe6ddd0,
          roughness: 0.92,
          metalness: 0,
          envMapIntensity: 0.16,
        })
      );
      const rugGeo = trackExtra(new THREE.BoxGeometry(2.1, 0.014, 1.56));
      for (const rugDef of [
        {
          id: 'tb_bed1_rug',
          room: 'Bedroom 1 (Principal)',
          pos: [-2.05, 0.007, -2.65] as const,
          rotY: 0,
        },
        {
          id: 'tb_bed2_rug',
          room: 'Bedroom 2',
          pos: [1.68, 0.007, -3.42] as const,
          rotY: -0.18,
        },
      ]) {
        const slot = new THREE.Group();
        slot.position.set(rugDef.pos[0], rugDef.pos[1], rugDef.pos[2]);
        slot.rotation.y = rugDef.rotY;
        const mesh = new THREE.Mesh(rugGeo, rugMat);
        mesh.receiveShadow = true;
        slot.add(mesh);
        tagAssetSlot(slot, rugDef.id, 'bedroom_area_rug', rugDef.room);
        softGroup.add(slot);
      }

      // Sofa scatter cushions & waffle throw on Living sofa (facing -X)
      const cushionSlot = new THREE.Group();
      const softRecovery = isTwoBedSoftRecoveryRequested(window.location.search);
      // The measured textile coordinates apply only to Sofa_01. Do not flash
      // loose decor during load or paint it on an alternate donor of unknown fit.
      // Without the flag, the live setup (including fallback) is identical.
      cushionSlot.visible = !softRecovery;
      const sofaPlacement = TWOBED_FURNISHING_PLACEMENTS.find((p) => p.id === 'tb_sofa')!;
      cushionSlot.position.set(sofaPlacement.position[0], sofaPlacement.position[1] + TWO_BED_MEASURED_SOFA_DECOR_Y, sofaPlacement.position[2]);
      cushionSlot.rotation.y = sofaPlacement.rotY;
      const cushionGeo = trackExtra(createTwoBedCushionGeometry(0.4, 0.36, 0.13));
      const cushionNavyMat = trackExtra(
        new THREE.MeshPhysicalMaterial({
          map: fabTex.d,
          normalMap: fabTex.n,
          roughnessMap: fabTex.r,
          color: 0x203556,
          roughness: 0.92,
          sheen: 0.7,
          sheenRoughness: 0.65,
          envMapIntensity: 0.2,
        })
      );
      const cushionOchreMat = trackExtra(
        new THREE.MeshPhysicalMaterial({
          map: fabTex.d,
          normalMap: fabTex.n,
          roughnessMap: fabTex.r,
          color: 0xc49563,
          roughness: 0.92,
          sheen: 0.65,
          sheenRoughness: 0.65,
          envMapIntensity: 0.2,
        })
      );
      const cushionDefs = softRecovery
        ? TWO_BED_MEASURED_CUSHIONS.map(({ ochre, ...cDef }) => ({ ...cDef, mat: ochre ? cushionOchreMat : cushionNavyMat }))
        : [
          { x: -0.70, y: 0.18, z: -0.16, ry: 0.16, rx: -0.18, mat: cushionNavyMat },
          { x: -0.30, y: 0.17, z: -0.12, ry: -0.12, rx: -0.22, mat: cushionOchreMat },
          { x: 0.62, y: 0.18, z: -0.18, ry: -0.24, rx: -0.18, mat: cushionNavyMat },
        ];
      for (const cDef of cushionDefs) {
        const cm = new THREE.Mesh(cushionGeo, cDef.mat);
        cm.position.set(cDef.x, cDef.y, cDef.z);
        cm.rotation.set(cDef.rx, cDef.ry, 0);
        cm.castShadow = true;
        cm.receiveShadow = true;
        cushionSlot.add(cm);
      }
      if (softRecovery) {
        const throwMat = trackExtra(cushionNavyMat.clone());
        throwMat.side = THREE.DoubleSide;
        const drapedThrow = new THREE.Mesh(trackExtra(createTwoBedThrowGeometry()), throwMat);
        drapedThrow.position.x = TWO_BED_MEASURED_THROW_X;
        drapedThrow.castShadow = true;
        drapedThrow.receiveShadow = true;
        cushionSlot.add(drapedThrow);
      } else {
        const throwTop = new THREE.Mesh(trackExtra(new THREE.BoxGeometry(0.52, 0.025, 0.62)), cushionNavyMat);
        throwTop.position.set(0.38, 0.02, 0.14);
        throwTop.castShadow = true;
        const throwFront = new THREE.Mesh(trackExtra(new THREE.BoxGeometry(0.52, 0.34, 0.025)), cushionNavyMat);
        throwFront.position.set(0.38, -0.14, 0.45);
        throwFront.castShadow = true;
        cushionSlot.add(throwTop, throwFront);
      }
      tagAssetSlot(cushionSlot, 'tb_sofa_cushions', 'sofa_cushions_throws', 'Living & Dining Room');
      softGroup.add(cushionSlot);

      // Full-height opaque pleated oatmeal-linen blackout curtain pairs covering rectangular + arched transoms (Window_0, Window_2, Window_3)
      const curtainTex = trackExtra(createProceduralCurtainTexture());
      const curtainMat = trackExtra(
        new THREE.MeshStandardMaterial({
          map: curtainTex,
          color: 0xe3dac8,
          transparent: false,
          opacity: 1.0,
          roughness: 0.92,
          side: THREE.DoubleSide,
          envMapIntensity: 0.16,
        })
      );
      const trackMat = trackExtra(
        new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.45, metalness: 0.6 })
      );
      for (const winDef of [
        {
          id: 'tb_curtain_bed1',
          room: 'Bedroom 1 (Principal)',
          center: [-2.49, 1.44, -3.87] as const,
          rotY: 0.148,
          span: 1.5,
          height: 2.66,
        },
        {
          id: 'tb_curtain_bed2',
          room: 'Bedroom 2',
          center: [0.775, 1.44, -4.61] as const,
          rotY: 0.138,
          span: 1.78,
          height: 2.66,
        },
        {
          id: 'tb_curtain_living',
          room: 'Living & Dining Room',
          center: [3.33, 1.44, -1.58] as const,
          rotY: -1.359,
          span: 1.8,
          height: 2.66,
        },
      ]) {
        const panelW = winDef.span * 0.54;
        const cSlot = new THREE.Group();
        cSlot.position.set(winDef.center[0], winDef.center[1], winDef.center[2]);
        cSlot.rotation.y = winDef.rotY;
        const rod = new THREE.Mesh(
          trackExtra(new THREE.BoxGeometry(winDef.span + 0.28, 0.026, 0.028)),
          trackMat
        );
        rod.position.set(0, winDef.height / 2 + 0.015, 0.105);
        cSlot.add(rod);
        const panelGeo = trackExtra(createPleatedCurtainGeometry(panelW, winDef.height, 6));
        const curtainPanels: InteractiveCurtainHandle['panels'] = [];
        for (const side of [-1, 1]) {
          const closedX = side * (winDef.span * 0.25);
          const openX = side * (winDef.span * 0.5 + 0.02);
          const panel = new THREE.Mesh(panelGeo, curtainMat);
          panel.position.set(openX, 0, 0.115);
          panel.scale.x = 0.22;
          panel.castShadow = true;
          panel.receiveShadow = true;
          cSlot.add(panel);
          collidableWalls.push(panel);
          curtainPanels.push({
            mesh: panel,
            closedX,
            openX,
            curFactor: 1,
          });
        }
        tagAssetSlot(cSlot, winDef.id, 'window_blinds_twobed', winDef.room);
        cSlot.userData.interactiveKind = 'curtain';
        cSlot.userData.interactiveId = winDef.id;
        cSlot.traverse((child) => {
          child.userData.interactiveKind = 'curtain';
          child.userData.interactiveId = winDef.id;
        });
        curtainHandles.push({
          id: winDef.id,
          unitId: 'twobed',
          label: `${winDef.room} Curtains`,
          panels: curtainPanels,
          open: true,
        });
        interactiveMeshes.push(cSlot);
        softGroup.add(cSlot);
      }

      const createArtFallback = (dims: readonly [number, number, number]) => {
        const g = new THREE.Group();
        const frame = new THREE.Mesh(
          trackExtra(new THREE.BoxGeometry(dims[0], dims[1], 0.035)),
          trackExtra(new THREE.MeshStandardMaterial({ color: 0x8a6a34, roughness: 0.45, metalness: 0.35 })),
        );
        const canvas = new THREE.Mesh(
          trackExtra(new THREE.PlaneGeometry(dims[0] * 0.86, dims[1] * 0.86)),
          trackExtra(new THREE.MeshStandardMaterial({ color: 0x9db3a8, roughness: 0.9 })),
        );
        canvas.position.z = 0.021;
        g.add(frame, canvas);
        return g;
      };
      // Mount all Two Bed GLB/GLTF refurbishment placements via single-flight normalized loader
      const maxAniso = isMobile || isSoftwareGl ? 1 : 4;
      for (const p of TWOBED_FURNISHING_PLACEMENTS) {
        const spec = MASTER_ASSET_CATALOG[p.assetKey];
        if (!spec || (spec.renderMode === 'procedural' && p.assetKey !== 'tv_display')) continue;
        // Only the typical apartment uses these botanical fallbacks. Keep them
        // visible through the async catalogue queue, and do not replace them with
        // a pot-only alternate if the foliage-bearing model fails to load.
        const plantFallback = isTypicalPlantVariant(p.assetKey)
          ? createTwoBedPlantFallback(p.assetKey, p.targetDimsOverride ?? spec.targetDimsM)
          : p.assetKey === 'wall_art_primary' || p.assetKey === 'wall_art_secondary'
            ? createArtFallback(p.targetDimsOverride ?? spec.targetDimsM)
            : null;
        if (plantFallback) {
          plantFallback.traverse((obj) => {
            obj.userData.assetKey = p.assetKey;
            obj.userData.slotId = p.id;
            obj.userData.roomLabel = p.roomLabel;
          });
        }
        const slot = mountFurnishingSlot({
          slotId: p.id,
          assetKey: p.assetKey,
          parent: root,
          position: p.position,
          rotY: p.rotY,
          scale: p.scale,
          targetDimsOverride: p.targetDimsOverride,
          collidable: p.collidable,
          collidableTargets: collidableWalls,
          clipPlane,
          maxAnisotropy: maxAniso,
          isSoftwareGl,
          roomLabel: p.roomLabel,
          isDisposed: () => disposed,
          proceduralFallback: plantFallback,
          showWirePlaceholderIfNoFallback: spec.renderMode === 'placeholder',
          onLoaded: (loadedSlot, loadedSpec, loadedSize) => {
            if(unitInteractionsEnabled){
              interactionRevision++;wardrobeRevision++;loadedSlots.add(p.id);
              if(p.id==='tb_sofa'&&isMeasuredTwoBedSofa(loadedSlot,loadedSize)){
                sofaSlot=loadedSlot;setSeatAvailable(true);measuredAppliances.set(p.id,placementCollisionBox(p.id,p.position,[loadedSize.x,loadedSize.y,loadedSize.z],p.rotY,1));
              }
              if(p.id==='tb_bar_stool_0'||p.id==='tb_bar_stool_1'){
                if(loadedSize.x>0&&loadedSize.y>0&&loadedSize.z>0)measuredAppliances.set(p.id,placementCollisionBox(p.id,p.position,[loadedSize.x,loadedSize.y,loadedSize.z],p.rotY,1));
              }
              if(p.id==='tb_fridge_freezer')fridgeSlot=loadedSlot;
              if(p.id==='tb_bed1_wardrobe'||p.id==='tb_bed2_wardrobe'){
                const leaves=authoredWardrobeLeaves(loadedSlot,p.id);
                if(leaves){wardrobeLeaves.push(...leaves);syncWardrobeUi();}
              }
              if(['tb_sofa','tb_bar_stool_0','tb_bar_stool_1','tb_fridge_freezer'].includes(p.id))refreshFridge();
            }
            if (plantFallback && !hasCataloguePlantFoliage(loadedSlot)) {
              // The shared loader may fall back to an empty pot. This is an
              // instance-local visibility decision, never a shared asset mutation.
              for (const child of loadedSlot.children) child.visible = child === plantFallback;
            }
            if (softRecovery && p.id === 'tb_sofa') {
              cushionSlot.visible = isMeasuredTwoBedSofa(loadedSlot, loadedSize);
            }
            // Donor is already mounted; retain original fallback on failed loads.
            hideExplicitTwoBedLegacyMeshes(nodeByName, p.replacesTwoBedNodes ?? []);
            if (p.assetKey === 'tv_display') {
              const screenMat = loadedSlot.userData.tvScreenMat as
                | THREE.MeshPhysicalMaterial
                | undefined;
              const ledMat = loadedSlot.userData.tvLedMat as
                | THREE.MeshStandardMaterial
                | undefined;
              if (screenMat) {
                const bounceLight = trackExtra(new THREE.PointLight(0xffcc88, 0, 3.2, 2));
                bounceLight.castShadow = false;
                bounceLight.position.set(0, 0.36, 0.28);
                loadedSlot.add(bounceLight);
                const tvHandle: InteractiveTvHandle = {
                  id: p.id,
                  unitId: 'twobed',
                  label: 'Living Room TV',
                  screenMat,
                  ledMat: ledMat ?? null,
                  bounceLight,
                  channel: 'off',
                };
                applyTvChannelState(tvHandle, 'off');
                tvHandles.push(tvHandle);if(welcomeTvEnabled&&!disposed)setWelcomeTvReady(true);
              }
              interactiveMeshes.push(loadedSlot);
            } else if (
              p.assetKey === 'bedside_lamp' ||
              p.assetKey === 'floor_lamp' ||
              p.assetKey === 'dining_pendant'
            ) {
              const bulbY =
                p.assetKey === 'dining_pendant'
                  ? -Math.min(0.32, loadedSize.y * 0.48)
                  : p.assetKey === 'floor_lamp'
                    ? Math.max(0.8, loadedSize.y * 0.84)
                    : Math.max(0.14, loadedSize.y * 0.72);
              const lampHandle = registerLampInteractiveGroup({
                id: p.id,
                unitId: 'twobed',
                label: `${p.roomLabel} · ${loadedSpec.itemName}`,
                group: loadedSlot,
                bulbLocalPos: [0, bulbY, 0],
                initialOn: p.assetKey === 'dining_pendant' ? currentMainLightsOn : false,
                lightIntensityOn: p.assetKey === 'dining_pendant' ? 4.6 : 3.6,
              });
              trackExtra(lampHandle.bulbMesh.geometry);
              trackExtra(lampHandle.bulbMat);
              lampHandle.shadeMaterials.forEach((s) => trackExtra(s.mat));
              lampHandles.push(lampHandle);
              interactiveMeshes.push(loadedSlot);
            }
            if(progressiveExpected?.has(p.id)){progressiveLoaded.add(p.id);showProgressive();}
            requestRender();
          },
        });
        if (plantFallback) {
          slot.add(plantFallback);
          // Immediate procedural donor is mounted before hiding original greenery.
          hideExplicitTwoBedLegacyMeshes(nodeByName, p.replacesTwoBedNodes ?? []);
        }
        if (p.id === 'tb_dining_pendant') {
          ceilingPendantSlots.push(slot);
        }
      }

      measureTargets = scene.children.filter((obj) => obj !== measureTool.group);
      for (const obj of measureTargets) {
        attachClipPlaneToRoot(obj, clipPlane);
      }
    };

    const applyTimeOfDay = (todKey: TimeOfDayKey, customHour: number | null) => {
      const { effectiveKey, elevDeg, azimDeg } = resolveSolarAngleAndKey(todKey, customHour);
      const tod = TIME_OF_DAY_PRESETS[effectiveKey];
      const elev = (Math.max(8, elevDeg) * Math.PI) / 180;
      const azim = (azimDeg * Math.PI) / 180;
      const dist = 24;
      sunLight.position.set(
        Math.sin(azim) * Math.cos(elev) * dist,
        Math.sin(elev) * dist,
        -Math.cos(azim) * Math.cos(elev) * dist
      );
      sunLight.color.setHex(tod.sunColor);
      sunLight.intensity = tod.sunIntensity;

      hemi.color.setHex(tod.hemiSky);
      hemi.groundColor.setHex(tod.hemiGround);
      hemi.intensity = currentMainLightsOn ? tod.hemiIntensity : tod.hemiIntensity * 0.55;

      scene.environmentIntensity = currentMainLightsOn
        ? tod.envIntensity
        : tod.envIntensity * 0.62;
      (scene.background as THREE.Color).setHex(tod.sceneBg);
      fog.color.setHex(tod.sceneBg);
      renderer.toneMappingExposure = tod.exposure;

      const bakeDim = currentMainLightsOn
        ? 1.0
        : effectiveKey === 'night'
          ? 0.28
          : effectiveKey === 'golden'
            ? 0.48
            : 0.58;
      bakeTintUniform.value.set(
        tod.bakeTint[0] * bakeDim,
        tod.bakeTint[1] * bakeDim,
        tod.bakeTint[2] * bakeDim
      );
      downlightMat.color.setHex(currentMainLightsOn ? 0xfff5e4 : 0x26282c);
      downlightMat.emissiveIntensity = currentMainLightsOn
        ? effectiveKey === 'night'
          ? 2.4
          : effectiveKey === 'golden'
            ? 2.0
            : 1.55
        : 0;
      downlightMat.needsUpdate = true;

      for (const pl of pointLights) {
        pl.color.setHex(tod.pointColor);
        pl.intensity = currentMainLightsOn ? tod.pointIntensity : 0;
      }
      const extLightIntensity = effectiveKey === 'night' ? 18.0 : effectiveKey === 'golden' ? 6.5 : 0;
      const extEmissive = effectiveKey === 'night' ? 3.8 : effectiveKey === 'golden' ? 1.8 : 0;
      streetLampGlobeMat.emissiveIntensity = extEmissive;
      for (const sl of streetLights) {
        sl.intensity = extLightIntensity;
      }
      for (const bd of backdropMaterials) {
        bd.color
          .setHex(tod.backdropTint)
          .multiplyScalar(effectiveKey === 'night' ? 0.62 : effectiveKey === 'golden' ? 0.8 : 0.86);
      }
      const lampsDefaultOn = effectiveKey === 'golden' || effectiveKey === 'night';
      syncLampCircuits(lampHandles,currentMainLightsOn,lampsDefaultOn);
      setLampsOn(accentLampHandles(lampHandles).some((l) => l.on));
      setMainLightsOn(currentMainLightsOn);
      for (const art of artMaterials) {
        art.color.setHex(
          effectiveKey === 'night' ? 0x6e655c : effectiveKey === 'golden' ? 0xb8a48c : 0xbab2a6
        );
      }
      requestRender();
    };

    const gltfLoader = new GLTFLoader();
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);
    const intUrl = isMobile ? '/twobed_v5_m.glb' : '/twobed_v5.glb';

    gltfLoader.load(
      intUrl,
      (gltf) => {
        if (disposed) return;
        scene.add(gltf.scene);
        prepInterior(gltf.scene);
        applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);
        setLoadPct(100);
        if(progressiveGate)progressiveRootReady=true;
        setModelsReady(true);
        setLoadMsg('');
        requestRender();
      },
      (evt) => {
        if (disposed) return;
        if (evt.total) {
          setLoadPct(Math.round((evt.loaded / evt.total) * 100));
        }
      },
      () => {
        if (disposed) return;
        setLoadMsg('Unable to load the Two Bed apartment model.');
      }
    );

    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let animFrameFly = 0;

    const flyTo = (
      v: { p: readonly [number, number, number]; t: readonly [number, number, number]; f: number },
      dur: number,
      done?: () => void
    ) => {
      cancelAnimationFrame(animFrameFly);
      flying = true;
      controls.enabled = false;
      const p0 = camera.position.clone();
      const t0 = controls.target.clone();
      const f0 = camera.fov;
      const p1 = new THREE.Vector3().fromArray(v.p);
      const t1 = new THREE.Vector3().fromArray(v.t);
      const f1 = v.f;
      const st = performance.now();

      const step = () => {
        if (disposed) return;
        const k = Math.min(1, (performance.now() - st) / dur);
        const e = ease(k);
        camera.position.lerpVectors(p0, p1, e);
        controls.target.lerpVectors(t0, t1, e);
        camera.fov = f0 + (f1 - f0) * e;
        camera.updateProjectionMatrix();
        camera.lookAt(controls.target);
        requestRender();
        if (k < 1) {
          animFrameFly = requestAnimationFrame(step);
        } else {
          flying = false;
          requestRender();
          done?.();
        }
      };
      animFrameFly = requestAnimationFrame(step);
    };

    const syncEulerFromCamera = () => {
      const eul = new THREE.Euler(0, 0, 0, 'YXZ').setFromQuaternion(camera.quaternion);
      yaw = eul.y;
      pitch = Math.max(-1.3, Math.min(1.3, eul.x));
    };

    const enterFP = (notify = false) => {
      fp = true;
      controls.enabled = false;
      camera.position.y = Math.min(camera.position.y, 1.55);
      syncEulerFromCamera();
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      if (notify) callbacksRef.current.onWalkModeChange(true);
    };

    const exitFP = (notify = false) => {
      fp = false;
      controls.enabled = true;
      if (notify) callbacksRef.current.onWalkModeChange(false);
    };

    const applyInteriorPreset = (k: InteriorPresetKey) => {
      if(unitInteractionsEnabled)clearSeatForNavigation();if((unitInteractionsEnabled||welcomeTvEnabled)&&k!=='i_living')clearAudioForNavigation();
      currentPreset = k;
      const v = INTERIOR_PRESETS[k];
      if (!v) return;

      if (k === 'interior') {
        exitFP(true);
        flyTo(v, 650, () => {
          controls.enabled = true;
          controls.update();
        });
        return;
      }

      if (fp) {
        const mid = {
          p: [
            (camera.position.x + v.p[0]) / 2,
            2.45,
            (camera.position.z + v.p[2]) / 2,
          ] as const,
          t: v.t,
          f: v.f,
        };
        fp = false;
        flyTo(mid, 280, () => {
          flyTo(v, 500, () => enterFP(true));
        });
      } else {
        flyTo(v, 650, () => enterFP(true));
      }
    };

    const setWalkModeImperative = (wantWalk: boolean) => {
      const isOverview = currentPreset === 'interior';
      // Do not clobber an in-flight preset transition fired alongside state sync
      if (flying && ((wantWalk && !isOverview) || (!wantWalk && isOverview))) {
        return;
      }
      if (wantWalk === fp && !flying) return;
      if (wantWalk) {
        if (isOverview || camera.position.y > 2.8) {
          currentPreset = 'i_living';
          callbacksRef.current.onActivePresetChange?.('i_living');
          flyTo(INTERIOR_PRESETS.i_living, 650, () => enterFP(true));
        } else {
          enterFP(true);
        }
      } else {
        if(unitInteractionsEnabled)clearSeatForNavigation();if(unitInteractionsEnabled||welcomeTvEnabled)clearAudioForNavigation();
        currentPreset = 'interior';
        callbacksRef.current.onActivePresetChange?.('interior');
        exitFP(true);
        flyTo(INTERIOR_PRESETS.interior, 650, () => {
          controls.enabled = true;
          controls.update();
        });
      }
    };

    // Visibility helper so hidden legacy Two Bed meshes replaced by GLBs never block raycasts
    const isObjectVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const showHint = (msg: string) => {
      window.clearTimeout(hintTimerId);
      setDoorHint(msg);
      hintTimerId = window.setTimeout(() => setDoorHint(null), 3200);
    };

    const localTvAudio=createLocalTvAudio({
      createPlayer:()=>new Audio(),createUrl:f=>URL.createObjectURL(f),revokeUrl:u=>URL.revokeObjectURL(u),
      onState:state=>{
        if(disposed)return;setAudioState(state);const channel=state==='playing'?'music':'off';
        for(const tv of tvHandles)if(tv.channel!==channel)applyTvChannelState(tv,channel);
        setTvChannel(channel);requestRender();
        if(state==='error')showHint('Choose a supported local audio file you are authorized to play.');
      }
    });
    const welcomeRoom=TWO_BED_ROOMS.find(r=>r.id==='living')!;
 const inWelcomeRoom=()=>fp&&!flying&&insideWelcomeRoom(camera.position.x,camera.position.z,welcomeRoom.polygonXZ);
 const welcome=welcomeTvEnabled?createWelcomeTv({createPlayer:()=>new Audio(),createUrl:f=>URL.createObjectURL(f),revokeUrl:u=>URL.revokeObjectURL(u),
   onState:state=>{if(disposed)return;setAudioState(state.audio);setWelcomeSelected(state.selected);const channel:TvChannelId=state.powered?'welcome':'off';
   for(const tv of tvHandles)if(tv.channel!==channel)applyTvChannelState(tv,channel);setTvChannel(channel);requestRender();
   if(state.powered&&state.audio==='error')showHint('Welcome TV is on, but the browser could not play the audio. Turn it off and on to retry.');}
 }):null;
 clearAudioForNavigation=()=>{if(welcome?.isPowered())welcome.stop();else if(!welcome)localTvAudio.clear();};
 const welcomeVisibility=()=>{if(document.hidden)clearAudioForNavigation()};
 if(welcome)document.addEventListener('visibilitychange',welcomeVisibility);
    const onAudioContextLoss=()=>{if(welcome)welcome.stop();else localTvAudio.clear()};
    if(unitInteractionsEnabled||welcomeTvEnabled){renderer.domElement.addEventListener('webglcontextlost',onAudioContextLoss);window.addEventListener('pagehide',onAudioContextLoss);}
    const useLocalTv=()=>!welcomeTvEnabled&&unitInteractionsEnabled&&currentPreset==='i_living'&&fp;
    const cycleActiveTv = () => {
 if(welcome){if(!inWelcomeRoom()){showHint('Walk into the living room to use its Welcome TV.');return;}if(!tvHandles.length){showHint('TV is still loading. Try again when available.');return;}void welcome.toggle();return;}
      if(useLocalTv()){
        if(localTvAudio.getState()==='empty'||localTvAudio.getState()==='error'){showHint('Choose an authorized local audio file before pressing TV.');return;}
        void localTvAudio.toggle();return;
      }
      if (!tvHandles.length) return;
      const nextCh = nextTvChannel(tvHandles[0].channel);
      for (const t of tvHandles) applyTvChannelState(t, nextCh);
      setTvChannel(nextCh);
      requestRender();
      showHint(`TV · ${TV_CHANNEL_LABELS[nextCh]}`);
    };

    const toggleActiveLamps = () => {
      const accents=accentLampHandles(lampHandles);
      if (!accents.length) return;
      const nextOn = !accents.some((l) => l.on);
      for (const l of accents) {
        l.manualOverride = true;
        applyLampState(l, nextOn);
      }
      setLampsOn(nextOn);
      requestRender();
      showHint(`Apartment lamps turned ${nextOn ? 'on' : 'off'}`);
    };

    const toggleMainLights = () => {
      currentMainLightsOn = !currentMainLightsOn;
      applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);
      showHint(`Main ceiling lights turned ${currentMainLightsOn ? 'on' : 'off'}`);
    };

    const toggleCurtains = () => {
      if (!curtainHandles.length) return;
      const nextOpen = !curtainHandles.some((c) => c.open);
      for (const c of curtainHandles) applyCurtainState(c, nextOpen);
      setCurtainsOpen(nextOpen);
      requestRender();
      showHint(`Apartment curtains ${nextOpen ? 'drawn open' : 'completely closed'}`);
    };

    const toggleFridge=(which:G13Compartment)=>{
      if(!unitInteractionsEnabled||!fridge||!fridgeSafe.includes(which)||!fp||flying||currentPreset!=='i_kitchen'||measureModeRef.current||inspectModeRef.current||sectionHeightRef.current!==null||seatPhaseLocal!=='standing')return;
      // Do not operate remotely or while the walker occupies the full reserved sweep.
      const center=fridge.body.getWorldPosition(new THREE.Vector3());
      if(Math.hypot(camera.position.x-center.x,camera.position.z-center.z)>3.2||!fridge.sweepClear(which,camera.position,.36)){
        showHint('Step clear of the '+which+' door swing.');return;
      }
      if(typicalFridgeSweepBlockers(fridge,which,fridgeObstacleBoxes()).length){showHint('This door swing is blocked by nearby furniture.');return;}
      fridge.setOpen(which,!fridge.open[which]);setFridgeState({...fridge.open});interactionRevision++;requestRender();
    };
    const wardrobeId=()=>currentPreset==='i_bed1'?'tb_bed1_wardrobe':currentPreset==='i_bed2'?'tb_bed2_wardrobe':null;
    const wardrobeObstacles=(leaf:WardrobeLeaf,refresh=false)=>wardrobeCache(leaf.wardrobeId+':'+leaf.side,wardrobeRevision,()=>{
      const owner=leaf.pivot.parent;
      const own=(o:THREE.Object3D)=>{for(let q:THREE.Object3D|null=o;q;q=q.parent)if(q===owner)return true;return false;};
      const result:WardrobeObstacle[]=[],seen=new Set<THREE.Object3D>();
      const consider=(o:THREE.Object3D)=>{o.traverse(m=>{if(m instanceof THREE.Mesh&&!seen.has(m)&&!own(m)&&isObjectVisible(m)){seen.add(m);result.push(wardrobeMeshObstacle(m));}});};
      collidableWalls.forEach(consider);carvedDoors.forEach(d=>consider(d.mesh));
      const room=leaf.wardrobeId==='tb_bed1_wardrobe'?'tb_bed1_':'tb_bed2_';
      interiorRoot?.traverse(o=>{if(o.name.startsWith('AssetSlot_'+room))consider(o);});
      // Reserve pending furniture by its existing conservative placement volume.
      for(const b of walkBoxes.filter(o=>o.id.startsWith(room)&&o.id!==leaf.wardrobeId)){
        if(loadedSlots.has(b.id))continue;
        const min=b.minY??0,max=b.maxY??2.5,co=Math.cos(b.rotY??0),si=Math.sin(b.rotY??0);
        result.push(new OBB(new THREE.Vector3(b.cx,(min+max)/2,b.cz),new THREE.Vector3(b.hx,(max-min)/2,b.hz),new THREE.Matrix3().set(co,0,si,0,1,0,-si,0,co)));
      }
      return result;
    },refresh);
    const toggleWardrobe=(side:WardrobeSide)=>{
      if(!unitInteractionsEnabled||!fp||flying||seatPhaseLocal!=='standing'||measureModeRef.current||inspectModeRef.current||sectionHeightRef.current!==null)return;
      const id=wardrobeId(),leaf=wardrobeLeaves.find(l=>l.wardrobeId===id&&l.side===side);if(!leaf)return;
      const origin=leaf.pivot.getWorldPosition(new THREE.Vector3());if(Math.hypot(origin.x-camera.position.x,origin.z-camera.position.z)>3.2){showHint('Move nearer the wardrobe.');return;}
      const obstacles=wardrobeObstacles(leaf,true),target=leaf.target>.001?0:availableWardrobeAngle(leaf,obstacles,camera.position);
      if((leaf.target<=.001&&target===0)||!wardrobeSweepClear(leaf,target,obstacles,camera.position)){showHint('Wardrobe door needs clearance. Step back or move away.');return;}
      leaf.target=target;syncWardrobeUi();requestRender();
    };
    const wardrobeWalkBoxes=()=>{
      const boxes:WalkCollisionBox[]=[];
      for(const leaf of wardrobeLeaves){if(leaf.angle<.001&&leaf.target<.001)continue;const b=new THREE.Box3().setFromObject(leaf.pivot),c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3());boxes.push({id:leaf.wardrobeId+leaf.side,cx:c.x,cz:c.z,hx:size.x/2+.005,hz:size.z/2+.005,minY:b.min.y,maxY:b.max.y});}
      return boxes;
    };
    // Interactive pick (Door, TV, Lamp, or Curtain)
    const interactiveRay = new THREE.Raycaster();
    const interactAt = (ndcX: number, ndcY: number, maxDist: number, doorsOnly = false) => {
      interactiveRay.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const targets = doorsOnly
        ? collidableWalls.concat(carvedDoors.map((d) => d.mesh))
        : [...collidableWalls, ...carvedDoors.map((d) => d.mesh), ...interactiveMeshes,...(fridge?.body.visible?[fridge.body]:[])];
      const hits = interactiveRay.intersectObjects(targets, true);
      if(unitInteractionsEnabled&&!doorsOnly&&fp&&!flying&&seatPhaseLocal==='standing'){
        const hit=hits.find(h=>isObjectVisible(h.object));if(hit&&hit.distance<=Math.min(maxDist,3.2)){
          for(let o:THREE.Object3D|null=hit.object;o;o=o.parent){
            if(fridge&&fridge.original.includes(o as THREE.Mesh)&&currentPreset==='i_kitchen'){
              const local=fridge.body.worldToLocal(hit.point.clone());const compartment=local.y>=1.21?'freezer':'fridge';
              if(fridgeSafe.includes(compartment)){toggleFridge(compartment);return true;}
            }
            if(fridge&&currentPreset==='i_kitchen'&&(o===fridge.doors.fridge||o===fridge.doors.freezer)){
              const compartment=o===fridge.doors.fridge?'fridge':'freezer';if(fridgeSafe.includes(compartment)){toggleFridge(compartment);return true;}
            }
            const l=wardrobeLeaves.find(l=>l.pivot===o&&l.wardrobeId===wardrobeId());if(l){toggleWardrobe(l.side);return true;}
          }
        }
      }
      const resolved = resolveInteractiveHit(hits, isObjectVisible, maxDist);
      if (!resolved) return false;

      if (resolved.kind === 'door') {
        if(flying||seatPhaseLocal!=='standing')return false;
        const door = carvedDoors[resolved.doorIdx];
        if (door) {
          door.open = !door.open;
          requestRender();
          showHint(`${door.mesh.name.replace('Door_', '')} door ${door.open ? 'opened' : 'closed'}`);
          return true;
        }
        return false;
      }

      if (doorsOnly) return false;

      if (resolved.kind === 'tv') {
        cycleActiveTv();
        return true;
      } else if (resolved.kind === 'lamp') {
        const lamp = lampHandles.find((l) => l.id === resolved.interactiveId);
        if (lamp) {
          if(isMainCeilingLamp(lamp)){toggleMainLights();return true;}
          lamp.manualOverride = true;
          applyLampState(lamp, !lamp.on);
          setLampsOn(accentLampHandles(lampHandles).some((l) => l.on));
          requestRender();
          showHint(`${lamp.label} turned ${lamp.on ? 'on' : 'off'}`);
          return true;
        }
      } else if (resolved.kind === 'curtain') {
        const curtain = curtainHandles.find((c) => c.id === resolved.interactiveId);
        if (curtain) {
          applyCurtainState(curtain, !curtain.open);
          setCurtainsOpen(curtainHandles.some((c) => c.open));
          requestRender();
          showHint(`${curtain.label} ${curtain.open ? 'drawn open' : 'completely closed'}`);
          return true;
        }
      }

      return false;
    };

    // Wall & closed-door raycast collision at knee (0.5m) & chest (1.2m) height
    const colRay = new THREE.Raycaster();
    const rayOrigin = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const closedDoorMeshCache: THREE.Object3D[] = [];
    const hasSolidHit = (hits: THREE.Intersection[]): boolean => {
      for (let i = 0; i < hits.length; i++) {
        if (!isObjectVisible(hits[i].object)) continue;
        const mat = !Array.isArray((hits[i].object as THREE.Mesh).material)
          ? ((hits[i].object as THREE.Mesh).material as THREE.Material)
          : null;
        if (!mat || mat.opacity !== 0.14) return true;
      }
      return false;
    };
    const blocked = (dx: number, dz: number): boolean => {
      if (walkMoveBlocked(camera.position.x, camera.position.z, dx, dz, unitInteractionsEnabled?[...walkBoxes,...typicalFridgeWalkBoxes(fridge),...wardrobeWalkBoxes()]:walkBoxes, 0.34, 0)) return true;
      const len = Math.hypot(dx, dz);
      if (len < 1e-5) return false;
      rayDir.set(dx / len, 0, dz / len);
      closedDoorMeshCache.length = 0;
      for (let i = 0; i < carvedDoors.length; i++) {
        if (!carvedDoors[i].open) closedDoorMeshCache.push(carvedDoors[i].mesh);
      }
      for (const hY of [0.25, 0.75, 1.25, 1.58]) {
          for(const side of [-0.22,0,0.22]) {
        rayOrigin.set(camera.position.x - side*rayDir.z, hY, camera.position.z + side*rayDir.x);
        colRay.set(rayOrigin, rayDir);
        colRay.far = len + (side===0 ? 0.38 : 0.30);
        if (hasSolidHit(colRay.intersectObjects(collidableWalls, false))) return true;
        if (
          closedDoorMeshCache.length > 0 &&
          hasSolidHit(colRay.intersectObjects(closedDoorMeshCache, false))
        ) {
          return true;
        }
      }
          }
      return false;
    };

    const seatBoxes=()=>[...walkBoxes,...typicalFridgeWalkBoxes(fridge),...wardrobeWalkBoxes()];
    const actualSeatRayClear=(from:SeatPoint,to:SeatPoint)=>{
      if(!sofaSlot)return false;
      const dx=to[0]-from[0],dz=to[2]-from[2],len=Math.hypot(dx,dz);if(len<1e-5)return true;
      const excludes=(obj:THREE.Object3D)=>{let cur:THREE.Object3D|null=obj;while(cur){if(cur===sofaSlot)return true;cur=cur.parent;}return false;};
      const targets=[...collidableWalls.filter(o=>!excludes(o)),...carvedDoors.map(d=>d.mesh)];
      const ray=new THREE.Raycaster(),dir=new THREE.Vector3(dx/len,0,dz/len),origin=new THREE.Vector3();
      ray.far=len+.34;
      for(const height of [.25,.75,1.25,1.58])for(const side of [-.22,0,.22]){
        origin.set(from[0]-side*dir.z,height,from[2]+side*dir.x);ray.set(origin,dir);
        if(hasSolidHit(ray.intersectObjects(targets,false)))return false;
      }
      return true;
    };
    const seatSweepClear=(from:SeatPoint,to:SeatPoint)=>{
      const obstacles=seatBoxes().filter(o=>o.id!=='tb_sofa');
      return seatPathClear(from,to,obstacles,0)&&seatPathClear(to,from,obstacles,0)&&seatSegmentExtraClearance(from,to,obstacles,0)>=SEAT_ARC_MIN_EXTRA_CLEARANCE_M&&actualSeatRayClear(from,to)&&actualSeatRayClear(to,from);
    };
    const seatInputClear=()=>{
      for(const k of Object.keys(keys))keys[k]=false;
      joyVectorRef.current={x:0,y:0};turnRateRef.current=0;velX=velZ=0;fpPts.clear();pinch0=0;tapTracker.reset();
    };
    clearSeatForNavigation=()=>{
      if(seatPhaseLocal==='standing')return;
      cancelAnimationFrame(animFrameFly);flying=false;seatRestore=null;seatInputClear();updateSeatPhase('standing');
    };
    const seatFlight=(target:{position:THREE.Vector3;quaternion:THREE.Quaternion;target:THREE.Vector3;fov:number},phase:SeatPhase,done:()=>void)=>{
      const origin={position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:controls.target.clone(),fov:camera.fov};
      const started=performance.now(),initialRevision=interactionRevision;let revision=initialRevision;
      updateSeatPhase(phase);flying=true;seatInputClear();
      const step=()=>{
        if(disposed)return;
        if(revision!==interactionRevision){
          revision=interactionRevision;
          if(!seatSweepClear(origin.position.toArray(),target.position.toArray())){
            flying=false;updateSeatPhase('seated');syncEulerFromCamera();showHint('Seat path changed. Stand only when the path is clear.');requestRender();return;
          }
        }
        const t=Math.min(1,(performance.now()-started)/520),k=ease(t);
        camera.position.lerpVectors(origin.position,target.position,k);camera.quaternion.copy(origin.quaternion).slerp(target.quaternion,k);controls.target.lerpVectors(origin.target,target.target,k);camera.fov=origin.fov+(target.fov-origin.fov)*k;camera.updateProjectionMatrix();requestRender();
        if(t<1)animFrameFly=requestAnimationFrame(step);else{camera.position.copy(target.position);camera.quaternion.copy(target.quaternion);controls.target.copy(target.target);camera.fov=target.fov;camera.updateProjectionMatrix();flying=false;syncEulerFromCamera();seatInputClear();done();}
      };animFrameFly=requestAnimationFrame(step);
    };
    const toggleSeat=()=>{
      if(!unitInteractionsEnabled||!sofaSlot||!fp||flying||currentPreset!=='i_living'||measureModeRef.current||inspectModeRef.current||sectionHeightRef.current!==null)return;
      if(carvedDoors.some(d=>Math.abs(d.curRotY-(d.open?d.openRotY:d.closedRotY))>.002)||fridge?.transitionBoxes().length||wardrobeLeaves.some(l=>Math.abs(l.target-l.angle)>.001)){showHint('Wait for moving doors to stop.');return;}
      if(seatPhaseLocal==='seated'&&seatRestore){
        const restore=seatRestore;if(!seatSweepClear(camera.position.toArray(),restore.position.toArray())){showHint('Standing path is blocked.');return;}
        seatFlight(restore,'rising',()=>{seatRestore=null;updateSeatPhase('standing');requestRender();});return;
      }
      if(seatPhaseLocal!=='standing')return;
      const from=camera.position.toArray(),p=typicalSeatPlan(sofaSlot,from,seatBoxes());
      if(!p||!seatSweepClear(from,p)){showHint('Move to the clear front corner of the sofa, then try again.');return;}
      seatRestore={position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:controls.target.clone(),fov:camera.fov};
      const position=new THREE.Vector3().fromArray(p),target=new THREE.Vector3(.64,1.04,.15);
      const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(position,target,camera.up));
      seatFlight({position,quaternion:q,target,fov:camera.fov},'sitting',()=>{updateSeatPhase('seated');requestRender();});
    };
    // Keyboard WASD / Arrow keys + E to toggle door + M/Esc for measure
    const keys: Record<string, boolean> = {};
    const hudReleasedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if(hudReleasedKeys.has(e.code)){if(e.repeat)return;hudReleasedKeys.delete(e.code);}
      if (hudHiddenRef.current && ['KeyM','KeyI','Enter','Escape'].includes(e.code)) return;
      keys[e.code] = true;
      if (e.code === 'KeyE' && !flying && seatPhaseLocal==='standing' && fp && !measureModeRef.current && !inspectModeRef.current) {
        interactAt(0, 0, 3.2, false);
      } else if (e.code === 'KeyM') {
        callbacksRef.current.onMeasureModeChange(!measureModeRef.current);
      } else if (e.code === 'KeyI') {
        callbacksRef.current.onInspectModeChange(!inspectModeRef.current);
      } else if (e.code === 'Enter' && measureModeRef.current && measureToolModeRef.current === 'area') {
        measureTool.completeAreaPolygon();
      } else if (e.code === 'Escape') {
        if (measureModeRef.current) {
          if (!measureTool.cancelActive()) {
            measureTool.undoLast();
          }
        } else if (inspectModeRef.current) {
          callbacksRef.current.onInspectModeChange(false);
        }
      }
      if (fp) requestRender();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      hudReleasedKeys.delete(e.code);
    };
    const tapTracker = createSceneTapTracker();
    const onWindowBlur = () => {
      tapTracker.reset();
      fpPts.clear();
      pinch0 = 0;
      for (const k of Object.keys(keys)) keys[k] = false;
      turnRateRef.current = 0;
      joyVectorRef.current = { x: 0, y: 0 };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('interior-plan-dialog-open', onWindowBlur);
    const onHudReset = () => {
      const ids = [...fpPts.keys()];
      for(const key of Object.keys(keys))if(keys[key])hudReleasedKeys.add(key);
      onWindowBlur();
      for(const id of ids) if(renderer.domElement.hasPointerCapture(id)) {
        try{renderer.domElement.releasePointerCapture(id);}catch{/* already released */}
      }
      velX=0;velZ=0;
      measureTool.clearHover();
      requestRender();
    };
    window.addEventListener(INTERIOR_HUD_RESET_EVENT,onHudReset);

    // Drag-to-look & click-to-toggle doors / measure points & wheel/pinch zoom
    const fpPts = new Map<number, [number, number]>();
    let pinch0 = 0;
    let fov0 = 70;
    let lastMeasureHoverAt = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      tapTracker.down(e);
      if (fp) {
        fpPts.set(e.pointerId, [e.clientX, e.clientY]);
        renderer.domElement.setPointerCapture(e.pointerId);
        if (fpPts.size === 2) {
          const pts = [...fpPts.values()];
          pinch0 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
          fov0 = camera.fov;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      tapTracker.move(e);
      if (!hudHiddenRef.current && measureModeRef.current && e.pointerType !== 'touch' && e.buttons === 0 && !flying && fpPts.size === 0) {
        const now = performance.now();
        if (now - lastMeasureHoverAt >= 28 && measureTargets.length) {
          lastMeasureHoverAt = now;
          const r = renderer.domElement.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            measureTool.updateHover(
              ((e.clientX - r.left) / r.width) * 2 - 1,
              -((e.clientY - r.top) / r.height) * 2 + 1,
              camera,
              measureTargets,
              true
            );
          }
        }
      }

      if (!fp || !fpPts.has(e.pointerId)||seatPhaseLocal==='sitting'||seatPhaseLocal==='rising') return;
      const prev = fpPts.get(e.pointerId)!;
      if (fpPts.size === 1) {
        const s = (0.0062 * camera.fov) / 70;
        yaw += (e.clientX - prev[0]) * s;
        pitch = Math.max(-1.32, Math.min(1.32, pitch + (e.clientY - prev[1]) * s));
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        requestRender();
      }
      fpPts.set(e.pointerId, [e.clientX, e.clientY]);
      if (fpPts.size === 2 && pinch0 > 0) {
        const pts = [...fpPts.values()];
        const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        camera.fov = Math.max(30, Math.min(95, (fov0 * pinch0) / d));
        camera.updateProjectionMatrix();
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (tapTracker.up(e) && !flying && !(hudHiddenRef.current&&(measureModeRef.current||inspectModeRef.current))) {
        const r = renderer.domElement.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 &&
            e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          const ndcX = ((e.clientX - r.left) / r.width) * 2 - 1;
          const ndcY = -((e.clientY - r.top) / r.height) * 2 + 1;
          if (measureModeRef.current && measureTargets.length) {
            measureTool.handleClick(ndcX, ndcY, camera, measureTargets, true);
          } else if (inspectModeRef.current && measureTargets.length) {
            const spec = inspectAtNdc({
              space: 'interior',
              ndcX,
              ndcY,
              camera,
              targets: measureTargets,
            });
            setInspectSpec(spec);
          if (!spec) showHint('No specification here. Try a wall, door or window.');
          } else {
            interactAt(ndcX, ndcY, fp ? 12 : 45, false);
          }
        }
      }
      fpPts.delete(e.pointerId);
      if (fpPts.size < 2) pinch0 = 0;
    };

    const onPointerCancel = (e: PointerEvent) => {
      tapTracker.cancel(e.pointerId);
      fpPts.delete(e.pointerId);
      if (fpPts.size < 2) pinch0 = 0;
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (!renderer.domElement.hasPointerCapture(e.pointerId)) onPointerCancel(e);
      if (measureModeRef.current) {
        measureTool.clearHover();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!fp||seatPhaseLocal==='sitting'||seatPhaseLocal==='rising') return;
      e.preventDefault();
      camera.fov = Math.max(30, Math.min(95, camera.fov * (1 + Math.sign(e.deltaY) * 0.08)));
      camera.updateProjectionMatrix();
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('lostpointercapture', onPointerCancel);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const resize = () => {
      if (!host || disposed) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      requestRender();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // Initial Dollhouse / preset framing
    const initCam = INTERIOR_PRESETS[activePreset] || INTERIOR_PRESETS.interior;
    camera.position.fromArray(initCam.p);
    controls.target.fromArray(initCam.t);
    camera.fov = initCam.f;
    camera.updateProjectionMatrix();
    controls.update();
    if (walkMode || activePreset !== 'interior') {
      if (activePreset === 'interior' && walkMode) {
        setWalkModeImperative(true);
      } else if (activePreset !== 'interior') {
        enterFP(true);
      }
    }

    applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);

    sceneApiRef.current = {
      applyInteriorPreset,
      setWalkMode: setWalkModeImperative,
      applyTimeOfDay,
      setSectionHeight: (heightM: number | null) => {
        clipPlane.constant = heightM ?? 20;
        requestRender();
      },
      turnBy: (yawDeltaRad: number) => {
        if (!fp||seatPhaseLocal==='sitting'||seatPhaseLocal==='rising') return;
        yaw += yawDeltaRad;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        requestRender();
      },
      toggleNearestDoor: () => {
        if (fp&&!flying&&seatPhaseLocal==='standing') interactAt(0, 0, 3.2, true);
      },
      cycleActiveTv,toggleFridge,toggleWardrobe,toggleSeat,
      selectAudio:file=>{if(welcome&&inWelcomeRoom())welcome.select(file);else if(useLocalTv())localTvAudio.select(file);},clearAudio:()=>{if(welcome)welcome.clearSelection();else localTvAudio.clear()},
      toggleActiveLamps,
      toggleMainLights,
      toggleCurtains,
      pokeWalk: () => {
        if (fp) requestRender();
      },
      setMeasureEnabled: (on: boolean) => {
        measureTool.setEnabled(on);
      },
      setMeasureToolMode: (mode: MeasureToolMode) => {
        measureTool.setToolMode(mode);
      },
      setMeasureLockMode: (mode: MeasureLockMode) => {
        measureTool.setLockMode(mode);
      },
      setMeasureSnapCorners: (snap: boolean) => {
        measureTool.setSnapCorners(snap);
      },
      completeMeasureArea: () => {
        measureTool.completeAreaPolygon();
      },
      undoMeasure: () => {
        measureTool.undoLast();
      },
      removeMeasureSegment: (id: string) => {
        measureTool.removeSegment(id);
      },
      removeMeasureArea: (id: string) => {
        measureTool.removeArea(id);
      },
      clearMeasures: () => {
        measureTool.clearAll();
      },
      syncMeasureLabels: () => {
        measureTool.syncLabelPositions(
          camera,
          host.clientWidth,
          host.clientHeight,
          labelDomMapRef.current
        );
      },
    };

    const fw = new THREE.Vector3();
    const rt = new THREE.Vector3();
    const mv = new THREE.Vector3();
    const mapDir = new THREE.Vector3();
    let velX = 0;
    let velZ = 0;
    let loopActive = false;
    let prevTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) {
        loopActive = false;
        return;
      }
      const rawDt = (now - prevTime) / 1000;
      prevTime = now;
      const dt = loopActive ? Math.min(0.14, Math.max(0.004, rawDt)) : 0.016;
      const cosmeticDt = loopActive
        ? Math.min(0.65, Math.max(0.016, rawDt))
        : isSoftwareGl
          ? 0.45
          : 0.05;
      loopActive = true;
      let keepLooping = false;

      if (!flying) {
        if (fp) {
          if (turnRateRef.current !== 0) {
            yaw += turnRateRef.current * dt;
            camera.rotation.set(pitch, yaw, 0, 'YXZ');
            keepLooping = true;
          }

          camera.getWorldDirection(fw);
          fw.y = 0;
          fw.normalize();
          rt.set(-fw.z, 0, fw.x);
          mv.set(0, 0, 0);

          if (keys.KeyW || keys.ArrowUp) mv.add(fw);
          if (keys.KeyS || keys.ArrowDown) mv.sub(fw);
          if (keys.KeyD || keys.ArrowRight) mv.add(rt);
          if (keys.KeyA || keys.ArrowLeft) mv.sub(rt);

          const j = joyVectorRef.current;
          mv.addScaledVector(fw, -j.y).addScaledVector(rt, j.x);

          const rawMag = Math.min(1, mv.length());
          let targetVx = 0;
          let targetVz = 0;
          if (rawMag >= 0.03 && seatPhaseLocal==='standing') {
            const sprintMult = keys.ShiftLeft || keys.ShiftRight ? 1.5 : 1.0;
            const easedMag = 0.48 + 0.52 * Math.pow(rawMag, 0.78);
            const speed = 3.2 * sprintMult * easedMag;
            mv.normalize();
            targetVx = mv.x * speed;
            targetVz = mv.z * speed;
          }

          const accelLambda = rawMag >= 0.03 ? 22 : 16;
          velX = THREE.MathUtils.damp(velX, targetVx, accelLambda, dt);
          velZ = THREE.MathUtils.damp(velZ, targetVz, accelLambda, dt);

          if(seatPhaseLocal!=='standing')velX=velZ=0;
          const speedSq = velX * velX + velZ * velZ;
          if (seatPhaseLocal==='standing'&&(rawMag >= 0.03 || speedSq > 0.0004)) {
            const stepX = velX * dt;
            const stepZ = velZ * dt;
            if (!blocked(stepX, 0)) {
              camera.position.x += stepX;
            } else if (!blocked(stepX * 0.45, 0)) {
              camera.position.x += stepX * 0.45;
              velX *= 0.4;
            } else {
              velX = 0;
            }
            if (!blocked(0, stepZ)) {
              camera.position.z += stepZ;
            } else if (!blocked(0, stepZ * 0.45)) {
              camera.position.z += stepZ * 0.45;
              velZ *= 0.4;
            } else {
              velZ = 0;
            }
            keepLooping = true;
          } else {
            velX = 0;
            velZ = 0;
          }
        } else if (controls.enabled && controls.enableDamping) {
          velX = 0;
          velZ = 0;
          if (controls.update()) keepLooping = true;
        }
      } else {
        velX = 0;
        velZ = 0;
      }

      if(welcome?.isPowered()&&!inWelcomeRoom())welcome.stop();
      if(fridge){const movement=fridge.advance(cosmeticDt,fp?camera.position:null);if(movement.continuing)keepLooping=true;if(movement.completed)interactionRevision++;}
      for(const leaf of wardrobeLeaves){
        const diff=leaf.target-leaf.angle;if(Math.abs(diff)<.0001)continue;
        const next=leaf.angle+Math.sign(diff)*Math.min(Math.abs(diff),Math.min(cosmeticDt,.06)*2.8);
        if(!wardrobeSweepClear(leaf,next,wardrobeObstacles(leaf),fp?camera.position:null)){leaf.target=leaf.angle;syncWardrobeUi();showHint('Step clear of the wardrobe door.');continue;}
        setWardrobeAngle(leaf,next);interactionRevision++;keepLooping=true;
      }
      // Smoothly animate hinged interior doors & window curtains
      for (const door of carvedDoors) {
        const tg = door.open ? door.openRotY : door.closedRotY;
        const diff = tg - door.curRotY;
        if (Math.abs(diff) > 0.002) {
          door.curRotY += diff * Math.min(1, cosmeticDt * 7);
          door.pivot.rotation.y = door.curRotY;if(unitInteractionsEnabled){interactionRevision++;wardrobeRevision++;}
          keepLooping = true;
        }
      }

      if (animateCurtains(curtainHandles, cosmeticDt)) {
        keepLooping = true;
      }

      const showCeil = !(
        currentPreset === 'interior' ||
        camera.position.y >= 2.95 ||
        sectionHeightRef.current !== null
      );
      if (ceilMesh) ceilMesh.visible = showCeil;
      for (const pSlot of ceilingPendantSlots) {
        pSlot.visible = showCeil;
      }

      measureTool.group.visible = !hudHiddenRef.current;
      let drewProgressive=false;
      if(progressiveGate?.stockPermitted&&progressiveGate.stage==='preparing'){
        let valid=false;try{valid=!!progressivePreparedProof?.rawKeys&&progressivePreparedInput===progressiveLastInput&&progressivePreparedProof.topology===nativeScreenTopology(scene,camera)&&nativePreparedKeysReady(renderer,progressivePreparedProof.rawKeys);}catch{}
        if(!valid){progressiveGate.revoke('native-cache-stale-before-render');progressivePreparedProof=null;progressivePreparedToken='';progressiveWarmScheduled=false;progressiveStableToken='';showProgressive();}
      }
      if(progressiveGate&&progressiveView&&progressiveRootReady&&!progressiveGate.stockPermitted){
        const snapshot=progressiveView.sync(scene);
        if(!snapshot.ok)fallbackProgressive(snapshot.reason);
        else{
          renderer.render(progressiveView.scene,camera);drewProgressive=true;
          renderer.domElement.dataset.typicalProgressiveDrawables=String(snapshot.drawables);
          if(!progressiveGate.previewReturnedAtLeastOnce){
            progressiveGate.previewReturned();renderer.domElement.dataset.typicalProgressiveFirstReturn=String(performance.now());
            progressiveDeadline=performance.now()+65000;progressiveTimer=window.setTimeout(()=>{if(!disposed&&!progressiveGate.stockPermitted){progressiveGate.incomplete('native-pass-proof-deadline');showProgressive();requestRender();}},65000);showProgressive();
          }
          maybePrepareProgressive();
        }
      }
      if(!drewProgressive){
        renderer.render(scene,camera);
        if(progressiveGate?.stockPermitted&&progressiveGate.stage==='preparing'){
          progressiveGate.originalReturned();renderer.domElement.dataset.typicalProgressiveFullReturn=String(performance.now());if(progressiveTimer)clearTimeout(progressiveTimer);progressiveView?.dispose();showProgressive();
        }
      }
      measureTool.syncLabelPositions(
        camera,
        host.clientWidth,
        host.clientHeight,
        labelDomMapRef.current
      );

      // Update live corner mini-map marker at 60fps without React re-renders
      const markerEl = miniMapMarkerRef.current;
      if (markerEl) {
        camera.getWorldDirection(mapDir);
        const mx = Math.max(-4.1, Math.min(4.2, fp ? camera.position.x : controls.target.x));
        const mz = Math.max(-4.9, Math.min(4.9, fp ? camera.position.z : controls.target.z));
        const deg = (Math.atan2(mapDir.x, -mapDir.z) * 180) / Math.PI;
        markerEl.setAttribute(
          'transform',
          `translate(${mx.toFixed(2)}, ${mz.toFixed(2)}) rotate(${deg.toFixed(1)})`
        );
      }

      const done = () => {
        renderBusy = false;
        if (keepLooping || renderDirty) {
          const keepGoing = keepLooping;
          renderDirty = false;
          scheduleFrame(keepGoing);
        } else {
          loopActive = false;
        }
      };

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          swTimerId = window.setTimeout(done, 80);
        } else {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              renderBusy = false;
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              swTimerId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              swTimerId = window.setTimeout(done, 80);
            }
          };
          swTimerId = window.setTimeout(poll, 5);
        }
      } else {
        done();
      }
    };

    scheduleFrame = (continuing = false) => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      if (!continuing && !loopActive) prevTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    scheduleFrame(false);

    cleanupFn = () => {
      if(progressiveTrial){for(const type of ['pointerdown','pointermove','pointerup','keydown','wheel'])window.removeEventListener(type,noteProgressiveInput,true);}
      if(progressiveFirstRaf)cancelAnimationFrame(progressiveFirstRaf);if(progressiveSecondRaf)cancelAnimationFrame(progressiveSecondRaf);if(progressiveTimer)clearTimeout(progressiveTimer);if(progressiveRetryTimer)clearTimeout(progressiveRetryTimer);if(progressiveTrial)progressiveFallbackRef.current=null;progressiveView?.dispose();if(progressiveOwnedDepth){for(const m of progressiveOwnedDepth)m.dispose();progressiveOwnedDepth.clear();}
      if(welcome){welcome.dispose();document.removeEventListener('visibilitychange',welcomeVisibility)}if(unitInteractionsEnabled||welcomeTvEnabled){if(!welcome)localTvAudio.clear();renderer.domElement.removeEventListener('webglcontextlost',onAudioContextLoss);window.removeEventListener('pagehide',onAudioContextLoss);}
      disposed = true;
      cancelAnimationFrame(animFrameFly);
      if (rafId) cancelAnimationFrame(rafId);
      if (swTimerId) clearTimeout(swTimerId);
      controls.removeEventListener('change', requestRender);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('interior-plan-dialog-open', onWindowBlur);
      window.removeEventListener(INTERIOR_HUD_RESET_EVENT,onHudReset);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('lostpointercapture', onPointerCancel);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('wheel', onWheel);

      scene.remove(measureTool.group);
      measureTool.dispose();
      disposeMirrorReflectors(scene);
      loadedTextures.forEach((t) => t.dispose());
      extraDisposables.forEach((d) => d.dispose());
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj.userData?.sharedAssetClone) return;
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
    };

    initRafId = requestAnimationFrame(() => {
      initScene();
    });

    return () => {
      disposed = true;
      if (initRafId) cancelAnimationFrame(initRafId);
      cleanupFn?.();
    };
  }, [isMobile,unitInteractionsEnabled,welcomeTvEnabled]);

  // Sync preset clicks
  const didMountPresetRef = useRef(false);
  useEffect(() => {
    if (!didMountPresetRef.current) {
      didMountPresetRef.current = true;
      return;
    }
    sceneApiRef.current?.applyInteriorPreset(activePreset);
  }, [activePreset, presetNonce]);

  // Sync Walk toggle
  const didMountWalkRef = useRef(false);
  useEffect(() => {
    if (!didMountWalkRef.current) {
      didMountWalkRef.current = true;
      return;
    }
    sceneApiRef.current?.setWalkMode(walkMode);
  }, [walkMode]);

  // Sync Time-of-Day & custom solar hour
  useEffect(() => {
    sceneApiRef.current?.applyTimeOfDay(timeOfDay, solarHour);
  }, [timeOfDay, solarHour]);

  // Sync Section Cut elevation plane
  useEffect(() => {
    sceneApiRef.current?.setSectionHeight(sectionHeightM);
  }, [sectionHeightM]);

  // Clear stale inspect spec when leaving Inspect mode
  useEffect(() => {
    if (!inspectMode) setInspectSpec(null);
  }, [inspectMode]);

  // Sync Measure mode, tool mode, lock constraints, and corner snapping
  useEffect(() => {
    sceneApiRef.current?.setMeasureEnabled(measureMode);
    sceneApiRef.current?.syncMeasureLabels();
  }, [measureMode]);

  useEffect(() => {
    sceneApiRef.current?.setMeasureToolMode(measureToolMode);
    sceneApiRef.current?.syncMeasureLabels();
  }, [measureToolMode]);

  useEffect(() => {
    sceneApiRef.current?.setMeasureLockMode(measureLockMode);
    sceneApiRef.current?.syncMeasureLabels();
  }, [measureLockMode]);

  useEffect(() => {
    sceneApiRef.current?.setMeasureSnapCorners(measureSnapCorners);
  }, [measureSnapCorners]);

  useEffect(() => {
    sceneApiRef.current?.syncMeasureLabels();
  }, [measureSnapshot, measureUnit]);

  // Bind on-screen virtual joystick (works for both touch & mouse!)
  useEffect(() => {
    const ring = joyRingRef.current;
    const knob = joyKnobRef.current;
    if (!ring || !knob || !walkMode || !modelsReady || hudHidden || (hudControlsEnabled&&walkControlsCollapsed)) {
      joyVectorRef.current = { x: 0, y: 0 };
      turnRateRef.current = 0;
      return;
    }

    const activeRadius = 30;
    const visualRadius = 34;
    let activeId: number | null = null;

    const updateStick = (e: PointerEvent) => {
      const rect = ring.getBoundingClientRect();
      const rawDx = e.clientX - (rect.left + rect.width / 2);
      const rawDy = e.clientY - (rect.top + rect.height / 2);
      const len = Math.hypot(rawDx, rawDy);
      const normScale = len > activeRadius ? activeRadius / len : 1;
      const visScale = len > visualRadius ? visualRadius / len : 1;
      joyVectorRef.current = {
        x: (rawDx * normScale) / activeRadius,
        y: (rawDy * normScale) / activeRadius,
      };
      knob.style.transform = `translate(${rawDx * visScale}px, ${rawDy * visScale}px)`;
      sceneApiRef.current?.pokeWalk();
    };

    if (interiorPointerOwnerRequested(window.location.search)) {
      return bindInteriorPointerOwner(ring, updateStick, () => {
        joyVectorRef.current = { x: 0, y: 0 };
        knob.style.transform = 'translate(0px, 0px)';
        sceneApiRef.current?.pokeWalk();
      });
    }

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      activeId = e.pointerId;
      ring.setPointerCapture(e.pointerId);
      updateStick(e);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId === activeId) updateStick(e);
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      activeId = null;
      if (ring.hasPointerCapture(e.pointerId)) {
        ring.releasePointerCapture(e.pointerId);
      }
      joyVectorRef.current = { x: 0, y: 0 };
      knob.style.transform = 'translate(0px, 0px)';
    };

    ring.addEventListener('pointerdown', onDown);
    ring.addEventListener('pointermove', onMove);
    ring.addEventListener('pointerup', onUp);
    ring.addEventListener('pointercancel', onUp);

    return () => {
      ring.removeEventListener('pointerdown', onDown);
      ring.removeEventListener('pointermove', onMove);
      ring.removeEventListener('pointerup', onUp);
      ring.removeEventListener('pointercancel', onUp);
      if(hudControlsEnabled){
        if(activeId!==null&&ring.hasPointerCapture(activeId))try{ring.releasePointerCapture(activeId);}catch{/* already released */}
        activeId=null;
        turnRateRef.current=0;
      }
      joyVectorRef.current = { x: 0, y: 0 };
    };
  }, [walkMode, modelsReady, hudHidden, hudControlsEnabled, walkControlsCollapsed]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="max-w-md border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-200">
          <div className="font-semibold text-red-400">WebGL Unavailable</div>
          <p className="mt-2 text-xs text-zinc-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div data-scene-ready={modelsReady} data-interior-hud-layout={hudControlsEnabled?"true":undefined} className="relative h-full w-full overflow-hidden bg-zinc-950">
      <div
        ref={containerRef}
        className={`h-full w-full ${measureMode ? 'cursor-crosshair' : inspectMode ? 'cursor-help' : ''}`}
      />

      {!modelsReady && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/80 px-6 text-center">
          <div className="text-xs font-medium tracking-wider text-zinc-200 uppercase">
            {loadMsg || 'Loading Two Bed apartment…'}
          </div>
          <div className="mt-3 h-1 w-56 overflow-hidden bg-zinc-800">
            <div
              className="h-full bg-amber-400 transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(8, loadPct))}%` }}
            />
          </div>
        </div>
      )}

      {progressiveUi&&progressiveUi.stage!=='full'&&progressiveUi.stage!=='requested'&&(
        <div role="status" aria-live="polite" className="pointer-events-none absolute top-16 left-1/2 z-50 max-w-[75%] -translate-x-1/2 border border-amber-500/60 bg-zinc-950/90 px-3 py-1.5 text-center text-xs text-amber-100">
          {progressiveUi.stage==='fallback'?'Standard renderer — enhancement preparation unavailable':progressiveUi.stage==='incomplete'?'Geometry preview is interactive — full-quality preparation incomplete':`Enhancing details — movement available · ${progressiveUi.loaded}/${progressiveUi.total} furniture models loaded`}
          {progressiveUi.stage==='incomplete'&&<button type="button" className="pointer-events-auto ml-2 border border-amber-500/60 px-2 py-1 text-xs text-amber-100" onClick={()=>progressiveFallbackRef.current?.()}>Use standard rendering (may pause)</button>}
        </div>
      )}
      {/* Interactive Point-to-Point & Area Measurement Overlay */}
      {modelsReady && (
        <MeasureHudOverlay
          measureMode={measureMode}
          toolMode={measureToolMode}
          lockMode={measureLockMode}
          unit={measureUnit}
          snapCorners={measureSnapCorners}
          snapshot={measureSnapshot}
          labelDomMapRef={labelDomMapRef}
          onToolModeChange={setMeasureToolMode}
          onLockModeChange={setMeasureLockMode}
          onUnitChange={setMeasureUnit}
          onSnapCornersChange={setMeasureSnapCorners}
          onCompleteArea={() => sceneApiRef.current?.completeMeasureArea()}
          onUndo={() => sceneApiRef.current?.undoMeasure()}
          onClearAll={() => sceneApiRef.current?.clearMeasures()}
          onRemoveSegment={(id) => sceneApiRef.current?.removeMeasureSegment(id)}
          onRemoveArea={(id) => sceneApiRef.current?.removeMeasureArea(id)}
          onExitMeasure={() => onMeasureModeChange(false)}
        />
      )}

      {/* Architectural Click-to-Inspect Card */}
      {modelsReady && (
        <InspectSpecCard
          inspectMode={inspectMode}
          spec={inspectSpec}
          onClearSpec={() => setInspectSpec(null)}
          onExitInspect={() => onInspectModeChange(false)}
        />
      )}

      {/* 3D Section Cut & Solar Daylight Study Panel */}
      {modelsReady && (
        <SectionSunPanel
          open={sectionPanelOpen}
          minCutM={0.35}
          maxCutM={2.8}
          sectionHeightM={sectionHeightM}
          solarHour={solarHour}
          timeOfDay={timeOfDay}
          onSectionHeightChange={onSectionHeightChange}
          onSolarHourChange={onSolarHourChange}
          onClose={() => onSectionPanelOpenChange(false)}
        />
      )}

      {/* Live Corner Mini-Map */}
      {modelsReady && (
        <InteriorMiniMap
          space="interior"
          activePreset={activePreset}
          markerDomRef={miniMapMarkerRef}
          onSelectTwoBedPreset={(preset) => {
            onActivePresetChange?.(preset);
            sceneApiRef.current?.applyInteriorPreset(preset);
          }}
        />
      )}

      {/* Subtle walk guidance bar */}
      {walkMode && modelsReady && !measureMode && !inspectMode && (
        <div className="pointer-events-none absolute top-16 hidden xl:flex left-1/2 z-10 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 truncate border border-zinc-800 bg-zinc-950/90 px-3 py-1.5 text-[11px] text-zinc-300 shadow-lg  sm:px-3.5">
          Drag to look · WASD to walk · Click door, TV, lamp, or curtains
        </div>
      )}

      {/* Room Interactive Controls (TV · Lamp · Main Light · Curtains) */}
      {modelsReady && !measureMode && !inspectMode && (
        <RoomInteractiveControls
          hudCollapsible={hudControlsEnabled}
          tvChannel={tvChannel}
          tvWelcomeMode={welcomeTvEnabled}
          tvDisabled={welcomeAvailability.disabled}
          tvUnavailableLabel={welcomeAvailability.label}
          tvLocalAudioLabel={welcomeTvEnabled?(tvChannel==='welcome'?(audioState==='playing'?'Music On':audioState==='starting'?'Starting...':audioState==='error'?'On · Audio unavailable':'On'):'Off'):unitInteractionsEnabled&&walkMode&&activePreset==='i_living'?(audioState==='playing'?'Music':audioState==='starting'?'Starting':audioState==='ready'?'Ready':'Off'):undefined}
          extraControl={(unitInteractionsEnabled||welcomeTvEnabled)&&!hudHidden&&walkMode&&<>
            {unitInteractionsEnabled&&activePreset==='i_living'&&seatAvailable&&<button type="button" className="border border-zinc-700 px-2 py-1 text-xs text-zinc-200" disabled={seatPhase==='sitting'||seatPhase==='rising'} onClick={()=>sceneApiRef.current?.toggleSeat()}>{seatPhase==='seated'?'Stand from sofa':seatPhase==='sitting'?'Sitting...':seatPhase==='rising'?'Standing...':'Sit on sofa'}</button>}
            {activePreset==='i_living'&&<><label className="border border-zinc-700 px-2 py-1 text-xs text-zinc-200 cursor-pointer">Choose local audio<input aria-label="Choose authorized local audio" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus" className="sr-only" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)sceneApiRef.current?.selectAudio(file);e.currentTarget.value='';}} /></label>{(welcomeTvEnabled?welcomeSelected:audioState!=='empty')&&<button type="button" className="border border-zinc-700 px-2 py-1 text-xs text-zinc-200" onClick={()=>sceneApiRef.current?.clearAudio()}>{welcomeTvEnabled?"Use original track":"Clear audio"}</button>}</>}
            {unitInteractionsEnabled&&activePreset==='i_kitchen'&&fridgeAvailable.map(which=><button type="button" key={which} className="border border-zinc-700 px-2 py-1 text-xs text-zinc-200" aria-pressed={fridgeState[which]} onClick={()=>sceneApiRef.current?.toggleFridge(which)}>{fridgeState[which]?'Close':'Open'} {which}{which==='fridge'?' (30°)':''}</button>)}
            {unitInteractionsEnabled&&(activePreset==='i_bed1'||activePreset==='i_bed2')&&wardrobeLeavesUi.filter(l=>l.id===(activePreset==='i_bed1'?'tb_bed1_wardrobe':'tb_bed2_wardrobe')).map(l=><button type="button" key={l.id+l.side} className="border border-zinc-700 px-2 py-1 text-xs text-zinc-200" onClick={()=>sceneApiRef.current?.toggleWardrobe(l.side)} aria-pressed={l.open}>{l.open?'Close':'Open'} {l.side} wardrobe</button>)}
          </>}
          lampsOn={lampsOn}
          mainLightsOn={mainLightsOn}
          curtainsOpen={curtainsOpen}
          onCycleTv={() => sceneApiRef.current?.cycleActiveTv()}
          onToggleLamps={() => sceneApiRef.current?.toggleActiveLamps()}
          onToggleMainLights={() => sceneApiRef.current?.toggleMainLights()}
          onToggleCurtains={() => sceneApiRef.current?.toggleCurtains()}
        />
      )}

      {/* Door state toast */}
      {doorHint && (
        <div role="status" className="pointer-events-none absolute top-44 left-1/2 z-20 -translate-x-1/2 border border-amber-500/40 bg-zinc-950/95 px-3 py-1 text-xs font-medium whitespace-nowrap text-amber-200 capitalize sm:top-28">
          {doorHint}
        </div>
      )}

      {/* Virtual Joystick + Quick Look/Door Controls in Walk Mode */}
      {walkMode && modelsReady && (
        <div className="two-bed-walk-controls pointer-events-auto absolute bottom-36 left-3 z-20 flex items-end gap-2.5 sm:bottom-48 sm:left-5">
          {hudControlsEnabled && <button
            type="button"
            aria-expanded={!walkControlsCollapsed}
            aria-label={walkControlsCollapsed?'Show walk controls':'Hide walk controls'}
            title={walkControlsCollapsed?'Show walk controls':'Hide walk controls'}
            onClick={collapseWalkControls}
            className="flex h-8 shrink-0 items-center gap-1 border border-zinc-700 bg-zinc-950/90 px-2 text-[10px] font-medium text-zinc-200 hover:border-amber-400"
          >{walkControlsCollapsed?'Walk controls +':'Hide walk'}</button>}
          {!hudHidden&&(!hudControlsEnabled||!walkControlsCollapsed) && <>
          <div
            ref={joyRingRef}
            aria-label="Walk joystick"
            className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-zinc-600/90 bg-zinc-950/85 shadow-xl select-none"
          >
            <div className="pointer-events-none absolute top-1/2 right-2.5 left-2.5 h-px bg-zinc-800" />
            <div className="pointer-events-none absolute top-2.5 bottom-2.5 left-1/2 w-px bg-zinc-800" />
            <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-zinc-700/70" />
            <div
              ref={joyKnobRef}
              className="pointer-events-none h-9 w-9 rounded-full border border-amber-300/90 bg-amber-500/85 shadow-md"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.dataset.downAt = String(performance.now());
                  turnRateRef.current = 2.4;
                  sceneApiRef.current?.pokeWalk();
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  const heldMs = performance.now() - Number(e.currentTarget.dataset.downAt || 0);
                  turnRateRef.current = 0;
                  if (heldMs < 160) sceneApiRef.current?.turnBy(0.32);
                }}
                onPointerCancel={() => {
                  turnRateRef.current = 0;
                }}
                className="touch-none border border-zinc-700 bg-zinc-950/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 select-none hover:border-amber-400/60 hover:text-white active:border-amber-400 active:bg-amber-500/20"
                onLostPointerCapture={() => { turnRateRef.current = 0; }}
                onClick={(e) => { if (e.detail === 0) sceneApiRef.current?.turnBy(0.32); }}
                aria-label="Turn left"
                title="Tap or hold to turn left"
              >
                ↺ Turn L
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.dataset.downAt = String(performance.now());
                  turnRateRef.current = -2.4;
                  sceneApiRef.current?.pokeWalk();
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  const heldMs = performance.now() - Number(e.currentTarget.dataset.downAt || 0);
                  turnRateRef.current = 0;
                  if (heldMs < 160) sceneApiRef.current?.turnBy(-0.32);
                }}
                onPointerCancel={() => {
                  turnRateRef.current = 0;
                }}
                className="touch-none border border-zinc-700 bg-zinc-950/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 select-none hover:border-amber-400/60 hover:text-white active:border-amber-400 active:bg-amber-500/20"
                onLostPointerCapture={() => { turnRateRef.current = 0; }}
                onClick={(e) => { if (e.detail === 0) sceneApiRef.current?.turnBy(-0.32); }}
                aria-label="Turn right"
                title="Tap or hold to turn right"
              >
                Turn R ↻
              </button>
            </div>
            <button
              type="button"
              onClick={() => sceneApiRef.current?.toggleNearestDoor()}
              className="border border-zinc-700 bg-zinc-950/90 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:border-amber-400 hover:bg-amber-500/20 active:bg-amber-500/30"
            >
              Toggle Door (E)
            </button>
          </div>
          </>}
        </div>
      )}
    </div>
  );
}
