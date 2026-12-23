/**
 * Source-only reference contract for a review hybrid. NOT production renderer/NeRF.
 * Input channels must be calibrated linear display-referred RGB from the same camera
 * and coordinate frame. Mesh is the actual current render. Fragments must have
 * verified source-plane membership and per-pixel camera depth, never inferred from
 * an opaque grey color or hardcoded 2D rectangle. Unknown => exact mesh.
 */
export const REVIEW_THRESHOLDS=Object.freeze({
  minIncidenceCos:0.30,
  maxNormalDistanceM:0.024,
  maxRayDepthDeltaM:0.060,
  minAlpha:0.10,
  fullAlpha:0.80,
  // 24mm is 3x current 8mm seed normal sigma, a test value not a surveyed dimension.
});
const finiteRGB=x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isFinite(v)&&v>=0&&v<=1);
const clamp=x=>Math.max(0,Math.min(1,x));
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const meshOnly=(mesh,reason,rejected=0)=>({rgb:[...mesh],meshWeight:1,splatWeight:0,source:'mesh',reason,accepted:0,rejected});
export function compositeHybridPixel(input,options=REVIEW_THRESHOLDS){
  const {mesh,meshClass,meshDepthM,planeId,viewIncidenceCos,calibrated,fragments}=input;
  if(!finiteRGB(mesh))throw Error('invalid mesh beauty input');
  if(!calibrated)return meshOnly(mesh,'unmatched color/depth calibration');
  if(meshClass!=='static-opaque-shell')return meshOnly(mesh,'mesh class ineligible');
  if(!planeId||!(Number.isFinite(meshDepthM)&&meshDepthM>0)||!(Number.isFinite(viewIncidenceCos)&&viewIncidenceCos>=options.minIncidenceCos&&viewIncidenceCos<=1))return meshOnly(mesh,'unknown or grazing plane');
  if(!Array.isArray(fragments)||!fragments.length)return meshOnly(mesh,'no projected support');
  const limit=Math.min(options.maxRayDepthDeltaM,options.maxNormalDistanceM/viewIncidenceCos);
  const good=[];let rejected=0;
  // Do not let a matched wall splat blend through an unmatched proxy in front of it.
  for(const fragment of fragments){
    const f=fragment;
    if(!finiteRGB(f.rgb)||!(Number.isFinite(f.alpha)&&f.alpha>=0&&f.alpha<=1)||!(Number.isFinite(f.depthM)&&f.depthM>0)){rejected++;continue;}
    const valid=f.planeId===planeId&&f.sourcePlaneVerified===true&&Number.isFinite(f.normalDistanceM)&&Math.abs(f.normalDistanceM)<=options.maxNormalDistanceM&&Math.abs(f.depthM-meshDepthM)<=limit;
    if(!valid){
      rejected++;
      if(f.alpha>=options.minAlpha&&f.depthM<meshDepthM-limit)return meshOnly(mesh,'unmatched foreground occlusion',rejected);
      continue;
    }
    good.push(f);
  }
  if(!good.length)return meshOnly(mesh,'no compatible projected support',rejected);
  good.sort((a,b)=>a.depthM-b.depthM); // front to back
  let T=1;const P=[0,0,0];
  for(const f of good){const w=T*f.alpha;for(let i=0;i<3;i++)P[i]+=w*f.rgb[i];T*=1-f.alpha;}
  const A=clamp(1-T),confidence=smoothstep(options.minAlpha,options.fullAlpha,A);
  // P is premultiplied. Never multiply it by A again. Confidence scales the
  // accepted splat contribution and restores the corresponding mesh remainder.
  const influence=confidence*A;
  if(influence===0)return meshOnly(mesh,'insufficient alpha confidence',rejected);
  const rgb=mesh.map((v,i)=>clamp(v+confidence*(P[i]-A*v)));
  return {rgb,meshWeight:1-influence,splatWeight:influence,source:influence>=.99?'splat':'hybrid',reason:'verified visible static shell',accepted:good.length,rejected,alpha:A};
}
