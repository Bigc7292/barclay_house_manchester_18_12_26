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
