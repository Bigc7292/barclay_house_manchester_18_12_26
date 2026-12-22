/** QA-only synthetic variant. Never imported by application source or production build. */
import assert from 'node:assert/strict';
export const HOLD = 'HOLD: architect-derived room geometry and existing procedural code provenance/ML permissions not proven; no transfer/training.';
export function canFetch(raw,port) {
  const url=new URL(raw);
  if(url.origin!==`http://127.0.0.1:${port}`) return false;
  const p=decodeURIComponent(url.pathname);
  return !/(?:^|\/)(?:models|tex|assets)(?:\/|$)|\.(?:glb|gltf|bin|jpg|jpeg|png|webp|avif|hdr|exr|ktx2?|dds|svg|gif)(?:$|\/)/i.test(p);
}
const replaceOnce=(code,marker,insert)=>{
  assert.equal(code.split(marker).length,2,'Capture source changed: '+marker);
  return code.replace(marker,insert);
};
const proxy=String.raw`
  // Capture-only unbranded blocks derived from catalog bounding dimensions, not source meshes.
  const makeBox = (name:string,w:number,h:number,d:number,y:number,z:number,color:number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color, roughness:.78,metalness:.02}));
    m.name='RightsVariant_'+name;
    m.position.set(0,y+(spec.anchorMode==='top_center'?-h:spec.anchorMode==='center'?-h/2:0),z+(spec.anchorMode==='back_center'?d/2:0));
    m.castShadow=true; m.receiveShadow=true;
    m.userData.assetKey=opts.assetKey; m.userData.slotId=opts.slotId;
    m.userData.captureSource='original procedural primitive; catalog bounding dimensions only';
    slotGroup.add(m);
    if(opts.collidable && opts.collidableTargets) opts.collidableTargets.push(m);
    return m;
  };
  const [w,h,d]=dims;
  const centerY=h/2; // catalog bottom origin for grounded furniture
  makeBox('Body',w*.95,h*.95,d*.95,centerY,0,opts.assetKey==='soundbar'?0x333436:0xa49886);
  if(opts.assetKey==='dishwasher_integrated') {
    makeBox('UnbrandedDoor',w*.87,h*.75,d*.035,h*.44,d*.486,0x8f897d);
    makeBox('Handle',w*.52,h*.025,d*.04,h*.83,d*.51,0x555858);
  }
  if(opts.assetKey==='soundbar') makeBox('UnbrandedGrille',w*.90,h*.76,d*.025,centerY,d*.485,0x202224);
  slotGroup.userData.captureSource='original procedural proxy';
  if(opts.proceduralFallback && opts.hideFallbackOnLoad!==false) opts.proceduralFallback.visible=false;
  if(opts.clipPlane) attachClipPlaneToRoot(slotGroup,opts.clipPlane);
  queueMicrotask(()=>{ if(!opts.isDisposed?.()) opts.onLoaded?.(slotGroup,spec,new THREE.Vector3(w,h,d)); });
  return slotGroup;
`;
export function rightsTransform(code,id) {
  const p=id.replaceAll('\\','/');
  if(p.endsWith('/src/three/barclayAssetLoader.ts')) {
    const marker='  // Bespoke 55" 4K OLED flatscreen TV replacement for retro CRT TV';
    // Hide every imported catalog model including alternate URLs, while retaining original TV procedural path.
    return replaceOnce(code,marker,`
  if(opts.assetKey!=='tv_display' && spec.renderMode==='model') {${proxy}}
`+marker);
  }
  if(p.endsWith('/src/three/buildLowerGfScene.ts')) {
    const marker='const t = track(texLoader.load(url, onTextureLoad));';
    return replaceOnce(code,marker,String.raw`
    // Reject any new file-derived texture source rather than implicitly loading it.
    let rgb:number[];
    if(/^\/tex\/oak_n(_m)?\.jpg$/.test(url) || /^\/tex\/teddy_n(_m)?\.jpg$/.test(url)) rgb=[128,128,255];
    else if(/^\/tex\/teddy_d(_m)?\.jpg$/.test(url)) rgb=[183,170,151];
    else if(/^\/tex\/teddy_r(_m)?\.jpg$/.test(url)) rgb=[205,205,205];
    else if(url==='/tex/whitworth.jpg') rgb=[184,194,204];
    else throw Error('Unapproved external texture path: '+url);
    const t = track(new THREE.DataTexture(new Uint8Array([...rgb,255]),1,1));
    t.name='RightsVariant_Procedural_'+url.split('/').pop();
    t.userData.captureSource='original solid texel, no source image';
    t.needsUpdate=true;
    `);
  }
  return null;
}

