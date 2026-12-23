import { MAP3D_CAMERA_PRESETS, type ExteriorPresetKey } from '../data/barclayGeo';

// The closer desktop camera fills a narrow portrait viewport too much.
// Back up only as far as needed to preserve the full frontage and street context.
export function viewportMapPreset(key: ExteriorPresetKey, width: number, height: number) {
  const target = MAP3D_CAMERA_PRESETS[key];
  if (key !== 'street' || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return target;
  }
  return { ...target, range: Math.min(148, Math.max(target.range, Math.round(61 * height / width))) };
}

export function readPose(value: string | null) {
  const fields = value?.split(',');
  if (!fields || fields.length !== 6 || fields.some(x => !x.trim())) return;
  const [lat,lng,altitude,heading,tilt,range] = fields.map(Number);
  if (![lat,lng,altitude,heading,tilt,range].every(Number.isFinite) ||
      Math.abs(lat-53.474)>0.15 || Math.abs(lng+2.244)>0.2 ||
      altitude < -100 || altitude > 5000 || tilt<0 || tilt>90 ||
      range<1 || range>30000 || Math.abs(heading)>360) return;
  return {center:{lat,lng,altitude}, heading,tilt,range,roll:0};
}

export function stepMapZoomRange(nativeRange: number | null | undefined, lastRange: number, factor: number) {
  const valid = (range: number | null | undefined): range is number =>
    typeof range === 'number' && Number.isFinite(range) && range >= 1 && range <= 30000;
  const range = valid(nativeRange) ? nativeRange : valid(lastRange) ? lastRange : MAP3D_CAMERA_PRESETS.street.range;
  const multiplier = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return Math.max(15, Math.min(1800, range * multiplier));
}

// Cold eye deep-links use the same calibrated native property-write order as
// the trusted Street level button. Never overwrite a valid explicit camera
// or a selected route restore just because its preset flag is eye.
export function shouldCalibrateInitialEye(preset: ExteriorPresetKey, hasRestoredPose: boolean, hasRouteDestination: boolean) {
  return preset === 'eye' && !hasRestoredPose && !hasRouteDestination;
}

export function applyOrderedEyeCamera(
  native: google.maps.maps3d.Map3DElement,
  target: ReturnType<typeof viewportMapPreset>
) {
  native.center = target.center;
  native.heading = target.heading;
  native.range = target.range;
  native.tilt = target.tilt;
  native.roll = target.roll;
  native.fov = 65;
}

export interface ColdEyeIntent {
  map3d: unknown;
  activePreset: ExteriorPresetKey;
  presetNonce: number;
  navCommand: unknown;
  motionActive?: boolean;
  selectedLandmark: unknown;
  birdsEyeFlyActive: boolean;
}

export function matchesColdEyeIntent(initialMap: unknown, initialNonce: number, intent: ColdEyeIntent) {
  return !!initialMap && intent.map3d === initialMap && intent.activePreset === 'eye' &&
    intent.presetNonce === initialNonce && !intent.navCommand && !intent.motionActive &&
    !intent.selectedLandmark && !intent.birdsEyeFlyActive;
}

/** One cancellable post-initialization frame. No readiness/asset dependency or retry.
 * Effect cleanup cancels a scheduled frame; a real new user intent consumes
 * the pending correction, so late callbacks cannot overwrite user motion.
 */
export function createColdEyeCalibration(enabled: boolean) {
  let pending = enabled;
  let cancelScheduled: (() => void) | undefined;
  return {
    isPending: () => pending,
    cancel() {
      pending = false;
      cancelScheduled?.();
    },
    schedule(
      requestFrame: (callback: () => void) => number,
      cancelFrame: (id: number) => void,
      stillCurrent: () => boolean,
      apply: () => void
    ) {
      cancelScheduled?.();
      if (!pending) return () => {};
      let live = true;
      const frame = requestFrame(() => {
        if (!live) return;
        live = false;
        cancelScheduled = undefined;
        if (!pending) return;
        pending = false;
        if (stillCurrent()) apply();
      });
      const cleanup = () => {
        if (live) { live = false; cancelFrame(frame); }
        if (cancelScheduled === cleanup) cancelScheduled = undefined;
      };
      cancelScheduled = cleanup;
      return cleanup;
    },
  };
}
