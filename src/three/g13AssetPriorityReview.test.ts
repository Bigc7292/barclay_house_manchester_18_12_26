import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS, LOWER_GF_EXTERIOR_PLACEMENTS, MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import {
  effectiveAssetLoadPriority, g13AssetPriorityReviewRequested, g13FurnishingPriority,
  promoteAssetLoadPriority, takeNextAssetJob, type AssetLoadPriorityToken,
} from './g13AssetPriorityReview';

const path = '/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&mode=pro&tod=noon&model=project&g13AssetPriorityReview=1';
const href = 'http://127.0.0.1:3000' + path;

test('exact localhost G13 lounge direct entry only; absent/0/public/duplicate/encoded/mismatched fail closed', () => {
  assert.equal(g13AssetPriorityReviewRequested(href), true);
  assert.equal(g13AssetPriorityReviewRequested('http://localhost:4173' + path), true);
  for (const value of [
    href.replace('&g13AssetPriorityReview=1', ''), href.replace('Review=1', 'Review=0'),
    href.replace('Review=1', 'Review=%31'), href + '&g13AssetPriorityReview=1',
    href + '&kirivara=1', href + '&unit=g13', href.replace('unit=g13', 'unit=g11'),
    href.replace('preset=g13_lounge', 'preset=g13_kitchen'), href.replace('walk=1', 'walk=0'),
    href.replace('space=lowergf', 'space=interior'), href.replace('tod=noon', 'tod=night'),
    href.replace('127.0.0.1:3000', 'barclayhousemanchestergf.vercel.app'),
    href.replace('http:', 'https:'), href.replace('127.0.0.1', 'localhost.evil.example'),
    href.replace('127.0.0.1', 'foo@127.0.0.1'), href.replace('/?', '/preview?'), href + '#foo',
    href.replace('model=project&', ''), 'not a URL',
  ]) assert.equal(g13AssetPriorityReviewRequested(value), false, value);
});

test('only explicit G13 living/dining/kitchen slots get highest priority; no candidate means undefined', () => {
  const active = () => true;
  for (const label of ['g13_living', 'G.13 Kitchen', 'G.13 Dining', 'G.13 Lounge']) {
    assert.equal(g13FurnishingPriority(active, 'g13_cook', label)?.level, 2);
  }
  for (const label of ['g13_bed1', 'g13_bed2', 'g13_bath', 'G.13 Bedroom 2', 'G.13 Bathroom']) {
    assert.equal(g13FurnishingPriority(active, 'g13_fixture', label)?.level, 1);
  }
  assert.equal(g13FurnishingPriority(active, 'g12_sofa', 'G.13 Lounge'), undefined);
  assert.equal(g13FurnishingPriority(active, 'ext_trees', 'Rochdale Canal Towpath'), undefined);
  assert.equal(g13FurnishingPriority(undefined, 'g13_sofa', 'g13_living'), undefined);
});

test('legacy FIFO exactly preserved with no active token; stable priority ties, all jobs retained', () => {
  let scope = true;
  const active = () => scope;
  const jobs = [
    { key: 'a', priority: undefined }, { key: 'b', priority: { level: 1, active } },
    { key: 'c', priority: { level: 2, active } }, { key: 'd', priority: { level: 2, active } },
    { key: 'e', priority: undefined }, { key: 'f', priority: { level: 1, active } },
  ] satisfies { key: string; priority?: AssetLoadPriorityToken }[];
  const drain = (input: typeof jobs) => {
    const list = [...input], out: string[] = [];
    for (let job; (job = takeNextAssetJob(list));) out.push(job.key);
    assert.equal(list.length, 0);
    return out;
  };
  const prioritized = drain(jobs);
  assert.deepEqual(prioritized, ['c', 'd', 'b', 'f', 'a', 'e']);
  assert.deepEqual([...prioritized].sort(), jobs.map((j) => j.key).sort());
  scope = false;
  assert.deepEqual(drain(jobs), jobs.map((j) => j.key));
  scope = true;
  const pending = [...jobs];
  assert.equal(takeNextAssetJob(pending)?.key, 'c');
  scope = false; // trusted route/mode change or unmount; pending tasks now original order
  assert.deepEqual(drain(pending), ['a', 'b', 'd', 'e', 'f']);
});

test('shared waiting job may be promoted, active job may not, no priority when callback throws', () => {
  let scope = true;
  const active = () => scope;
  const high: AssetLoadPriorityToken = { level: 2, active };
  const waiting: AssetLoadPriorityToken = { level: 0, waiting: true };
  const running: AssetLoadPriorityToken = { level: 0, waiting: false };
  promoteAssetLoadPriority(waiting, high);
  assert.equal(effectiveAssetLoadPriority(waiting), 2);
  promoteAssetLoadPriority(running, high);
  assert.equal(effectiveAssetLoadPriority(running), 0);
  promoteAssetLoadPriority(waiting, { level: 1, active });
  assert.equal(effectiveAssetLoadPriority(waiting), 2);
  scope = false;
  assert.equal(effectiveAssetLoadPriority(waiting), 0);
  assert.equal(effectiveAssetLoadPriority({ level: 2, active: () => { throw Error('inactive'); } }), 0);
});

test('wiring only lowerGF mounts; existing fallback, loaded callback, and guarded initial render path remain', () => {
  const viewer = readFileSync(new URL('../components/ThreeLowerGfViewer.tsx', import.meta.url), 'utf8');
  const scene = readFileSync(new URL('./buildLowerGfScene.ts', import.meta.url), 'utf8');
  const loader = readFileSync(new URL('./barclayAssetLoader.ts', import.meta.url), 'utf8');
  assert.match(viewer, /!disposed && activePresetRef.current === 'g13_lounge' && walkModeRef.current/);
  assert.match(viewer, /g13AssetPriorityReviewRequested\(window.location.href\)/);
  assert.match(viewer, /g13InitialPriorityActive\(\) \? \{ g13InitialPriorityActive \} : \{\}/);
  assert.match(viewer, /onTextureLoad: requestRenderWhenReady/);
  assert.match(viewer, /onAsyncAssetLoaded:\s*\(\)\s*=>\s*\{\s*seatObstacleRevision\+\+;\s*wardrobeObstacleRevision\+\+;\s*requestRenderWhenReady\(\);\s*\},/);
  assert.equal([...scene.matchAll(/loadPriority: g13FurnishingPriority\(/g)].length, 3);
  assert.match(loader, /MAX_CONCURRENT_MODEL_LOADS = 4/);
  assert.match(loader, /const key = makeCacheKey\(url, targetDimsM, fitMode, anchorMode, yawOffsetRad\);/);
  assert.match(loader, /if \(opts\.isDisposed\?\.\(\)\) return;/);
  assert.match(loader, /opts\.proceduralFallback\.visible = false;/);
  assert.match(loader, /opts\.onLoaded\?\.\(slotGroup, spec, size\);/);
});

test('exact e727 manifest still has all 177 eligible slots; only 32 canonical living/kitchen slots rank highest', () => {
  const core = LOWER_GF_FURNITURE.flatMap((furn) => {
    const rule = LOWER_GF_CORE_REPLACEMENTS[furn.kind];
    return rule ? [
      { id: furn.id, key: rule.assetKey, room: furn.roomId },
      ...(rule.decorProps ?? []).map((dp, i) => ({ id: `${furn.id}_prop_${i}`, key: dp.assetKey, room: furn.roomId })),
    ] : [];
  });
  const extras = LOWER_GF_EXTRA_PLACEMENTS.map((furn) => ({ id: furn.id, key: furn.assetKey, room: furn.roomLabel }));
  const exterior = LOWER_GF_EXTERIOR_PLACEMENTS.map((furn) => ({ id: furn.id, key: furn.assetKey, room: 'other' }));
  const all = [...core, ...extras, ...exterior];
  assert.equal(all.length, 177);
  assert.equal(all.filter((x) => x.key === 'tv_display' || MASTER_ASSET_CATALOG[x.key].renderMode === 'model' && !!MASTER_ASSET_CATALOG[x.key].url).length, 177);
  const jobs = all.map((x) => ({ ...x, priority: g13FurnishingPriority(() => true, x.id, x.room) }));
  const highest = jobs.filter((x) => effectiveAssetLoadPriority(x.priority) === 2);
  assert.equal(highest.length, 32);
  assert.ok(highest.some((x) => x.id === 'g13_sofa') && highest.some((x) => x.id === 'g13_range_cooker') && highest.some((x) => x.id === 'g13_fridge_freezer'));
  assert.ok(highest.every((x) => x.id.startsWith('g13_')));
  assert.ok(jobs.filter((x) => x.id.startsWith('ext_')).every((x) => effectiveAssetLoadPriority(x.priority) === 0));
  const queue = [...jobs], actual: typeof jobs = [];
  for (let job; (job = takeNextAssetJob(queue));) actual.push(job);
  assert.deepEqual(actual.slice(0, 32), highest);
  assert.deepEqual(actual.map((x) => x.id).sort(), jobs.map((x) => x.id).sort());
});