export function overviewScale(preset: string, aspect: number) {
  // Preserve vertical preset composition on wide screens. In portrait,
  // pull back around the same target, leaving eye-level viewpoints untouched.
  const width = preset === 'lgf_all' ? 1.26
    : preset === 'interior' ? 1.08
    : preset.endsWith('_overview') ? 0.97 : 0;
  return Math.max(1, width / Math.max(0.36, aspect));
}

export function wheelFov(fov: number, e: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>) {
  const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1);
  const delta = Math.max(-0.2, Math.min(0.2, pixels * (e.ctrlKey ? 0.008 : 0.001)));
  return Math.max(30, Math.min(95, fov * Math.exp(delta)));
}

export function stepInteriorZoom(value: number, zoomIn: boolean, min: number, max: number) {
  return Math.max(min, Math.min(max, value * (zoomIn ? .84 : 1 / .84)));
}

/** Screen-space look: a right/down drag turns the view right/down. */
export function walkLookAngles(yaw: number, pitch: number, dx: number, dy: number, fov: number) {
  const radiansPerPixel = .0046 * fov / 70;
  return {
    yaw: yaw - dx * radiansPerPixel,
    pitch: Math.max(-1.32, Math.min(1.32, pitch - dy * radiansPerPixel)),
  };
}

/** Incremental optical zoom: reversing from a clamp responds immediately. */
export function walkPinchFov(fov: number, previousSpan: number, currentSpan: number) {
  // Two nearly coincident/crossed contacts cannot provide a stable ratio.
  if (!Number.isFinite(previousSpan) || !Number.isFinite(currentSpan) ||
      previousSpan < 12 || currentSpan < 12 || previousSpan === currentSpan) return fov;
  const halfAngle = Math.atan(Math.tan(fov * Math.PI / 360) * previousSpan / currentSpan);
  return Math.max(30, Math.min(95, halfAngle * 360 / Math.PI));
}
