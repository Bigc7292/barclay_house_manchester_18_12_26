import type { Object3D, WebGLRenderer } from 'three';

// A mirror renders the scene again. Other mirrors in that pass reuse their last
// texture, so a floor with several mirrors costs at most one pass per mirror.
const reflecting = new WeakSet<WebGLRenderer>();

export function limitMirrorPasses(mirror: Object3D, observe?: (phase: string) => void) {
  const draw = mirror.onBeforeRender;
  mirror.onBeforeRender = function (...args) {
    const renderer = args[0];
    if (reflecting.has(renderer)) return;
    reflecting.add(renderer);
    try {
      observe?.('mirror-hook-start');
      draw.apply(this, args);
    } finally {
      reflecting.delete(renderer);
      observe?.('mirror-hook-end');
    }
  };
}
