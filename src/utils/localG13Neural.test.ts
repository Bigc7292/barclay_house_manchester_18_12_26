import { test } from 'node:test';
import assert from 'node:assert/strict';
import {localG13NeuralRequested as req} from './localG13Neural';
const correct='?space=lowergf&unit=g13&preset=g13_lounge&g13NeuralProof=1';
test('G13 neural proof is local dev exact single query only',()=>{
assert.equal(req(correct,'127.0.0.1',true),true);
assert.equal(req(correct,'localhost',true),true);
assert.equal(req(correct,'localhost',false),false);
assert.equal(req(correct,'barclayhousemanchestergf.vercel.app',true),false);
for(const q of [correct+'&g13NeuralProof=1',correct+'&unit=g13',correct.replace('g13_lounge','g12_lounge'),correct.replace('unit=g13','unit=g11'),correct.replace('space=lowergf','space=building'),correct.replace('g13NeuralProof=1','g13NeuralProof=0')])assert.equal(req(q,'127.0.0.1',true),false);
});
