import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {g13LinearLightProbeRequested,preflightLinearProbeShader,patchLinearProbeShader,decodeLinearPatch,verifyLinearSum,LINEAR_PROBE_POINTS} from './localG13LinearLightProbe';
const route='?space=lowergf&unit=g13&preset=g13_kitchen&tod=noon&walk=1&model=project&g13GroundingReview=1&g13CanonicalExport=1&g13LinearLightProbe=1';
test('strict loopback dev route and original state only',()=>{
  assert.equal(g13LinearLightProbeRequested(route,'127.0.0.1',true),true);
  for(const q of [route+'&g13LinearLightProbe=1',route.replace('g13LinearLightProbe=1','g13LinearLightProbe=%31'),route.replace('unit=g13','unit=g12'),route.replace('tod=noon','tod=night'),route+'&g13IndirectPilot=0',route+'&cut=1',route+'&sun=13'])assert.equal(g13LinearLightProbeRequested(q,'localhost',true),false);
  assert.equal(g13LinearLightProbeRequested(route,'localhost',false),false);assert.equal(g13LinearLightProbeRequested(route,'example.com',true),false);
});
test('exact Three r187 shader signatures and raw output precede tone/color/fog',async()=>{
  await preflightLinearProbeShader();
  const raw=patchLinearProbeShader(THREE.ShaderLib.standard.fragmentShader),ret=raw.indexOf('gl_FragColor = vec4(bhProbeRgb');
  for(const token of ['#include <tonemapping_fragment>','#include <colorspace_fragment>','#include <fog_fragment>'])assert.ok(ret<raw.indexOf(token));
  for(const part of ['directDiffuse','indirectDiffuse','directSpecular','indirectSpecular','totalEmissiveRadiance'])assert.ok(raw.includes(part));
  assert.throws(()=>patchLinearProbeShader('void main() {}'),/marker mismatch/);
  const lambert=patchLinearProbeShader(THREE.ShaderLib.lambert.fragmentShader,true);assert.ok(lambert.includes('vec3 bhProbeRgb = reflectedLight.directDiffuse;'));assert.ok(THREE.ShaderChunk.lights_lambert_pars_fragment.includes('irradiance * BRDF_Lambert( material.diffuseColor )'));
});
test('float sentinel proves >1 unclamped linear and exact receiver alpha; reject off-target and nonfinite',()=>{
  const patch=new Float32Array(Array.from({length:9},()=>[1.25,2.5,4,.37109375]).flat());
  for(const [i,v] of decodeLinearPatch(patch,true).entries())assert.ok(Math.abs(v-[1.25,2.5,4][i])<1e-12);
  patch[3]=1;assert.throws(()=>decodeLinearPatch(patch),/not all verified receiver/);patch[3]=.37109375;patch[0]=1;assert.throws(()=>decodeLinearPatch(patch,true),/sentinel/);patch[0]=NaN;assert.throws(()=>decodeLinearPatch(patch),/Invalid raw/);
});
test('linear energy sum guard and exact private measurement sampling points',()=>{
  verifyLinearSum([[.1,.2,.3],[.1,.2,.3],[.1,.2,.3],[.1,.2,.3],[.1,.2,.3]],[.5,1,1.5]);
  assert.throws(()=>verifyLinearSum([[.1,.2,.3],[.1,.2,.3],[.1,.2,.3],[.1,.2,.3],[.1,.2,.3]],[.5,1,1.6]),/do not sum/);
  assert.deepEqual(LINEAR_PROBE_POINTS,[[387,280],[456,86],[943,115],[759,345]]);
});
