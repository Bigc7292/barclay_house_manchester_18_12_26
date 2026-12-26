import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { bindInteriorPlanDialog, INTERIOR_PLAN_DIALOG_OPEN } from './interiorPlanDialog';
import { LowerGfPlanModal } from '../components/LowerGfPlanModal';
import { LOWER_GF_PRESETS, type LowerGfPresetKey } from '../data/lowerGfPlan';
import { TwoBedPlanModal } from '../components/TwoBedPlanModal';
import { InternalSpacesDrawer } from '../components/InternalSpacesDrawer';

function fixture() {
  const view = new EventTarget();
  const doc = { activeElement: null as FocusItem | null, body: {} as FocusItem, defaultView: view };
  class FocusItem {
    isConnected = true;
    constructor(public name: string, public tabIndex = 0, public visible = true) {}
    focus() { doc.activeElement = this; }
    getClientRects() { return this.visible ? [{}] : []; }
    closest() { return null; }
  }
  const opener = new FocusItem('opener');
  const first = new FocusItem('first');
  const close = new FocusItem('close');
  const hidden = new FocusItem('hidden', 0, false);
  const last = new FocusItem('last');
  doc.activeElement = opener;
  const elements = [first,close,hidden,last];
  const dialog = Object.assign(new EventTarget(), {
    open: false, ownerDocument: doc,
    querySelector: () => close,
    querySelectorAll: () => elements,
    contains: (item: FocusItem | null) => !!item && elements.includes(item),
    showModal() { this.open = true; },
    close() { this.open = false; doc.activeElement = doc.body; }
  });
  let releases = 0, closes = 0;
  view.addEventListener(INTERIOR_PLAN_DIALOG_OPEN, () => releases++);
  const cleanup = bindInteriorPlanDialog(dialog as unknown as HTMLDialogElement, () => closes++);
  function key(key: string, shiftKey = false) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key, shiftKey });
    dialog.dispatchEvent(event);
    return event;
  }
  function cancel() {
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    return event;
  }
  return { doc, opener, first, close, last, hidden, dialog, key, cancel, cleanup,
    releases: () => releases, closes: () => closes };
}

test('native plan modal opens, releases held viewer input and focuses close; cleanup restores opener', () => {
  const f = fixture();
  assert.equal(f.dialog.open, true);
  assert.equal(f.doc.activeElement, f.close);
  assert.equal(f.releases(), 1);
  f.cleanup();
  assert.equal(f.dialog.open, false);
  assert.equal(f.doc.activeElement, f.opener);
});

test('Tab wraps in both directions, skips hidden controls, remains native inside the list', () => {
  const f = fixture();
  f.last.focus();
  assert.equal(f.key('Tab').defaultPrevented, true);
  assert.equal(f.doc.activeElement, f.first);
  f.first.focus();
  assert.equal(f.key('Tab', true).defaultPrevented, true);
  assert.equal(f.doc.activeElement, f.last);
  f.close.focus();
  assert.equal(f.key('Tab').defaultPrevented, false);
  f.cleanup();
});

test('Escape uses React close callback once, and native cancel is prevented', () => {
  const f = fixture();
  assert.equal(f.key('Escape').defaultPrevented, true);
  assert.equal(f.cancel().defaultPrevented, true);
  assert.equal(f.closes(), 1);
  f.cleanup();
  assert.equal(f.key('Escape').defaultPrevented, false);
  assert.equal(f.closes(), 1);
});

test('regular plan keydowns stop propagation without suppressing native button activation', () => {
  const f = fixture();
  for(const key of ['Enter',' ','w','e','m','i','ArrowLeft']) {
    const e = f.key(key);
    assert.equal(e.cancelBubble,true);
    assert.equal(e.defaultPrevented,false);
  }
  assert.equal(f.closes(),0);
  f.cleanup();
});

test('removed opener is not refocused during a route transition', () => {
  const f = fixture();
  f.opener.isConnected = false;
  f.cleanup();
  assert.equal(f.doc.activeElement,f.doc.body);
});

test('typical plan clearly states approximate model dimensions and preserves room controls', () => {
  const html = renderToStaticMarkup(createElement(TwoBedPlanModal, {
    activePreset: 'i_living', onSelectRoom: () => {}, onClose: () => {}
  }));
  assert.match(html, /<dialog/);
  assert.match(html, /data-interior-plan-dialog/);
  assert.match(html, /data-plan-dialog-close/);
  assert.match(html, /measurements not independently verified/);
  assert.match(html, /Model floor-to-floor 3\.663 m/);
  assert.match(html, /Modeled room areas \(approximate\)/);
  assert.match(html, /Model total \(approx\.\)/);
  assert.match(html, /Presentation plan not available yet/);
  assert.doesNotMatch(html, /Room schematic|Marketing 2D Plan|apt02_fp\.png|<svg[^>]+viewBox="-4\.5/);
  assert.match(html, /Bedroom 1 \(Principal\)/);
  assert.match(html, /63\.0 m²/);
  assert.doesNotMatch(html, /E05|Interactive CAD|Total Apartment NIA/);
});

test('lower ground visitor plan waits for a verified furnished sheet without architecture links', () => {
  const html = renderToStaticMarkup(createElement(LowerGfPlanModal, {
    activePreset: 'lgf_all', onSelectRoom: () => {}, onClose: () => {}
  }));
  assert.match(html, /<dialog/);
  assert.doesNotMatch(html, /data-visitor-lgf-schematic/);
  assert.match(html, /Presentation plan not available yet/);
  assert.match(html, /Walk inside G\.13/);
  assert.match(html, /data-plan-dialog-close/);
  assert.doesNotMatch(html, /Howard|CAD|iframe|\.pdf|image_8341bce2/);
  const src = readFileSync(new URL('../components/LowerGfPlanModal.tsx',import.meta.url),'utf8');
  assert.doesNotMatch(src, /12_982-4001-A|image_8341bce2|Architect CAD PDF/);
  assert.match(src,/museModelSheet\(unit\)/);
});

test('drawer room button gives full title/name, 44px target and responsive metadata without label truncation', () => {
  const src = readFileSync(new URL('../components/InternalSpacesDrawer.tsx',import.meta.url),'utf8');
  const body = src.slice(src.indexOf('const renderViewpointButton'),src.indexOf('const renderSpaceSection'));
  assert.match(body, /aria-label=\{vp\.label\}/);
  assert.match(body, /min-h-\[44px\]/);
  assert.match(body, /flex-col/);
  assert.match(body, /sm:flex-row/);
  assert.match(body, /break-words/);
  assert.doesNotMatch(body,/truncate/);
  const old = Object.getOwnPropertyDescriptor(globalThis,'location');
  Object.defineProperty(globalThis,'location',{configurable: true,value:{search:''}});
  try {
    const html = renderToStaticMarkup(createElement(InternalSpacesDrawer, {
      activeViewMode:'lowergf', activeIntPreset:'i_living', activeLgfUnit:'g13',
      activeLgfPreset:'g13_lounge', onSelectTwoBedViewpoint: () => {},
      onSelectLgfViewpoint: () => {}, onOpenPlan: () => {}, onClose: () => {}
    }));
    assert.match(html,/Entrance hall/);
    assert.match(html,/Typical Floor/);
    assert.match(html,/Bedroom 1/);
  } finally {
    if (old) Object.defineProperty(globalThis,'location',old);
    else Reflect.deleteProperty(globalThis,'location');
  }
});

test('interior viewers attach and remove the modal-open release hook without changing the key path', () => {
  for(const file of ['ThreeBarclayViewer','ThreeLowerGfViewer']) {
    const src = readFileSync(new URL('../components/'+file+'.tsx',import.meta.url),'utf8');
    assert.match(src,/window\.addEventListener\('interior-plan-dialog-open', onWindowBlur\)/);
    assert.match(src,/window\.removeEventListener\('interior-plan-dialog-open', onWindowBlur\)/);
  }
  const app = readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  const inspect = readFileSync(new URL('../three/inspectSpecs.ts',import.meta.url),'utf8');
  assert.doesNotMatch(app,/Howard &amp; Seddon\s+E05/);
  assert.doesNotMatch(inspect,/Howard & Seddon E05/);
});


test('lower ground visitor plan includes every existing room preset, with individual unit scoping and 44px controls', () => {
  const render=(activePreset: LowerGfPresetKey)=>renderToStaticMarkup(createElement(LowerGfPlanModal,{
    activePreset,onSelectRoom:()=>{},onClose:()=>{}
  }));
  const all=render('lgf_all'),g13=render('g13_lounge');
  const pins=Object.values(LOWER_GF_PRESETS).filter(p=>p.planPinPct);
  assert.equal((all.match(/data-lgf-plan-room="/g)??[]).length,pins.length);
  for(const pin of pins)assert.match(all,new RegExp(`data-lgf-plan-room="${pin.key}"`));
  assert.equal((g13.match(/data-lgf-plan-room="/g)??[]).length,pins.filter(p=>p.unit==='g13').length);
  assert.match(g13,/data-lgf-plan-room="g13_lounge"[^>]+aria-current="true"/);
  assert.doesNotMatch(g13,/data-lgf-plan-room="g12_/);
  assert.match(g13,/min-h-\[44px\] min-w-0 break-words/);
  assert.match(all,/All apartments/);
});
