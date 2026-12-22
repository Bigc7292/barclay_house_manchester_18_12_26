import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {BoxGeometry, Quaternion, Vector3} from 'three';

// Model-space visual registration to the reviewed west wall and its four sill
// bands. These are visual proxy anchors, not measured stair/egress dimensions.
export const escapeName = 'BarclayWestFireEscape';
export const sillBands = [6.56, 10.49, 13.78, 17.10];
const west = z=>-23.23-.0544*(z+15.55);
const world = (z,y,out)=>new Vector3(west(z)-out,y,z);
const nearCanal=-8.40, nearStreet=-4.95;
const along=nearStreet-nearCanal;
const fit=[.32,1.07,1.82]; // illustrative offset into the west gap
const deck=.08, rail=.043, post=.046, edge=.096;

export function buildEscape() {
  const positions=[], normals=[], colors=[], indices=[];
  function box(center,w,h,d, q, tint) {
    const g=new BoxGeometry(w,h,d), p=g.attributes.position,n=g.attributes.normal;
    const start=positions.length/3;
    for(let i=0;i<p.count;i++) {
      const v=new Vector3().fromBufferAttribute(p,i), u=new Vector3().fromBufferAttribute(n,i);
      if(q){v.applyQuaternion(q);u.applyQuaternion(q);}
      positions.push(...v.add(center).toArray());normals.push(...u.toArray());
      colors.push(tint,tint,tint);
    }
    for(let i=0;i<g.index.count;i++) indices.push(start+g.index.getX(i));
    g.dispose();
  }
  const yAxis=new Vector3(0,1,0);
  function bar(a,b,w,tint=.86) {
    const diff=b.clone().sub(a);
    if(diff.lengthSq()<1e-9)throw Error('Degenerate escape member');
    box(a.clone().lerp(b,.5),w,diff.length(),w,new Quaternion().setFromUnitVectors(yAxis,diff.clone().normalize()),tint);
  }
  const across=new Quaternion().setFromAxisAngle(yAxis,-Math.atan(.0544));
  function slab(z,y,o,l,w,t=deck,tint=.77) {
    box(world(z,y,o),w,t,l,across,tint);
  }
  function guard(z0,z1,y0,y1,o,n=3){
    const h=.87; // display silhouette only
    for(let i=0;i<=n;i++){
      const t=i/n, z=z0+(z1-z0)*t, y=y0+(y1-y0)*t;
      bar(world(z,y,o),world(z,y+h,o),post);
    }
    for(const h1 of [.38,.87])bar(world(z0,y0+h1,o),world(z1,y1+h1,o),rail);
  }
  function flight(z0,z1,y0,y1,o0,o1) {
    for(const o of [o0,o1]) {
      bar(world(z0,y0-.06,o),world(z1,y1-.06,o),edge,.68);
      guard(z0,z1,y0,y1,o,4);
    }
    // Staged visible, discreet open treads (not a clearance or rise/run spec).
    const divisions=8;
    for(let i=1;i<=divisions;i++){
      const t=i/(divisions+1);
      slab(z0+(z1-z0)*t,y0+(y1-y0)*t,(o0+o1)/2,along/(divisions+1)*.84,o1-o0,deck*.6,.83);
    }
  }
  function landing(z,y,outer) {
    const min=outer ? .29 : .035,max=fit[2], span=.82;
    slab(z,y,(min+max)/2,span,max-min,deck,.71);
    guard(z-span/2,z+span/2,y,y,max,3);
    if (!outer) {
      // Inboard landings visually meet the existing horizontal masonry bands.
      for(const off of [-.30,.30]){
        const t=z+off;
        bar(world(t,y-.035,max-.03),world(t,y-.65,-.015),.063,.67);
        bar(world(t,y-.035,.06),world(t,y-.65,-.015),.066,.67);
      }
    } else {
      // Return platforms carry back to the stair's inner stringer, not glazing.
      for(const off of [-.30,.30]){
        const t=z+off;
        bar(world(t,y-.035,max-.03),world(t,y-.65,fit[0]),.063,.67);
      }
    }
  }
  for(let i=0;i<sillBands.length;i++) landing(nearCanal,sillBands[i],false);
  for(let i=0;i<sillBands.length-1;i++){
    const y0=sillBands[i],y1=sillBands[i+1],mid=(y0+y1)/2;
    landing(nearStreet,mid,true);
    flight(nearCanal,nearStreet,y0,mid,fit[0],fit[1]-.045);
    flight(nearStreet,nearCanal,mid,y1,fit[1]+.045,fit[2]);
  }
  if(positions.length/3>=65536)throw Error('Escape exceeds Uint16 topology budget');
  return {positions,normals,colors,indices};
}
export function appendEscape(file) {
  const end=20+file.readUInt32LE(12), doc=JSON.parse(file.toString('utf8',20,end));
  if(file.readUInt32LE(end+4)!==0x004e4942 || end+8+file.readUInt32LE(end)!==file.length)throw Error('Expected one GLB BIN chunk');
  if(doc.nodes.some(n=>n.name===escapeName))throw Error('Already has west escape');
  const prefix=file.subarray(end+8), segments=[prefix];
  let cursor=prefix.length;
  const data=buildEscape();
  const bounds=(a)=> {
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    a.forEach((v,i)=>{const k=i%3;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);});
    return {min,max};
  };
  function append(arr,index=false,minMax={}) {
    const raw=Buffer.from((index?new Uint16Array(arr):new Float32Array(arr)).buffer);
    const view=doc.bufferViews.push({buffer:0,byteOffset:cursor,byteLength:raw.length,target:index?34963:34962})-1;
    const padding=Buffer.alloc((4-raw.length%4)%4);
    segments.push(raw,padding);cursor+=raw.length+padding.length;
    return doc.accessors.push({bufferView:view,componentType:index?5123:5126,
      count:arr.length/(index?1:3),type:index?'SCALAR':'VEC3',...minMax})-1;
  }
  const material=doc.materials.push({name:'Weathered light grey escape steel',
    pbrMetallicRoughness:{baseColorFactor:[.40,.39,.34,1],metallicFactor:.48,roughnessFactor:.71}})-1;
  const mesh=doc.meshes.push({name:escapeName,primitives:[{material,attributes:{
    POSITION:append(data.positions,false,bounds(data.positions)),NORMAL:append(data.normals),
    COLOR_0:append(data.colors)},indices:append(data.indices,true)}]})-1;
  doc.scenes[doc.scene??0].nodes.push(doc.nodes.push({name:escapeName,mesh,
    extras:{barclayVisibility:'authored',reference:'ManchesterHistory photo 1 / owner confirmation'}})-1);
  doc.buffers[0].byteLength=cursor;
  const json=Buffer.from(JSON.stringify(doc)), padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const head=Buffer.from(file.subarray(0,20)), binHead=Buffer.from(file.subarray(end,end+8));
  head.writeUInt32LE(28+padded.length+cursor,8);head.writeUInt32LE(padded.length,12);
  binHead.writeUInt32LE(cursor,0);
  return Buffer.concat([head,padded,binHead,...segments]);
}

if(process.argv[1] && fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  const input=process.argv[2],output=process.argv[3];
  if(!input||!output||input===output)throw Error('Use distinct input and output GLB paths');
  fs.writeFileSync(output,appendEscape(fs.readFileSync(input)));
}
