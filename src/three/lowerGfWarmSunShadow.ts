import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

type Token = object | string | number | boolean | null | undefined;
type Signature = Token[];
type Decision = 'original' | 'refresh' | 'reuse' | 'unsupported';

export function warmSunReviewFlags(dev: boolean, hostname: string, search: string) {
  const q = new URLSearchParams(search);
  const exact = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value;
  const trace = dev && ['localhost', '127.0.0.1'].includes(hostname) && exact('lgfShadowTrace', '1');
  return { trace, cache: trace && exact('lgfWarmSunShadow', '1') };
}
export function sameShadowSignature(a: Signature | null, b: Signature | null): boolean {
  return a !== null && b !== null && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
}

// Exact equality of supported, camera-independent directional PCF depth state.
// Unsupported/dynamic caster features force a normal shadow redraw, never reuse.
export function collectWarmSunSignature(scene: THREE.Scene, camera: THREE.Camera, sun: THREE.DirectionalLight, renderer: THREE.WebGLRenderer): Signature | null {
  if (!renderer.shadowMap.enabled || !renderer.shadowMap.autoUpdate || renderer.shadowMap.type !== THREE.PCFShadowMap ||
      !sun.castShadow || !sun.shadow.autoUpdate || camera.layers.mask !== 1 || sun.shadow.camera.layers.mask !== 1 ||
      scene.overrideMaterial || scene.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return null;
  const out: Signature = [], seenGeometry = new Set<THREE.BufferGeometry>(), seenMaterial = new Set<THREE.Material>(), seenTexture = new Set<THREE.Texture>();
  let safe = true;
  const values = (...v: Token[]) => { out.push(...v); };
  const vector = (v: THREE.Vector3) => values(v.x, v.y, v.z);
  const planes = (p: THREE.Plane[] | null | undefined) => { values(p?.length ?? -1); for (const x of p??[]) {vector(x.normal); values(x.constant);} };
  function transform(o: THREE.Object3D) {
    values(o, o.parent, o.visible, o.layers.mask, o.matrixAutoUpdate, o.matrixWorldAutoUpdate, o.position.x, o.position.y, o.position.z,
      o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z);
    if (!o.matrixAutoUpdate) values(...o.matrix.elements);
    if (!o.matrixWorldAutoUpdate) safe = false;
  }
  function attribute(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | null | undefined) {
    values(a);
    if (!a) return;
    values(a.count, a.itemSize, a.normalized);
    if ('isInterleavedBufferAttribute' in a) {
      values(a.data, a.data.version, a.data.array, a.data.stride, a.offset);
    } else values(a.version, a.array);
    // GLBufferAttribute and GPU-only mutation cannot be certified here.
    if (!('array' in a) && !('data' in a)) safe = false;
  }
  function sphere(s: THREE.Sphere | null | undefined) { values(!!s); if(s){ vector(s.center); values(s.radius); } }
  function geometry(g: THREE.BufferGeometry) {
    values(g);
    if (seenGeometry.has(g)) return;
    seenGeometry.add(g);
    if (!g.isBufferGeometry || Object.values(g.morphAttributes).some(x=>x.length>0) ||
        'isInstancedBufferGeometry' in g || 'isIndirectBufferGeometry' in g) { safe=false; return; }
    values(g.drawRange.start,g.drawRange.count,g.groups.length);
    for(const group of g.groups) values(group.start,group.count,group.materialIndex);
    sphere(g.boundingSphere);
    attribute(g.index);
    for(const [key,a] of Object.entries(g.attributes)) {values(key);attribute(a);}
  }
  function texture(t: THREE.Texture | null | undefined) {
    values(t);
    if (!t || seenTexture.has(t)) return;
    seenTexture.add(t);
    if ('isVideoTexture' in t || 'isCanvasTexture' in t || 'isRenderTargetTexture' in t && t.isRenderTargetTexture ||
        'isFramebufferTexture' in t || 'isDataArrayTexture' in t || 'isData3DTexture' in t || !t.source?.data) {safe=false;return;}
    values(t.source,t.source.data,t.source.version,t.version,t.channel,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.anisotropy,
      t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.format,t.type,t.colorSpace,t.matrixAutoUpdate,t.offset.x,t.offset.y,
      t.repeat.x,t.repeat.y,t.center.x,t.center.y,t.rotation,t.generateMipmaps);
    if (!t.matrixAutoUpdate) values(...t.matrix.elements);
    const image=t.source.data as {complete?:boolean; naturalWidth?:number};
    if (image.complete===false || image.naturalWidth===0) safe=false;
  }
  function material(m: THREE.Material) {
    values(m);
    if (seenMaterial.has(m)) return;
    seenMaterial.add(m);
    // Exact fields copied by WebGLShadowMap.getDepthMaterial in pinned Three r187.
    const x=m as THREE.MeshStandardMaterial & {alphaMap?:THREE.Texture|null;wireframeLinewidth?:number;linewidth?:number;displacementMap?:THREE.Texture|null};
    if (m.type==='ShaderMaterial' || m.type==='RawShaderMaterial') {safe=false;return;}
    values(m.visible,m.version,m.side,m.shadowSide,x.wireframe,x.wireframeLinewidth,x.linewidth,m.alphaTest,m.alphaToCoverage,
      m.clipShadows,m.clipIntersection,x.displacementScale,x.displacementBias);
    if (renderer.localClippingEnabled && m.clipShadows) planes(m.clippingPlanes);
    if (m.alphaTest>0 || m.alphaToCoverage) { texture(x.map);texture(x.alphaMap); }
    if (x.displacementMap && x.displacementScale!==0) texture(x.displacementMap);
  }
  values(sun,sun.shadow,sun.target,renderer.localClippingEnabled,renderer.shadowMap.type,camera.layers.mask,
    sun.shadow.camera.layers.mask,sun.shadow.mapSize.x,sun.shadow.mapSize.y,sun.shadow.bias,sun.shadow.normalBias,sun.shadow.radius,
    sun.shadow.camera.left,sun.shadow.camera.right,sun.shadow.camera.top,sun.shadow.camera.bottom,sun.shadow.camera.near,sun.shadow.camera.far,
    sun.shadow.camera.zoom,...sun.shadow.camera.projectionMatrix.elements);
  planes(renderer.clippingPlanes); transform(sun.target); values(...sun.target.matrixWorld.elements);
  scene.traverseVisible(o=>{
    if(!safe)return;
    transform(o);
    const light=o as THREE.Light;
    if (light.isLight && light.castShadow && light!==sun){safe=false;return;}
    // Built-in Reflector hides ONLY its non-casting pane and disables nested global
    // shadow autoUpdate; pinned app marks it, no other callback eligible.
    if (o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender || o.onAfterRender!==THREE.Object3D.prototype.onAfterRender) {
      if (!(o instanceof Reflector && o.userData?.isMirrorReflector === true && o.name==='MirrorReflectorPane' && !o.castShadow && o.children.length===0)) {safe=false;return;}
    }
    if (!o.castShadow || !o.layers.test(camera.layers) || light.isLight) return;
    const mesh=o as THREE.Mesh & {isSkinnedMesh?:boolean;isBatchedMesh?:boolean;isInstancedMesh?:boolean;instanceMatrix?:THREE.InstancedBufferAttribute;count?:number;boundingSphere?:THREE.Sphere|null};
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.isBatchedMesh || mesh.morphTargetInfluences?.length ||
        mesh.customDepthMaterial || mesh.customDistanceMaterial || mesh.onBeforeShadow!==THREE.Object3D.prototype.onBeforeShadow ||
        mesh.onAfterShadow!==THREE.Object3D.prototype.onAfterShadow) {safe=false;return;}
    values(mesh.frustumCulled,mesh.isInstancedMesh);
    if(mesh.isInstancedMesh){values(mesh.count);attribute(mesh.instanceMatrix);sphere(mesh.boundingSphere);}
    geometry(mesh.geometry);
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    values(mats.length);
    for(const mat of mats) {if(!mat){safe=false;break;} material(mat);}
  });
  return safe?out:null;
}

export function createWarmSunShadowReview(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, sun: THREE.DirectionalLight, enabled: boolean) {
  let previous: Signature|null=null, previousMap: typeof sun.shadow.map=null, dirty=true, epoch=0;
  let assets=0,textures=0,total=0, reuse=0, unsupported=0, dropped=0;
  const frames: {id:number;t:number;renderMs:number;signatureMs:number;shadowMs:number;shadowEntries:number;depthCalls:number;decision:Decision;assets:number;textures:number}[]=[];
  function invalidate(){dirty=true;epoch++;}
  function reset(){previous=null;previousMap=null;dirty=true;epoch++;}
  function draw(task:()=>void) {
    let next:Signature|null=null, decision:Decision='original', signatureMs=0;
    if(enabled) {
      const start=performance.now();
      try {next=collectWarmSunSignature(scene,camera,sun,renderer);} catch {next=null;}
      signatureMs=performance.now()-start;
      decision=next===null?'unsupported':!dirty && !sun.shadow.needsUpdate && !!sun.shadow.map &&
        sun.shadow.map===previousMap && sameShadowSignature(previous,next)?'reuse':'refresh';
      if(decision==='reuse')reuse++;
      if(decision==='unsupported')unsupported++;
    }
    // Change only the per-light switch and only for this synchronous render.
    // Never alter global shadow settings or suppress first render.
    const auto=sun.shadow.autoUpdate, oldShadow=renderer.shadowMap.render, oldDirect=renderer.renderBufferDirect;
    let depth=0,depthCalls=0,shadowMs=0,shadowEntries=0, ok=false;
    renderer.shadowMap.render=function(...args){const t=performance.now();depth++;shadowEntries++;try{return oldShadow.apply(this,args);}finally{depth--;shadowMs+=performance.now()-t;}};
    renderer.renderBufferDirect=function(...args){if(depth>0)depthCalls++;return oldDirect.apply(this,args);};
    const start=performance.now(), capturedEpoch=epoch;
    try {
      if(decision==='reuse')sun.shadow.autoUpdate=false;
      task();ok=true;
    } finally {
      const t=performance.now();
      sun.shadow.autoUpdate=auto;
      renderer.shadowMap.render=oldShadow;
      renderer.renderBufferDirect=oldDirect;
      if(enabled&&ok&&next&&sun.shadow.map&&!sun.shadow.needsUpdate&&capturedEpoch===epoch) {previous=next;previousMap=sun.shadow.map;dirty=false;}
      else reset();
      const item={id:++total,t:start,renderMs:t-start,signatureMs,shadowMs,shadowEntries,depthCalls,decision,assets,textures};
      if(frames.length===512){frames.shift();dropped++;} frames.push(item);
    }
  }
  return {draw,invalidate,reset,asset(){assets++;invalidate();},texture(){textures++;invalidate();},
    progress(){return {enabled,assets,textures,total,reuse,unsupported,dropped};},
    snapshot(){return {enabled,assets,textures,total,reuse,unsupported,dropped,frames:frames.slice()};}};
}
