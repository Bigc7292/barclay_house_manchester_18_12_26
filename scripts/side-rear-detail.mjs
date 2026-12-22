import fs from 'node:fs';
import {BoxGeometry,Matrix4,Vector3} from 'three';
import {bays,readGlb} from './side-rear-bays.mjs';
export const oneBayKey='10:2:1.15';
const key=b=>b.edge+':'+b.floor+':'+b.start.toFixed(2);
export function buildGroups(file,{single=false}={}){
 const source=bays(file);
 // User-approved four-column/three-row study across all 88 registered apertures.
 // The four street-facing west return bays use separate limestone trim.
 const accepted=source;
 const selected=single?accepted.filter(b=>key(b)===oneBayKey):accepted;
 if(source.length!==88 || selected.length!==(single?1:88))throw Error('Source apertures changed; review the geometry gate');
 const sillBoxes=[];
 const sets=[{name:'Side/rear painted reveal',positions:[],normals:[],indices:[],material:{name:'Inferred painted masonry reveal',pbrMetallicRoughness:{baseColorFactor:[.48,.49,.46,1],metallicFactor:0,roughnessFactor:.88}}},
 {name:'Side/rear industrial frame bars',positions:[],normals:[],indices:[],material:{name:'Inferred dark satin industrial frame',pbrMetallicRoughness:{baseColorFactor:[.095,.10,.096,1],metallicFactor:.24,roughnessFactor:.57}}},
 {name:'Side/rear projecting sills',positions:[],normals:[],indices:[],material:{name:'Inferred aged sill stone',pbrMetallicRoughness:{baseColorFactor:[.43,.43,.38,1],metallicFactor:0,roughnessFactor:.9}}},
 {name:'West dressed limestone return trim',positions:[],normals:[],indices:[],material:{name:'Inferred limestone return trim',pbrMetallicRoughness:{baseColorFactor:[.61,.57,.49,1],metallicFactor:0,roughnessFactor:.84}}}];
 for(const b of selected){
  const a=new Vector3(...b.a),t=new Vector3(...b.t),n=new Vector3(...b.n),up=new Vector3(0,1,0),rot=new Matrix4().makeBasis(t,up,n);
  const w=b.end-b.start,h=b.top-b.bottom,mid=(b.start+b.end)/2,height=(b.bottom+b.top)/2;
  function box(type,s,y,offset,width,tall,depth){
   if(type===2)sillBoxes.push({bay:b,s,y,offset,width,tall,depth});
   const limestone=b.edge===12 && b.end>b.length-2;
   const set=sets[limestone&&type!==1?3:type],g=new BoxGeometry(width,tall,depth),p=g.attributes.position,normal=g.attributes.normal;
   const origin=a.clone().addScaledVector(t,s).addScaledVector(n,offset).addScaledVector(up,y);
   const start=set.positions.length/3;
   for(let i=0;i<p.count;i++){
    set.positions.push(...new Vector3().fromBufferAttribute(p,i).applyMatrix4(rot).add(origin).toArray());
    set.normals.push(...new Vector3().fromBufferAttribute(normal,i).transformDirection(rot).toArray());
   }
   for(let i=0;i<g.index.count;i++)set.indices.push(g.index.getX(i)+start);
   g.dispose();
  }
  // Deliberately additive recess: current glass and source frame remain intact
  // at the rear of a stepped painted jamb/head. No holes cut into the source.
  for(const x of [b.start-.055,b.end+.055]){
    box(0,x,height+.015,.085,.12,h+.21,.22);
    box(1,x+(x<mid?.06:-.06),height,.064,.044,h,.065);
  }
  box(0,mid,b.top+.055,.085,w+.23,.13,.22);
  box(1,mid,b.top-.022,.064,w,.044,.065);
  box(1,mid,b.bottom+.022,.064,w,.044,.065);
  // Four columns, three rows as explicitly approved for consistency. Some
  // side photos show more subdivisions; exact count there remains inferred.
  const columns=4;
  for(let i=1;i<columns;i++){
    box(1,b.start+w*i/columns,height,.070,i%2===0?.026:.052,h-.045,.067);
  }
  box(1,mid,b.bottom+h/3,.074,w-.045,.052,.071);
  box(1,mid,b.bottom+2*h/3,.065,w-.045,.031,.062);
  // Thick projecting sill with slim cap and underside shadow step.
  function sillSegments(extra,y,offset,tall,depth){
    const lo=b.start-extra/2,hi=b.end+extra/2;
    // At the four registered west landings, leave clear the platform footprint
    // rather than superimposing two horizontal surfaces. This visual interface
    // is inferred; no structural clearance or measured notch is claimed.
    const landCenter=(-8.40-b.a[2])/b.t[2],landHalf=.54;
    const ranges=b.edge===12 && Math.abs((b.bottom-.103)-[6.56,10.49,13.78,17.10][b.floor-2])<.02
      ? [[lo,Math.min(hi,landCenter-landHalf)],[Math.max(lo,landCenter+landHalf),hi]]
      : [[lo,hi]];
    for(const [l,r] of ranges)if(r-l>.035)box(2,(l+r)/2,y,offset,r-l,tall,depth);
  }
  sillSegments(.18,b.bottom-.079,.143,.10,.29);
  sillSegments(.21,b.bottom-.025,.160,.035,.32);
 }
 return {groups:sets,selected,sillBoxes,withheld:source.filter(b=>!accepted.includes(b))};
}
export function appendGroups(file,groups){
 const end=20+file.readUInt32LE(12),{d:doc,bin}=readGlb(file);
 const segments=[bin];let cursor=bin.length;
 function put(data,type,componentType,target,minmax){
  const raw=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  const pad=Buffer.alloc((4-raw.length%4)%4);
  const v=doc.bufferViews.push({buffer:0,byteOffset:cursor,byteLength:raw.length,target})-1;
  segments.push(raw,pad);cursor+=raw.length+pad.length;
  return doc.accessors.push({bufferView:v,componentType,count:data.length/(type==='SCALAR'?1:3),type,...minmax})-1;
 }
 for(const group of groups){
  if(!group.positions.length)continue;
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  group.positions.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v);});
  const material=doc.materials.push(group.material)-1;
  const mesh=doc.meshes.push({name:group.name,primitives:[{material,attributes:{POSITION:put(new Float32Array(group.positions),'VEC3',5126,34962,{min,max}),NORMAL:put(new Float32Array(group.normals),'VEC3',5126,34962)},indices:put(new Uint32Array(group.indices),'SCALAR',5125,34963)}]})-1;
  const node=doc.nodes.push({name:group.name,mesh,extras:{evidence:'observed grid and projected sill; inferred reveal/frame thickness'}})-1;
  doc.scenes[doc.scene??0].nodes.push(node);
 }
 doc.buffers[0].byteLength=cursor;
 const j=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),head=Buffer.from(file.subarray(0,20)),binHead=Buffer.from(file.subarray(end,end+8));
 head.writeUInt32LE(28+json.length+cursor,8);head.writeUInt32LE(json.length,12);binHead.writeUInt32LE(cursor,0);
 return Buffer.concat([head,json,binHead,...segments]);
}
export function emptyGlb(){
 const j=Buffer.from(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],bufferViews:[],accessors:[],buffers:[{byteLength:0}]}));
 const json=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
 h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length,8);h.writeUInt32LE(json.length,12);h.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([h,json,bh]);
}

