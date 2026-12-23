// Source-equation diagnostic only. Not a measured browser trace or a behavior change.
import assert from 'node:assert/strict';
const releaseLambda=16,thresholdSq=.0004,maxStep=.14;
const limitedDt=raw=>Math.min(maxStep,Math.max(.004,raw));
const inputTarget=.48+.52*Math.pow(25/30,.78);
const fullHeldV=3.6*inputTarget;
function releaseTick(v,rawDt,elapsedAttenuation=false){
  const dt=limitedDt(rawDt);
  // Existing behavior always attenuates by the clamped simulation dt. Hypothetical
  // release-only attenuation uses the actual long interval, still never moves by more than dt.
  const decayDt=elapsedAttenuation&&rawDt>dt?rawDt:dt;
  const damped=v*Math.exp(-releaseLambda*decayDt);
  return damped*damped>thresholdSq?{v:damped,step:damped*dt,dt,rawDt}:{v:0,step:0,dt,rawDt};
}
function run(frames,v=fullHeldV,elapsed=false){let t=0,total=0;return frames.map(raw=>{
  t+=raw;const next=releaseTick(v,raw,elapsed);v=next.v;total+=next.step;
  return {wallMs:Math.round(t*1000),dtMs:Math.round(next.dt*1000),velocityMps:v,stepM:next.step,totalM:total};
});}
const steady=Array(28).fill(1/60);
assert.deepEqual(run(steady),run(steady,fullHeldV,true));
const slow=run([.55,.55,.55,.55]);
const hypotheticalOld=releaseTick(1.5,1.1),hypotheticalElapsed=releaseTick(1.5,1.1,true);
assert.ok(hypotheticalOld.step>.022 && hypotheticalOld.step<.023);
assert.equal(hypotheticalElapsed.step,0);
assert.equal(hypotheticalElapsed.dt,hypotheticalOld.dt);
const motionDrift=Math.hypot(.02,.01);
console.log(JSON.stringify({scope:'Pure source equation, no actual release velocity or RAF trace known; proposed alternate NOT installed',
  releaseLambda,thresholdSq,maxStep,heldTargetMps:fullHeldV,observedRoundedMarkerDriftM:motionDrift,
  nominal60Hz:run(steady).filter((_,i)=>[0,5,10,15,19,23,27].includes(i)),
  nominal10Hz:run(Array(5).fill(.1)),slowWallFrames:slow,
  oneHypotheticalLateFrame:{initialReleaseV:1.5,rawDt:1.1,existing:hypotheticalOld,conditionalElapsedAttenuation:hypotheticalElapsed},
  allChecksPassed:true},null,2));
