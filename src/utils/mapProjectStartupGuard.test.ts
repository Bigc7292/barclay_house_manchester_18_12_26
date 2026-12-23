import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Children, createElement, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapProjectStartupGuard } from '../components/MapProjectStartupGuard';

function buttons(node: ReactNode): { children: ReactNode; onClick: () => void }[] {
  const result: { children: ReactNode; onClick: () => void }[] = [];
  Children.forEach(node, child => {
    if (!isValidElement<{children?: ReactNode; onClick?: () => void}>(child)) return;
    if (child.type === 'button' && child.props.onClick) {
      result.push({children: child.props.children, onClick: child.props.onClick});
    }
    result.push(...buttons(child.props.children));
  });
  return result;
}

test('startup offers the standalone viewer before native steady or the slow timeout, without claiming readiness', () => {
  let standalone = 0, original = 0;
  const props = { slowStart: false, onOpenBuilding: () => standalone++, onShowOriginal: () => original++ };
  const markup = renderToStaticMarkup(createElement(MapProjectStartupGuard, props));
  assert.match(markup, /role="status" aria-live="polite"/);
  assert.match(markup, /Loading Barclay House in Maps 3D/);
  assert.match(markup, /type="button"[^>]*>Open standalone Building now/);
  assert.doesNotMatch(markup, /Show Google original instead/);
  assert.equal(standalone, 0);
  assert.equal(original, 0);
  const actions = buttons(MapProjectStartupGuard(props));
  assert.equal(actions.length, 1);
  actions[0].onClick();
  assert.equal(standalone, 1);
  assert.equal(original, 0);
});

test('the slow guard preserves the distinct original fallback and optional standalone action', () => {
  let standalone = 0, original = 0;
  const props = { slowStart: true, onOpenBuilding: () => standalone++, onShowOriginal: () => original++ };
  const markup = renderToStaticMarkup(createElement(MapProjectStartupGuard, props));
  assert.match(markup, /Barclay House is taking longer to load/);
  const actions = buttons(MapProjectStartupGuard(props));
  assert.deepEqual(actions.map(a => a.children), ['Open standalone Building now','Show Google original instead']);
  actions[1].onClick();
  assert.equal(original, 1);
  assert.equal(standalone, 0);
  assert.deepEqual(buttons(MapProjectStartupGuard({...props,onOpenBuilding: undefined})).map(a=>a.children), ['Show Google original instead']);
});

test('the guard action reuses the mutually exclusive Building route while native readiness and abort cleanup remain wired', () => {
  const app = readFileSync('src/App.tsx','utf8');
  const viewport = readFileSync('src/components/GoogleMap3DSurroundings.tsx','utf8');
  const native = readFileSync('src/components/NativeBuilding.tsx','utf8');
  assert.match(app, /\{exterior\s*\?\s*\([\s\S]*?<Exterior[\s\S]*?\)\s*:\s*viewMode === 'map3d'\s*\?\s*\([\s\S]*?<GoogleMap3DSurroundings[\s\S]*?onOpenBuilding=\{\(\) => switchMode\('map3d',true\)\}/);
  assert.match(viewport, /\{custom && guardInitialProject && !projectReady \? \([\s\S]*?<MapProjectStartupGuard slowStart=\{slowStart\} onOpenBuilding=\{onOpenBuilding\}/);
  assert.match(viewport, /<NativeBuilding onFailure=\{revert\} onReady=\{markProjectReady\}/);
  assert.match(viewport, /onOpenBuilding=\{props\.onOpenBuilding\}/);
  assert.match(native, /request\.abort\(\);observe\?\.disconnect\(\);cancelAnimationFrame\(frame\);map\.removeEventListener\('gmp-steadychange',onSteady\);detach\?\.\(\)/);
  assert.match(native, /if\(!request\.signal\.aborted\)onReady\(\)/);
});
