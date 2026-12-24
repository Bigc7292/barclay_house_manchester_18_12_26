import type { Object3D, WebGLRenderer } from 'three';

// A mirror renders the scene again. Other mirrors in that pass reuse their last
// texture, so a floor with several mirrors costs at most one pass per mirror.
const reflecting = new WeakSet<WebGLRenderer>();
const deferred = new WeakSet<WebGLRenderer>();
/** Reuse existing small mirror textures only during explicit overview motion.
 * The outer frame owns the flag and restores it on success or throw. */
export function withDeferredMirrorRefresh<T>(renderer:WebGLRenderer,enabled:boolean,draw:()=>T):T{
 if(!enabled)return draw();
 deferred.add(renderer);try{return draw();}finally{deferred.delete(renderer);}
}

export function limitMirrorPasses(mirror: Object3D) {
  const draw = mirror.onBeforeRender;
  let hasDrawn=false;
  mirror.onBeforeRender = function (...args) {
    const renderer = args[0];
    if (reflecting.has(renderer) || (hasDrawn&&deferred.has(renderer))) return;
    reflecting.add(renderer);
    try {
      draw.apply(this, args);
      hasDrawn=true;
    } finally {
      reflecting.delete(renderer);
    }
  };
}
