/** Local G.13 initial-shell shader warmup. It never changes materials, assets or the default path. */
const exactEntry: Record<string, string> = {
  space: 'lowergf', unit: 'g13', preset: 'g13_lounge', walk: '1',
  mode: 'pro', tod: 'noon', model: 'project', g13ShaderWarmupReview: '1',
};

export function g13ShaderWarmupRequested(href: string): boolean {
  try {
    const url = new URL(href);
    if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname) ||
        url.pathname !== '/' || url.username || url.password || url.hash) return false;
    const raw = url.search.slice(1).split('&');
    const expected = Object.entries(exactEntry).map(([key, value]) => key + '=' + value);
    return raw.length === expected.length && expected.every(entry => raw.filter(part => part === entry).length === 1);
  } catch { return false; }
}

/** Lazy capability test: the existing route, software renderer, and unsupported hardware never probe/compile asynchronously. */
export function canWarmInitialG13Shaders(options: {
  href: string;
  isSoftwareGl: boolean;
  hasCompileAsync: boolean;
  hasParallelCompile: () => boolean;
}): boolean {
  if (!g13ShaderWarmupRequested(options.href) || options.isSoftwareGl || !options.hasCompileAsync) return false;
  try { return options.hasParallelCompile(); } catch { return false; }
}

export type InitialWarmupOutcome = 'ready' | 'rejected' | 'timed-out' | 'stale';

export const INITIAL_SHADER_WARMUP_LIMIT_MS = 8000;
const CHECK_MS = 50;
type ScheduleCheck = (callback: () => void, delay: number) => () => void;

interface InitialWarmupOptions {
  /** Exactly one official Three compileAsync invocation, including its normal internal submit. */
  compile: () => Promise<unknown>;
  isAlive: () => boolean;
  isCurrent: () => boolean;
  onFinish: (outcome: InitialWarmupOutcome) => void;
  now?: () => number;
  schedule?: ScheduleCheck;
  limitMs?: number;
}

/**
 * Gate the initial explicit draw only while the promise belongs to this live
 * viewer/entry. Later asset callbacks can continue to load/mount normally.
 * Three r187 compileAsync is not abortable; cancel suppresses all our own
 * callbacks/timers. Renderer disposal clears its program properties and lets
 * the internal readiness poll settle. Timeout/stale/reject uses the normal
 * first draw without starting another compile.
 */
export function startInitialG13ShaderWarmup(options: InitialWarmupOptions): {
  cancel: () => void; isPending: () => boolean;
} {
  const now = options.now ?? (() => performance.now());
  const schedule: ScheduleCheck = options.schedule ?? ((cb, delay) => {
    const id = globalThis.setTimeout(cb, delay);
    return () => globalThis.clearTimeout(id);
  });
  const start = now();
  const limit = options.limitMs ?? INITIAL_SHADER_WARMUP_LIMIT_MS;
  let pending = true;
  let clearCheck: (() => void) | undefined;
  const alive = () => { try { return options.isAlive(); } catch { return false; } };
  const current = () => { try { return options.isCurrent(); } catch { return false; } };

  const cancel = () => {
    if (!pending) return;
    pending = false;
    clearCheck?.();
    clearCheck = undefined;
  };
  const finish = (outcome: InitialWarmupOutcome) => {
    if (!pending) return;
    if (!alive()) { cancel(); return; }
    const result = current() ? outcome : 'stale';
    cancel();
    options.onFinish(result);
  };
  const check = () => {
    if (!pending) return;
    if (!alive()) { cancel(); return; }
    if (!current()) { finish('stale'); return; }
    if (now() - start >= limit) { finish('timed-out'); return; }
    clearCheck = schedule(check, CHECK_MS);
  };

  if (!alive()) cancel();
  else if (!current()) finish('stale');
  else {
    try {
      void Promise.resolve(options.compile()).then(() => finish('ready'), () => finish('rejected'));
    } catch { finish('rejected'); }
    if (pending) check();
  }
  return { cancel, isPending: () => pending };
}
