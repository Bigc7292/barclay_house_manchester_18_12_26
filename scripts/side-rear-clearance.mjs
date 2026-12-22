import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from 'three';
import {buildGroups} from './side-rear-detail.mjs';
import {buildEscape} from './west-escape.mjs';
const b=buildGroups(fs.readFileSync('public/stage/plain.glb')),s=buildEscape(),west=b.selected.find(b=>b.edge===12);
const [ax,ay,az]=west.a,[tx,ty,tz]=west.t,[nx,ny,nz]=west.n;const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];
let tested=0,intersects=[],min=Infinity;
function extent(points,axis){const q=points.map(p=>p.dot(axis));return [Math.min(...q),Math.max(...q)];}
for(const w of b.sillBoxes.filter(o=>o.bay.edge===12)){
 const lo=[w.s-w.width/2,w.y-w.tall/2,w.offset-w.depth/2],hi=[w.s+w.width/2,w.y+w.tall/2,w.offset+w.depth/2];
 const sill=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])sill.push(new Vector3(x,y,z));
 for(let i=0;i<s.positions.length;i+=24*3){
  const p=[];for(let j=i;j<i+24*3;j+=3){const x=s.positions[j]-ax,z=s.positions[j+2]-az,y=s.positions[j+1]-ay;p.push(new Vector3(x*tx+z*tz,y,x*nx+z*nz));}
  const u=p[1].clone().sub(p[0]).normalize(),v=p[2].clone().sub(p[0]).normalize(),k=new Vector3().crossVectors(u,v).normalize(),sta=[u,v,k];
  const compare=[...axes,...sta,...axes.flatMap(a=>sta.map(b=>new Vector3().crossVectors(a,b))).filter(a=>a.lengthSq()>1e-10).map(a=>a.normalize())];
  const gaps=compare.map(axis=>{const a=extent(sill,axis),b=extent(p,axis);return Math.max(a[0]-b[1],b[0]-a[1]);});
  const gap=Math.max(...gaps);tested++; if(gap < -0.0001)intersects.push({floor:w.bay.floor,s:w.s,box:i/72,penetration:-gap});else min=Math.min(min,Math.max(0,gap));
 }
}
console.log(JSON.stringify({bays:b.selected.length,sillBoxes:b.sillBoxes.length,tested,exactOverlapCount:intersects.length,conservativeMinSeparatingAxisGap:min,intersects}));


assert.equal(b.selected.length,88); assert.equal(intersects.length,0); assert.ok(min>.05);