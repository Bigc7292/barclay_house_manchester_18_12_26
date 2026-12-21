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
  const range = valid(nativeRange) ? nativeRange : valid(lastRange) ? lastRange : 122;
  const multiplier = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return Math.max(15, Math.min(1800, range * multiplier));
}
