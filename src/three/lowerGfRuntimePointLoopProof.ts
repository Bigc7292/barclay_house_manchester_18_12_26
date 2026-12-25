import {REVISION,ShaderChunk,Vector3,type Camera,type Object3D,type PointLight} from 'three';

export const MAX_REVIEW_POINTS=20;
const PSTART='#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )';
const PEND='#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
const LPARS='#include <lights_pars_begin>';
const LBEGIN='#include <lights_fragment_begin>';
const declaration=`
uniform int bhPointCount;
uniform vec4 bhPointWorldRange[${MAX_REVIEW_POINTS}];
uniform vec4 bhPointColorDecay[${MAX_REVIEW_POINTS}];
`;
const loop=`
#if defined( RE_Direct )
  // Runtime loop: no pragma unroll and no NUM_POINT_LIGHTS define.
  // World-space records are valid for main and reflector camera transforms.
  for ( int bhIndex = 0; bhIndex < bhPointCount; bhIndex ++ ) {
    vec4 bhPosition = bhPointWorldRange[ bhIndex ];
    vec4 bhRadiance = bhPointColorDecay[ bhIndex ];
    vec3 bhVector = ( viewMatrix * vec4( bhPosition.xyz, 1.0 ) ).xyz - geometryPosition;
    directLight.direction = normalize( bhVector );
    float bhDistance = length( bhVector );
    directLight.color = bhRadiance.xyz * getDistanceAttenuation( bhDistance, bhPosition.w, bhRadiance.w );
    directLight.visible = ( directLight.color != vec3( 0.0 ) );
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif
`;

/** Text-only compile proof candidate. Not installed in any renderer.
 * Requires all original point lights excluded from renderer light collection,
 * 2 original directional lights retained, shadowless point lights only.
 * All other Three chunks preserved. Never use on unverified revision. */
export function patchShadowlessPointLoop(fragment:string){
 if(REVISION!=='187')throw Error('Unverified Three shader revision: '+REVISION);
 if(fragment.split(LPARS).length!==2||fragment.split(LBEGIN).length!==2)throw Error('Unsupported fragment light chunks');
 const chunk=ShaderChunk.lights_fragment_begin,start=chunk.indexOf(PSTART),end=chunk.indexOf(PEND,start);
 if(start<0||end<start||chunk.indexOf(PSTART,start+1)>=0||!chunk.slice(start,end).includes('#pragma unroll_loop_start')||
    !chunk.slice(start,end).includes('getPointLightInfo( pointLight, geometryPosition, directLight );'))throw Error('Unverified source point block');
 return fragment.replace(LPARS,LPARS+'\n'+declaration).replace(LBEGIN,chunk.slice(0,start)+loop+'\n'+chunk.slice(end));
}

export type PointUniformRows={count:number;worldRange:Float32Array;colorDecay:Float32Array;visibleSourceCount:number};
/** Read-only snapshot of exact current emitting PointLights. No layer/mask,
 * logical interaction state, transforms or scene objects mutated. Integration
 * must use a pre-mask source ledger and verify main/mirror camera layer parity.
 * Reject a casting PointLight, nonfinite parameter, unexpected layer or overflow.
 * Current source has at most 20 authored points including 3 hidden pendants. */
export function captureShadowlessPointRows(scene:Object3D,camera:Camera):PointUniformRows {
 const worldRange=new Float32Array(MAX_REVIEW_POINTS*4),colorDecay=new Float32Array(MAX_REVIEW_POINTS*4),v=new Vector3();
 let count=0,visibleSourceCount=0;
 scene.traverseVisible(obj=>{
  const p=obj as PointLight;
  if(!p.isPointLight||!p.layers.test(camera.layers))return;
  visibleSourceCount++;
  if(visibleSourceCount>MAX_REVIEW_POINTS||p.castShadow||p.layers.mask!==1)throw Error('Unsupported point ownership/shadow/count');
  p.getWorldPosition(v);
  const values=[v.x,v.y,v.z,p.distance,p.color.r*p.intensity,p.color.g*p.intensity,p.color.b*p.intensity,p.decay];
  if(!values.every(Number.isFinite)||p.distance<0||p.decay<0||p.intensity<0)throw Error('Invalid point light parameters');
  if(values[4]===0&&values[5]===0&&values[6]===0)return;
  worldRange.set(values.slice(0,4),count*4);colorDecay.set(values.slice(4),count*4);count++;
 });
 return {count,worldRange,colorDecay,visibleSourceCount};
}
