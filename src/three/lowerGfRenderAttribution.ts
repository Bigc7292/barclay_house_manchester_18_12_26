import type { WebGLRenderer } from 'three';
import type { LowerGfTraceFields } from './lowerGfTrace';

type Sink = (kind: string, fields: LowerGfTraceFields) => void;
type Bucket = { calls: number; timed: number; sumMs: number; maxMs: number };
type Scope = 'main' | 'nested' | 'shadowMain' | 'shadowNested';
type MirrorCollector = (suppressed: boolean) => (() => void) | undefined;
const activeMirrors = new WeakMap<WebGLRenderer, MirrorCollector>();
const blank = (): Bucket => ({ calls: 0, timed: 0, sumMs: 0, maxMs: 0 });
const elapsed = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, b - a) : 0;

export function shouldAttributeLowerGfRender(dev: boolean, hostname: string, search: string): boolean {
  if (!dev || !['localhost', '127.0.0.1'].includes(hostname)) return false;
  const q = new URLSearchParams(search);
  return ['lgfTrace', 'lgfRenderTrace'].every(key => {
    const values = q.getAll(key);
    return values.length === 1 && values[0] === '1';
  });
}

// The shared mirror guard calls this only for a renderer's currently measured
// synchronous phase. No installed collector -> no diagnostic clock or allocation.
export function beginLowerGfMirrorAttribution(renderer: WebGLRenderer, suppressed: boolean): (() => void) | undefined {
  return activeMirrors.get(renderer)?.(suppressed);
}

type Options = { maxFrames?: number; maxDirectSamples?: number; maxProgramSamples?: number; clock?: () => number };
export function createLowerGfRenderAttribution(renderer: WebGLRenderer, sink: Sink, options: Options = {}) {
  const clock = options.clock ?? (() => performance.now());
  const bounded = (value: number | undefined, cap: number) => Number.isFinite(value) ? Math.max(0, Math.min(cap, Math.floor(value!))) : cap;
  const maxFrames = bounded(options.maxFrames, 4);
  const maxDirect = bounded(options.maxDirectSamples, 2048);
  const maxPrograms = bounded(options.maxProgramSamples, 128);
  let renders = 0, pmremSeen = false, readinessSamples = 0;
  const emit = (kind: string, fields: LowerGfTraceFields) => { try { sink(kind, fields); } catch { /* diagnosis never breaks rendering */ } };
  let gl: ReturnType<WebGLRenderer['getContext']> | undefined;
  let completionStatus: number | null = null;
  try {
    gl = renderer.getContext();
    const ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR?: number } | null;
    // Only the KHR completion query is non-blocking; NEVER ask LINK_STATUS,
    // uniforms, attributes, shader status, GPU timers, finish or readback.
    if (ext?.COMPLETION_STATUS_KHR === 0x91B1) completionStatus = ext.COMPLETION_STATUS_KHR;
  } catch { /* unsupported/failed query is unknown, not ready */ }
  const samplePrograms = (stage: string, frameId: number | null = null) => {
    if (readinessSamples >= 12) return; readinessSamples++;
    const start = clock();
    const programs = renderer.info.programs ?? [];
    let attempted = 0, ready = 0, pending = 0, unknown = 0;
    if (gl && completionStatus !== null) {
      for (const item of programs.slice(0, maxPrograms)) {
        if (!item.program) { unknown++; continue; }
        attempted++;
        try {
          const complete = gl.getProgramParameter(item.program as WebGLProgram, completionStatus);
          if (complete === true) ready++;
          else if (complete === false) pending++;
          else unknown++;
        } catch { unknown++; }
      }
    } else unknown = Math.min(maxPrograms, programs.length);
    emit('render-program-readiness', {
      stage, frameId, khrParallel: completionStatus !== null, total: programs.length,
      attempted, ready, pending, unknown, unobserved: Math.max(0, programs.length - Math.min(maxPrograms, programs.length)),
      samplingMs: elapsed(start, clock()),
    });
  };

  function phase<T>(label: 'pmrem' | 'render', frameId: number | null, task: () => T): T {
    let renderDepth = 0, shadowDepth = 0, directRemaining = maxDirect;
    const outer = blank(), nested = blank(), shadowMain = blank(), shadowNested = blank(), mirror = blank();
    let mirrorSuppressed = 0, shadowRemaining = 64, renderRemaining = 64, mirrorRemaining = 64;
    const direct: Record<Scope, Bucket> = { main: blank(), nested: blank(), shadowMain: blank(), shadowNested: blank() };
    const measured = <R>(bucket: Bucket, canTime: boolean, run: () => R): R => {
      bucket.calls++;
      if (!canTime) return run();
      bucket.timed++;
      const start = clock();
      try { return run(); }
      finally { const ms = elapsed(start, clock()); bucket.sumMs += ms; bucket.maxMs = Math.max(bucket.maxMs, ms); }
    };
    const oldRender = renderer.render;
    const oldShadow = renderer.shadowMap.render;
    const oldDirect = renderer.renderBufferDirect;
    const previousMirror = activeMirrors.get(renderer);
    const wrappedRender: typeof oldRender = function (this: WebGLRenderer, ...args) {
      const bucket = renderDepth > 0 ? nested : outer;
      const time = renderRemaining > 0; if (time) renderRemaining--;
      renderDepth++;
      try { return measured(bucket, time, () => oldRender.apply(this, args)); }
      finally { renderDepth--; }
    };
    const wrappedShadow: typeof oldShadow = function (this: typeof renderer.shadowMap, ...args) {
      const bucket = renderDepth > 1 ? shadowNested : shadowMain;
      const time = shadowRemaining > 0; if (time) shadowRemaining--;
      shadowDepth++;
      try { return measured(bucket, time, () => oldShadow.apply(this, args)); }
      finally { shadowDepth--; }
    };
    const wrappedDirect: typeof oldDirect = function (this: WebGLRenderer, ...args) {
      const scope: Scope = shadowDepth > 0 ? (renderDepth > 1 ? 'shadowNested' : 'shadowMain') : (renderDepth > 1 ? 'nested' : 'main');
      const time = directRemaining > 0; if (time) directRemaining--;
      return measured(direct[scope], time, () => oldDirect.apply(this, args));
    };
    const mirrorCollector: MirrorCollector = suppressed => {
      if (suppressed) { mirrorSuppressed++; return undefined; }
      mirror.calls++;
      if (mirrorRemaining <= 0) return undefined;
      mirrorRemaining--; mirror.timed++;
      const start = clock();
      return () => { const ms = elapsed(start, clock()); mirror.sumMs += ms; mirror.maxMs = Math.max(mirror.maxMs, ms); };
    };
    const restore = () => {
      if (renderer.render === wrappedRender) renderer.render = oldRender;
      if (renderer.shadowMap.render === wrappedShadow) renderer.shadowMap.render = oldShadow;
      if (renderer.renderBufferDirect === wrappedDirect) renderer.renderBufferDirect = oldDirect;
      if (activeMirrors.get(renderer) === mirrorCollector) {
        if (previousMirror) activeMirrors.set(renderer, previousMirror);
        else activeMirrors.delete(renderer);
      }
    };
    samplePrograms(label + '-before', frameId);
    try {
      renderer.render = wrappedRender;
      renderer.shadowMap.render = wrappedShadow;
      renderer.renderBufferDirect = wrappedDirect;
      activeMirrors.set(renderer, mirrorCollector);
    } catch {
      restore();
      emit('render-attribution-unavailable', { stage: label, frameId });
      return task();
    }
    const start = clock();
    let returned = false;
    try { const result = task(); returned = true; return result; }
    finally {
      const totalMs = elapsed(start, clock());
      restore();
      const fields: LowerGfTraceFields = { stage: label, frameId, returned, totalMs, mirrorSuppressed, directTimingCap: maxDirect, remainingDirectBudget: directRemaining };
      for (const [key, b] of Object.entries({ outer, nested, shadowMain, shadowNested, mirror, directMain: direct.main, directNested: direct.nested, directShadowMain: direct.shadowMain, directShadowNested: direct.shadowNested })) {
        fields[key + 'Calls'] = b.calls; fields[key + 'Timed'] = b.timed;
        fields[key + 'SumMs'] = b.sumMs; fields[key + 'MaxMs'] = b.maxMs;
      }
      // These are inclusive CPU/driver wall durations in nested scopes; never
      // add them to infer GPU time or count the same work twice.
      emit('render-attribution', fields);
      samplePrograms(label + '-after', frameId);
    }
  }
  return {
    samplePrograms,
    pmrem<T>(task: () => T): T {
      if (pmremSeen) return task();
      pmremSeen = true;
      return phase('pmrem', null, task);
    },
    render<T>(frameId: number, task: () => T): T {
      if (renders >= maxFrames) return task();
      renders++;
      return phase('render', frameId, task);
    },
  };
}
