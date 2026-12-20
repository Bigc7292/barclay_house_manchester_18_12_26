/// <reference types="google.maps" />
import {readPose} from '../utils/mapPose';
import {googleRouteFor} from '../utils/routeDisplay';
import { NativeBuilding } from './NativeBuilding';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AltitudeMode,
  APIProvider,
  APILoadingStatus,
  CollisionBehavior,
  Pin,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Map3D,
  MapMode,
  Marker3D,
  Polygon3D,
  Polyline3D,
  Popover,
  useMap3D,
  type Map3DRef,
} from '@vis.gl/react-google-maps/3d';
import {
  BARCLAY_ORIGIN,
  BARCLAY_STREET_ORIGIN,
  MAP3D_CAMERA_PRESETS,
  STREET_LIGHTS_WGS84,
  STUDENT_LANDMARKS,
  TIME_OF_DAY_PRESETS,
  buildWalkWaypointsFromRoute,
  computeBearingDeg,
  createLightPoolPolygon,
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
  restoreRoute: boolean;
  savePose: (value:string)=>void;
  activePreset: ExteriorPresetKey;
  presetNonce: number;
  navCommand: Map3DNavCommand | null;
  motionVectorRef?: React.MutableRefObject<Map3DMotionVector>;
  motionActive?: boolean;
  showBarclayPin: boolean;
  showLandmarks: boolean;
  timeOfDay: TimeOfDayKey;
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
  restoreRoute,savePose,
  activePreset,
  presetNonce,
  navCommand,
  motionVectorRef,
  motionActive,
  showBarclayPin,
  showLandmarks,
  timeOfDay,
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
  const didMountFlyRef = useRef(false);
  const lastStatsRef = useRef<Map3DCameraStats>({ heading: 10, tilt: 62, range: 122 });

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
      const c=el.center;
      if(c && el.range && el.range>0) savePose([c.lat,c.lng,c.altitude??0,el.heading??0,el.tilt??0,el.range].map(x=>x.toFixed(7)).join(','));
    };
    const emitStats = () => {
      if(!el.range || el.range<1 || el.range>30000) return;
      window.clearTimeout(sync);
      sync=window.setTimeout(capture,160);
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

    const onAnimEnd = () => {
      emitStats();
      onOrbitStateChange?.(false);
    };

    const events = ['gmp-centerchange','gmp-headingchange', 'gmp-tiltchange', 'gmp-rangechange','gmp-steadychange'] as const;
    for (const ev of events) el.addEventListener(ev, emitStats);
    el.addEventListener('gmp-animationend', onAnimEnd);
    emitStats();

    return () => {
      window.clearTimeout(sync);
      for (const ev of events) el.removeEventListener(ev, emitStats);
      el.removeEventListener('gmp-animationend', onAnimEnd);
    };
  }, [savePose,map3d, onCameraStatsChange, onOrbitStateChange]);

  // Fly to selected exterior camera preset (when no route is being framed)
  useEffect(() => {
    if (!didMountFlyRef.current) {
      didMountFlyRef.current = true;
      return;
    }
    if (birdsEyeFlyActive) return;
    const target = MAP3D_CAMERA_PRESETS[activePreset];
    if (!target || !map3dRef.current) return;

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
  }, [activePreset, presetNonce, birdsEyeFlyActive, map3dRef, onOrbitStateChange]);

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

    if (navCommand.type === 'reset') {
      const target = MAP3D_CAMERA_PRESETS.street;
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
      nextTilt = Math.max(15, Math.min(84, curTilt + navCommand.delta));
    } else if (navCommand.type === 'zoom') {
      nextRange = Math.max(12, Math.min(1600, curRange * navCommand.factor));
    } else if (navCommand.type === 'birdseye') {
      nextTilt = 32;
      nextRange = Math.min(1100, Math.max(360, curRange * 1.45));
    } else if (navCommand.type === 'pan') {
      const stepMeters = Math.max(30, Math.min(400, curRange * 0.45));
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
  }, [navCommand, map3d, map3dRef, onOrbitStateChange]);

  // Continuous 60fps camera glide driven by single-finger Touchpad / Virtual Joystick
  useEffect(() => {
    if (!motionActive || !motionVectorRef || !map3d) return;
    const el = map3d as unknown as google.maps.maps3d.Map3DElement;
    map3dRef.current?.stopCameraAnimation();
    onOrbitStateChange?.(false);

    let rafId = 0;
    let lastTime = performance.now();
    let lastStatsEmitAt = 0;

    const emitStats = () => {
      const nextStats: Map3DCameraStats = {
        heading: Math.round((((el.heading ?? 0) % 360) + 360) % 360),
        tilt: Math.round(el.tilt ?? 0),
        range: Math.round(el.range || lastStatsRef.current.range),
      };
      const prev = lastStatsRef.current;
      if (
        prev.heading !== nextStats.heading ||
        prev.tilt !== nextStats.tilt ||
        prev.range !== nextStats.range
      ) {
        lastStatsRef.current = nextStats;
        onCameraStatsChange?.(nextStats);
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const v = motionVectorRef.current;
      if (v.dHeading !== 0) {
        const curH = el.heading ?? 10;
        el.heading = (((curH + v.dHeading * dt) % 360) + 360) % 360;
      }
      if (v.dTilt !== 0) {
        const curT = el.tilt ?? 62;
        el.tilt = Math.max(8, Math.min(86, curT + v.dTilt * dt));
      }
      if (v.zoomRate !== 0) {
        const curR = el.range ?? 122;
        el.range = Math.max(15, Math.min(1800, curR * Math.exp(v.zoomRate * dt)));
      }
      if (v.panForward !== 0 || v.panRight !== 0) {
        const curCenter: google.maps.LatLngAltitudeLiteral = el.center
          ? typeof (el.center as google.maps.LatLngAltitude).toJSON === 'function'
            ? (el.center as google.maps.LatLngAltitude).toJSON()
            : (el.center as unknown as google.maps.LatLngAltitudeLiteral)
          : MAP3D_CAMERA_PRESETS.street.center;
        const headingRad = ((el.heading ?? 10) * Math.PI) / 180;
        const speedMps = Math.max(32, Math.min(520, (el.range ?? 122) * 0.92));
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

      if (now - lastStatsEmitAt >= 120) {
        lastStatsEmitAt = now;
        emitStats();
      }

      rafId = window.requestAnimationFrame(step);
    };

    const currentCenterAlt = (c: google.maps.LatLngAltitudeLiteral) => c.altitude ?? 35;

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      emitStats();
    };
  }, [motionActive, motionVectorRef, map3d, map3dRef, onCameraStatsChange, onOrbitStateChange]);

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

  const streetLightsActive = timeOfDay === 'night' || timeOfDay === 'golden';
  const isNight = timeOfDay === 'night';

  const streetLightPolygons = useMemo(
    () =>
      STREET_LIGHTS_WGS84.map((lamp) => ({
        id: lamp.id,
        outer: createLightPoolPolygon(lamp.lat, lamp.lng, lamp.poolRadiusM, 14),
        inner: createLightPoolPolygon(lamp.lat, lamp.lng, lamp.poolRadiusM * 0.44, 12),
      })),
    []
  );

  return (
    <>
      {/* Exterior Street Lights & Warm Ground Illumination Pools (Night / Golden Hour) */}
      {streetLightsActive && (
        <>
          {streetLightPolygons.map((pool) => (
            <Polygon3D
              key={`${pool.id}_outer`}
              path={pool.outer}
              altitudeMode={AltitudeMode.CLAMP_TO_GROUND}
              fillColor={isNight ? 'rgba(255, 178, 72, 0.36)' : 'rgba(255, 184, 92, 0.16)'}
              strokeWidth={0}
              drawsOccludedSegments={false}
            />
          ))}
          {isNight &&
            streetLightPolygons.map((pool) => (
              <Polygon3D
                key={`${pool.id}_inner`}
                path={pool.inner}
                altitudeMode={AltitudeMode.CLAMP_TO_GROUND}
                fillColor="rgba(255, 226, 152, 0.56)"
                strokeWidth={0}
                drawsOccludedSegments={false}
              />
            ))}
          {STREET_LIGHTS_WGS84.map((lamp) => (
            <Marker3D
              key={lamp.id}
              position={{
                lat: lamp.lat,
                lng: lamp.lng,
                altitude: lamp.heightM,
              }}
              altitudeMode={AltitudeMode.RELATIVE_TO_GROUND}
              extruded
              collisionBehavior={CollisionBehavior.OPTIONAL_AND_HIDES_LOWER_PRIORITY}
              title={
                lamp.zone === 'canal'
                  ? 'Rochdale Canal towpath lamp'
                  : 'Street light'
              }
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width={isNight ? 30 : 22}
                height={isNight ? 30 : 22}
                viewBox="0 0 32 32"
              >
                <defs>
                  <radialGradient id={`glow_${lamp.id}`} cx="50%" cy="50%" r="50%">
                    <stop
                      offset="0%"
                      stopColor="#fff8d6"
                      stopOpacity={isNight ? '1' : '0.85'}
                    />
                    <stop
                      offset="38%"
                      stopColor="#ffb74d"
                      stopOpacity={isNight ? '0.88' : '0.45'}
                    />
                    <stop
                      offset="100%"
                      stopColor="#ff9800"
                      stopOpacity="0"
                    />
                  </radialGradient>
                </defs>
                <circle cx="16" cy="16" r="15" fill={`url(#glow_${lamp.id})`} />
                <circle
                  cx="16"
                  cy="16"
                  r={isNight ? 4.4 : 3.2}
                  fill="#fffbe6"
                  stroke="#fbbf24"
                  strokeWidth="1.2"
                />
              </svg>
            </Marker3D>
          ))}
        </>
      )}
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
  onMapError,
}: Omit<GoogleMap3DSurroundingsProps, 'apiKey'>) {
  const todPreset = TIME_OF_DAY_PRESETS[timeOfDay];
  const status = useApiLoadingStatus();
  const map3dRef = useRef<Map3DRef | null>(null);
  const [restored]=useState(()=>readPose(initialPose));
  const [initialCam]=useState(()=>{
    const landmark=STUDENT_LANDMARKS.find(l=>l.id===selectedLandmarkId);
    return restored ?? (landmark ? routeCamera(landmark,landmark.route) : MAP3D_CAMERA_PRESETS[activePreset]);
  });
  const [nativeError,setNativeError]=useState(false);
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
          {custom && <NativeBuilding onFailure={revert} />}
          <BarclayMapController
            restoreRoute={!!restored} savePose={savePose}
            activePreset={activePreset}
            presetNonce={presetNonce}
            navCommand={navCommand}
            motionVectorRef={motionVectorRef}
            motionActive={motionActive}
            showBarclayPin={showBarclayPin}
            showLandmarks={showLandmarks}
            timeOfDay={timeOfDay}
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

      {timeOfDay === 'night' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-2/5 opacity-60"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 14% 18%, rgba(226,238,255,0.85), transparent),' +
              'radial-gradient(1px 1px at 27% 32%, rgba(226,238,255,0.65), transparent),' +
              'radial-gradient(1.5px 1.5px at 41% 12%, rgba(255,246,214,0.8), transparent),' +
              'radial-gradient(1px 1px at 58% 26%, rgba(226,238,255,0.7), transparent),' +
              'radial-gradient(1.5px 1.5px at 73% 15%, rgba(226,238,255,0.85), transparent),' +
              'radial-gradient(1px 1px at 86% 29%, rgba(255,244,214,0.7), transparent)',
          }}
        />
      )}

      {status === APILoadingStatus.LOADING && (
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
