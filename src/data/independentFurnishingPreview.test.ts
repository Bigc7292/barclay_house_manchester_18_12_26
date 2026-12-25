import test from 'node:test';import assert from 'node:assert/strict';
import {verifyFurnishedManifest,hash,fittedPlan,type FurnishedManifest} from './independentFurnishingPreview';
import type {ShellPlan} from './independentShellPlan';
const poly=[[0,0],[1,0],[1,1],[0,1]] as const;
const plan={digest:'1'.repeat(64),geometryDigest:'2'.repeat(64),floor:{floorY:0},fixtures:[{id:'bed',footprintXZ:poly,boxes:[{id:'old',cx:.5,cz:.5,hx:.5,hz:.5}]}]} as unknown as ShellPlan;
const manifest=()=>({schema:1,layoutSha256:plan.digest,geometrySha256:plan.geometryDigest!,fitSha256:'3'.repeat(64),files:[{id:'bed',sha256:'4'.repeat(64),bytes:10}],fits:[{id:'bed',sourceFootprintXZ:[...poly],fittedFootprintXZ:[[0,0],[.9,0],[.9,1],[0,1]]}],models:[{file:'bed',positionXYZ:[0,0,0],yaw:0,owners:[{id:'bed',node:null}]}],lights:[0,1,2,3].map(i=>({id:'light'+i,positionXYZ:[i,2,0],targetXYZ:[i,0,0],lumenTarget:500}))} as FurnishedManifest);
const verified=async(m:FurnishedManifest)=>{const raw=JSON.stringify(m);return verifyFurnishedManifest(raw,await hash(new TextEncoder().encode(raw).buffer),plan)};
test('furnished receipt exact binding, no physical owner loss, fitted colliders',async()=>{const m=await verified(manifest());const f=fittedPlan(plan,m);assert.equal(f.fixtures[0].boxes.length,1);assert.equal(f.fixtures[0].boxes[0].hx,.45);assert.equal(plan.fixtures[0].boxes[0].hx,.5);await assert.rejects(verifyFurnishedManifest(JSON.stringify(m),'f'.repeat(64),plan));const mutated=manifest();mutated.models=[];await assert.rejects(verified(mutated));const wrong=manifest();wrong.fits[0].sourceFootprintXZ=[[0,0],[2,0],[1,1],[0,1]];await assert.rejects(verified(wrong))});

test('receipt supports bounded per-model scale but refuses invalid or exaggerated fit',async()=>{const m=manifest();m.models[0].scaleXYZ=[1.02,1,1.02];await verified(m);m.models[0].scaleXYZ=[2,1,1];await assert.rejects(verified(m))});
