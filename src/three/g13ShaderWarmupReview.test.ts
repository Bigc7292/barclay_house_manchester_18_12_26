import test from 'node:test';
import assert from 'node:assert/strict';
import { canWarmInitialG13Shaders, g13ShaderWarmupRequested, startInitialG13ShaderWarmup, type InitialWarmupOutcome } from './g13ShaderWarmupReview';

const href = 'http://127.0.0.1:5173/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&mode=pro&tod=noon&model=project&g13ShaderWarmupReview=1';
const deferred = () => {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

function clock() {
  let time = 0, next = 0;
  const callbacks = new Map<number, { at: number; cb: () => void }>();
  return {
    now: () => time,
    schedule: (cb: () => void, delay: number) => {
      const id = ++next;
      callbacks.set(id, { at: time + delay, cb });
      return () => { callbacks.delete(id); };
    },
    tick(ms: number) {
      const end = time + ms;
      for (;;) {
        const ready = [...callbacks.entries()].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!ready) break;
        time = ready[1].at;
        callbacks.delete(ready[0]);
        ready[1].cb();
      }
      time = end;
    },
    count: () => callbacks.size,
  };
}

test('strict local exact entry excludes default, malformed, hosted, mixed flags and other routes', () => {
  assert.equal(g13ShaderWarmupRequested(href), true);
  for (const x of [
    href.replace('g13ShaderWarmupReview=1', 'g13ShaderWarmupReview=0'),
    href.replace('&g13ShaderWarmupReview=1', ''),
    href + '&g13ShaderWarmupReview=1',
    href.replace('g13ShaderWarmupReview=1', 'g13ShaderWarmupReview=%31'),
    href.replace('127.0.0.1:5173', 'example.com'),
    href.replace('g13_lounge', 'g13_kitchen'),
    href.replace('walk=1', 'walk=0'),
    href + '&g13AssetPriorityReview=1',
    href + '&g13ModernSofaReview=1',
  ]) assert.equal(g13ShaderWarmupRequested(x), false, x);
});

test('lazy capability probe fails closed without touching default/software path', () => {
  let calls = 0;
  const probe = () => { calls++; return true; };
  const args = { href, isSoftwareGl: false, hasCompileAsync: true, hasParallelCompile: probe };
  assert.equal(canWarmInitialG13Shaders({...args, href: href.replace('=1', '=0')}), false);
  assert.equal(canWarmInitialG13Shaders({...args, isSoftwareGl: true}), false);
  assert.equal(canWarmInitialG13Shaders({...args, hasCompileAsync: false}), false);
  assert.equal(calls, 0);
  assert.equal(canWarmInitialG13Shaders({...args, hasParallelCompile: () => false}), false);
  assert.equal(canWarmInitialG13Shaders({...args, hasParallelCompile: () => { throw Error('lost'); }}), false);
  assert.equal(canWarmInitialG13Shaders(args), true);
  assert.equal(calls, 1);
});

test('one compile only; assets mount during warmup and first draw sees latest state', async () => {
  const d = deferred(), c = clock(), finishes: Array<[InitialWarmupOutcome, number]> = [];
  let compiles = 0, mountedAssets = 0;
  const gate = startInitialG13ShaderWarmup({
    compile: () => { compiles++; return d.promise; }, isAlive: () => true, isCurrent: () => true,
    now: c.now, schedule: c.schedule, onFinish: outcome => finishes.push([outcome, mountedAssets]),
  });
  mountedAssets = 12;
  c.tick(150);
  assert.equal(gate.isPending(), true);
  mountedAssets = 19;
  d.resolve(); await flush();
  c.tick(9000);
  assert.equal(compiles, 1);
  assert.deepEqual(finishes, [['ready', 19]]);
  assert.equal(gate.isPending(), false);
  assert.equal(c.count(), 0);
});

test('rejection or synchronous throw releases once without a second compile', async () => {
  for (const sync of [false, true]) {
    const d = deferred(), c = clock(), finishes: InitialWarmupOutcome[] = [];
    let compiles = 0;
    startInitialG13ShaderWarmup({
      compile: () => { compiles++; if (sync) throw Error('compile'); return d.promise; },
      isAlive: () => true, isCurrent: () => true,
      now: c.now, schedule: c.schedule, onFinish: x => finishes.push(x),
    });
    if (!sync) d.reject(Error('compile'));
    await flush(); c.tick(9000);
    assert.equal(compiles, 1);
    assert.deepEqual(finishes, ['rejected']);
    assert.equal(c.count(), 0);
  }
});

test('dispose or explicit cancellation suppresses late completion and clears timer', async () => {
  for (const explicit of [false, true]) {
    const d = deferred(), c = clock(), finishes: InitialWarmupOutcome[] = [];
    let alive = true;
    const gate = startInitialG13ShaderWarmup({
      compile: () => d.promise, isAlive: () => alive, isCurrent: () => true,
      now: c.now, schedule: c.schedule, onFinish: x => finishes.push(x),
    });
    if (explicit) gate.cancel();
    else { alive = false; c.tick(50); }
    d.resolve(); await flush(); c.tick(9000);
    assert.deepEqual(finishes, []);
    assert.equal(gate.isPending(), false);
    assert.equal(c.count(), 0);
  }
});

test('stale navigation and timeout release existing viewer once; late promise ignored', async () => {
  for (const stale of [false, true]) {
    const d = deferred(), c = clock(), finishes: InitialWarmupOutcome[] = [];
    let current = true, compiles = 0;
    const gate = startInitialG13ShaderWarmup({
      compile: () => { compiles++; return d.promise; }, isAlive: () => true, isCurrent: () => current,
      now: c.now, schedule: c.schedule, limitMs: 200, onFinish: x => finishes.push(x),
    });
    if (stale) current = false;
    c.tick(250); d.resolve(); await flush(); c.tick(500);
    assert.deepEqual(finishes, [stale ? 'stale' : 'timed-out']);
    assert.equal(compiles, 1);
    assert.equal(gate.isPending(), false);
    assert.equal(c.count(), 0);
  }
});
