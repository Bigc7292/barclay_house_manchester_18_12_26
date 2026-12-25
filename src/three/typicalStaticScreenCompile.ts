import * as T from 'three';
import {typicalShowerPrefetchRequested} from './typicalShowerPrefetch';
import {scheduleBuildingCompile,type CompileClock} from './buildingCompile';

const specs=[
 {name:'Floor_bathroom_tile',mat:'Tile_grey_600x1200',maps:['aoMap','map'],attrs:['normal','position','uv','uv1'],receive:true},
 {name:'Floor_continuous_oak',mat:'Floor_light_oak',maps:['aoMap','map','normalMap','roughnessMap'],attrs:['normal','position','uv','uv1'],receive:true},
 {name:'Ceiling',mat:'PaletteMaterial002',maps:['aoMap','map','metalnessMap','roughnessMap'],attrs:['normal','position','uv','uv1'],receive:false},
 {name:'Mirror_black_frame',mat:'PaletteMaterial001',maps:['map','metalnessMap','roughnessMap'],attrs:['normal','position','uv'],receive:true},
 {name:'wooden_display_shelves_01001',mat:'wooden_display_shelves_01',maps:['map','metalnessMap','normalMap','roughnessMap'],attrs:['normal','position','uv'],receive:true},
] as const;
const mapSlots=['alphaMap','aoMap','bumpMap','displacementMap','emissiveMap','lightMap','map','metalnessMap','normalMap','roughnessMap'] as const;
export const STATIC_SCREEN_COMPILE_TIMEOUT_MS=3500;
export type StaticCompileCap=Parameters<typeof typicalShowerPrefetchRequested>[1];

export function typicalStaticScreenCompileRequested(href:string,cap:StaticCompileCap){
 try{const u=new URL(href);return typicalShowerPrefetchRequested(href,cap)&&u.search.slice(1).split('&').filter(p=>p==='typicalStaticScreenCompile=1').length===1;}catch{return false;}
}
export function supportsStaticScreenCompile(renderer:T.WebGLRenderer){
 try{return T.REVISION==='187'&&(renderer as T.WebGLRenderer&{isWebGLRenderer?:boolean}).isWebGLRenderer===true&&typeof renderer.compileAsync==='function'&&!!renderer.extensions.get('KHR_parallel_shader_compile')&&renderer.getRenderTarget()===null&&!renderer.xr.enabled&&renderer.outputColorSpace===T.SRGBColorSpace&&renderer.toneMapping===T.ACESFilmicToneMapping&&renderer.shadowMap.enabled&&renderer.shadowMap.type===T.PCFShadowMap;}catch{return false;}
}
export function selectStaticScreenLeaves(scene:T.Scene,camera:T.Camera,report:(reason:string)=>void=()=>{}):T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]|null{
 const reject=(reason:string)=>{try{report(reason);}catch{}return null;};
 try{if(camera.layers.mask!==1)return reject('camera-layers');
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const selected:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
 for(const spec of specs){
  const matches:T.Mesh[]=[];scene.traverseVisible(obj=>{if(obj.name===spec.name&&obj.type==='Mesh'&&obj.layers.test(camera.layers))matches.push(obj as T.Mesh);});
  if(matches.length!==1)return reject('leaf:'+spec.name+':visible-count='+matches.length);const m=matches[0],mat=m.material;
  if(m.children.length)return reject('leaf:'+spec.name+':children='+m.children.length);
  if(m.receiveShadow!==spec.receive||!m.geometry?.isBufferGeometry||m.geometry.groups.length||Object.keys(m.geometry.morphAttributes).length||m.morphTargetInfluences?.length||Array.isArray(mat)||mat.type!=='MeshStandardMaterial')return reject('leaf:'+spec.name+':geometry-or-class');
  const st=mat as T.MeshStandardMaterial;
  if(st.name!==spec.mat||st.transparent||st.side!==T.DoubleSide||st.onBeforeCompile!==T.Material.prototype.onBeforeCompile||st.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey||Object.keys(st.defines??{}).some(k=>k!=='STANDARD'))return reject('leaf:'+spec.name+':material-identity');
  if(mapSlots.filter(k=>!!st[k]).join()!==spec.maps.join())return reject('leaf:'+spec.name+':maps');
  if(Object.keys(m.geometry.attributes).sort().join()!==spec.attrs.join())return reject('leaf:'+spec.name+':attributes');
  if(m.frustumCulled&&!frustum.intersectsObject(m))return reject('leaf:'+spec.name+':frustum');
  selected.push(m as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>);
 }
 return selected;}catch{return reject('selection-exception');}
}
/** Use true source geometry/material and same flags; shallow ordinary Mesh
 * clones in a detached compile-only group, never added to rendered scene.
 * No shadow, transparent, true-transmission, custom hook or hidden source. */
export function staticCompileGroup(leaves:readonly T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]){
 const group=new T.Group();
 for(const source of leaves){const m=source.clone(false);if(m.geometry!==source.geometry||m.material!==source.material||m.receiveShadow!==source.receiveShadow||m.castShadow!==source.castShadow||m.layers.mask!==source.layers.mask)throw Error('Static compile identity drift');group.add(m);}
 return group;
}
export function staticScreenSignature(scene:T.Scene,camera:T.Camera,leaves:readonly T.Mesh[]){
 try{const lights:string[]=[],exact:T.Light[]=[];scene.traverseVisible(o=>{const l=o as T.Light;if(l.isLight&&l.layers.test(camera.layers)){exact.push(l);lights.push([l.uuid,l.type,l.castShadow,l.intensity].join(':'));}});
 const types=exact.map(l=>l.type);
 if(types.length!==9||types.filter(x=>x==='HemisphereLight').length!==1||types.filter(x=>x==='DirectionalLight').length!==1||types.filter(x=>x==='PointLight').length!==7||exact.some(l=>l.type==='DirectionalLight'?!l.castShadow:l.castShadow)||exact.some(l=>l.type==='PointLight'&&l.intensity!==0))return null;
 return JSON.stringify({lights:lights.sort(),camera:[...camera.position.toArray(),...camera.quaternion.toArray(),...camera.projectionMatrix.elements,...camera.matrixWorld.elements],objects:leaves.map(m=>[m.uuid,m.geometry.uuid,(m.material as T.Material).uuid,(m.material as T.Material).version,m.visible,m.layers.mask])});}catch{return null;}
}
/** One bounded wait with existing tested building scheduler. Never rerun,
 * never interrupt underlying driver promise; only release original frame. */
export function scheduleStaticScreenCompile({signal,compile,isCurrent,finish,clock}:{signal:AbortSignal;compile:()=>Promise<unknown>;isCurrent:()=>boolean;finish:(status:'compiled'|'timeout'|'rejected'|'stale')=>void;clock?:CompileClock}){
 const current=()=>{try{return isCurrent();}catch{return false;}};return scheduleBuildingCompile({signal,begin:()=>{},timeoutMs:STATIC_SCREEN_COMPILE_TIMEOUT_MS,clock,compile:()=>current()?compile():Promise.reject(Error('stale static compile')),finish:status=>finish(current()?status:'stale')});
}
