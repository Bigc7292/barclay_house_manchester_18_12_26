import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {G13_SHOWER,G13_SHOWER_BOUNDS,G13_BATH_TUB_FITTED,G13_BATH_BLOCKERS,g13ShowerRequested,useG13Shower,makeG13Shower} from './g13ShowerReview';
import {LOWER_GF_DOORS,LOWER_GF_ROOMS,LOWER_GF_WALLS,LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {segmentCollisionBox,walkMoveBlocked,type WalkCollisionBox} from '../utils/walkCollision';
const q='?space=lowergf&unit=g13&preset=g13_bath&g13ShowerReview=1';
test('strict G13-only opt-in; original bath remains baseline and other units not replaced',()=>{
  assert.equal(g13ShowerRequested(q,'g13_bath'),true);
  for(const s of [q+'&g13ShowerReview=1',q.replace('=1','=%31'),q.replace('unit=g13','unit=g12'),q.replace('space=lowergf','space=building'),q.replace('preset=g13_bath','preset=g13_bed1')])assert.equal(g13ShowerRequested(s,'g13_bath'),false);
  assert.equal(g13ShowerRequested(q,'g12_bath'),false);assert.equal(useG13Shower('g13_bath_tub',false),false);assert.equal(useG13Shower('g12_bath_tub',true),false);assert.equal(useG13Shower('g13_bath_tub',true),true);
  assert.equal(LOWER_GF_FURNITURE.find(f=>f.id==='g13_bath_tub')?.kind,'bathtub');
});
test('actual geometry within planned tray, floor and shell, isolated source-owned material/inspect tag',()=>{
  const {group,resources,colliders}=makeG13Shower(),b=new THREE.Box3().setFromObject(group,true),tray=group.getObjectByName('Shower_Tray')!;
  assert.ok(tray);assert.equal(group.userData.provisionalG13Shower,true);
  assert.ok(Math.abs(b.min.y)<1e-7);assert.ok(b.max.y<=2.12);
  assert.ok(Math.abs(b.min.x-G13_SHOWER_BOUNDS.minX)<1e-6&&Math.abs(b.max.x-G13_SHOWER_BOUNDS.maxX)<1e-6&&Math.abs(b.min.z-G13_SHOWER_BOUNDS.minZ)<1e-6&&Math.abs(b.max.z-G13_SHOWER_BOUNDS.maxZ)<1e-6);
  assert.equal(colliders.length,2);assert.ok(colliders.every(m=>m.name==='Shower_FixedGlassSide'&&!m.castShadow));assert.ok(!colliders.includes(tray as THREE.Mesh));
  // Original source walls and fixture coordinates are untouched; candidate 0.90m tray extends only north of retired bath.
  assert.ok(G13_SHOWER_BOUNDS.minX>=G13_BATH_TUB_FITTED.minX&&G13_SHOWER_BOUNDS.maxX<=G13_BATH_TUB_FITTED.maxX&&G13_SHOWER_BOUNDS.maxZ<=G13_BATH_TUB_FITTED.maxZ);
  const room=LOWER_GF_ROOMS.find(r=>r.id==='g13_bath')!;assert.equal(room.level,'0.000');assert.ok(b.min.x>-6.25+.066&&b.max.x<-4.25-.066&&b.min.z>2.35+.066&&b.max.z<4.8-.14);
  for(const bounds of Object.values(G13_BATH_BLOCKERS))assert.ok(b.max.x<bounds.minX||b.min.x>bounds.maxX||b.max.z<bounds.minZ||b.min.z>bounds.maxZ);
  for(const r of resources)r.dispose();
});
test('bath door complete swing remains clear, including handle projection',()=>{
  const d=LOWER_GF_DOORS.find(d=>d.id==='g13_bath')!;
  let maxZ=-Infinity;for(let i=0;i<=100;i++){const a=d.closedRotY+(d.openRotY-d.closedRotY)*i/100;
    for(const x of [0,d.width])for(const z of [-.06,.06])maxZ=Math.max(maxZ,d.hinge[2]-Math.sin(a)*x+Math.cos(a)*z);
  }
  assert.ok(G13_SHOWER_BOUNDS.minZ-maxZ>.19);
});
test('modeled walking access: through existing open doorway and straight north mouth, no blocked virtual sweeps',()=>{
  const {group,colliders,resources}=makeG13Shower();group.updateMatrixWorld(true);
  const walls:WalkCollisionBox[]=[];
  for(const w of LOWER_GF_WALLS.filter(w=>['g13_bath_east','g13_bath_north','g13_bed1_east','ext_south_corridor'].includes(w.id))){
    const open=(w.openings??[]).filter(o=>o.kind==='door').sort((a,b)=>a.t0-b.t0);let start=0;
    const add=(a:number,b:number)=>{if(b-a>1e-6)walls.push(segmentCollisionBox(w.id,w.start[0]+(w.end[0]-w.start[0])*a,w.start[1]+(w.end[1]-w.start[1])*a,w.start[0]+(w.end[0]-w.start[0])*b,w.start[1]+(w.end[1]-w.start[1])*b,(w.thicknessM??.132)+.06));};
    for(const o of open){add(start,o.t0);start=o.t1;}add(start,1);
  }
  const furniture:WalkCollisionBox[]=Object.entries(G13_BATH_BLOCKERS).map(([id,b])=>({id,cx:(b.minX+b.maxX)/2,cz:(b.minZ+b.maxZ)/2,hx:(b.maxX-b.minX)/2,hz:(b.maxZ-b.minZ)/2}));
  for(const m of colliders){const b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());furniture.push({id:m.name,cx:c.x,cz:c.z,hx:Math.max(.05,s.x/2),hz:Math.max(.05,s.z/2),minY:b.min.y,maxY:b.max.y});}
  const d=LOWER_GF_DOORS.find(d=>d.id==='g13_bath')!;
  furniture.push(segmentCollisionBox('Open bathroom leaf incl handle',d.hinge[0],d.hinge[2],d.hinge[0]+d.width*Math.cos(d.openRotY),d.hinge[2]-d.width*Math.sin(d.openRotY),.12));
  const points=[[-3.8,3.12],[-4.25,3.12],[-4.43,3.15],[-4.57,3.18],[-4.99,3.35],[-4.99,4.15]];
  for(let i=0;i<points.length-1;i++){const [x,z]=points[i],[nx,nz]=points[i+1];assert.equal(walkMoveBlocked(x,z,nx-x,nz-z,walls,.36,0),false,`wall ${i}`);assert.equal(walkMoveBlocked(x,z,nx-x,nz-z,furniture,.34,0),false,`fixture ${i}`);}
  for(const r of resources)r.dispose();
});
