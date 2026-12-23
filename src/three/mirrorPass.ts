import type { Object3D, WebGLRenderer } from 'three';
import { beginLowerGfMirrorAttribution } from './lowerGfRenderAttribution';

// A mirror renders the scene again. Other mirrors in that pass reuse their last
// texture, so a floor with several mirrors costs at most one pass per mirror.
const reflecting = new WeakSet<WebGLRenderer>();

export function limitMirrorPasses(mirror: Object3D) {
  const draw = mirror.onBeforeRender;
  mirror.onBeforeRender = function (...args) {
    const renderer = args[0];
    const suppressed = reflecting.has(renderer);
    const finishAttribution = beginLowerGfMirrorAttribution(renderer, suppressed);
    if (suppressed) return;
    reflecting.add(renderer);
    try {
      draw.apply(this, args);
    } finally {
      reflecting.delete(renderer);
      finishAttribution?.();
    }
  };
}
