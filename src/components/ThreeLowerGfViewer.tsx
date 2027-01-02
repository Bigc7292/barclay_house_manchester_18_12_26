import { publicLowerGfRealismProfile } from '../three/publicLowerGfRealismProfile';
import {g12DeskTopObbReleased,g12DeskTopWalkBox} from '../utils/g12DeskTopWalkBox';
import {g12DiningPassageReleased,g12KitchenDiningReleased,g12PlantNookReleased} from '../utils/g12DiningPassageReview';
import {unifiedOutputBuildAvailable,runUnifiedOutputScope} from 'virtual:bh-output-fixture-guard';
import {wardrobeIdForPreset,availableWardrobeAngle} from '../three/authoredWardrobe';
import {chooseLoungeSeatRoute,chooseLoungeSeatEntry,loungeStandingLegClear} from '../utils/loungeSeatApproach';
import {donorSofaWalkBox} from '../utils/donorSofaWalkBox';
import {g12WardrobeBodyObbReleased,g12WardrobeBodyWalkBox} from '../utils/g12WardrobeBodyWalkBox';
import {withDeferredMirrorRefresh} from '../three/mirrorPass';
import {createLowerGfRuntimePointSession} from '../three/lowerGfRuntimePointSession';
import {resolveLowerGfRendererRelease} from '../three/lowerGfRendererReleasePolicy';
import {g13WalkRuntimePointReleased,createG13WalkRuntimePointLease} from '../three/g13WalkRuntimePointRelease';
import {sharedUnitInteractionsRequested,lowerGfInteractionUnit,lowerGfLoungeUnit,lowerGfKitchenUnit,lowerGfSeatUnit,sofaSlotNames,tvSlotNames,chooseDonorSeatApproach,type LowerGfInteractionUnit} from '../utils/sharedUnitInteractions';
import {releasedInteriorFeature,releasedG13Room} from '../utils/releasedInterior';
import {g13WardrobeRequested,createWardrobeObstacleCache,wardrobeMeshObstacle,type WardrobeObstacle,wardrobeSweepClear,setWardrobeAngle,wardrobeMaxOpen,type WardrobeSide} from '../three/g13Wardrobe';
import { g13SculptedSofaRequested, g13SoftPickColliders, g13SoftSofaRequested, isG13SoftVisual } from '../three/g13SoftSofa';
import { g13SeatFirstCanalWallObb } from '../utils/g13SeatWallCollision';
import { bindInteriorPointerOwner, interiorPointerOwnerRequested } from '../utils/interiorPointerOwner';
import { createLowerGfInitRenderGate } from '../utils/lowerGfInitRenderGate';
import { g13ModernSofaRequested } from '../three/g13ModernSofa';
import { g13DarkLinenRequested, g13LinenRequested } from '../three/g13ScannedLinen';
import { g13CoffeeStyleRequested } from '../three/g13CoffeeStyle';
import { g13MediaStyleRequested } from '../three/g13MediaStyle';
import { g13FridgeRequested, type G13Compartment } from '../three/g13FridgeReview';
import { releasedOriginalDuvetPillows } from '../three/lgfOriginalDuvetPillows';
import { releasedSecondBedsideTables } from '../three/lgfSecondBedsideTables';
import { releasedG13PaddedBedding } from '../three/g13PaddedBedding';
import { g13BedroomStyleRequested } from '../three/g13BedroomStyleReview';
import { g13BedroomSoftRequested } from '../three/g13BedroomSoftReview';
import { g13ShowerRequested } from '../three/g13ShowerReview';
import { createLocalTvAudio, localTvAudioRequested, type LocalAudioState } from '../utils/localTvAudio';
import {createWelcomeTv,welcomeTvReleased,insideWelcomeRoom,welcomeTvAvailability} from '../utils/welcomeTv';
import {LOWER_GF_ROOMS} from '../data/lowerGfPlan';
import { chooseModernSeatAutoApproach, chooseModernSeatContactArc, g13SeatRequested, modernSeatApproachLaneClear, modernSeatLateralIntent, seatContactSegmentClear, seatPathClear, seatSegmentExtraClearance, SEAT_ARC_MIN_EXTRA_CLEARANCE_M, sofaSeatLocalPose, type SeatContactBounds, type SeatPhase } from '../utils/g13Seat';
import { createSceneTapTracker } from '../three/sceneTap';
import { segmentCollisionBox, walkMoveBlocked, type WalkCollisionBox } from '../utils/walkCollision';
import { g12BedroomPassageRequested, resolveG12WalkClearance } from '../utils/g12BedroomPassage';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  TIME_OF_DAY_PRESETS,
  type TimeOfDayKey,
} from '../data/barclayGeo';
import {
  LOWER_GF_PRESETS,
  LOWER_GF_WALLS,
  WALL_TYPE_SPECS,
  lowerGfFloorYAt,
  type LowerGfPresetKey,
  type WallTypeId,
} from '../data/lowerGfPlan';
import { buildLowerGfScene, type LowerGfSceneResources } from '../three/buildLowerGfScene';
import { g13GroundingReviewRequested } from '../three/g13Grounding';
import { g13AssetPriorityReviewRequested } from '../three/g13AssetPriorityReview';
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
  resolveLowerGfUnitAtX,
  type TvChannelId,
} from '../three/interactiveProps';
import {
  animateCurtains,
  applyCurtainState,
  applyLampState,
  accentLampHandles,isMainCeilingLamp,syncLampCircuits,
  applyTvChannelState,
  resolveInteractiveHit,
} from '../three/interactivePropsThree';
import { InspectSpecCard } from './InspectSpecCard';
import { InteriorMiniMap } from './InteriorMiniMap';
import { MeasureHudOverlay } from './MeasureHudOverlay';
import { RoomInteractiveControls } from './RoomInteractiveControls';
import { INTERIOR_HUD_RESET_EVENT } from '../utils/interiorHud';
import { SectionSunPanel } from './SectionSunPanel';

const STORAGE_KEY_LGF_MEASURES = 'barclay_measures_lowergf_v1';

interface ThreeLowerGfViewerProps {
  rendererReleaseSearch?: string;
  g13ProjectUnit?: boolean;
  consumeG13FreshGalleryEntry?: (preset:string)=>boolean;
  activePreset: LowerGfPresetKey;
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
  showWallTypes: boolean;
  isMobile: boolean;
  onWalkModeChange: (walk: boolean) => void;
  onMeasureModeChange: (measure: boolean) => void;
  onInspectModeChange: (inspect: boolean) => void;
  onSectionPanelOpenChange: (open: boolean) => void;
  onSectionHeightChange: (heightM: number | null) => void;
  onSolarHourChange: (hour: number | null) => void;
  onActivePresetChange?: (preset: LowerGfPresetKey) => void;
  onOpenFloorPlan?: () => void;
}

const EYE_OFFSET_M = 1.55;

export function ThreeLowerGfViewer({
  rendererReleaseSearch,
  g13ProjectUnit=false,
  consumeG13FreshGalleryEntry,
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
  showWallTypes,
  isMobile,
  onWalkModeChange,
  onMeasureModeChange,
  onInspectModeChange,
  onSectionPanelOpenChange,
  onSectionHeightChange,
  onSolarHourChange,
  onActivePresetChange,
  onOpenFloorPlan,
}: ThreeLowerGfViewerProps) {
  const hudHiddenRef = useRef(hudHidden);
  hudHiddenRef.current = hudHidden;
  const [walkControlsCollapsed,setWalkControlsCollapsed] = useState(false);
  const collapseWalkControls=()=>{window.dispatchEvent(new Event(INTERIOR_HUD_RESET_EVENT));setWalkControlsCollapsed(v=>!v);};
  const containerRef = useRef<HTMLDivElement | null>(null);
  const joyRingRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const labelDomMapRef = useRef<Map<string, HTMLElement>>(new Map());
  const miniMapMarkerRef = useRef<SVGGElement | null>(null);

  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [doorHint, setDoorHint] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<LocalAudioState>('empty');
  const welcomeTvEnabled=welcomeTvReleased(typeof window==='undefined'?'':window.location.search);
  const [welcomeSelected,setWelcomeSelected]=useState(false);
  const [welcomeTvReadyByUnit,setWelcomeTvReadyByUnit]=useState<Partial<Record<LowerGfInteractionUnit,boolean>>>({});
  const welcomeUiUnit=lowerGfInteractionUnit(activePreset);
  const welcomeUiReady=!!(welcomeUiUnit&&welcomeTvReadyByUnit[welcomeUiUnit]);
  const welcomeAvailability=welcomeTvAvailability(welcomeTvEnabled,welcomeUiReady,!!welcomeUiUnit);
  const localAudioEnabled = localTvAudioRequested(typeof window === 'undefined' ? '' : window.location.search)||releasedInteriorFeature(window.location.search,'g13Audio');
  const wardrobeEnabled = g13WardrobeRequested(typeof window === 'undefined' ? '' : window.location.search, activePreset)||releasedG13Room(window.location.search,'g13WardrobeReview',activePreset);
  const [wardrobeAvailable,setWardrobeAvailable]=useState(false);
  const [wardrobeOpen,setWardrobeOpen]=useState<Record<WardrobeSide,boolean>>({left:false,right:false});
  const [sharedWardrobesReady,setSharedWardrobesReady]=useState<Record<string,boolean>>({});
  const [sharedWardrobesOpen,setSharedWardrobesOpen]=useState<Record<string,Record<WardrobeSide,boolean>>>({});
  const updateWardrobeUi=(id:string|undefined,side:WardrobeSide,on:boolean)=>{
    if(!id||id==='g13_wardrobe1')setWardrobeOpen(old=>({...old,[side]:on}));
    else setSharedWardrobesOpen(old=>({...old,[id]:{...(old[id]??{left:false,right:false}),[side]:on}}));
  };
  const [seatPhase, setSeatPhase] = useState<SeatPhase>('standing');
  const seatEnabled = g13SeatRequested(typeof window === 'undefined' ? '' : window.location.search)||releasedInteriorFeature(window.location.search,'g13Seat');
  const [tvChannel, setTvChannel] = useState<TvChannelId>('off');
  const [lampsOn, setLampsOn] = useState<boolean>(false);
  const [mainLightsOn, setMainLightsOn] = useState<boolean>(true);
  const [curtainsOpen, setCurtainsOpen] = useState<boolean>(true);
  const sharedInteractions=sharedUnitInteractionsRequested(window.location.search);
  const [fridgeReadyByUnit,setFridgeReadyByUnit]=useState<Partial<Record<LowerGfInteractionUnit,boolean>>>({});
  const [fridgeOpenByUnit,setFridgeOpenByUnit]=useState<Partial<Record<LowerGfInteractionUnit,{fridge:boolean;freezer:boolean}>>>({});
  const kitchenUnit=lowerGfKitchenUnit(activePreset);
  const fridgeReady=!!(kitchenUnit&&fridgeReadyByUnit[kitchenUnit]);
  const fridgeOpen=(kitchenUnit&&fridgeOpenByUnit[kitchenUnit])||{fridge:false,freezer:false};
  const fridgeEnabled=g13FridgeRequested(typeof window==='undefined'?'':window.location.search,activePreset)||releasedG13Room(window.location.search,'g13FridgeReview',activePreset);
  const [currentDatum, setCurrentDatum] = useState<'0.000' | '-0.700'>('-0.700');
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
  const showWallTypesRef = useRef<boolean>(showWallTypes);
  showWallTypesRef.current = showWallTypes;
  const g13ProjectUnitRef=useRef(g13ProjectUnit);
  g13ProjectUnitRef.current=g13ProjectUnit;
  const g13SceneAttempted=useRef(false);
  const activePresetRef = useRef<LowerGfPresetKey>(activePreset);
  activePresetRef.current = activePreset;
  const walkModeRef = useRef<boolean>(walkMode);
  walkModeRef.current = walkMode;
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
    applyPreset: (k: LowerGfPresetKey) => void;
    setWalkMode: (on: boolean) => void;
    applyTimeOfDay: (tod: TimeOfDayKey, customHour: number | null) => void;
    setSectionHeight: (heightM: number | null) => void;
    setWallTypes: (on: boolean) => void;
    turnBy: (yawDeltaRad: number) => void;
    toggleNearestDoor: () => void;
    cycleActiveTv: () => void;
    toggleSeat: () => void;
  jumpToSeat: () => void;
    toggleWardrobe: (side:WardrobeSide) => void;
    exitSeatForTool: () => void;
    selectLocalTvAudio: (file: File) => void;
    clearLocalTvAudio: () => void;
    toggleActiveLamps: () => void;
    toggleMainLights: () => void;
    toggleCurtains: () => void;
    toggleFridge: (which:G13Compartment) => void;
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
  const hintTimerRef = useRef<number>(0);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    setReady(false);if(welcomeTvEnabled){setWelcomeTvReadyByUnit({});setWelcomeSelected(false);}
    setSeatPhase('standing');
    setAudioState('empty');
    setFridgeReadyByUnit({});setFridgeOpenByUnit({});
    let disposed = false;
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
        if (!disposed) {
          setWebglError(
            'This browser or device does not have WebGL enabled, so the Lower Ground Floor 3D view cannot run.'
          );
        }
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
        if (!disposed) {
          setWebglError(
            `Could not start WebGL renderer (${e instanceof Error ? e.message : 'unknown error'}).`
          );
        }
        return;
      }

      let flying = false;
      let fp = false;
      let seatPhaseLocal: SeatPhase = 'standing';
      let standPose: { p: [number, number, number]; t: [number, number, number]; f: number } | null = null;
      let seatArcWaypoint: [number, number, number] | null = null;
      let seatApproachEntry: [number, number, number] | null = null;
      let seatObstacleRevision = 0;
      let wardrobeObstacleRevision = 0;
      const wardrobeObstacleCache = createWardrobeObstacleCache();
      const updateSeatPhase = (phase: SeatPhase) => { seatPhaseLocal = phase; setSeatPhase(phase); };
      let yaw = 0;
      let pitch = 0;
      let currentPreset: LowerGfPresetKey = activePresetRef.current;
      let rafId = 0;
      let animFrameFly = 0;
      let swTimerId = 0;
      let renderBusy = false;
      let frameStarted = false;
      const overviewMirrorTrial = new URLSearchParams(window.location.search).get('lgfOrbitPerf')==='1';
      let lastOrbitChangeAt=-Infinity,mirrorRefreshTimer=0;
      let firstDrawComplete=false;
      const coalesceQueuedFrames = releasedInteriorFeature(window.location.search,'lgfRenderCoalesce') || new URLSearchParams(window.location.search).get('lgfRenderCoalesce')==='1';
      let renderDirty = false;
      let cleaned = false;
      let sceneReady = false;
      // Use actual renderer hardware, not the preliminary probe or a generic string.
      const releaseGl=renderer.getContext();
      let releaseGpu:string|null=null,releaseVectors=0,releaseKhr=false;
      try{
        const debugRenderer=releaseGl.getExtension('WEBGL_debug_renderer_info');
        if(debugRenderer)releaseGpu=String(releaseGl.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL));
        releaseVectors=Number(releaseGl.getParameter(releaseGl.MAX_FRAGMENT_UNIFORM_VECTORS));
        releaseKhr=!!releaseGl.getExtension('KHR_parallel_shader_compile');
      }catch{/* unknown capability remains stock */}
      const rendererCapabilities={
        isMobile,isSoftwareGl,uniformVectors:releaseVectors,
        overview:activePresetRef.current==='lgf_all'&&!walkModeRef.current,
        buildAvailable:unifiedOutputBuildAvailable,gpuName:releaseGpu,parallelShaderCompile:releaseKhr,revision:THREE.REVISION,
      };
      const rendererRelease=resolveLowerGfRendererRelease(rendererReleaseSearch??window.location.search,rendererCapabilities);
      const g13StandardView=()=>g13ProjectUnitRef.current&&timeOfDayRef.current==='noon'&&solarHourRef.current===null&&sectionHeightRef.current===null&&!showWallTypesRef.current&&!measureModeRef.current&&!inspectModeRef.current;
      const g13FirstScene=!g13SceneAttempted.current;
      g13SceneAttempted.current=true;
      const g13FreshGallery=consumeG13FreshGalleryEntry?.(activePresetRef.current)??false;
      const g13WalkPointReview=g13FirstScene&&g13WalkRuntimePointReleased(window.location.href,rendererReleaseSearch,rendererCapabilities,activePresetRef.current,walkModeRef.current,g13ProjectUnitRef.current,g13StandardView(),g13FreshGallery);
      const runtimePointsTrial=rendererRelease.runtimePoints||g13WalkPointReview;
      let runtimePointsTraceKey='',runtimePointsTraceCount=0;
      const runtimePointSession=runtimePointsTrial?createLowerGfRuntimePointSession(notice=>{
        renderer.domElement.dataset.lgfRuntimePoints=notice.status;
        if(notice.reason){renderer.domElement.dataset.lgfRuntimePointsReason=notice.reason;
          if(renderer.domElement.dataset.lgfUnifiedOutput==='active')renderer.domElement.dataset.lgfUnifiedOutput='stock';
          if(import.meta.env.DEV)console.warn('[LGF POINT LOOP]',JSON.stringify(notice));return;}
        if(!notice.stats)return;
        const x=notice.stats;
        renderer.domElement.dataset.lgfRuntimePointStats=JSON.stringify(x);
        const key=[x.stage,x.sourcePoints,x.visiblePoints,x.pointCount,x.programs,x.cameraCount].join('/');
        if(import.meta.env.DEV&&runtimePointsTraceCount<200&&(key!==runtimePointsTraceKey||x.duration>=200)){
          runtimePointsTraceKey=key;runtimePointsTraceCount++;console.info('[LGF POINT LOOP]',JSON.stringify(notice));}
      },{strictRelease:true}):null;
      if(runtimePointSession)renderer.domElement.dataset.lgfRuntimePoints='requested';
      else renderer.domElement.dataset.lgfRuntimePoints='stock';
      renderer.domElement.dataset.lgfRendererReleaseReason=g13WalkPointReview?'verified-scope G13 Walk point-only release candidate':rendererRelease.reason;
      const g13WalkLease=createG13WalkRuntimePointLease(g13WalkPointReview,()=>{
        runtimePointSession?.dispose();
        renderer.domElement.dataset.lgfRuntimePoints='stock';
        renderer.domElement.dataset.lgfRendererReleaseReason='G13 Walk lease ended; stock restored';
      });
      const unifiedOutputTrial=!!runtimePointSession&&rendererRelease.unifiedOutput;
      if(!unifiedOutputTrial)renderer.domElement.dataset.lgfUnifiedOutput='stock';
      let outputNoticeKey='';

      let clearAudioOnContextLoss = () => {},stopWelcomeForNavigation=()=>{},checkWelcomeRoom=()=>{};
      const requestRenderWhenReady = createLowerGfInitRenderGate(
        () => sceneReady && !disposed,
        () => requestRender()
      );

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
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      host.appendChild(renderer.domElement);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        clearAudioOnContextLoss();
        if (!disposed) {
          setWebglError('3D graphics context was interrupted. Click Retry or switch tabs to restore.');
        }
      };
      const onContextRestored = () => {
        if (!disposed) {
          setWebglError(null);
          requestRenderWhenReady();
        }
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x18181b);
      const fog = new THREE.FogExp2(0x18181b, 0.011);
      scene.fog = fog;

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.28;
      pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, 1, 0.03, 180);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.1;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 2.0;
    controls.maxDistance = 36;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.1;
    controls.panSpeed = 0.9;

    const hemi = new THREE.HemisphereLight(0xffdcb8, 0x8f7458, 0.38);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.25);
    sunLight.castShadow = !isSoftwareGl;
    const shadowRes = isMobile ? 512 : 1024;
    sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 11;
    sunLight.shadow.camera.bottom = -11;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 54;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    sunLight.shadow.radius = 2.0;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xdcebff, 0.28);
    fillLight.position.set(-4, 7, -14);
    fillLight.castShadow = false;
    scene.add(fillLight);

    const g13InitialPriorityActive = () =>
      !disposed && activePresetRef.current === 'g13_lounge' && walkModeRef.current &&
      g13AssetPriorityReviewRequested(window.location.href);
    let currentMainLightsOn = true;
    const paddedReady=new Set<string>(),originalDuvetPillowsReady=new Set<string>(),secondBedsideReady=new Set<string>(),g12CottonQuiltsReady=new Set<string>();
    const originalDuvetPillowsRelease=releasedOriginalDuvetPillows(rendererReleaseSearch??window.location.search);
    const secondBedsideRelease=releasedSecondBedsideTables(rendererReleaseSearch??window.location.search);
    renderer.domElement.dataset.gothicOriginalDuvetPillows=originalDuvetPillowsRelease?'pending':'stock';
    renderer.domElement.dataset.secondBedsideTables=secondBedsideRelease?'pending':'stock';
    const paddedRelease=releasedG13PaddedBedding(rendererReleaseSearch??window.location.search);
    renderer.domElement.dataset.g13PaddedBedding=paddedRelease?'pending':'stock';
    const resources: LowerGfSceneResources = buildLowerGfScene({
      getMainLightsOn:()=>currentMainLightsOn,
      ownedRuntimePointStockHooks:runtimePointSession?.ownsStockMaterialHooks,
      g13GroundingReview: g13GroundingReviewRequested(window.location.search)||releasedInteriorFeature(window.location.search,'g13GroundingReview'),
      ...(g13InitialPriorityActive() ? { g13InitialPriorityActive } : {}),
      g13BlueSofa: releasedInteriorFeature(window.location.search,'g13BlueSofa'),
      g13ModernSofaReview: g13ModernSofaRequested(window.location.search),
      g13LinenReview: g13LinenRequested(window.location.search, activePresetRef.current),
      g13DarkLinenReview: g13DarkLinenRequested(window.location.search, activePresetRef.current),
      g13SoftSofaReview: g13SoftSofaRequested(window.location.search, activePresetRef.current),
      g13SculptedSofaReview: g13SculptedSofaRequested(window.location.search, activePresetRef.current),
      // Isolated ground-floor review; restore both false for independent A/B.
      g11BedScreenPlasterReview: true,
      lowerGfPlasterSamplingReview: true,
      g13CoffeeStyleReview: g13CoffeeStyleRequested(window.location.search, activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13CoffeeStyleReview'),
      g13MediaStyleReview: g13MediaStyleRequested(window.location.search, activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13MediaStyleReview'),
      g13WardrobeReview: g13WardrobeRequested(window.location.search,activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13WardrobeReview'),
      g13BedroomStyleReview: g13BedroomStyleRequested(window.location.search, activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13BedroomStyleReview'),
      g13PaddedBeddingRelease:paddedRelease,
      originalDuvetPillowsRelease,
      onG11CottonQuiltReady:()=>{renderer.domElement.dataset.g11CottonQuiltReview='ready';},
      onG12CottonQuiltReady:id=>{g12CottonQuiltsReady.add(id);renderer.domElement.dataset.g12CottonQuiltReview=[...g12CottonQuiltsReady].sort().join(',');},
      onOriginalDuvetPillowsReady:id=>{originalDuvetPillowsReady.add(id);renderer.domElement.dataset.gothicOriginalDuvetPillows=[...originalDuvetPillowsReady].sort().join(',');},
      secondBedsideRelease,
      onSecondBedsideReady:id=>{secondBedsideReady.add(id);renderer.domElement.dataset.secondBedsideTables=[...secondBedsideReady].sort().join(',');},
      onG13PaddedBeddingReady:id=>{paddedReady.add(id);renderer.domElement.dataset.g13PaddedBedding=[...paddedReady].sort().join(',');renderer.domElement.dataset.g13PaddedFabric=[...paddedReady].sort().join(',');},
      g13BedroomSoftReview: g13BedroomSoftRequested(window.location.search, activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13BedroomSoftReview'),
      g13FridgeReview: g13FridgeRequested(window.location.search,activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13FridgeReview'),
      sharedUnitInteractions:sharedInteractions,
      g12DiningPassageReview:sharedInteractions&&g12DiningPassageReleased(rendererReleaseSearch??window.location.search),
      g12KitchenDiningReview:sharedInteractions&&g12DiningPassageReleased(rendererReleaseSearch??window.location.search)&&g12KitchenDiningReleased(rendererReleaseSearch??window.location.search),
      g12PlantNookReview:g12PlantNookReleased(rendererReleaseSearch??window.location.search),
      ...(welcomeTvEnabled?{onUnitTvReady:(unit:LowerGfInteractionUnit)=>{if(!disposed)setWelcomeTvReadyByUnit(old=>old[unit]?old:{...old,[unit]:true})}}:{}),
      onUnitFridgeReady:unit=>setFridgeReadyByUnit(old=>({...old,[unit]:true})),
      onUnitWardrobeReady:id=>setSharedWardrobesReady(old=>({...old,[id]:true})),
      g13ShowerReview: g13ShowerRequested(window.location.search, activePresetRef.current)||releasedInteriorFeature(window.location.search,'g13ShowerReview'),
      isMobile,
      isSoftwareGl,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      clipPlane,
      onTextureLoad: requestRenderWhenReady,
      onAsyncAssetLoaded: () => { seatObstacleRevision++; wardrobeObstacleRevision++; requestRenderWhenReady(); },
      isDisposed: () => disposed,
      ...publicLowerGfRealismProfile(originalDuvetPillowsRelease),
    });
    scene.add(resources.root);
    const runtimePointDraw=(stage:'compile'|'render',draw:()=>void)=>{
      if(runtimePointSession&&(rendererRelease.runtimePoints||g13WalkLease.admitDraw(currentPreset,activePresetRef.current,(fp||flying)&&walkModeRef.current,disposed,g13StandardView())))runtimePointSession.scope(renderer,scene,camera,resources,stage,draw,unifiedOutputTrial?({materials,reflectors},render)=>runUnifiedOutputScope(renderer,materials,reflectors,render,notice=>{
        const key=JSON.stringify(notice);if(key!==outputNoticeKey){outputNoticeKey=key;renderer.domElement.dataset.lgfUnifiedOutput=notice.status;renderer.domElement.dataset.lgfUnifiedOutputStats=key;}
      }):undefined);
      else draw();
    };

    setWardrobeAvailable(resources.wardrobeLeaves.length===2);
    setWardrobeOpen({left:false,right:false});setSharedWardrobesReady({});setSharedWardrobesOpen({});
    resources.setWallTypeOverlay(showWallTypesRef.current);
    attachClipPlaneToRoot(resources.root, clipPlane);

    let hydrationComplete = false;
    const measureTool = new MeasureTool3D({
      onChange: (snap) => {
        if (!disposed) {
          setMeasureSnapshot(snap);
          if (hydrationComplete) {
            saveMeasures(STORAGE_KEY_LGF_MEASURES, measureTool.exportState());
          }
        }
      },
      onRequestRender: requestRenderWhenReady,
    });
    measureTool.setEnabled(measureModeRef.current);
    measureTool.setToolMode(measureToolModeRef.current);
    measureTool.setLockMode(measureLockModeRef.current);
    measureTool.setSnapCorners(measureSnapCornersRef.current);
    const savedMeasures = loadSavedMeasures(STORAGE_KEY_LGF_MEASURES);
    if (savedMeasures) measureTool.importState(savedMeasures);
    hydrationComplete = true;
    scene.add(measureTool.group);
    const measureTargets: THREE.Object3D[] = [resources.root];

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        cb();
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          cb();
        }
      };
      swTimerId = window.setTimeout(poll, 2);
    };

    const fw = new THREE.Vector3();
    const rt = new THREE.Vector3();
    const mv = new THREE.Vector3();
    const mapDir = new THREE.Vector3();
    let velX = 0;
    let velZ = 0;
    let loopActive = false;
    let prevTime = performance.now();
    let lastReportedDatum: '0.000' | '-0.700' = '-0.700';

    const updateDatumBadge = () => {
      const fy = lowerGfFloorYAt(camera.position.x, camera.position.z);
      const next: '0.000' | '-0.700' = fy > -0.35 ? '0.000' : '-0.700';
      if (next !== lastReportedDatum) {
        lastReportedDatum = next;
        setCurrentDatum(next);
      }
    };

    const tickFrame = (now: number): boolean => {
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

          if (seatPhaseLocal === 'standing') {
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
            if (rawMag >= 0.03) {
              const sprintMult = keys.ShiftLeft || keys.ShiftRight ? 1.5 : 1.0;
              const easedMag = 0.48 + 0.52 * Math.pow(rawMag, 0.78);
              const speed = 3.6 * sprintMult * easedMag;
              mv.normalize();
              targetVx = mv.x * speed;
              targetVz = mv.z * speed;
            }

            const accelLambda = rawMag >= 0.03 ? 22 : 16;
            velX = THREE.MathUtils.damp(velX, targetVx, accelLambda, dt);
            velZ = THREE.MathUtils.damp(velZ, targetVz, accelLambda, dt);

            const speedSq = velX * velX + velZ * velZ;
            if (rawMag >= 0.03 || speedSq > 0.0004) {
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

            // Split-level elevation damping between LEVEL 0.000 and LEVEL -0.700 across stairs
            const targetEyeY = lowerGfFloorYAt(camera.position.x, camera.position.z) + EYE_OFFSET_M;
            if (Math.abs(camera.position.y - targetEyeY) > 0.003) {
              camera.position.y = THREE.MathUtils.damp(camera.position.y, targetEyeY, 12, dt);
              keepLooping = true;
            } else {
              camera.position.y = targetEyeY;
            }
          } else { velX = 0; velZ = 0; }
          updateDatumBadge();if(welcomeTvEnabled)checkWelcomeRoom();
        } else if (controls.enabled && controls.enableDamping) {
          velX = 0;
          velZ = 0;
          if (controls.update()) keepLooping = true;
        }
      } else {
        velX = 0;
        velZ = 0;
      }

      for (const door of resources.doors) {
        const tg = door.open ? door.openRotY : door.closedRotY;
        const diff = tg - door.curRotY;
        if (Math.abs(diff) > 0.002) {
          door.curRotY += diff * Math.min(1, cosmeticDt * 7);
          door.pivot.rotation.y = door.curRotY;
          if(resources.wardrobeLeaves.length)wardrobeObstacleRevision++;
          keepLooping = true;
        }
      }

      for(const leaf of resources.wardrobeLeaves){
        const diff=leaf.target-leaf.angle;
        if(Math.abs(diff)<.0001)continue;
        const next=leaf.angle+Math.sign(diff)*Math.min(Math.abs(diff),Math.min(cosmeticDt,.06)*2.8);
        if(!wardrobeSweepClear(leaf,next,wardrobeObstacles(leaf),fp?camera.position:null)){
          leaf.target=leaf.angle;updateWardrobeUi(leaf.wardrobeId,leaf.side,leaf.angle>.001);
          showHint('Step clear of the wardrobe door before moving it.');continue;
        }
        setWardrobeAngle(leaf,next);furnitureBoxSourceCount=-1;seatObstacleRevision++;
        keepLooping=true;
      }
      if (animateCurtains(resources.curtainHandles, cosmeticDt)) {
        keepLooping = true;
      }
      for(const handle of Object.values(resources.fridgeHandles)) {
        const fridgeMotion=handle.advance(cosmeticDt,fp?camera.position:null);
        if(fridgeMotion.completed){furnitureBoxSourceCount=-1;seatObstacleRevision++;}
        if(fridgeMotion.continuing)keepLooping=true;
      }


      resources.canalNormalTex.offset.x = (now * 0.000018) % 1;
      resources.canalNormalTex.offset.y = (now * 0.000011) % 1;

      const isOverview =
        currentPreset === 'lgf_all' ||
        currentPreset === 'g13_overview' ||
        currentPreset === 'g12_overview' ||
        currentPreset === 'g11_overview';
      resources.ceilingMesh.visible = !(
        isOverview ||
        camera.position.y >= 2.05 ||
        sectionHeightRef.current !== null
      );

      measureTool.group.visible = !hudHiddenRef.current;
      // The dollhouse mirrors are tiny; retain existing reflection textures
      // only while the orbit camera is actively moving. Restore a complete
      // reflection pass as soon as movement settles; walk views unchanged.
      const deferMirrors=overviewMirrorTrial&&firstDrawComplete&&isOverview&&!fp&&!flying&&now-lastOrbitChangeAt<140;
      if(runtimePointSession)runtimePointDraw('render',()=>withDeferredMirrorRefresh(renderer,deferMirrors,()=>renderer.render(scene,camera)));
      else withDeferredMirrorRefresh(renderer,deferMirrors,()=>renderer.render(scene,camera));
      // This opt-in only marks ready after the actual first renderer return.
      if(rendererRelease.runtimePoints&&!firstDrawComplete)setReady(true);
      firstDrawComplete=true;
      if(deferMirrors){
        if(mirrorRefreshTimer)window.clearTimeout(mirrorRefreshTimer);
        mirrorRefreshTimer=window.setTimeout(()=>{mirrorRefreshTimer=0;requestRender();},Math.max(1,145-(performance.now()-lastOrbitChangeAt)));
      }
      measureTool.syncLabelPositions(
        camera,
        host.clientWidth,
        host.clientHeight,
        labelDomMapRef.current
      );

      // Update live corner mini-map marker without React re-renders
      const markerEl = miniMapMarkerRef.current;
      if (markerEl) {
        camera.getWorldDirection(mapDir);
        const mx = Math.max(-10.5, Math.min(10.8, fp ? camera.position.x : controls.target.x));
        const mz = Math.max(-6.5, Math.min(6.2, fp ? camera.position.z : controls.target.z));
        const deg = (Math.atan2(mapDir.x, -mapDir.z) * 180) / Math.PI;
        markerEl.setAttribute(
          'transform',
          `translate(${mx.toFixed(2)}, ${mz.toFixed(2)}) rotate(${deg.toFixed(1)})`
        );
      }

      return keepLooping;
    };

    const scheduleRenderFrame = (continuing: boolean) => {
      if (disposed || !sceneReady) return;
      if (renderBusy) {
        // Every mutation before the queued RAF is already seen by that draw.
        // Keep all invalidations during rendering and software GPU completion.
        if(!coalesceQueuedFrames||frameStarted)renderDirty = true;
        return;
      }
      renderBusy = true;frameStarted=false;
      if (!continuing && !loopActive) {
        prevTime = performance.now();
      }
      rafId = requestAnimationFrame((now) => {
        rafId = 0;frameStarted=true;
        if (disposed) {
          renderBusy = false;
          loopActive = false;
          return;
        }
        let needMore = false;
        try {
          needMore = tickFrame(now);
        } catch (err) {
          renderBusy = false;
          loopActive = false;
          if (!disposed) {
            setWebglError(
              `Lower Ground Floor 3D render error (${err instanceof Error ? err.message : 'unknown error'}).`
            );
          }
          return;
        }
        const done = () => {
          renderBusy = false;
          if (needMore || renderDirty) {
            const keepGoing = needMore;
            renderDirty = false;
            scheduleRenderFrame(keepGoing);
          } else {
            loopActive = false;
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const requestRender = () => {
      scheduleRenderFrame(false);
    };

    const onOrbitChange=()=>{lastOrbitChangeAt=performance.now();requestRender();};
    controls.addEventListener('change', onOrbitChange);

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

    // Local review guard only; never exposed to URLs or UI.
    const privateDaylightCircuitReview: boolean = true;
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
      sunLight.intensity = (privateDaylightCircuitReview || currentMainLightsOn)
        ? profile.sun
        : profile.sun * (effectiveKey === 'night' ? 0.55 : 0.42);

      hemi.color.setHex(tod.hemiSky);
      hemi.groundColor.setHex(tod.hemiGround);
      hemi.intensity = (privateDaylightCircuitReview || currentMainLightsOn) ? profile.hemi : profile.hemi * 0.24;

      scene.environmentIntensity = (privateDaylightCircuitReview || currentMainLightsOn) ? profile.env : profile.env * 0.24;
      (scene.background as THREE.Color).setHex(tod.sceneBg);
      fog.color.setHex(tod.sceneBg);
      renderer.toneMappingExposure = profile.exposure;

      fillLight.color.setHex(profile.rectColor);
      fillLight.intensity = (privateDaylightCircuitReview || currentMainLightsOn) ? profile.fill : profile.fill * 0.22;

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
      syncInteractiveUi();
      requestRender();
    };

    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const flyTo = (
      v: { p: readonly [number, number, number]; t: readonly [number, number, number]; f: number },
      dur: number,
      done?: () => void,
      guard?: { check: () => boolean; interrupt: () => void }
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
        if (guard && !guard.check()) { flying = false; requestRender(); guard.interrupt(); return; }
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
      const targetEyeY = lowerGfFloorYAt(camera.position.x, camera.position.z) + EYE_OFFSET_M;
      camera.position.y = Math.min(camera.position.y, targetEyeY);
      syncEulerFromCamera();
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      updateDatumBadge();
      if (notify) callbacksRef.current.onWalkModeChange(true);
      requestRender();
    };

    const exitFP = (notify = false) => {
      fp = false;
      controls.enabled = true;
      if (notify) callbacksRef.current.onWalkModeChange(false);
      requestRender();
    };

    const applyPreset = (k: LowerGfPresetKey) => {
      if (seatPhaseLocal !== 'standing') resetSeatForNavigation();
      if (!welcomeTvEnabled&&localAudioEnabled && k !== currentPreset) localTvAudio.clear();
      if(welcomeTvEnabled&&k!==currentPreset)stopWelcomeForNavigation();
      currentPreset = k;
      syncInteractiveUi();
      const v = LOWER_GF_PRESETS[k];
      if (!v) return;

      const isDollhouse =
        k === 'lgf_all' || k === 'g13_overview' || k === 'g12_overview' || k === 'g11_overview';

      if (isDollhouse) {
        exitFP(true);
        flyTo(v, 640, () => {
          controls.enabled = true;
          controls.update();
          requestRender();
        });
        return;
      }

      if (fp) {
        const mid = {
          p: [
            (camera.position.x + v.p[0]) / 2,
            1.95,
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
        flyTo(v, 640, () => enterFP(true));
      }
    };

    const setWalkModeImperative = (wantWalk: boolean) => {
      const isOverview =
        currentPreset === 'lgf_all' ||
        currentPreset === 'g13_overview' ||
        currentPreset === 'g12_overview' ||
        currentPreset === 'g11_overview';
      // Do not clobber an in-flight preset transition fired alongside state sync
      if (flying && ((wantWalk && !isOverview) || (!wantWalk && isOverview))) {
        return;
      }
      if (wantWalk === fp && !flying) return;
      if (wantWalk) {
        if (isOverview || camera.position.y > 2.05) {
          const fallbackRoom: LowerGfPresetKey =
            currentPreset === 'g11_overview'
              ? 'g11_lounge'
              : currentPreset === 'g12_overview'
                ? 'g12_lounge'
                : 'g13_lounge';
          currentPreset = fallbackRoom;
          callbacksRef.current.onActivePresetChange?.(fallbackRoom);
          flyTo(LOWER_GF_PRESETS[fallbackRoom], 620, () => enterFP(true));
        } else {
          enterFP(true);
        }
      } else {
        const unitOverview: LowerGfPresetKey =
          LOWER_GF_PRESETS[currentPreset]?.unit === 'g13'
            ? 'g13_overview'
            : LOWER_GF_PRESETS[currentPreset]?.unit === 'g12'
              ? 'g12_overview'
              : LOWER_GF_PRESETS[currentPreset]?.unit === 'g11'
                ? 'g11_overview'
                : 'lgf_all';
        if (seatPhaseLocal !== 'standing') resetSeatForNavigation();
        if (!welcomeTvEnabled&&localAudioEnabled) localTvAudio.clear();
        if(welcomeTvEnabled)stopWelcomeForNavigation();
        currentPreset = unitOverview;
        callbacksRef.current.onActivePresetChange?.(unitOverview);
        exitFP(true);
        flyTo(LOWER_GF_PRESETS[unitOverview], 620, () => {
          controls.enabled = true;
          controls.update();
          requestRender();
        });
      }
    };

    // Hinged door toggle & visibility-aware horizontal collision helpers
    const isObjectVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const showHint = (msg: string) => {
      window.clearTimeout(hintTimerRef.current);
      setDoorHint(msg);
      hintTimerRef.current = window.setTimeout(() => setDoorHint(null), 3200);
    };

    const syncInteractiveUi = () => {
      const activeUnit = resolveLowerGfUnitAtX(
        fp ? camera.position.x : controls.target.x,
        currentPreset
      );
      const tvs =
        activeUnit === 'all'
          ? resources.tvHandles
          : resources.tvHandles.filter((t) => t.unitId === activeUnit);
      const lamps =
        activeUnit === 'all'
          ? accentLampHandles(resources.lampHandles)
          : accentLampHandles(resources.lampHandles).filter((l) => l.unitId === activeUnit);
      const curtains =
        activeUnit === 'all'
          ? resources.curtainHandles
          : resources.curtainHandles.filter((c) => c.unitId === activeUnit);

      setTvChannel(welcomeTvEnabled?(tvs[0]?.channel??'off'):(tvs[0]?.channel ?? resources.tvHandles[0]?.channel ?? 'off'));
      setLampsOn(lamps.some((l) => l.on));
      setMainLightsOn(currentMainLightsOn);
      setCurtainsOpen(curtains.length ? curtains.some((c) => c.open) : true);
    };

    const useLocalTv = () => !welcomeTvEnabled && localAudioEnabled && (currentPreset === 'g13_lounge'||(sharedInteractions&&!!lowerGfLoungeUnit(currentPreset))) && fp;
    const localTvAudio = createLocalTvAudio({
      createPlayer: () => new Audio(),
      createUrl: file => URL.createObjectURL(file),
      revokeUrl: url => URL.revokeObjectURL(url),
      onState: state => {
        if (disposed) return;
        setAudioState(state);
        const channel = state === 'playing' ? 'music' : 'off';
        for (const tv of resources.tvHandles) {
          if (tv.unitId === lowerGfLoungeUnit(currentPreset) && tv.channel !== channel) applyTvChannelState(tv, channel);
        }
        syncInteractiveUi();
        requestRender();
        if (state === 'error') showHint('Local audio unavailable. Choose a supported audio file you are authorized to play.');
      },
    });
    let welcomeOwner:'g11'|'g12'|'g13'|null=null;
 const welcomeRooms=welcomeTvEnabled?LOWER_GF_ROOMS.filter(r=>r.id.endsWith('_living')):[];
 const roomHere=()=>fp&&!flying?welcomeRooms.find(r=>insideWelcomeRoom(camera.position.x,camera.position.z,r.polygonXZ))?.unit:null;
 const welcome=welcomeTvEnabled?createWelcomeTv({
   createPlayer:()=>new Audio(),createUrl:f=>URL.createObjectURL(f),revokeUrl:u=>URL.revokeObjectURL(u),
   onState:state=>{if(disposed)return;setAudioState(state.audio);setWelcomeSelected(state.selected);
     const channel:TvChannelId=state.powered?'welcome':'off';
     for(const tv of resources.tvHandles)if(tv.unitId===welcomeOwner&&tv.channel!==channel)applyTvChannelState(tv,channel);
     setTvChannel(channel);requestRender();if(state.powered&&state.audio==='error')showHint('Welcome TV is on, but the browser could not play the audio. Turn it off and on to retry.');
   },
 }):null;
 stopWelcomeForNavigation=()=>{if(welcome?.isPowered())welcome.stop();welcomeOwner=null;};
 checkWelcomeRoom=()=>{if(welcome?.isPowered()&&roomHere()!==welcomeOwner)stopWelcomeForNavigation()};
 const welcomePageHide=()=>stopWelcomeForNavigation();
 const welcomeVisibility=()=>{if(document.hidden)stopWelcomeForNavigation()};
 if(welcome){window.addEventListener('pagehide',welcomePageHide);document.addEventListener('visibilitychange',welcomeVisibility)}
 const toggleWelcome=(requestedUnit?:'g11'|'g12'|'g13'|'twobed')=>{
   const unit=roomHere();if(!welcome||!unit||(unit!=='g11'&&unit!=='g12'&&unit!=='g13')||(requestedUnit&&unit!==requestedUnit)){showHint('Walk into the apartment living room to use its Welcome TV.');return}
   if(!resources.tvHandles.some(t=>t.unitId===unit)){showHint('TV is still loading. Try again when available.');return}
   if(welcome.isPowered()&&welcomeOwner!==unit)stopWelcomeForNavigation();
   welcomeOwner=unit;void welcome.toggle();
 };
 clearAudioOnContextLoss = () => { if(!welcomeTvEnabled&&localAudioEnabled)localTvAudio.clear();if(welcome)stopWelcomeForNavigation(); };
    const toggleLocalTvAudio = () => {
      if (localTvAudio.getState() === 'empty' || localTvAudio.getState() === 'error') {
        showHint('Choose an authorized local audio file before playing TV music.');
        return;
      }
      void localTvAudio.toggle();
    };
    const cycleActiveTv = () => { if(welcome){toggleWelcome();return;}
      if (useLocalTv()) { toggleLocalTvAudio(); return; }
      const activeUnit = resolveLowerGfUnitAtX(
        fp ? camera.position.x : controls.target.x,
        currentPreset
      );
      const tvs =
        activeUnit === 'all'
          ? resources.tvHandles
          : resources.tvHandles.filter((t) => t.unitId === activeUnit);
      const targets = tvs.length ? tvs : resources.tvHandles;
      if (!targets.length) return;
      const nextCh = nextTvChannel(targets[0].channel);
      for (const t of targets) applyTvChannelState(t, nextCh);
      setTvChannel(nextCh);
      requestRender();
      showHint(`TV · ${TV_CHANNEL_LABELS[nextCh]}`);
    };

    const toggleActiveLamps = () => {
      const activeUnit = resolveLowerGfUnitAtX(
        fp ? camera.position.x : controls.target.x,
        currentPreset
      );
      const lamps =
        activeUnit === 'all'
          ? accentLampHandles(resources.lampHandles)
          : accentLampHandles(resources.lampHandles).filter((l) => l.unitId === activeUnit);
      const targets = lamps.length ? lamps : accentLampHandles(resources.lampHandles);
      if (!targets.length) return;
      const nextOn = !targets.some((l) => l.on);
      for (const l of targets) {
        l.manualOverride = true;
        applyLampState(l, nextOn);
      }
      setLampsOn(nextOn);
      requestRender();
      const scopeLabel = activeUnit === 'all' ? 'All Lower GF lamps' : `${activeUnit.toUpperCase()} lamps`;
      showHint(`${scopeLabel} turned ${nextOn ? 'on' : 'off'}`);
    };

    const toggleMainLights = () => {
      currentMainLightsOn = !currentMainLightsOn;
      applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);
      showHint(`Main ceiling lights turned ${currentMainLightsOn ? 'on' : 'off'}`);
    };

    const toggleCurtains = () => {
      const activeUnit = resolveLowerGfUnitAtX(
        fp ? camera.position.x : controls.target.x,
        currentPreset
      );
      const curtains =
        activeUnit === 'all'
          ? resources.curtainHandles
          : resources.curtainHandles.filter((c) => c.unitId === activeUnit);
      const targets = curtains.length ? curtains : resources.curtainHandles;
      if (!targets.length) return;
      const nextOpen = !targets.some((c) => c.open);
      for (const c of targets) applyCurtainState(c, nextOpen);
      setCurtainsOpen(nextOpen);
      requestRender();
      const scopeLabel =
        activeUnit === 'all' ? 'All curtains' : `${activeUnit.toUpperCase()} curtains`;
      showHint(`${scopeLabel} ${nextOpen ? 'drawn open' : 'completely closed'}`);
    };

    const wardrobeObstacles=(leaf:typeof resources.wardrobeLeaves[number],refresh=false)=>wardrobeObstacleCache((leaf.wardrobeId??'g13_wardrobe1')+':'+leaf.side,wardrobeObstacleRevision,()=>{
      const owner=leaf.pivot.parent;
      const isOwn=(obj:THREE.Object3D)=>{for(let p:THREE.Object3D|null=obj;p;p=p.parent)if(p===owner)return true;return false;};
      const obstacles:WardrobeObstacle[]=[];
      const precise=sharedInteractions&&leaf.wardrobeId!=='g13_wardrobe1';
      const consider=(obj:THREE.Object3D)=>{if(isOwn(obj)||!isObjectVisible(obj))return;
        if(precise){obj.traverse(m=>{if(m instanceof THREE.Mesh&&!isOwn(m)&&isObjectVisible(m))obstacles.push(wardrobeMeshObstacle(m));});return;}
        const box=new THREE.Box3().setFromObject(obj);if(!box.isEmpty())obstacles.push(box);};
      for(const obj of resources.collidableMeshes)consider(obj);
      // Include decorative/non-Walk furnishings and room doors in the sweep.
      resources.root.traverse(obj=>{
        const id=leaf.wardrobeId??'g13_wardrobe1';
        const unit=id.slice(0,3),room=id.endsWith('2')?'bed2':id.startsWith('g11')?'bed':'bed1';
        if(obj.name.startsWith('Furn_'+unit+'_'+room)||obj.name.startsWith('AssetSlot_'+unit+'_'+room))consider(obj);
      });
      resources.doors.forEach(d=>consider(d.hitMesh));
      return obstacles;
    },refresh);
    const toggleWardrobe=(side:WardrobeSide, hitId?:string)=>{
      const id=sharedInteractions?(hitId??wardrobeIdForPreset(currentPreset)):(currentPreset==='g13_bed1'?'g13_wardrobe1':null);
      if(!id)return;
      const leaf=resources.wardrobeLeaves.find(l=>l.side===side&&l.wardrobeId===id);if(!leaf)return;
      const obstacles=wardrobeObstacles(leaf,true),walker=fp?camera.position:null;
      const target=leaf.target>.001?0:id==='g13_wardrobe1'?wardrobeMaxOpen(side):availableWardrobeAngle(leaf,obstacles,walker);
      if((leaf.target<=.001&&target===0)||!wardrobeSweepClear(leaf,target,obstacles,walker)){
        showHint('Wardrobe door needs clearance. Step back or move away.');return;
      }
      leaf.target=target;updateWardrobeUi(id,side,target>0);requestRender();
    };
    const interactiveRay = new THREE.Raycaster();
    // Only the opt-in soft sofa substitutes visibly rendered surfaces for
    // the exact hidden-material Walk proxies in user-facing ray picking.
    // Ordinary collision still uses resources.collidableMeshes untouched.
    const softPickSurfaces:THREE.Object3D[]=[];
    if(g13SoftSofaRequested(window.location.search,activePresetRef.current))resources.root.traverse(o=>{if(isG13SoftVisual(o))softPickSurfaces.push(o);});
    const interactAt = (ndcX: number, ndcY: number, maxDist: number, doorsOnly = false) => {
      interactiveRay.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const pickColliders=g13SoftPickColliders(resources.collidableMeshes,softPickSurfaces);
      const targets = doorsOnly
        ? pickColliders.concat(resources.doors.map((d) => d.hitMesh))
        : [
            ...pickColliders,
            ...resources.doors.map((d) => d.hitMesh),
            ...resources.interactiveMeshes,
          ];
      const hits = interactiveRay.intersectObjects(targets, true);
      const resolved = resolveInteractiveHit(hits, isObjectVisible, maxDist);
      if (!resolved) return false;

      if (resolved.kind === 'door') {
        const door = resources.doors[resolved.doorIdx];
        if (door) {
          door.open = !door.open;
          requestRender();
          showHint(`${door.def.label} door ${door.open ? 'opened' : 'closed'}`);
          return true;
        }
        return false;
      }

      if (doorsOnly) return false;

      if(resolved.kind==='wardrobe'){toggleWardrobe(resolved.side,resolved.wardrobeId);return true;}
      if(resolved.kind==='fridge'&&sharedInteractions){
        const handle=resources.fridgeHandles[resolved.unitId];
        if(handle){toggleFridge(resolved.compartment??handle.compartmentAt(resolved.point),resolved.unitId);return true;}
      }
      if (resolved.kind === 'tv') {
        const exactTv=resources.tvHandles.find(t=>t.id===resolved.interactiveId);
        if(welcome){const tv=exactTv??resources.tvHandles.find(t=>resolved.interactiveId===t.unitId+'_tv'&&t.id.startsWith(resolved.interactiveId+'_prop_'));if(!tv){showHint('TV is still loading. Try again when available.');return true}toggleWelcome(tv.unitId);return true;}
        const tv=exactTv??resources.tvHandles[0];
        if (tv) {

          if (useLocalTv() && tv.unitId === lowerGfLoungeUnit(currentPreset)) { toggleLocalTvAudio(); return true; }
          const nextCh = nextTvChannel(tv.channel);
          applyTvChannelState(tv, nextCh);
          syncInteractiveUi();
          requestRender();
          showHint(`${tv.label} · ${TV_CHANNEL_LABELS[nextCh]}`);
          return true;
        }
      } else if (resolved.kind === 'lamp') {
        const lamp = resources.lampHandles.find((l) => l.id === resolved.interactiveId);
        if (lamp) {
          if(isMainCeilingLamp(lamp)){toggleMainLights();return true;}
          lamp.manualOverride = true;
          applyLampState(lamp, !lamp.on);
          syncInteractiveUi();
          requestRender();
          showHint(`${lamp.label} turned ${lamp.on ? 'on' : 'off'}`);
          return true;
        }
      } else if (resolved.kind === 'curtain') {
        const curtain = resources.curtainHandles.find((c) => c.id === resolved.interactiveId);
        if (curtain) {
          applyCurtainState(curtain, !curtain.open);
          syncInteractiveUi();
          requestRender();
          showHint(`Window curtains ${curtain.open ? 'drawn open' : 'completely closed'}`);
          return true;
        }
      }

      return false;
    };

    // Horizontal raycast collision at ankle/knee and chest relative to current floor level
    const colRay = new THREE.Raycaster();
    const rayOrigin = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const closedDoorCache: THREE.Object3D[] = [];
    const hasVisibleHit = (hits: THREE.Intersection[]): boolean => {
      for (let i = 0; i < hits.length; i++) {
        if (isObjectVisible(hits[i].object)) return true;
      }
      return false;
    };
    // Analytic wall volumes: door openings split, window openings solid
    // (glass/curtain), so proximity clipping cannot cross the facade.
    const wallBoxes: WalkCollisionBox[] = [];
    for (const w of LOWER_GF_WALLS) {
      const doors = (w.openings ?? []).filter((o) => o.kind === 'door').sort((a, b) => a.t0 - b.t0);
      let cursor = 0;
      const spans: Array<[number, number]> = [];
      for (const d of doors) { if (d.t0 > cursor) spans.push([cursor, d.t0]); cursor = Math.max(cursor, d.t1); }
      if (cursor < 1) spans.push([cursor, 1]);
      for (const [t0, t1] of spans) {
        wallBoxes.push(segmentCollisionBox(
          `${w.id}-${t0.toFixed(2)}`,
          w.start[0] + (w.end[0] - w.start[0]) * t0,
          w.start[1] + (w.end[1] - w.start[1]) * t0,
          w.start[0] + (w.end[0] - w.start[0]) * t1,
          w.start[1] + (w.end[1] - w.start[1]) * t1,
          (w.thicknessM ?? 0.132) + 0.06,
        ));
      }
    }
    let furnitureBoxes: WalkCollisionBox[] = [];
    let furnitureBoxSourceCount = -1;
    const refreshFurnitureBoxes = () => {
      if (resources.collidableMeshes.length === furnitureBoxSourceCount) return;
      furnitureBoxSourceCount = resources.collidableMeshes.length;
      const boxes: WalkCollisionBox[] = [];
      const bb = new THREE.Box3();
      const size = new THREE.Vector3();
      const centre = new THREE.Vector3();
      for (const obj of resources.collidableMeshes) {
        let cur: THREE.Object3D | null = obj;
        let isFurniture = false;
        while (cur) {
          if (/^(Furn_|AssetSlot_)/.test(cur.name)) { isFurniture = true; break; }
          cur = cur.parent;
        }
        if (!isFurniture || (!isObjectVisible(obj)&&!obj.userData.g13FridgeCollisionProxy)) continue;
        bb.setFromObject(obj);
        if (bb.isEmpty()) continue;
        bb.getSize(size); bb.getCenter(centre);
        if (size.x > 4 || size.z > 4 || size.y > 3) continue;
        boxes.push((g12DeskTopObbReview?g12DeskTopWalkBox(obj):null)??(g12WardrobeBodyObbReview?g12WardrobeBodyWalkBox(obj):null)??(sharedInteractions?donorSofaWalkBox(obj):null)??{ id: obj.name || 'furniture', cx: centre.x, cz: centre.z, hx: Math.max(0.05, size.x / 2), hz: Math.max(0.05, size.z / 2), minY: bb.min.y, maxY: bb.max.y });
      }
      furnitureBoxes = boxes;
    };
    const toggleFridge=(which:G13Compartment,hitUnit?:LowerGfInteractionUnit)=>{
      const unit=sharedInteractions&&hitUnit?hitUnit:lowerGfKitchenUnit(currentPreset);
      const h=unit&&resources.fridgeHandles[unit];
      if(!h||!unit||measureModeRef.current||inspectModeRef.current)return;
      if(fp&&!h.sweepClear(which,camera.position,.36)){showHint('Step back from the appliance before moving its door');return;}
      h.setOpen(which,!h.open[which]);
      furnitureBoxSourceCount=-1;seatObstacleRevision++;
      setFridgeOpenByUnit(old=>({...old,[unit]:{...h.open}}));requestRender();
      showHint(which==='fridge'?(h.open.fridge?'Fridge opened':'Fridge closed'):(h.open.freezer?'Freezer opened':'Freezer closed'));
    };
    const g12PassageReview = g12BedroomPassageRequested(window.location.search)||releasedInteriorFeature(window.location.search,'g12BedroomPassageReview');
    const g12WardrobeBodyObbReview=sharedInteractions&&g12PassageReview&&g12WardrobeBodyObbReleased(rendererReleaseSearch??window.location.search);
    const g12DeskTopObbReview=sharedInteractions&&g12PassageReview&&g12DeskTopObbReleased(rendererReleaseSearch??window.location.search);
    const blockedFrom = (x: number, z: number, dx: number, dz: number): boolean => {
      refreshFurnitureBoxes();
      const floorY0 = lowerGfFloorYAt(x, z);
      const clearance = resolveG12WalkClearance(g12PassageReview,currentPreset,x,z,dx,dz);
      if (walkMoveBlocked(x, z, dx, dz, wallBoxes, clearance.wallRadius, floorY0)) return true;
      if (walkMoveBlocked(x, z, dx, dz, furnitureBoxes, clearance.furnitureRadius, floorY0)) return true;
      const fridgeSweep=Object.values(resources.fridgeHandles).flatMap(h=>h.transitionBoxes());
      if(fridgeSweep?.length&&walkMoveBlocked(x,z,dx,dz,fridgeSweep,.36,floorY0))return true;
      const len = Math.hypot(dx, dz);
      if (len < 1e-5) return false;
      rayDir.set(dx / len, 0, dz / len);
      const floorY = lowerGfFloorYAt(x, z);
      closedDoorCache.length = 0;
      for (let i = 0; i < resources.doors.length; i++) {
        if (!resources.doors[i].open) closedDoorCache.push(resources.doors[i].hitMesh);
      }
      for (const relH of [0.25, 0.75, 1.25, 1.58]) {
          for(const side of [-clearance.raySide,0,clearance.raySide]) {
        rayOrigin.set(x - side*rayDir.z, floorY + relH, z + side*rayDir.x);
        colRay.set(rayOrigin, rayDir);
        colRay.far = len + (side===0 ? clearance.rayFront : clearance.raySideFront);
        if (hasVisibleHit(colRay.intersectObjects(resources.collidableMeshes, false))) return true;
        if (
          closedDoorCache.length > 0 &&
          hasVisibleHit(colRay.intersectObjects(closedDoorCache, false))
        ) {
          return true;
        }
      }
          }
      return false;
    };
    const blocked = (dx: number, dz: number): boolean => blockedFrom(camera.position.x, camera.position.z, dx, dz);

    const keys: Record<string, boolean> = {};
    const clearSeatInput = () => {
      for (const k of Object.keys(keys)) keys[k] = false;
      velX = 0; velZ = 0;
      joyVectorRef.current = { x: 0, y: 0 };
      turnRateRef.current = 0;
    };
    const resetSeatForNavigation = () => {
      clearSeatInput();
      standPose = null;
      seatArcWaypoint = null;
      seatApproachEntry = null;
      updateSeatPhase('standing');
    };
    const isSofaObject = (obj: THREE.Object3D) => {
      const unit=lowerGfLoungeUnit(currentPreset);if(!unit)return false;
      const names=sofaSlotNames(unit);
      for (let o: THREE.Object3D | null = obj; o; o = o.parent) {
        if (names.some(name=>name===o!.name)) return true;
      }
      return false;
    };
    const seatObstacles = (includeSofa = false) => {
      const boxes = wallBoxes.slice();
      const meshBoxes = new Set<THREE.Object3D>(resources.collidableMeshes.concat(resources.doors.map(d => d.hitMesh)));
      // Even furnishings that ordinary Walk ignores (coffee table, plants,
      // etc.) must not be crossed by the deliberate seat camera transition.
      resources.root.traverse(obj => {
        const unit=lowerGfLoungeUnit(currentPreset);
        if (!unit||!(obj.name.startsWith('Furn_'+unit+'_')||obj.name.startsWith('AssetSlot_'+unit+'_')) || (!includeSofa && isSofaObject(obj))) return;
        obj.traverse(mesh => { if (mesh instanceof THREE.Mesh) meshBoxes.add(mesh); });
      });
      for (const obj of meshBoxes) {
        if ((!includeSofa && isSofaObject(obj)) || !isObjectVisible(obj)) continue;
        const b = new THREE.Box3().setFromObject(obj);
        if (b.isEmpty()) continue;
        // Large architectural mesh bounds are already handled by wallBoxes;
        // never interpret a bounding box around a whole floor as furniture.
        const size = b.getSize(new THREE.Vector3());
        if (size.x > 4 || size.z > 4 || size.y > 3) continue;
        const c = b.getCenter(new THREE.Vector3());
        // Only the explicit G13 seating sweeps get the exact authored
        // lower canal masonry OBB. Ordinary Walk boxes/rays are unchanged.
        const preciseWall=seatEnabled&&currentPreset==='g13_lounge' ? g13SeatFirstCanalWallObb(obj) : null;
        boxes.push(preciseWall??(sharedInteractions?donorSofaWalkBox(obj):null)??{ id: obj.name, cx: c.x, cz: c.z, hx: size.x / 2, hz: size.z / 2, minY: b.min.y, maxY: b.max.y });
      }
      return boxes;
    };
    const ordinarySeatWalkClear = (a: readonly [number, number, number], b: readonly [number, number, number]) =>
      !blockedFrom(a[0], a[2], b[0] - a[0], b[2] - a[2]);
    const standingSeatLaneClear = (a: readonly [number, number, number], b: readonly [number, number, number], floor: number) =>
      Math.abs(lowerGfFloorYAt(a[0], a[2]) - floor) <= .01 && Math.abs(lowerGfFloorYAt(b[0], b[2]) - floor) <= .01 &&
      modernSeatApproachLaneClear(a, b, seatObstacles(true), floor, ordinarySeatWalkClear);
    const robustStandingEntry = (p: readonly [number,number,number], floor: number) =>
      seatSegmentExtraClearance(p,p,seatObstacles(true),floor) >= SEAT_ARC_MIN_EXTRA_CLEARANCE_M;
    const robustContactLegClear = (a: readonly [number, number, number], b: readonly [number, number, number], floor: number, slide: boolean) => {
      const obstacles = seatObstacles();
      const sweep = slide ? seatContactSegmentClear : seatPathClear;
      return sweep(a, b, obstacles, floor) && sweep(b, a, obstacles, floor) &&
        seatSegmentExtraClearance(a, b, obstacles, floor) >= SEAT_ARC_MIN_EXTRA_CLEARANCE_M;
    };
    // During the short explicit sitting/standing transition, asset replacement
    // or an already-moving door can change obstacle geometry. Recheck the
    // remaining phase before the next frame in that case (ordinary Walk and
    // ordinary preset flight do not pay this additional work).
    const seatPhaseFlight = (
      view: {p: readonly [number,number,number]; t: readonly [number,number,number]; f: number},
      duration: number, validate: () => boolean, interrupt: () => void, done: () => void,
    ) => {
      let revision=seatObstacleRevision;
      let doors=resources.doors.map(d=>d.curRotY);
      flyTo(view,duration,done,{
        check: () => {
          const moved=resources.doors.some((d,i)=>Math.abs(d.curRotY-doors[i])>.0001);
          if(revision===seatObstacleRevision&&!moved)return true;
          revision=seatObstacleRevision;doors=resources.doors.map(d=>d.curRotY);
          scene.updateMatrixWorld(true);
          return validate();
        },
        interrupt,
      });
    };
    const finishStanding = () => {
      clearSeatInput(); syncEulerFromCamera();
      standPose = null; seatArcWaypoint = null; seatApproachEntry = null; updateSeatPhase('standing');
      requestRender();
    };
    const finishSeated = () => {
      clearSeatInput(); syncEulerFromCamera(); updateSeatPhase('seated'); requestRender();
    };
    const freezeContact = () => {
      finishSeated();
      showHint('Sofa path changed. No further movement. Try Stand when clear, or Exit.');
    };
    const restoreStanding = () => {
      if (!standPose || seatPhaseLocal !== 'seated' || flying) return;
      const restore = standPose;
      const floor = lowerGfFloorYAt(restore.p[0], restore.p[2]);
      const waypoint = seatArcWaypoint;
      const entry = seatApproachEntry ?? restore.p;
      const from = camera.position.toArray();
      const reverseContactClear = () => waypoint
        ? robustContactLegClear(camera.position.toArray(), waypoint, floor, true) &&
          robustContactLegClear(waypoint, entry, floor, false)
        : seatPathClear(camera.position.toArray(), entry, seatObstacles(), floor);
      const reverseLaneClear = () => !seatApproachEntry || (robustStandingEntry(entry,floor) && standingSeatLaneClear(entry, restore.p, floor));
      if (!reverseContactClear() || !reverseLaneClear()) {
        showHint('Standing path is obstructed. Choose Exit or another room if the path does not clear.');
        return;
      }
      controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2));
      clearSeatInput(); updateSeatPhase('rising');
      const atEntry = () => {
        // New obstruction while contact path was being exited: remain safely
        // standing at the validated entry, never force a move to the old pose.
        if (!seatApproachEntry) { finishStanding(); return; }
        if (!standingSeatLaneClear(camera.position.toArray(), restore.p, floor)) {
          finishStanding(); showHint('Standing safely here; original position is obstructed.'); return;
        }
        seatPhaseFlight(restore,240,
          ()=>standingSeatLaneClear(camera.position.toArray(),restore.p,floor),
          ()=>{finishStanding();showHint('Standing safely here; original position is obstructed.');},finishStanding);
      };
      if (waypoint) {
        seatPhaseFlight({...restore,p:waypoint},230,
          ()=>robustContactLegClear(camera.position.toArray(),waypoint,floor,true),freezeContact,()=>{
            if (!robustContactLegClear(camera.position.toArray(), entry, floor, false)) {freezeContact();return;}
            seatPhaseFlight({...restore,p:entry},450,
              ()=>robustContactLegClear(camera.position.toArray(),entry,floor,true),freezeContact,atEntry);
          });
      } else if(seatApproachEntry) seatPhaseFlight({...restore,p:entry},500,
        ()=>seatContactSegmentClear(camera.position.toArray(),entry,seatObstacles(),floor),freezeContact,atEntry);
      else seatPhaseFlight(restore,500,
        ()=>seatContactSegmentClear(camera.position.toArray(),restore.p,seatObstacles(),floor),freezeContact,finishStanding);
    };
    const toggleSeat = (allowLoungeApproach = true, jumpToSeat = false) => {
      const unit=lowerGfSeatUnit(currentPreset,sharedInteractions,fp,measureModeRef.current,inspectModeRef.current);
      if (!seatEnabled || !unit) return;
      if(flying){showHint('Wait for the lounge view to finish moving.');return;}
      if (seatPhaseLocal === 'seated') { restoreStanding(); return; }
      if (seatPhaseLocal !== 'standing') return;
      const [fallbackName,donorName]=sofaSlotNames(unit);
      const fallback = scene.getObjectByName(fallbackName);
      const donor = scene.getObjectByName(donorName);
      const sofa = fallback && isObjectVisible(fallback) ? fallback : donor;
      if (!sofa || !isObjectVisible(sofa)) { showHint('Sofa is still loading. Try again shortly.'); return; }
      scene.updateMatrixWorld(true);
      const bounds = new THREE.Box3();
      const inv = sofa.matrixWorld.clone().invert();
      sofa.traverse(obj => {
        if (!(obj instanceof THREE.Mesh) || !isObjectVisible(obj)) return;
        obj.geometry.computeBoundingBox();
        if (!obj.geometry.boundingBox) return;
        bounds.union(obj.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(obj.matrixWorld)));
      });
      const local = sofa.worldToLocal(camera.position.clone()).toArray();
      const sofaBounds = {xMin:bounds.min.x,xMax:bounds.max.x,zMin:bounds.min.z,zMax:bounds.max.z,yMax:bounds.max.y};
      const strictSeat = bounds.isEmpty() ? null : sofaSeatLocalPose(local, sofaBounds);
      const lateralIntent = !strictSeat && !bounds.isEmpty() && sofa.userData.provisionalModernSofa === true
        ? modernSeatLateralIntent(local,sofaBounds) : null;
      const seat = strictSeat ?? lateralIntent;
      const toWorld = (pose: readonly [number,number,number]) =>
        sofa.localToWorld(new THREE.Vector3().fromArray(pose)).toArray();
      const floor = lowerGfFloorYAt(camera.position.x, camera.position.z);
      if(jumpToSeat&&sharedInteractions&&sofa.userData.provisionalModernSofa!==true&&!bounds.isEmpty()){
        const entry=chooseLoungeSeatEntry(camera.position.toArray(),local,sofaBounds,toWorld,seatObstacles(),seatObstacles(true),floor,ordinarySeatWalkClear,lowerGfFloorYAt);
        if(!entry){showHint('No safe sofa viewpoint is available right now. Try another cushion or room.');return;}
        clearSeatInput();camera.position.fromArray(entry);
        const target=sofa.getWorldPosition(new THREE.Vector3());target.y=floor+1.0;
        controls.target.copy(target);camera.lookAt(target);syncEulerFromCamera();requestRender();
        toggleSeat(false);return;
      }
      const approachLounge = () => {
        if(!allowLoungeApproach||!sharedInteractions||sofa.userData.provisionalModernSofa===true||bounds.isEmpty())return false;
        const from=camera.position.toArray(),route=chooseLoungeSeatRoute(from,local,sofaBounds,toWorld,seatObstacles(),seatObstacles(true),floor,ordinarySeatWalkClear,lowerGfFloorYAt);
        if(!route?.length)return false;
        const legClear=(a:readonly[number,number,number],b:readonly[number,number,number])=>loungeStandingLegClear(a,b,seatObstacles(true),floor,ordinarySeatWalkClear,lowerGfFloorYAt);
        clearSeatInput();updateSeatPhase('sitting');showHint('Moving to the sofa along a clear route…');
        controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2));
        const stopped=()=>{finishStanding();showHint('Sofa approach is obstructed. Walk a little closer and try again.');};
        const step=(i:number)=>{
          if(i===route.length){finishStanding();toggleSeat(false);return;}
          const p=route[i],a=camera.position.toArray();
          if(!lowerGfSeatUnit(currentPreset,sharedInteractions,fp,measureModeRef.current,inspectModeRef.current)||!legClear(a,p)){stopped();return;}
          const forward=new THREE.Vector3().fromArray(sofa.getWorldPosition(new THREE.Vector3()).toArray());forward.y=p[1]-.25;
          seatPhaseFlight({p,t:forward.toArray(),f:camera.fov},Math.max(250,Math.min(1350,Math.hypot(p[0]-a[0],p[2]-a[2])*650)),
            ()=>legClear(camera.position.toArray(),p),stopped,()=>step(i+1));
        };
        step(0);return true;
      };
      if (!seat) { if(!approachLounge())showHint('No clear path from here. Move closer or choose Jump to sofa & sit.'); return; }
      const p = toWorld(seat);
      if (Math.abs(lowerGfFloorYAt(p[0], p[2]) - floor) > .01) {
        showHint('No clear route to the sofa from here. Try the other cushion.'); return;
      }
      const obstacles = seatObstacles();
      const from = camera.position.toArray();
      let waypoint: [number,number,number] | null = null;
      let entry: [number,number,number] | null = null;
      const directClear = !!strictSeat && seatPathClear(from,p,obstacles,floor) && seatPathClear(p,from,obstacles,floor);
      if (!directClear && sofa.userData.provisionalModernSofa === true) {
        const localBounds = (name:string): SeatContactBounds | null => {
          const mesh=sofa.getObjectByName(name);
          if (!(mesh instanceof THREE.Mesh) || !isObjectVisible(mesh)) return null;
          mesh.geometry.computeBoundingBox();
          if (!mesh.geometry.boundingBox) return null;
          const b=mesh.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(mesh.matrixWorld));
          if (b.isEmpty()) return null;
          return {xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMax:b.max.y};
        };
        const cushion=localBounds(seat[0]>=0?'Sofa_Seat_R':'Sofa_Seat_L');
        const leftArm=localBounds('Sofa_Arm_L'),rightArm=localBounds('Sofa_Arm_R');
        if(cushion&&leftArm&&rightArm){
          const arc=strictSeat ? chooseModernSeatContactArc(local,seat,sofaBounds,cushion,[leftArm,rightArm],toWorld,obstacles,floor) : null;
          if(arc){
            const candidate=toWorld(arc.waypoint);
            if(Math.abs(lowerGfFloorYAt(candidate[0],candidate[2])-floor)<=.01)waypoint=candidate;
          }
          if(!waypoint){
            const approach=chooseModernSeatAutoApproach(local,seat,sofaBounds,cushion,[leftArm,rightArm],toWorld,
              obstacles,seatObstacles(true),floor,ordinarySeatWalkClear,lowerGfFloorYAt,!!lateralIntent);
            if(approach){entry=toWorld(approach.entry);waypoint=toWorld(approach.waypoint);}
          }
        }
      }
      if(!directClear&&!waypoint&&sharedInteractions&&strictSeat&&sofa.userData.provisionalModernSofa!==true){
        const approach=chooseDonorSeatApproach(local,sofaBounds,toWorld,obstacles,seatObstacles(true),floor,ordinarySeatWalkClear,lowerGfFloorYAt);
        if(approach)entry=toWorld(approach.entry);
      }
      if(!directClear&&!waypoint&&!entry){
        if(approachLounge())return;
        showHint(sofa.userData.provisionalModernSofa===true
          ? 'No clear route. Step slightly toward the open outer edge of the cushion, or try the other cushion.'
          : 'No clear route to the sofa from here. Try the other cushion.');
        return;
      }
      const startTarget=camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2));
      const original={p:from,t:startTarget.toArray(),f:camera.fov};
      standPose=original;seatArcWaypoint=waypoint;seatApproachEntry=entry;
      controls.target.copy(startTarget);
      const [tvDonorName,tvFallbackName]=tvSlotNames(unit);
      const tv=scene.getObjectByName(tvDonorName)??scene.getObjectByName(tvFallbackName);
      const target=tv?.getWorldPosition(new THREE.Vector3())??sofa.localToWorld(new THREE.Vector3(seat[0],1,2.5));
      target.y=floor+1.05;
      clearSeatInput();updateSeatPhase('sitting');
      const view={p,t:target.toArray(),f:camera.fov};
      const finish=()=>{finishSeated();if(measureModeRef.current||inspectModeRef.current)restoreStanding();};
      // Abort before contact if room/mode/obstacle changed. If a short
      // approach was used, reverse only when current ordinary Walk permits.
      const abortStanding=()=>{
        if(entry&&standingSeatLaneClear(camera.position.toArray(),original.p,floor)){
          seatPhaseFlight(original,240,
            ()=>standingSeatLaneClear(camera.position.toArray(),original.p,floor),
            ()=>{finishStanding();showHint('Standing safely here; original position is obstructed.');},
            ()=>{finishStanding();showHint('Sofa path changed. Try again from a clear position.');});
        }else{finishStanding();showHint('Sofa path changed. Standing safely here.');}
      };
      const beginContact=()=>{
        if(entry&&!robustStandingEntry(camera.position.toArray(),floor)){abortStanding();return;}
        if(!lowerGfSeatUnit(currentPreset,sharedInteractions,fp,measureModeRef.current,inspectModeRef.current)){abortStanding();return;}
        if(lateralIntent){
          const currentEntry=sofaSeatLocalPose(sofa.worldToLocal(camera.position.clone()).toArray(),sofaBounds);
          if(!isObjectVisible(sofa)||!currentEntry||currentEntry.some((v,i)=>Math.abs(v-seat[i])>.005)){abortStanding();return;}
        }
        const current=camera.position.toArray();
        if(waypoint){
          if(!robustContactLegClear(current,waypoint,floor,false)||!robustContactLegClear(waypoint,p,floor,true)){
            abortStanding();return;
          }
          const contactStartPose={p:current,t:controls.target.toArray(),f:camera.fov};
          const recoverFirstLeg=()=>{
            if(!robustContactLegClear(camera.position.toArray(),contactStartPose.p,floor,true)){freezeContact();return;}
            seatPhaseFlight(contactStartPose,300,
              ()=>robustContactLegClear(camera.position.toArray(),contactStartPose.p,floor,true),
              freezeContact,abortStanding);
          };
          seatPhaseFlight({...view,p:waypoint},450,
            ()=>robustContactLegClear(camera.position.toArray(),waypoint,floor,true),recoverFirstLeg,()=>{
              if(!robustContactLegClear(camera.position.toArray(),p,floor,true)){freezeContact();return;}
              seatPhaseFlight(view,230,
                ()=>robustContactLegClear(camera.position.toArray(),p,floor,true),freezeContact,finish);
            });
        }else{
          if(!seatPathClear(current,p,seatObstacles(),floor)){abortStanding();return;}
          seatPhaseFlight(view,560,()=>seatContactSegmentClear(camera.position.toArray(),p,seatObstacles(),floor),freezeContact,finish);
        }
      };
      if(entry){
        if(!standingSeatLaneClear(from,entry,floor)||!robustStandingEntry(entry,floor)){finishStanding();showHint('Standing approach obstructed. Try the other cushion.');return;}
        const offset=new THREE.Vector3().fromArray(original.t).sub(new THREE.Vector3().fromArray(original.p));
        const entryTarget=new THREE.Vector3().fromArray(entry).add(offset).toArray();
        seatPhaseFlight({p:entry,t:entryTarget,f:original.f},240,
          ()=>standingSeatLaneClear(camera.position.toArray(),entry!,floor),abortStanding,beginContact);
      }else beginContact();
    };
    const exitSeatForTool = () => {
      if (seatPhaseLocal === 'seated') restoreStanding();
    };
    const hudReleasedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if(hudReleasedKeys.has(e.code)){if(e.repeat)return;hudReleasedKeys.delete(e.code);}
      if (hudHiddenRef.current && ['KeyM','KeyI','Enter','Escape'].includes(e.code)) return;
      keys[e.code] = true;
      if (e.code === 'KeyE' && fp && seatPhaseLocal !== 'sitting' && seatPhaseLocal !== 'rising' && !measureModeRef.current && !inspectModeRef.current) {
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
        if (now - lastMeasureHoverAt >= 28) {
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

      if (!fp || !fpPts.has(e.pointerId) || seatPhaseLocal === 'sitting' || seatPhaseLocal === 'rising') return;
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
          if (measureModeRef.current) {
            measureTool.handleClick(ndcX, ndcY, camera, measureTargets, true);
          } else if (inspectModeRef.current) {
            const spec = inspectAtNdc({
              space: 'lowergf',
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
      if (!fp || seatPhaseLocal === 'sitting' || seatPhaseLocal === 'rising') return;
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

    const initPreset = activePresetRef.current;
    const initCam = LOWER_GF_PRESETS[initPreset] || LOWER_GF_PRESETS.lgf_all;
    camera.position.fromArray(initCam.p);
    controls.target.fromArray(initCam.t);
    camera.fov = initCam.f;
    camera.updateProjectionMatrix();
    controls.update();

    const isInitOverview =
      initPreset === 'lgf_all' ||
      initPreset === 'g13_overview' ||
      initPreset === 'g12_overview' ||
      initPreset === 'g11_overview';
    if (walkModeRef.current || !isInitOverview) {
      if (isInitOverview && walkModeRef.current) {
        setWalkModeImperative(true);
      } else if (!isInitOverview) {
        enterFP(true);
      }
    }

    applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);

    sceneApiRef.current = {
      applyPreset,
      setWalkMode: setWalkModeImperative,
      applyTimeOfDay,
      setSectionHeight: (heightM: number | null) => {
        clipPlane.constant = heightM ?? 20;
        requestRender();
      },
      setWallTypes: (on: boolean) => {
        resources.setWallTypeOverlay(on);
        requestRender();
      },
      turnBy: (yawDeltaRad: number) => {
        if (!fp || seatPhaseLocal === 'sitting' || seatPhaseLocal === 'rising') return;
        yaw += yawDeltaRad;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        requestRender();
      },
      toggleNearestDoor: () => {
        if (fp && seatPhaseLocal !== 'sitting' && seatPhaseLocal !== 'rising') interactAt(0, 0, 3.2, true);
      },
      cycleActiveTv,
      toggleSeat:()=>toggleSeat(),
      jumpToSeat:()=>toggleSeat(false,true),
      toggleWardrobe,
      exitSeatForTool,
      selectLocalTvAudio: file => { if(welcome&&roomHere())welcome.select(file);else if (useLocalTv()) localTvAudio.select(file); },
      clearLocalTvAudio: () => { if(welcome)welcome.clearSelection();else if (useLocalTv()) localTvAudio.clear(); },
      toggleActiveLamps,
      toggleMainLights,
      toggleCurtains,
      toggleFridge,
      pokeWalk: () => {
        if (fp) requestRender();
      },
      setMeasureEnabled: (on: boolean) => {
        if (on) exitSeatForTool();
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

    const cleanupScene = () => {
      if (cleaned) return;
      cleaned = true;
      cancelAnimationFrame(animFrameFly);
      if (rafId) cancelAnimationFrame(rafId);
      if (swTimerId) clearTimeout(swTimerId);
      if(mirrorRefreshTimer)window.clearTimeout(mirrorRefreshTimer);
      controls.removeEventListener('change', onOrbitChange);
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.remove(measureTool.group);
      measureTool.dispose();
      if(welcome){welcome.dispose();window.removeEventListener('pagehide',welcomePageHide);document.removeEventListener('visibilitychange',welcomeVisibility);}
      if (!welcomeTvEnabled&&localAudioEnabled) localTvAudio.clear();
      runtimePointSession?.dispose();
      resources.dispose();
      envTarget.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
    cleanupFn = cleanupScene;

    resources.setWallTypeOverlay(showWallTypesRef.current);
    applyTimeOfDay(timeOfDayRef.current, solarHourRef.current);

    if (!isSoftwareGl) {
      try {
        if(runtimePointSession)runtimePointDraw('compile',()=>renderer.compile(scene,camera));
        else renderer.compile(scene, camera);
      } catch {
        // Non-fatal: first render will compile visible materials
      }
    }

    if (disposed) {
      cleanupScene();
      return;
    }

    sceneReady = true;
    if(!rendererRelease.runtimePoints)setReady(true);
    requestRender();
    };

    initRafId = requestAnimationFrame(() => {
      try {
        initScene();
      } catch (err) {
        if (!disposed) {
          setWebglError(
            `Could not initialize Lower Ground Floor 3D scene (${err instanceof Error ? err.message : 'unknown error'}).`
          );
        }
      }
    });

    return () => {
      disposed = true;
      if (initRafId) cancelAnimationFrame(initRafId);
      cleanupFn?.();
    };
  }, [isMobile, retryNonce,welcomeTvEnabled]);

  const didMountPresetRef = useRef(false);
  useEffect(() => {
    if (!didMountPresetRef.current) {
      didMountPresetRef.current = true;
      return;
    }
    sceneApiRef.current?.applyPreset(activePreset);
  }, [activePreset, presetNonce]);

  const didMountWalkRef = useRef(false);
  useEffect(() => {
    if (!didMountWalkRef.current) {
      didMountWalkRef.current = true;
      return;
    }
    sceneApiRef.current?.setWalkMode(walkMode);
  }, [walkMode]);

  useEffect(() => {
    sceneApiRef.current?.applyTimeOfDay(timeOfDay, solarHour);
  }, [timeOfDay, solarHour]);

  useEffect(() => {
    sceneApiRef.current?.setSectionHeight(sectionHeightM);
  }, [sectionHeightM]);

  useEffect(() => {
    if (!inspectMode) setInspectSpec(null);
  }, [inspectMode]);

  useEffect(() => {
    sceneApiRef.current?.setWallTypes(showWallTypes);
  }, [showWallTypes]);

  useEffect(() => {
    if (inspectMode) sceneApiRef.current?.exitSeatForTool();
  }, [inspectMode]);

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

  // Virtual walk joystick (touch & pointer)
  useEffect(() => {
    const ring = joyRingRef.current;
    const knob = joyKnobRef.current;
    if (!ring || !knob || !walkMode || !ready || hudHidden || (hudControlsEnabled&&walkControlsCollapsed)) {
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
  }, [walkMode, ready, hudHidden, hudControlsEnabled, walkControlsCollapsed]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="max-w-md border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-200">
          <div className="font-semibold text-red-400" role="alert">{webglError.includes("does not have WebGL enabled") ? "WebGL Unavailable" : "3D View Unavailable"}</div>
          <p className="mt-2 text-xs text-zinc-400">{webglError}</p>
          <button
            type="button"
            onClick={() => {
              setWebglError(null);
              setReady(false);if(welcomeTvEnabled){setWelcomeTvReadyByUnit({});setWelcomeSelected(false);}
              setRetryNonce((n) => n + 1);
            }}
            className="mt-4 border border-amber-500/60 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
          >
            Retry 3D View
          </button>
          {onOpenFloorPlan && (
            <button
              type="button"
              onClick={onOpenFloorPlan}
              className="mt-2 ml-2 border border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-400"
            >
              Open 2D Plan
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div data-scene-ready={ready} data-interior-hud-layout={hudControlsEnabled?"true":undefined} className="relative h-full w-full overflow-hidden bg-zinc-950">
      <div
        ref={containerRef}
        className={`h-full w-full ${measureMode ? 'cursor-crosshair' : inspectMode ? 'cursor-help' : ''}`}
      />

      {!ready && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/85 px-6 text-center">
          <div className="text-xs font-medium tracking-wider text-zinc-200 uppercase">
            Building Lower Ground Floor CAD Scene…
          </div>
        </div>
      )}

      {/* Interactive Point-to-Point & Area Measurement Overlay */}
      {ready && (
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
      {ready && (
        <InspectSpecCard
          inspectMode={inspectMode}
          spec={inspectSpec}
          onClearSpec={() => setInspectSpec(null)}
          onExitInspect={() => onInspectModeChange(false)}
        />
      )}

      {/* 3D Section Cut & Solar Daylight Study Panel */}
      {ready && (
        <SectionSunPanel
          open={sectionPanelOpen}
          minCutM={-0.35}
          maxCutM={2.6}
          sectionHeightM={sectionHeightM}
          solarHour={solarHour}
          timeOfDay={timeOfDay}
          onSectionHeightChange={onSectionHeightChange}
          onSolarHourChange={onSolarHourChange}
          onClose={() => onSectionPanelOpenChange(false)}
        />
      )}

      {/* Live Corner Mini-Map */}
      {ready && (
        <InteriorMiniMap
          space="lowergf"
          activePreset={activePreset}
          markerDomRef={miniMapMarkerRef}
          onSelectLgfPreset={(preset) => {
            onActivePresetChange?.(preset);
            sceneApiRef.current?.applyPreset(preset);
          }}
        />
      )}

      {/* Split-level Walk Guidance & Live Datum Readout */}
      {walkMode && ready && !measureMode && !inspectMode && (
        <div className="pointer-events-none absolute top-16 hidden xl:flex left-1/2 z-10 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2.5 border border-zinc-800 bg-zinc-950/92 px-3 py-1.5 text-[11px] text-zinc-300 shadow-lg  sm:gap-3 sm:px-3.5">
          <span className="shrink-0 font-mono text-amber-300 tabular-nums">LEVEL {currentDatum}m</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="truncate">
            Drag to look · WASD to walk · Click door, TV, lamp, or curtains
          </span>
        </div>
      )}

      {/* Room Interactive Controls (TV · Lamp · Main Light · Curtains) */}
      {ready && !measureMode && !inspectMode && (
        <RoomInteractiveControls
          hudCollapsible={hudControlsEnabled}
          tvChannel={tvChannel}
          lampsOn={lampsOn}
          mainLightsOn={mainLightsOn}
          curtainsOpen={curtainsOpen}
          onCycleTv={() => sceneApiRef.current?.cycleActiveTv()}
          onToggleLamps={() => sceneApiRef.current?.toggleActiveLamps()}
          onToggleMainLights={() => sceneApiRef.current?.toggleMainLights()}
          onToggleCurtains={() => sceneApiRef.current?.toggleCurtains()}
          tvWelcomeMode={welcomeTvEnabled}
          tvDisabled={welcomeAvailability.disabled}
          tvUnavailableLabel={welcomeAvailability.label}
          tvLocalAudioLabel={welcomeTvEnabled?(tvChannel==='welcome'?(audioState==='playing'?'Music On':audioState==='starting'?'Starting...':audioState==='error'?'On · Audio unavailable':'On'):'Off'):localAudioEnabled && walkMode && (activePreset === 'g13_lounge'||(sharedInteractions&&!!lowerGfLoungeUnit(activePreset)))
            ? audioState === 'playing' ? 'Music On' : audioState === 'starting' ? 'Starting...' : 'Music Off'
            : undefined}
          extraControl={<>{wardrobeAvailable && wardrobeEnabled && activePreset === 'g13_bed1' && (['left','right'] as const).map(side=>(
            <button key={side} type="button" aria-label={`${wardrobeOpen[side]?'Close':'Open'} ${side} wardrobe door`}
              aria-pressed={wardrobeOpen[side]} onClick={()=>sceneApiRef.current?.toggleWardrobe(side)}
              className="min-h-[44px] rounded border border-zinc-600 bg-zinc-950 px-2 text-xs text-white focus-visible:ring-2 focus-visible:ring-cyan-400">
              {wardrobeOpen[side]?'Close':'Open'} {side} wardrobe
            </button>
          ))}
{sharedInteractions&&wardrobeIdForPreset(activePreset)!=='g13_wardrobe1'&&(()=>{const id=wardrobeIdForPreset(activePreset);if(!id||!sharedWardrobesReady[id])return null;return (['left','right'] as const).map(side=>{const open=!!sharedWardrobesOpen[id]?.[side];return <button key={id+side} type="button" aria-label={`${open?'Close':'Open'} ${side} wardrobe door`} aria-pressed={open} onClick={()=>sceneApiRef.current?.toggleWardrobe(side)} className="min-h-[44px] rounded border border-zinc-600 bg-zinc-950 px-2 text-xs text-white">{open?'Close':'Open'} {side} wardrobe</button>;});})()}
{kitchenUnit&&(kitchenUnit==='g13'?fridgeEnabled:sharedInteractions)&&(['fridge','freezer'] as const).map(which=><button
            key={which} type="button" disabled={!fridgeReady}
            aria-pressed={fridgeOpen[which]}
            aria-label={fridgeOpen[which]?'Close '+which:'Open '+which}
            onClick={()=>sceneApiRef.current?.toggleFridge(which)}
            className="min-h-[44px] rounded border border-zinc-600 bg-zinc-950 px-2 text-xs text-white focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50">
            {fridgeOpen[which]?'Close ':'Open '}{which}
          </button>)}{seatEnabled && lowerGfSeatUnit(activePreset,sharedInteractions,walkMode,measureMode,inspectMode) ? (
            <button type="button"
              aria-label={seatPhase === 'seated' ? 'Stand from sofa' : 'Sit on sofa'}
              disabled={seatPhase === 'sitting' || seatPhase === 'rising'}
              onClick={() => sceneApiRef.current?.toggleSeat()}
              className="min-h-[44px] rounded border border-zinc-600 bg-zinc-950 px-2 text-xs text-white focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50">
              {seatPhase === 'seated' ? 'Stand from sofa' : seatPhase === 'sitting' ? 'Sitting...' : seatPhase === 'rising' ? 'Standing...' : 'Sit on sofa'}
            </button>
          ) : undefined}
          {seatEnabled&&sharedInteractions&&seatPhase==='standing'&&lowerGfSeatUnit(activePreset,sharedInteractions,walkMode,measureMode,inspectMode)&&(
            <button type="button" aria-label="Jump to sofa and sit" title="Jump to a checked sofa viewing point and sit; not a walking route" onClick={()=>sceneApiRef.current?.jumpToSeat()}
              className="min-h-[44px] rounded border border-zinc-600 bg-zinc-950 px-2 text-xs text-white focus-visible:ring-2 focus-visible:ring-cyan-400">Jump &amp; sit</button>
          )}
          {(localAudioEnabled||welcomeTvEnabled) && walkMode && (activePreset === 'g13_lounge'||((sharedInteractions||welcomeTvEnabled)&&!!lowerGfLoungeUnit(activePreset))) && (
            <div className="flex flex-wrap items-center gap-1 px-1 text-xs text-zinc-200">
              <label className="flex min-h-[44px] cursor-pointer items-center rounded border border-zinc-600 px-2 focus-within:ring-2 focus-within:ring-cyan-400">
                Choose local audio
                <input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus" className="sr-only"
                  aria-label="Choose authorized local audio for TV"
                  onChange={e => {
                    const file = e.currentTarget.files?.[0];
                    if (file) sceneApiRef.current?.selectLocalTvAudio(file);
                    e.currentTarget.value = '';
                  }} />
              </label>
              <span role="status">{audioState === 'empty' ? (welcomeTvEnabled?'Original welcome track':'No track') : audioState === 'ready' ? 'Track ready' : audioState === 'error' ? 'Unable to play' : audioState === 'playing' ? 'Playing' : 'Starting'}</span>
              {(welcomeTvEnabled?welcomeSelected:audioState !== 'empty') && <button type="button" className="min-h-[44px] px-2 text-zinc-200 underline"
                onClick={() => sceneApiRef.current?.clearLocalTvAudio()}>{welcomeTvEnabled?"Use original track":"Clear audio"}</button>}
            </div>
          )}</>}
        />
      )}

      {/* Optional Architectural Wall Type 1–4 Legend Overlay */}
      {showWallTypes && ready && (
        <div className="pointer-events-auto absolute top-14 left-3 z-20 max-w-[270px] border border-zinc-800 bg-zinc-950/92 p-3 text-[11px] shadow-xl sm:top-16 sm:left-5">
          <div className="mb-2 font-semibold text-white">Wall Type Legend (12,982 / 4001A)</div>
          <div className="space-y-1.5">
            {(['type1', 'type2', 'type3', 'type4'] as WallTypeId[]).map((wt) => {
              const info = WALL_TYPE_SPECS[wt];
              return (
                <div key={wt} className="flex items-start gap-2">
                  <span
                    className="mt-0.5 h-3 w-3 shrink-0 border border-white/20"
                    style={{ backgroundColor: info.cssColor }}
                  />
                  <div className="min-w-0 leading-snug">
                    <span className="font-mono font-medium text-zinc-100 tabular-nums">
                      {info.code} ({info.thicknessMm}mm)
                    </span>
                    <div className="text-[10px] text-zinc-400">{info.title}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Door state toast */}
      {doorHint && (
        <div className="interior-room-hint pointer-events-none absolute top-24 left-1/2 z-20 -translate-x-1/2 border border-amber-500/40 bg-zinc-950/95 px-3 py-1 text-xs font-medium whitespace-nowrap text-amber-200 capitalize sm:top-28">
          {doorHint}
        </div>
      )}

      {/* Virtual Joystick + Turn & Door Controls in Walk Mode */}
      {walkMode && ready && (
        <div className="lower-gf-walk-controls pointer-events-auto absolute bottom-44 left-3 z-20 flex items-end gap-2.5 sm:bottom-48 sm:left-5">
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
