import { MAP_STARTUP_SLOW_MS } from '../utils/nativeStartup';
/// <reference types="google.maps" />
import {readPose, stepMapZoomRange, viewportMapPreset} from '../utils/mapPose';
import {keyboardMotion,isPedestrianKey,pedestrianMotion,pedestrianReviewRequested,stepPedestrianCamera,pedestrianCameraFromTarget,pedestrianTargetFromCamera,pedestrianSharePose,zeroMotion,type PedestrianCamera,type PedestrianTarget,type PedestrianKey} from '../utils/mapPedestrian';
import {googleRouteFor} from '../utils/routeDisplay';
import { NativeBuilding } from './NativeBuilding';
import {canonicalNativeAssetForSearch,isSideRearNativeAssetPath} from '../utils/nativeReplacement';
import {createEarlyNativeProbe,createNativeStartupTrace,nativeStartupPerfRequested,nativeStartupTraceRequested,type EarlyNativeProbe,type NativeStartupTrace} from '../utils/nativeEarlyProbe';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AltitudeMode,
  APIProvider,
  APILoadingStatus,
  Pin,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Map3D,
  MapMode,
  Marker3D,
  Polyline3D,
  Popover,
  useMap3D,
  type Map3DRef,
} from '@vis.gl/react-google-maps/3d';
import {
  BARCLAY_ORIGIN,
  BARCLAY_STREET_ORIGIN,
  MAP3D_CAMERA_PRESETS,
  STUDENT_LANDMARKS,
  TIME_OF_DAY_PRESETS,
  buildWalkWaypointsFromRoute,
  computeBearingDeg,
  haversineMeters,
  type ExteriorPresetKey,
  type ResolvedWalkingRoute,
  type ResolvedWalkingStep,
  type RouteTravelMode,
  type StudentLandmark,
  type TimeOfDayKey,
  type WalkWayPoint,
} from '../data/barclayGeo';
import { emitGmpQuotaExceededIfMatched } from '../utils/mapsQuota';

export type Map3DNavCommand =
  | { type: 'rotate'; delta: number; nonce: number }
  | { type: 'tilt'; delta: number; nonce: number }
  | { type: 'zoom'; factor: number; nonce: number }
  | { type: 'pan'; forward: number; right: number; nonce: number }
  | { type: 'birdseye'; nonce: number }
  | { type: 'orbit'; active: boolean; nonce: number }
  | { type: 'reset'; nonce: number };

export interface Map3DCameraStats {
  heading: number;
  tilt: number;
  range: number;
}

export interface Map3DMotionVector {
  panForward: number;
  panRight: number;
  dHeading: number;
  dTilt: number;
  zoomRate: number;
}

interface GoogleMap3DSurroundingsProps {
  custom: boolean;
  onCustom: (value:boolean)=>void;
  initialPose: string|null;
  savePose: (value:string)=>void;
  apiKey: string;
  activePreset: ExteriorPresetKey;
  presetNonce: number;
  navCommand: Map3DNavCommand | null;
  motionVectorRef?: React.MutableRefObject<Map3DMotionVector>;
  motionActive?: boolean;
  mapStyleMode: 'hybrid' | 'satellite';
  timeOfDay: TimeOfDayKey;
  showBarclayPin: boolean;
  showLandmarks: boolean;
  selectedLandmarkId: string | null;
  routeTravelMode: RouteTravelMode;
  birdsEyeFlyActive: boolean;
  birdsEyeFlyPlaying: boolean;
  birdsEyeFlyStep: number;
  onCameraStatsChange?: (stats: Map3DCameraStats) => void;
  onOrbitStateChange?: (orbiting: boolean) => void;
  onSelectLandmark?: (id: string | null) => void;
  onRouteResolved?: (route: ResolvedWalkingRoute | null, loading: boolean) => void;
  onBirdsEyeFlyStepChange?: (step: number) => void;
  onBirdsEyeFlyPlayingChange?: (playing: boolean) => void;
  onEnterInterior?: () => void;
  onMapError?: (message: string) => void;
}

interface BarclayMapControllerProps {
  initialPedestrianTarget: PedestrianTarget | null;
  pedestrianReady: boolean;
  restoreRoute: boolean;
  savePose: (value:string)=>void;
  activePreset: ExteriorPresetKey;
  presetNonce: number;
  navCommand: Map3DNavCommand | null;
  motionVectorRef?: React.MutableRefObject<Map3DMotionVector>;
  motionActive?: boolean;
  showBarclayPin: boolean;
  showLandmarks: boolean;
  selectedLandmark: StudentLandmark | null;
  routeTravelMode: RouteTravelMode;
  resolvedRoute: ResolvedWalkingRoute | null;
  routeLoading: boolean;
  flyWaypoints: WalkWayPoint[];
  birdsEyeFlyActive: boolean;
  birdsEyeFlyPlaying: boolean;
  birdsEyeFlyStep: number;
  map3dRef: React.RefObject<Map3DRef | null>;
  onCameraStatsChange?: (stats: Map3DCameraStats) => void;
  onOrbitStateChange?: (orbiting: boolean) => void;
  onSelectLandmark?: (id: string | null) => void;
  onBirdsEyeFlyStepChange?: (step: number) => void;
  onBirdsEyeFlyPlayingChange?: (playing: boolean) => void;
  onEnterInterior?: () => void;
}

function latLngToLiteral(p: google.maps.LatLng | google.maps.LatLngAltitude): {
  lat: number;
  lng: number;
} {
  const j = p.toJSON();
  return { lat: j.lat, lng: j.lng };
}

function BarclayMapController({
  restoreRoute,savePose,initialPedestrianTarget,pedestrianReady,
  activePreset,
  presetNonce,
  navCommand,
  motionVectorRef,
  motionActive,
  showBarclayPin,
  showLandmarks,
  selectedLandmark,
  routeTravelMode,
  resolvedRoute,
  routeLoading,
  flyWaypoints,
  birdsEyeFlyActive,
  birdsEyeFlyPlaying,
  birdsEyeFlyStep,
  map3dRef,
  onCameraStatsChange,
  onOrbitStateChange,
  onSelectLandmark,
  onBirdsEyeFlyStepChange,
  onBirdsEyeFlyPlayingChange,
  onEnterInterior,
}: BarclayMapControllerProps) {
  const map3d = useMap3D();
  const pedestrian = pedestrianReviewRequested(window.location.search) && activePreset==='eye' && !selectedLandmark && !birdsEyeFlyActive;
  const heldKeys = useRef(new Set<PedestrianKey>());
  const pedestrianCamera=useRef<PedestrianCamera|null>(null);
  const initialPedestrian=useRef(initialPedestrianTarget);
  const appliedPedestrianNonce=useRef<number|null>(null);
  const applyPedestrian=useCallback((el:google.maps.maps3d.Map3DElement,p:PedestrianCamera)=>{
    const t=pedestrianTargetFromCamera(p);
    // Keep native Maps in center-target mode: changing direction and
    // recomputing the target from a fixed eye avoids native cameraPosition
    // setter feedback and keeps the look target consistent with share URLs.
    if(el.heading!==t.heading)el.heading=t.heading;
    if(el.tilt!==t.tilt)el.tilt=t.tilt;
    if(el.range!==t.range)el.range=t.range;
    el.center=t.center;
  },[]);
  useEffect(()=>{
    if(!pedestrian){pedestrianCamera.current=null;appliedPedestrianNonce.current=null;initialPedestrian.current=null;return;}
    if(!map3d||!pedestrianReady||appliedPedestrianNonce.current===presetNonce)return;
    const el=map3d as google.maps.maps3d.Map3DElement;
    map3dRef.current?.stopCameraAnimation();
    const target=viewportMapPreset('eye',window.innerWidth,window.innerHeight);
    const restored=initialPedestrian.current;
    initialPedestrian.current=null;
    const candidate=restored?pedestrianCameraFromTarget(restored):null;
    const calibrated=pedestrianCameraFromTarget(target);
    const p=candidate&&candidate.range>=1&&candidate.range<=45&&Math.abs(candidate.eye.altitude-calibrated.eye.altitude)<.5?candidate:calibrated;
    pedestrianCamera.current=p;appliedPedestrianNonce.current=presetNonce;
    // Re-apply calibrated entry once loading has completed, including direct URLs.
    el.roll=0;el.fov=65;applyPedestrian(el,p);savePose(pedestrianSharePose(p));
  },[pedestrian,pedestrianReady,presetNonce,map3d,map3dRef,applyPedestrian,savePose]);
  const [keyMotionActive,setKeyMotionActive] = useState(false);
  useEffect(()=>{
    if(!pedestrian) return;
    const blocked = (event:KeyboardEvent) => !!document.querySelector('dialog[open]') || event.composedPath().some(node => node instanceof HTMLElement &&
      (node.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(node.tagName) || !!node.closest('dialog,[role="dialog"],[role="menu"],[role="listbox"]')));
    const stop = () => { heldKeys.current.clear(); setKeyMotionActive(false); };
    const down = (event:KeyboardEvent) => {
      if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || blocked(event) || !isPedestrianKey(event.code)) return;
      event.preventDefault();
      heldKeys.current.add(event.code);
      setKeyMotionActive(true);
    };
    const up = (event:KeyboardEvent) => {
      if(!isPedestrianKey(event.code) || !heldKeys.current.delete(event.code)) return;
      event.preventDefault();
      if(!heldKeys.current.size) setKeyMotionActive(false);
    };
    const visibility = () => {if(document.hidden) stop();};
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',stop);
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('focusin',stop);
    return ()=>{
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',stop);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('focusin',stop);
      stop();
    };
  },[pedestrian]);
  const didMountFlyRef = useRef(false);
  const lastStatsRef = useRef<Map3DCameraStats>(viewportMapPreset('street', window.innerWidth, window.innerHeight));

  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  const barclayMarkerRef =
    useRef<google.maps.maps3d.Marker3DInteractiveElement | null>(null);
  const landmarkMarkersRef = useRef<
    Record<string, google.maps.maps3d.Marker3DInteractiveElement | null>
  >({});

  const handleBarclayMarkerRef = useCallback(
    (
      marker:
        | google.maps.maps3d.Marker3DElement
        | google.maps.maps3d.Marker3DInteractiveElement
        | null
    ) => {
      barclayMarkerRef.current =
        marker && 'gmpPopoverTargetElement' in marker
          ? (marker as google.maps.maps3d.Marker3DInteractiveElement)
          : null;
    },
    []
  );

  const landmarkRefCallbacks = useMemo(() => {
    const map: Record<
      string,
      (
        marker:
          | google.maps.maps3d.Marker3DElement
          | google.maps.maps3d.Marker3DInteractiveElement
          | null
      ) => void
    > = {};
    for (const lm of STUDENT_LANDMARKS) {
      map[lm.id] = (marker) => {
        landmarkMarkersRef.current[lm.id] =
          marker && 'gmpPopoverTargetElement' in marker
            ? (marker as google.maps.maps3d.Marker3DInteractiveElement)
            : null;
      };
    }
    return map;
  }, []);

  useEffect(() => {
    if (birdsEyeFlyActive) setOpenPopoverId(null);
  }, [birdsEyeFlyActive]);

  // Sync camera telemetry
  useEffect(() => {
    if (!map3d) return;
    const el = map3d as unknown as google.maps.maps3d.Map3DElement;

    let sync=0;
    const capture=()=>{
      if(pedestrianCamera.current){savePose(pedestrianSharePose(pedestrianCamera.current));return;}
      if(pedestrian)return; // Never serialize the temporary startup overview as an eye pose.
      const c=el.center;
      if(c && el.range && el.range>0) savePose([c.lat,c.lng,c.altitude??0,el.heading??0,el.tilt??0,el.range].map(x=>x.toFixed(7)).join(','));
    };
    let statsTimer = 0;
    const emitStats = () => {
      statsTimer = 0;
      if(!el.range || el.range<1 || el.range>30000) return;
      const next: Map3DCameraStats = {
        heading: Math.round((((el.heading ?? 0) % 360) + 360) % 360),
        tilt: Math.round(el.tilt ?? 0),
        range: Math.round(el.range ?? 0),
      };
      const prev = lastStatsRef.current;
      if (
        prev.heading !== next.heading ||
        prev.tilt !== next.tilt ||
        prev.range !== next.range
      ) {
        lastStatsRef.current = next;
        onCameraStatsChange?.(next);
      }
    };

    const queueStats = () => {
      window.clearTimeout(sync);
      sync = window.setTimeout(capture, 160);
      if (!statsTimer) statsTimer = window.setTimeout(emitStats, 120);
    };
    const onAnimEnd = () => {
      window.clearTimeout(statsTimer);
      emitStats();
      queueStats();
      onOrbitStateChange?.(false);
    };

    const events = ['gmp-centerchange','gmp-headingchange', 'gmp-tiltchange', 'gmp-rangechange','gmp-steadychange'] as const;
    for (const ev of events) el.addEventListener(ev, queueStats);
    el.addEventListener('gmp-animationend', onAnimEnd);
    emitStats();

    return () => {
      window.clearTimeout(sync);
      window.clearTimeout(statsTimer);
      for (const ev of events) el.removeEventListener(ev, queueStats);
      el.removeEventListener('gmp-animationend', onAnimEnd);
    };
  }, [savePose,map3d, onCameraStatsChange, onOrbitStateChange,pedestrian]);

  // Fly to selected exterior camera preset (when no route is being framed)
  useEffect(() => {
    if (!didMountFlyRef.current) {
      didMountFlyRef.current = true;
      return;
    }
    if (birdsEyeFlyActive || pedestrian) return;
    const target = viewportMapPreset(activePreset, window.innerWidth, window.innerHeight);
    if (!target || !map3dRef.current) return;

    if (activePreset==='eye' && map3d) {
      // The native fly animation can recompute the target range and restore
      // its default FOV. Apply the calibrated pedestrian pose directly.
      map3dRef.current.stopCameraAnimation();
      onOrbitStateChange?.(false);
      const el=map3d as google.maps.maps3d.Map3DElement;
      el.center=target.center;
      el.heading=target.heading;
      el.range=target.range;
      el.tilt=target.tilt;
      el.roll=target.roll;
      el.fov=65;
      return;
    }

    onOrbitStateChange?.(false);
    map3dRef.current.flyCameraTo({
      endCamera: {
        center: target.center,
        range: target.range,
        heading: target.heading,
        tilt: target.tilt,
        roll: target.roll,
      },
      durationMillis: 900,
    });
  }, [activePreset, presetNonce, birdsEyeFlyActive, map3dRef, onOrbitStateChange,pedestrian]);

  const restoredRoute=useRef(restoreRoute ? selectedLandmark?.id+':'+routeTravelMode : null);
  const lastFrameRef = useRef<{ key: string; span: number } | null>(null);

  // Frame the full Walk or Drive route from a crisp Bird's-Eye View above Manchester
  useEffect(() => {
    if (!map3d) return;
    if (!selectedLandmark || birdsEyeFlyActive) {
      if (!selectedLandmark) lastFrameRef.current = null;
      restoredRoute.current=null;
      return;
    }

    const pts =
      resolvedRoute &&
      resolvedRoute.landmarkId === selectedLandmark.id &&
      resolvedRoute.travelMode === routeTravelMode &&
      resolvedRoute.path.length > 1
        ? resolvedRoute.path
        : selectedLandmark.route.length > 1
          ? selectedLandmark.route
          : [BARCLAY_ORIGIN, selectedLandmark.position];

    const {center,heading:bearing,range:overviewRange,spanMeters}=routeCamera(selectedLandmark,pts);
    const {lat:midLat,lng:midLng}=center;
    const frameKey = `${selectedLandmark.id}:${routeTravelMode}`;
    if(restoredRoute.current===frameKey) return;
    restoredRoute.current=null;
    const prevFrame = lastFrameRef.current;

    if (
      prevFrame &&
      prevFrame.key === frameKey &&
      Math.abs(prevFrame.span - spanMeters) < 180
    ) {
      return;
    }
    lastFrameRef.current = { key: frameKey, span: spanMeters };

    onOrbitStateChange?.(false);
    // Assign the route bounds on the ready element. An early flyCameraTo
    // can leave the street position or a transient globe range in shared links.
    const el=map3d as unknown as google.maps.maps3d.Map3DElement;
    map3dRef.current?.stopCameraAnimation();
    el.center={lat:midLat,lng:midLng,altitude:44};
    el.heading=bearing;
    el.tilt=46;
    el.range=overviewRange;
    savePose([midLat,midLng,44,bearing,46,overviewRange].map(x=>x.toFixed(7)).join(','));
  }, [
    map3d,
    savePose,
    selectedLandmark,
    resolvedRoute,
    routeTravelMode,
    birdsEyeFlyActive,
    map3dRef,
    onOrbitStateChange,
  ]);

  // Bird's-Eye corridor flyover following the route from overhead without clipping structures
  useEffect(() => {
    if (!birdsEyeFlyActive || routeLoading || !flyWaypoints.length || !map3dRef.current) return;
    const clampedIdx = Math.max(0, Math.min(flyWaypoints.length - 1, birdsEyeFlyStep));
    const wp = flyWaypoints[clampedIdx];
    if (!wp) return;

    onOrbitStateChange?.(false);
    map3dRef.current.flyCameraTo({
      endCamera: {
        center: { lat: wp.lat, lng: wp.lng, altitude: 44 },
        range: 135,
        heading: wp.heading,
        tilt: 50,
        roll: 0,
      },
      durationMillis: clampedIdx === 0 ? 950 : 1450,
    });
  }, [
    birdsEyeFlyActive,
    routeLoading,
    birdsEyeFlyStep,
    flyWaypoints,
    map3dRef,
    onOrbitStateChange,
  ]);

  // Auto-advance bird's-eye route flyover
  useEffect(() => {
    if (!birdsEyeFlyActive || routeLoading || !birdsEyeFlyPlaying || !flyWaypoints.length) {
      return;
    }
    if (birdsEyeFlyStep >= flyWaypoints.length - 1) {
      onBirdsEyeFlyPlayingChange?.(false);
      return;
    }

    const delayMs = birdsEyeFlyStep === 0 ? 1150 : 1600;
    const timer = window.setTimeout(() => {
      onBirdsEyeFlyStepChange?.(Math.min(flyWaypoints.length - 1, birdsEyeFlyStep + 1));
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    birdsEyeFlyActive,
    routeLoading,
    birdsEyeFlyPlaying,
    birdsEyeFlyStep,
    flyWaypoints.length,
    onBirdsEyeFlyStepChange,
    onBirdsEyeFlyPlayingChange,
  ]);

  // Street-level framing is a wider field of view, not a closer aerial zoom.
  useEffect(()=>{
    if(map3d) (map3d as google.maps.maps3d.Map3DElement).fov=activePreset==='eye'?65:35;
  },[map3d,activePreset]);

  // Execute manual 3D navigation actions (rotate, tilt, zoom, 360 orbit, reset)
  useEffect(() => {
    if (!navCommand || !map3d || !map3dRef.current) return;
    const el = map3d as unknown as google.maps.maps3d.Map3DElement;

    const currentCenter: google.maps.LatLngAltitudeLiteral = el.center
      ? typeof (el.center as google.maps.LatLngAltitude).toJSON === 'function'
        ? (el.center as google.maps.LatLngAltitude).toJSON()
        : (el.center as unknown as google.maps.LatLngAltitudeLiteral)
      : MAP3D_CAMERA_PRESETS.street.center;

    const curHeading = el.heading ?? 10;
    const curTilt = el.tilt ?? 62;
    const curRange = el.range ?? 122;

    if (navCommand.type === 'orbit') {
      if (navCommand.active) {
        map3dRef.current.flyCameraAround({
          camera: {
            center: {
              lat: BARCLAY_ORIGIN.lat,
              lng: BARCLAY_ORIGIN.lng,
              altitude: 42,
            },
            range: Math.min(140, Math.max(68, curRange)),
            heading: curHeading,
            tilt: Math.min(72, Math.max(52, curTilt)),
            roll: 0,
          },
          durationMillis: 20000,
          repeatCount: 1,
        });
      } else {
        map3dRef.current.stopCameraAnimation();
      }
      return;
    }

    onOrbitStateChange?.(false);

    if(pedestrian && (navCommand.type==='tilt'||navCommand.type==='pan'||navCommand.type==='rotate')){
      const current=pedestrianCamera.current;if(!current)return;
      map3dRef.current.stopCameraAnimation();
      let next=current;
      if(navCommand.type==='tilt') next={...current,tilt:Math.max(15,Math.min(90,current.tilt+navCommand.delta))};
      if(navCommand.type==='rotate') next={...current,heading:((current.heading+navCommand.delta)%360+360)%360};
      if(navCommand.type==='pan'){
        for(let i=0;i<10;i++)next=stepPedestrianCamera(next,{...zeroMotion(),panForward:navCommand.forward,panRight:navCommand.right},.08);
      }
      pedestrianCamera.current=next;applyPedestrian(el,next);savePose(pedestrianSharePose(next));
      return;
    }
    if(activePreset==='eye' && navCommand.type==='rotate' && el.cameraPosition) {
      map3dRef.current.stopCameraAnimation();
      const eye=el.cameraPosition;
      el.heading=(((curHeading + navCommand.delta)%360)+360)%360;
      el.cameraPosition=eye;
      return;
    }
    if (navCommand.type === 'zoom' && activePreset==='eye') {
      el.fov=Math.max(35,Math.min(80,(el.fov??65)*navCommand.factor));
      return;
    }
    if (navCommand.type === 'zoom') {
      // Changing only native range preserves the settled geographic centre,
      // unlike a flyCameraTo animation, which can emit a transient zero range.
      map3dRef.current.stopCameraAnimation();
      el.range = stepMapZoomRange(el.range, lastStatsRef.current.range, navCommand.factor);
      return;
    }

    if (navCommand.type === 'reset') {
      const target = viewportMapPreset('street', window.innerWidth, window.innerHeight);
      map3dRef.current.flyCameraTo({
        endCamera: {
          center: target.center,
          range: target.range,
          heading: target.heading,
          tilt: target.tilt,
          roll: target.roll,
        },
        durationMillis: 850,
      });
      return;
    }

    let nextCenter = currentCenter;
    let nextHeading = curHeading;
    let nextTilt = curTilt;
    let nextRange = curRange;

    if (navCommand.type === 'rotate') {
      nextHeading = (((curHeading + navCommand.delta) % 360) + 360) % 360;
    } else if (navCommand.type === 'tilt') {
      nextTilt = Math.max(15, Math.min(activePreset==='eye'?90:84, curTilt + navCommand.delta));
    } else if (navCommand.type === 'birdseye') {
      nextTilt = 32;
      nextRange = Math.min(1100, Math.max(360, curRange * 1.45));
    } else if (navCommand.type === 'pan') {
      const stepMeters = activePreset==='eye'?1.7:Math.max(30, Math.min(400, curRange * 0.45));
      const rad = (curHeading * Math.PI) / 180;
      const northMeters =
        stepMeters * (navCommand.forward * Math.cos(rad) - navCommand.right * Math.sin(rad));
      const eastMeters =
        stepMeters * (navCommand.forward * Math.sin(rad) + navCommand.right * Math.cos(rad));
      const latRad = (currentCenter.lat * Math.PI) / 180;
      nextCenter = {
        lat: currentCenter.lat + northMeters / 111320,
        lng: currentCenter.lng + eastMeters / (111320 * Math.max(0.2, Math.cos(latRad))),
        altitude: currentCenter.altitude ?? 35,
      };
    }

    map3dRef.current.flyCameraTo({
      endCamera: {
        center: nextCenter,
        range: nextRange,
        heading: nextHeading,
        tilt: nextTilt,
        roll: 0,
      },
      durationMillis: navCommand.type === 'birdseye' ? 750 : 420,
    });
  }, [navCommand, map3d, map3dRef, onOrbitStateChange, activePreset,pedestrian,applyPedestrian,savePose]);

  // Continuous 60fps camera glide driven by single-finger Touchpad / Virtual Joystick
  useEffect(() => {
    if ((!motionActive && !(pedestrian && keyMotionActive)) || !motionVectorRef || !map3d) return;
    const el = map3d as unknown as google.maps.maps3d.Map3DElement;
    map3dRef.current?.stopCameraAnimation();
    onOrbitStateChange?.(false);

    let rafId = 0;
    let lastTime = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, Math.max(pedestrian?0:0.004, (now - lastTime) / 1000));
      lastTime = now;

      const v = motionVectorRef.current;
      if(pedestrian){
        const input=pedestrianMotion(motionActive?v:zeroMotion(),keyboardMotion(heldKeys.current));
        const current=pedestrianCamera.current;
        if(current && (input.dHeading || input.dTilt || input.panForward || input.panRight)){
          const next=stepPedestrianCamera(current,input,dt);
          pedestrianCamera.current=next;applyPedestrian(el,next);
        }
        if(input.zoomRate) el.fov=Math.max(35,Math.min(80,(el.fov??65)*Math.exp(input.zoomRate*dt)));
        rafId=window.requestAnimationFrame(step);
        return;
      }
      if (v.dHeading !== 0) {
        const curH = el.heading ?? 10;
        const eye=activePreset==='eye'?el.cameraPosition:undefined;
        el.heading = (((curH + v.dHeading * dt) % 360) + 360) % 360;
        if(eye)el.cameraPosition=eye;
      }
      if (v.dTilt !== 0) {
        const curT = el.tilt ?? 62;
        const eye=activePreset==='eye'?el.cameraPosition:undefined;
        el.tilt = Math.max(8, Math.min(activePreset==='eye'?90:86, curT + v.dTilt * dt));
        if(eye)el.cameraPosition=eye;
      }
      if (v.zoomRate !== 0) {
        const curR = el.range ?? 122;
        if(activePreset==='eye') el.fov=Math.max(35,Math.min(80,(el.fov??65)*Math.exp(v.zoomRate*dt)));
        else el.range = Math.max(15, Math.min(1800, curR * Math.exp(v.zoomRate * dt)));
      }
      if (v.panForward !== 0 || v.panRight !== 0) {
        const curCenter: google.maps.LatLngAltitudeLiteral = el.center
          ? typeof (el.center as google.maps.LatLngAltitude).toJSON === 'function'
            ? (el.center as google.maps.LatLngAltitude).toJSON()
            : (el.center as unknown as google.maps.LatLngAltitudeLiteral)
          : MAP3D_CAMERA_PRESETS.street.center;
        const headingRad = ((el.heading ?? 10) * Math.PI) / 180;
        const speedMps = activePreset==='eye'?1.7:Math.max(32, Math.min(520, (el.range ?? 122) * 0.92));
        const northMeters =
          speedMps * dt * (v.panForward * Math.cos(headingRad) - v.panRight * Math.sin(headingRad));
        const eastMeters =
          speedMps * dt * (v.panForward * Math.sin(headingRad) + v.panRight * Math.cos(headingRad));
        const latRad = (curCenter.lat * Math.PI) / 180;
        el.center = {
          lat: curCenter.lat + northMeters / 111320,
          lng: curCenter.lng + eastMeters / (111320 * Math.max(0.2, Math.cos(latRad))),
          altitude: currentCenterAlt(curCenter),
        };
      }

      rafId = window.requestAnimationFrame(step);
    };

    const currentCenterAlt = (c: google.maps.LatLngAltitudeLiteral) => c.altitude ?? 35;

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if(pedestrian&&pedestrianCamera.current)savePose(pedestrianSharePose(pedestrianCamera.current));
    };
  }, [motionActive, motionVectorRef, map3d, map3dRef, onOrbitStateChange, activePreset,pedestrian,keyMotionActive,applyPedestrian,savePose]);

  const routePath = useMemo(() => {
    if (!selectedLandmark || resolvedRoute?.landmarkId !== selectedLandmark.id || resolvedRoute.travelMode !== routeTravelMode) return [];
    const pts =
      resolvedRoute && resolvedRoute.path.length > 1
        ? resolvedRoute.path
        : selectedLandmark.route;
    return pts.map((pt) => ({
      lat: pt.lat,
      lng: pt.lng,
      altitude: 2.2,
    }));
  }, [selectedLandmark, resolvedRoute, routeTravelMode]);

  const barclayMarkerEl = barclayMarkerRef.current;
  const openLandmark =
    openPopoverId && openPopoverId !== 'barclay'
      ? STUDENT_LANDMARKS.find((l) => l.id === openPopoverId) ?? null
      : null;
  const activeLandmarkAnchor = openLandmark
    ? landmarkMarkersRef.current[openLandmark.id] ?? null
    : null;

  const isDrive = routeTravelMode === 'DRIVING';
  const strokeColor = isDrive ? '#f59e0b' : '#22d3ee';
  const outerColor = isDrive ? '#451a03' : '#083344';

  return (
    <>
      {showBarclayPin && (
        <Marker3D
          ref={handleBarclayMarkerRef}
          position={{
            lat: BARCLAY_ORIGIN.lat,
            lng: BARCLAY_ORIGIN.lng,
            altitude: 25,
          }}
          altitudeMode={AltitudeMode.RELATIVE_TO_GROUND}
          extruded
          label="Barclay House"
          title="Click for Barclay House details & Two Bed Interior"
          onClick={() =>
            setOpenPopoverId((prev) => (prev === 'barclay' ? null : 'barclay'))
          }
        >
          <Pin background="#f59e0b" borderColor="#fef3c7" glyphColor="#18181b" scale={1.15} />
        </Marker3D>
      )}

      {openPopoverId === 'barclay' && barclayMarkerEl && (
        <Popover open anchor={barclayMarkerEl} onClose={() => setOpenPopoverId(null)}>
          <div className="w-60 bg-zinc-950 p-3 text-xs text-zinc-200">
            <div className="font-semibold text-white">Barclay House</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              35 Whitworth St West · Manchester M1 5NG
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">
              Student apartments beside Rochdale Canal, 2 mins from Oxford Road Station.
            </p>
            {onEnterInterior && (
              <button
                type="button"
                onClick={() => {
                  setOpenPopoverId(null);
                  onEnterInterior();
                }}
                className="mt-2.5 w-full bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-zinc-950 transition hover:bg-amber-400"
              >
                Open Two Bed Interior →
              </button>
            )}
          </div>
        </Popover>
      )}

      {/* Bird's-Eye Walk (Cyan) / Drive (Amber) 3D Route Polyline */}
      {routePath.length > 1 && (
        <Polyline3D
          path={routePath}
          altitudeMode={AltitudeMode.RELATIVE_TO_GROUND}
          strokeColor={strokeColor}
          strokeWidth={10}
          outerColor={outerColor}
          outerWidth={0.4}
          drawsOccludedSegments={false}
          geodesic={false}
        />
      )}

      {/* Student Landmark Markers */}
      {showLandmarks &&
        STUDENT_LANDMARKS.map((lm) => {
          const isSelected = selectedLandmark?.id === lm.id;
          return (
            <Marker3D
              key={lm.id}
              ref={landmarkRefCallbacks[lm.id]}
              position={{
                lat: lm.position.lat,
                lng: lm.position.lng,
                altitude: isSelected ? 22 : 16,
              }}
              altitudeMode={AltitudeMode.RELATIVE_TO_GROUND}
              extruded
              label={lm.shortName}
              title={lm.name}
              onClick={() => {
                onSelectLandmark?.(lm.id);
                setOpenPopoverId(lm.id);
              }}
            >
              <Pin
                background={isSelected ? strokeColor : lm.pinColor}
                borderColor={isSelected ? '#ffffff' : '#18181b'}
                glyphColor="#09090b"
                scale={isSelected ? 1.15 : 0.92}
              />
            </Marker3D>
          );
        })}

      {openLandmark && activeLandmarkAnchor && openPopoverId === openLandmark.id && (
        <Popover
          open
          anchor={activeLandmarkAnchor}
          onClose={() => setOpenPopoverId(null)}
        >
          <div className="w-64 bg-zinc-950 p-3 text-xs text-zinc-200">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">{openLandmark.name}</span>
              <span
                className={`font-mono text-[11px] font-medium ${
                  isDrive ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                {googleRouteFor(resolvedRoute,openLandmark.id,routeTravelMode) ? 'Google Routes' : 'Destination'}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">{openLandmark.address}</div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">
              {openLandmark.studentTip}
            </p>
          </div>
        </Popover>
      )}
    </>
  );
}

function routeCamera(landmark:StudentLandmark, points:readonly {lat:number;lng:number}[]){
    const pts=points.length>1?points:[BARCLAY_ORIGIN,landmark.position];
    let minLat = pts[0].lat;
    let maxLat = pts[0].lat;
    let minLng = pts[0].lng;
    let maxLng = pts[0].lng;
    for (const p of pts) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lng < minLng) minLng = p.lng;
      if (p.lng > maxLng) maxLng = p.lng;
    }

    const midLat = (minLat + maxLat) / 2;
    const midLng = (minLng + maxLng) / 2;
    const spanMeters = haversineMeters({ lat: minLat, lng: minLng }, { lat: maxLat, lng: maxLng });
    return {
      center:{lat:midLat,lng:midLng,altitude:44},
      heading:computeBearingDeg(BARCLAY_ORIGIN,landmark.position),
      range:Math.min(1300,Math.max(250,spanMeters*1.45)),
      tilt:46,roll:0,spanMeters,
    };
}

function Map3DViewport({
  custom,onCustom,initialPose,savePose,
  activePreset,
  presetNonce,
  navCommand,
  motionVectorRef,
  motionActive,
  mapStyleMode,
  timeOfDay,
  showBarclayPin,
  showLandmarks,
  selectedLandmarkId,
  routeTravelMode,
  birdsEyeFlyActive,
  birdsEyeFlyPlaying,
  birdsEyeFlyStep,
  onCameraStatsChange,
  onOrbitStateChange,
  onSelectLandmark,
  onRouteResolved,
  onBirdsEyeFlyStepChange,
  onBirdsEyeFlyPlayingChange,
  onEnterInterior,
  onMapError,nativeProbe,nativeTrace,
}: Omit<GoogleMap3DSurroundingsProps, 'apiKey'>&{nativeProbe?:EarlyNativeProbe;nativeTrace?:NativeStartupTrace}) {
  const todPreset = TIME_OF_DAY_PRESETS[timeOfDay];
  const status = useApiLoadingStatus();
  const map3dRef = useRef<Map3DRef | null>(null);
  const [restored]=useState(()=>readPose(initialPose));
  const [requestedInitialCam]=useState(()=>{
    const landmark=STUDENT_LANDMARKS.find(l=>l.id===selectedLandmarkId);
    return restored ?? (landmark ? routeCamera(landmark,landmark.route) : viewportMapPreset(activePreset, window.innerWidth, window.innerHeight));
  });
  const [initialPedestrianTarget]=useState(()=>activePreset==='eye'&&!selectedLandmarkId&&pedestrianReviewRequested(window.location.search)?requestedInitialCam:null);
  // Native Maps direct defaults at tilt 90 produced a rooftop frame even
  // with correct serialized center. Start with the known working street
  // overview while loading, then perform the verified explicit eye entry.
  const [initialCam]=useState(()=>initialPedestrianTarget?viewportMapPreset('street',window.innerWidth,window.innerHeight):requestedInitialCam);
  const [nativeError,setNativeError]=useState(false);
  const [guardInitialProject]=useState(custom);
  const [projectReady,setProjectReady]=useState(false);
  const [slowStart,setSlowStart]=useState(false);
  const markProjectReady=useCallback(()=>setProjectReady(true),[]);
  useEffect(()=>{
    if(!custom){setSlowStart(false);return;}
    if(!guardInitialProject || projectReady)return;
    const timer=window.setTimeout(()=>setSlowStart(true),MAP_STARTUP_SLOW_MS);
    return ()=>window.clearTimeout(timer);
  },[custom,guardInitialProject,projectReady]);
  const revert=useCallback(()=>{onCustom(false);setNativeError(true);},[onCustom]);
  useEffect(()=>{if(custom)setNativeError(false)},[custom]);

  const routeCacheRef = useRef<Record<string, ResolvedWalkingRoute>>({});
  const inFlightRouteRef = useRef<{
    key: string;
    promise: Promise<ResolvedWalkingRoute>;
  } | null>(null);
  const onRouteResolvedRef = useRef(onRouteResolved);
  onRouteResolvedRef.current = onRouteResolved;
  const onMapErrorRef = useRef(onMapError);
  onMapErrorRef.current = onMapError;

  const [resolvedRoute, setResolvedRoute] = useState<ResolvedWalkingRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const selectedLandmark = useMemo(
    () =>
      selectedLandmarkId
        ? STUDENT_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? null
        : null,
    [selectedLandmarkId]
  );

  // Compute true Google Maps WALKING or DRIVING route along Manchester streets/pavements
  useEffect(() => {
    const landmark = selectedLandmarkId
      ? STUDENT_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? null
      : null;

    if (!landmark) {
      setResolvedRoute(null);
      setRouteLoading(false);
      onRouteResolvedRef.current?.(null, false);
      return;
    }

    const cacheKey = `${landmark.id}:${routeTravelMode}`;
    const cached = routeCacheRef.current[cacheKey];
    if (cached) {
      setResolvedRoute(cached);
      setRouteLoading(false);
      onRouteResolvedRef.current?.(cached, false);
      return;
    }

    if (status !== APILoadingStatus.LOADED) return;

    let cancelled = false;
    setRouteLoading(true);
    onRouteResolvedRef.current?.(null, true);

    const buildFallbackRoute = (): ResolvedWalkingRoute => ({
      landmarkId: landmark.id,
      travelMode: routeTravelMode,
      distanceMeters: landmark.distanceMeters,
      durationMinutes:
        routeTravelMode === 'DRIVING'
          ? Math.max(1, Math.round(landmark.walkMinutes / 3))
          : landmark.walkMinutes,
      path: landmark.route,
      steps: landmark.route.slice(0, -1).map((pt, i) => ({
        instructions: pt.note || landmark.streetDirection,
        distanceMeters: 0,
        path: [pt, landmark.route[i + 1]],
      })),
      source: 'fallback',
    });

    const requestPromise =
      inFlightRouteRef.current?.key === cacheKey
        ? inFlightRouteRef.current.promise
        : (async (): Promise<ResolvedWalkingRoute> => {
            try {
              const routesLib = (await google.maps.importLibrary(
                'routes'
              )) as google.maps.RoutesLibrary;
              const result = await routesLib.Route.computeRoutes({
                origin: BARCLAY_STREET_ORIGIN,
                destination: landmark.position,
                travelMode:
                  routeTravelMode === 'DRIVING'
                    ? google.maps.TravelMode.DRIVING
                    : google.maps.TravelMode.WALKING,
                fields: ['path', 'legs', 'distanceMeters', 'durationMillis'],
              });

              const first = result.routes?.[0];
              if (!first || !first.path || first.path.length < 2 || first.distanceMeters == null || first.durationMillis == null) {
                const fallback = buildFallbackRoute();
                routeCacheRef.current[cacheKey] = fallback;
                return fallback;
              }

              const pathPts = (first.path ?? []).map(latLngToLiteral);
              const leg = first.legs?.[0];
              const steps: ResolvedWalkingStep[] = (leg?.steps ?? [])
                .filter((st) => st.path && st.path.length >= 2)
                .map((st) => ({
                  instructions: (st.instructions || landmark.streetDirection)
                    .replace(/\s+/g, ' ')
                    .trim(),
                  distanceMeters: Math.round(st.distanceMeters ?? 0),
                  path: (st.path ?? []).map(latLngToLiteral),
                }));

              const resolved: ResolvedWalkingRoute = {
                landmarkId: landmark.id,
                travelMode: routeTravelMode,
                distanceMeters: Math.round(first.distanceMeters),
                durationMinutes: Math.max(
                  1,
                  Math.round(first.durationMillis / 60000)
                ),
                path: pathPts,
                steps,
                source: 'google-routes',
              };

              routeCacheRef.current[cacheKey] = resolved;
              return resolved;
            } catch (err) {
              emitGmpQuotaExceededIfMatched(err);
              const fallback = buildFallbackRoute();
              routeCacheRef.current[cacheKey] = fallback;
              return fallback;
            } finally {
              if (inFlightRouteRef.current?.key === cacheKey) {
                inFlightRouteRef.current = null;
              }
            }
          })();

    inFlightRouteRef.current = { key: cacheKey, promise: requestPromise };

    void requestPromise.then((resolved) => {
      if (!cancelled) {
        setResolvedRoute(resolved);
        setRouteLoading(false);
        onRouteResolvedRef.current?.(resolved, false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedLandmarkId, routeTravelMode, status]);

  const flyWaypoints = useMemo(
    () =>
      selectedLandmark ? buildWalkWaypointsFromRoute(selectedLandmark, resolvedRoute) : [],
    [selectedLandmark, resolvedRoute]
  );

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
      onMapErrorRef.current?.(
        'Google Maps 3D could not initialize. Verify Maps JavaScript API access and quota.'
      );
    }
  }, [status]);

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="max-w-md border border-zinc-800 bg-zinc-900/90 p-5 text-sm text-zinc-200">
          <div className="font-semibold text-amber-300">Google Maps 3D Unavailable</div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            The Maps JavaScript API failed to authenticate or load. You can still explore the{' '}
            <span className="text-zinc-200">Interiors · Lower GF</span> and{' '}
            <span className="text-zinc-200">Interiors · Two Bed</span> walkthroughs from the header
            menu.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-zinc-950">
      <div className="h-full w-full" style={{ filter: todPreset.mapFilter }}>
        <Map3D
          ref={map3dRef}
          id="barclay-map-3d"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          mode={mapStyleMode === 'hybrid' ? MapMode.HYBRID : MapMode.SATELLITE}
          defaultUIHidden
          defaultCenter={initialCam.center}
          defaultRange={initialCam.range}
          defaultHeading={initialCam.heading}
          defaultTilt={initialCam.tilt}
          defaultRoll={initialCam.roll}
          style={{ width: '100%', height: '100%' }}
          onError={(err) => {
            if (!emitGmpQuotaExceededIfMatched(err)) {
              onMapErrorRef.current?.('Google Maps 3D reported a rendering error.');
            }
          }}
        >
          {custom && <NativeBuilding onFailure={revert} onReady={markProjectReady} nativeProbe={nativeProbe} nativeTrace={nativeTrace}/>}
          <BarclayMapController
            restoreRoute={!!restored} savePose={savePose}
            initialPedestrianTarget={initialPedestrianTarget} pedestrianReady={!custom||projectReady}
            activePreset={activePreset}
            presetNonce={presetNonce}
            navCommand={navCommand}
            motionVectorRef={motionVectorRef}
            motionActive={motionActive}
            showBarclayPin={showBarclayPin}
            showLandmarks={showLandmarks}
            selectedLandmark={selectedLandmark}
            routeTravelMode={routeTravelMode}
            resolvedRoute={resolvedRoute}
            routeLoading={routeLoading}
            flyWaypoints={flyWaypoints}
            birdsEyeFlyActive={birdsEyeFlyActive}
            birdsEyeFlyPlaying={birdsEyeFlyPlaying}
            birdsEyeFlyStep={birdsEyeFlyStep}
            map3dRef={map3dRef}
            onCameraStatsChange={onCameraStatsChange}
            onOrbitStateChange={onOrbitStateChange}
            onSelectLandmark={onSelectLandmark}
            onBirdsEyeFlyStepChange={onBirdsEyeFlyStepChange}
            onBirdsEyeFlyPlayingChange={onBirdsEyeFlyPlayingChange}
            onEnterInterior={onEnterInterior}
          />
        </Map3D>
      </div>

      {nativeError && <p role="status" className="absolute top-2 left-1/2 -translate-x-1/2 bg-zinc-950 p-2 text-xs text-white">Project unavailable · Showing Google original</p>}
      {todPreset.mapSkyGradient !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/3 opacity-50"
          style={{
            background: todPreset.mapSkyGradient,
            backgroundColor: todPreset.mapOverlayTint,
          }}
        />
      )}

      {custom && guardInitialProject && !projectReady ? (
        <div data-testid="maps-project-startup" className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950 p-5 text-center">
          <div className="max-w-sm border border-zinc-800 bg-zinc-900 px-5 py-4 text-sm text-zinc-200">
            <p role="status" aria-live="polite">
              {slowStart ? 'Barclay House is taking longer to load.' : 'Loading Barclay House in Maps 3D…'}
            </p>
            {slowStart && <button type="button" className="mt-3 text-amber-300 underline"
              onClick={()=>onCustom(false)}>Show Google original instead</button>}
          </div>
        </div>
      ) : status === APILoadingStatus.LOADING && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/70">
          <div className="border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs tracking-wide text-zinc-300">
            Loading Google Maps 3D…
          </div>
        </div>
      )}
    </div>
  );
}

export function GoogleMap3DSurroundings(props: GoogleMap3DSurroundingsProps) {
  const [mountError, setMountError] = useState<string | null>(null);

  const [webgl] = useState(() => {
    const ctx = document.createElement('canvas').getContext('webgl2');
    ctx?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(ctx);
  });
  // Begin the bounded range only while entering the actual custom Maps view;
  // do not prefetch native/Google assets while visiting Building or interiors.
  const trace=useMemo(()=>createNativeStartupTrace(nativeStartupTraceRequested(location.search)),[]);
  const nativeProbe=useMemo(()=>{
    const selected=canonicalNativeAssetForSearch(location.search);
    if(!props.apiKey||!webgl||!props.custom||!nativeStartupPerfRequested(location.search)||!isSideRearNativeAssetPath(selected.path))return;
    return createEarlyNativeProbe(new URL(selected.path,location.origin).href,trace);
  },[props.apiKey,props.custom,webgl,trace]);
  useEffect(()=>{
    trace?.('maps-view-mount');
    if(nativeProbe)void nativeProbe.start();
    return()=>{nativeProbe?.abort();trace?.('maps-view-cleanup');};
  },[nativeProbe,trace]);
  if (!props.apiKey || !webgl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="max-w-md border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-200">
          <div className="font-semibold text-amber-300">{!props.apiKey ? 'Google Maps key missing' : 'WebGL 2 required'}</div>
          <p className="mt-2 text-xs text-zinc-400">
            {!props.apiKey ? 'Set VITE_GOOGLE_MAPS_API_KEY for this preview and rebuild. You can still select Building or Interiors.' : 'Enable hardware acceleration or try another browser.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <APIProvider
        apiKey={props.apiKey}
        version="beta"
        libraries={['maps3d', 'marker']}
        language="en"
        region="GB"
        onError={(err) => {
          if (!emitGmpQuotaExceededIfMatched(err)) {
            setMountError(
              'Unable to load Google Maps. Check the preview domain and browser key restrictions.'
            );
          }
        }}
      >
        <Map3DViewport
          custom={props.custom} onCustom={props.onCustom} initialPose={props.initialPose} savePose={props.savePose}
          nativeProbe={nativeProbe} nativeTrace={trace}
          activePreset={props.activePreset}
          presetNonce={props.presetNonce}
          navCommand={props.navCommand}
          motionVectorRef={props.motionVectorRef}
          motionActive={props.motionActive}
          mapStyleMode={props.mapStyleMode}
          timeOfDay={props.timeOfDay}
          showBarclayPin={props.showBarclayPin}
          showLandmarks={props.showLandmarks}
          selectedLandmarkId={props.selectedLandmarkId}
          routeTravelMode={props.routeTravelMode}
          birdsEyeFlyActive={props.birdsEyeFlyActive}
          birdsEyeFlyPlaying={props.birdsEyeFlyPlaying}
          birdsEyeFlyStep={props.birdsEyeFlyStep}
          onCameraStatsChange={props.onCameraStatsChange}
          onOrbitStateChange={props.onOrbitStateChange}
          onSelectLandmark={props.onSelectLandmark}
          onRouteResolved={props.onRouteResolved}
          onBirdsEyeFlyStepChange={props.onBirdsEyeFlyStepChange}
          onBirdsEyeFlyPlayingChange={props.onBirdsEyeFlyPlayingChange}
          onEnterInterior={props.onEnterInterior}
          onMapError={(msg) => {
            setMountError(msg);
            props.onMapError?.(msg);
          }}
        />
      </APIProvider>

      {mountError && (
        <div className="pointer-events-auto absolute top-4 left-1/2 z-30 -translate-x-1/2 border border-amber-500/40 bg-zinc-950/95 px-3.5 py-2 text-xs text-amber-200">
          {mountError}
        </div>
      )}
    </div>
  );
}
