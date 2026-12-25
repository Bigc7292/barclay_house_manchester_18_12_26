import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { MeasureTool3D } from '../three/measureTool';
import { LOWER_GF_PRESETS } from '../data/lowerGfPlan';
import { createLowerGfInitRenderGate } from './lowerGfInitRenderGate';

const blankSavedMeasure = { segments: [], areas: [] };

test('reproduces old synchronous saved-measure and nondefault setter TDZ before requestRender initialization', () => {
  for (const action of ['import', 'enabled', 'mode', 'lock', 'snap'] as const) {
    assert.throws(() => {
      const tool = new MeasureTool3D({onChange() {}, onRequestRender: () => requestRender()});
      if (action === 'import') tool.importState(blankSavedMeasure);
      else if (action === 'enabled') tool.setEnabled(true);
      else if (action === 'mode') tool.setToolMode('area');
      else if (action === 'lock') tool.setLockMode('horizontal');
      else tool.setSnapCorners(false);
      const requestRender = () => {};
    }, /Cannot access.*before initialization/);
  }
});

test('guard permits actual synchronous MeasureTool hydration before late render binding', () => {
  let ready = false, disposed = false, renders = 0;
  const callback = createLowerGfInitRenderGate(() => ready && !disposed, () => requestRender());
  const tool = new MeasureTool3D({onChange() {}, onRequestRender: callback});
  tool.setEnabled(true);
  tool.setToolMode('area');
  tool.setLockMode('horizontal');
  tool.setSnapCorners(false);
  tool.importState(blankSavedMeasure);
  assert.equal(renders, 0);
  assert.equal(tool.isEnabled(), true);
  assert.deepEqual(tool.exportState(), blankSavedMeasure);
  const requestRender = () => { renders++; };
  ready = true;
  requestRender(); // same explicit initial request after sceneReady in viewer
  tool.setEnabled(false);
  assert.equal(renders, 2);
  disposed = true;
  callback();
  assert.equal(renders, 2);
});

test('fresh overview and G13 initialization retain one explicit first render', () => {
  for (const preset of ['lgf_all', 'g13_lounge'] as const) {
    assert(LOWER_GF_PRESETS[preset]);
    let ready = false, renders = 0;
    const callback = createLowerGfInitRenderGate(() => ready, () => requestRender());
    const tool = new MeasureTool3D({onChange() {}, onRequestRender: callback});
    tool.setEnabled(false); tool.setToolMode('distance'); tool.setLockMode('free'); tool.setSnapCorners(true);
    callback(); // synchronous texture callback during build
    assert.equal(renders, 0);
    const requestRender = () => { renders++; };
    ready = true; requestRender();
    assert.equal(renders, 1);
    callback(); assert.equal(renders, 2);
  }
});

test('actual viewer setup routes early callbacks through gate and retains explicit first render', () => {
  const s = readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
  const gate = s.indexOf('const requestRenderWhenReady = createLowerGfInitRenderGate(');
  const build = s.indexOf('const resources: LowerGfSceneResources = buildLowerGfScene(');
  const scheduler = s.indexOf('const requestRender = () =>');
  assert(gate > 0 && gate < build && build < scheduler);
  const before = s.slice(build,scheduler);
  assert(before.includes('onTextureLoad: requestRenderWhenReady'));
  assert.match(before, /onAsyncAssetLoaded:\s*\(\)\s*=>\s*\{\s*seatObstacleRevision\+\+;\s*wardrobeObstacleRevision\+\+;\s*requestRenderWhenReady\(\);\s*\},/);
  assert(before.includes('onRequestRender: requestRenderWhenReady'));
  assert(before.includes('if (savedMeasures) measureTool.importState(savedMeasures)'));
  assert(/sceneReady = true;\s*setReady\(true\);\s*requestRender\(\);/.test(s));
});

test('failed 3D distinguishes disabled WebGL from other errors and keeps the plan available', () => {
  const viewer = readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
  const app = readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  const error = viewer.slice(viewer.indexOf('if (webglError) {'));
  assert(error.includes('does not have WebGL enabled'));
  assert(error.includes('3D View Unavailable'));
  assert(error.includes('Retry 3D View'));
  assert(error.includes('onClick={onOpenFloorPlan}'));
  assert(error.includes('Open 2D Plan'));
  assert(!error.includes('Open 2D Plan &amp; CAD'));
  assert(app.includes('onOpenFloorPlan={() => setLgfPlanOpen(true)}'));
});
