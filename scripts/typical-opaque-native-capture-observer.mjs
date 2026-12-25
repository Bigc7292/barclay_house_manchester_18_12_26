/** QA-only observer injected into exact already-transformed r187 registry.
 * Never part of normal Vite build or production. Caller collects target identity,
 * then reads resolved target only after the original outer screen render. */
export function extendNativeCaptureObserver(source){
 const anchor='export function endNativeOpaquePass(renderer,token){if(!token)return;const top=transmissionStacks.get(renderer)?.at(-1);if(top!==token)throw Error(\'Opaque token ownership mismatch\');token.opaqueActive=false;}';
 if(source.split(anchor).length!==2)throw Error('exact native observer anchor mismatch');
 const replacement=`const nativeCaptureObservers=new WeakMap();
 export function setNativeCaptureObserver(renderer,fn){if(typeof fn!=='function')throw Error('Expected native observer');nativeCaptureObservers.set(renderer,fn);return()=>{if(nativeCaptureObservers.get(renderer)===fn)nativeCaptureObservers.delete(renderer);};}
 export function endNativeOpaquePass(renderer,token){if(!token)return;const top=transmissionStacks.get(renderer)?.at(-1);if(top!==token)throw Error('Opaque token ownership mismatch');const observe=nativeCaptureObservers.get(renderer);try{if(observe)observe({target:token.target,authorized:token.authorized===true,exactOpaque:token.opaqueActive===true,depth:transmissionStacks.get(renderer)?.length??0,bound:renderer.getRenderTarget()===token.target});}finally{token.opaqueActive=false;}}
 `;
 return source.replace(anchor,replacement);
}
