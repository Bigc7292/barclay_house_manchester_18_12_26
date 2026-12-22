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
