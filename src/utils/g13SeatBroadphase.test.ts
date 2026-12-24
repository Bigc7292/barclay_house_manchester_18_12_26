import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seatContactSegmentClear, seatPathClear, seatSegmentExtraClearance, type SeatPoint } from './g13Seat';
import { circleBoxPenetration, walkMoveBlocked, type WalkCollisionBox } from './walkCollision';

// Unoptimized prior G13 seat predicates, retained as an independent oracle.
function near(boxes:readonly WalkCollisionBox[],floor:number){return boxes.filter(o=>(o.maxY===undefined||o.maxY>=floor+.22)&&(o.minY===undefined||o.minY<=floor+1.72));}
function oracleSweep(from:SeatPoint,to:SeatPoint,boxes:readonly WalkCollisionBox[],floor:number){
  const n=near(boxes,floor);
  if(n.some(o=>circleBoxPenetration(from[0],from[2],.34,o)>.005||circleBoxPenetration(to[0],to[2],.34,o)>.005))return false;
  return !walkMoveBlocked(from[0],from[2],to[0]-from[0],to[2]-from[2],n,.34,floor);
}
function oracleClearance(from:SeatPoint,to:SeatPoint,boxes:readonly WalkCollisionBox[],floor:number){
  const len=Math.hypot(to[0]-from[0],to[2]-from[2]),steps=Math.max(1,Math.ceil(len/.005));let clearance=Infinity;
  for(const o of near(boxes,floor))for(let i=0;i<=steps;i++)clearance=Math.min(clearance,-circleBoxPenetration(from[0]+(to[0]-from[0])*i/steps,from[2]+(to[2]-from[2])*i/steps,.34,o));
  return clearance-len/steps/2;
}
let seed=91773;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
test('deterministic rotated, cluttered and far scene samples match exact original clearance and sweep both ways',()=>{
  for(let caseIndex=0;caseIndex<240;caseIndex++){
    const floor=caseIndex%2?-.7:0;
    const from:SeatPoint=[r()*4-2,floor+1.55,r()*4-2],to:SeatPoint=[from[0]+r()*1.4-.7,floor+1.55,from[2]+r()*1.4-.7];
    const boxes:WalkCollisionBox[]=Array.from({length:40},(_,i)=>{const centered=i%3===0;return{id:'r'+i,cx:centered?from[0]+r()*2-1:r()*100-50,cz:centered?from[2]+r()*2-1:r()*100-50,hx:r()*1.1+.001,hz:r()*.8+.001,rotY:r()*6.283-3.14,minY:floor+r()*2.6-.5,maxY:floor+r()*2.6-.5};});
    for(const b of boxes)if(b.minY!>b.maxY!){const t=b.minY;b.minY=b.maxY;b.maxY=t;}
    for(const [a,b] of [[from,to],[to,from]] as const){
      assert.equal(seatPathClear(a,b,boxes,floor),oracleSweep(a,b,boxes,floor));
      assert.equal(seatContactSegmentClear(a,b,boxes,floor),oracleSweep(a,b,boxes,floor));
      assert.equal(seatSegmentExtraClearance(a,b,boxes,floor),oracleClearance(a,b,boxes,floor));
    }
    // Same box identity may be reused by a caller after a geometry change;
    // new public call must look at updated bounds, not stale prepared data.
    boxes[0].cx=from[0];boxes[0].cz=from[2];boxes[0].minY=floor;boxes[0].maxY=floor+1;
    assert.equal(seatPathClear(from,to,boxes,floor),oracleSweep(from,to,boxes,floor));
    assert.equal(seatSegmentExtraClearance(from,to,boxes,floor),oracleClearance(from,to,boxes,floor));
  }
});
test('boundary tangency, deep overlap, equal far minima, empty and invalid inputs retain prior outcomes',()=>{
  const far:WalkCollisionBox={id:'far',cx:30,cz:30,hx:.3,hz:.3,rotY:.7};
  const b:WalkCollisionBox={id:'tangent',cx:.54,cz:0,hx:.20,hz:.2};
  const bad:WalkCollisionBox={id:'invalid',cx:NaN,cz:0,hx:.2,hz:.2};
  const rotated:WalkCollisionBox={id:'rotated',cx:0,cz:0,hx:2,hz:.15,rotY:.26376123};
  const points:SeatPoint[]=[[0,1.55,0],[0,1.55,.01],[.5,1.55,.5],[-0,1.55,0],[-.7,1.55,-.3]];
  for(const boxes of [[],[b],[far],[far,{...far,cx:-30,cz:-30}],[rotated,b],[bad,b]]){
    for(const from of points)for(const to of points){
      assert.equal(seatPathClear(from,to,boxes,0),oracleSweep(from,to,boxes,0));
      assert.equal(seatSegmentExtraClearance(from,to,boxes,0),oracleClearance(from,to,boxes,0));
    }
  }
});
