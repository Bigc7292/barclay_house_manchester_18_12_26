import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion} from 'three';
import {readFileSync} from 'node:fs';
import {assertNativeAsset,attachReplacement,anchor,footprint,nativeAsset,northInteriorPath,yardPath,rearSeamPaths,westRearWallTrialPaths} from './nativeReplacement';
import {BARCLAY_FOOTPRINT_XZ, BARCLAY_ORIGIN} from '../data/barclayGeo';

test('Maps west finish preserves the original nodes and adds one yard quad',()=>{
  const b=readFileSync('public/hybrid/west-finish.glb');
  assertNativeAsset(Uint8Array.from(b).buffer);
  const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  const old=readFileSync('public'+nativeAsset);
  const base=JSON.parse(old.toString('utf8',20,20+old.readUInt32LE(12)));
  assert.deepEqual(doc.nodes.slice(0,-1),base.nodes);
  assert.equal(doc.nodes.at(-1).name,'Yard finish');
  assert.equal(doc.accessors[doc.meshes.at(-1).primitives[0].indices].count,6);
  assert.equal(doc.buffers[0].byteLength,b.length-28-b.readUInt32LE(12));
  assert.ok(b.length<4500000);
  for(const name of ['West concrete','Glass_dark - west','Concrete_block.001 - west']){
    assert.ok(doc.materials.some((m:{name:string})=>m.name===name),name);
  }
});

test('native finish changes only selected masonry colours and ceramic response',()=>{
  function unpack(path:string){
    const b=readFileSync(path);
    assertNativeAsset(Uint8Array.from(b).buffer);
    const end=20+b.readUInt32LE(12);
    return {doc:JSON.parse(b.toString('utf8',20,end)),bytes:b.subarray(end+8)};
  }
  const before=unpack('public/barclay-heritage.glb');
  const after=unpack('public'+nativeAsset);
  let shaded=0;
  for(const node of before.doc.nodes){
    if(node.name==='Window_00_sill') continue;
    for(const p of before.doc.meshes[node.mesh]?.primitives||[]){
      const material=before.doc.materials[p.material];
      if(!/^(Portland_stone|Burmantofts|Dressed stone courses)/.test(material.name)) continue;
      const a=before.doc.accessors[p.attributes.COLOR_0];
      const view=before.doc.bufferViews[a.bufferView];
      for(let i=0;i<a.count;i++){
        const offset=(view.byteOffset||0)+(a.byteOffset||0)+i*(view.byteStride||12);
        for(let c=offset;c<offset+12;c+=4){
          const v=before.bytes.readFloatLE(c), w=after.bytes.readFloatLE(c);
          assert.ok(Number.isFinite(w) && w>=v*0.5699 && w<=v);
          if(w<v) shaded++;
          before.bytes.writeFloatLE(w,c);
        }
      }
    }
  }
  for(const m of before.doc.materials) if(m.name.startsWith('Burmantofts')){
    m.pbrMetallicRoughness.roughnessFactor=0.59;
    m.normalTexture.scale=0.11;
  }
  assert.ok(shaded>0);
  assert.deepEqual(after.doc,before.doc);
  assert.ok(before.bytes.equals(after.bytes));
});

class TestElement extends EventTarget{
  removed=false;
  constructor(public options:unknown){super()}
  remove(){this.removed=true}
}
function harness(){
 const children: TestElement[]=[];
 const map={append:(...elements:TestElement[])=>children.push(...elements)} as unknown as HTMLElement;
 const lib={FlattenerElement:TestElement,Model3DElement:TestElement,Polygon3DElement:TestElement} as unknown as google.maps.Maps3DLibrary;
 return {map,children,lib};
}
test('native model retains source geometry bytes, recentres once and uses core PBR',()=>{
 const b=readFileSync('public/hybrid/barclay-maps.glb');
 const source=readFileSync('public/hero4c.glb');
 assertNativeAsset(Uint8Array.from(b).buffer);
 const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(JSON.stringify(d).includes('"extensions"'),false);
 const originalBin=source.subarray(28+source.readUInt32LE(12));
 const newBin=b.subarray(28+b.readUInt32LE(12));
 assert.deepEqual(newBin.subarray(0,originalBin.length),originalBin);
 assert.equal(b.readUInt32LE(20+b.readUInt32LE(12)),newBin.length);
 assert.ok(newBin.length-originalBin.length < 1250*1024);
 const finishes=d.materials.map((m:{name:string})=>m.name).filter((n:string)=>n.startsWith('Roof') || n.startsWith('Enclosure -'));
 assert.equal(finishes.length,2);
 for(const name of finishes) {
   const material=d.materials.findIndex((m:{name:string})=>m.name===name);
   const texture=d.textures[d.materials[material].pbrMetallicRoughness.baseColorTexture.index];
   const image=d.images[texture.source];
   assert.equal(image.mimeType,'image/png');
   const view=d.bufferViews[image.bufferView];
   assert.equal(newBin.subarray(view.byteOffset,view.byteOffset+8).toString('hex'),'89504e470d0a1a0a');
   const primitives=d.meshes.flatMap((m:{primitives:{material:number,attributes:Record<string,number>}[]})=>m.primitives).filter((p:{material:number})=>p.material===material);
   assert.ok(primitives.length>0);
   for(const p of primitives) {
     const uv=d.accessors[p.attributes.TEXCOORD_0];
     assert.equal(uv.type,'VEC2');
     assert.equal(uv.count,d.accessors[p.attributes.POSITION].count);
   }
 }
 const root=d.nodes[d.scenes[d.scene??0].nodes[0]];
 const body=d.nodes.find((n:{name:string})=>n.name==='HERO_body');
 assert.ok(root.children.includes(d.nodes.indexOf(body)));
 assert.deepEqual(root.translation.map((a:number,i:number)=>a+body.translation[i]),[0,0,0]);
 assert.throws(()=>assertNativeAsset(Uint8Array.from(source).buffer));
 assert.throws(()=>assertNativeAsset(new ArrayBuffer(8)));
});
test('the new roof enclosure has six plan corners and retains the previous vertical bounds',()=>{
 const asset=readFileSync('public/hybrid/barclay-maps.glb');
 const source=readFileSync('public/hero4c.glb');
 function read(buf:Buffer){
   const jsonLength=buf.readUInt32LE(12);
   const d=JSON.parse(buf.subarray(20,20+jsonLength).toString());
   const n=d.nodes.find((n:{name:string})=>n.name==='HERO_roof_tower');
   const p=d.meshes[n.mesh].primitives[0];
   const a=d.accessors[p.attributes.POSITION];
   const v=d.bufferViews[a.bufferView], stride=v.byteStride??12;
   const off=28+jsonLength+(v.byteOffset??0)+(a.byteOffset??0);
   const vertices=Array.from({length:a.count},(_,i)=>[0,4,8].map(k=>buf.readFloatLE(off+i*stride+k)));
   return {d,n,a,vertices};
 }
 const old=read(source), updated=read(asset);
 assert.deepEqual([updated.a.min[1],updated.a.max[1]],[old.a.min[1],old.a.max[1]]);
 const planCorners=(vertices:number[][])=>new Set(vertices.map(([x,,z])=>[x.toFixed(3),z.toFixed(3)].join(',')));
 assert.equal(planCorners(old.vertices).size,4);
 assert.equal(planCorners(updated.vertices).size,6);
 assert.notDeepEqual(updated.a.min,old.a.min);
 assert.notDeepEqual(updated.a.max,old.a.max);
 const ySteps=new Set(updated.vertices.map(([,y])=>y.toFixed(3)));
 assert.equal(ySteps.size,2);
 const {d,n,vertices}=updated;
 const frontFrame=d.nodes.find((p:{children?:number[]})=>p.children?.includes(d.nodes.indexOf(n)));
 const body=d.nodes.find((p:{name:string})=>p.name==='HERO_body');
 const yaw=new Quaternion(...frontFrame.rotation);
 const offset=new Vector3(...frontFrame.translation).sub(new Vector3(...body.translation));
 const [ax,az]=BARCLAY_FOOTPRINT_XZ[0], [bx,bz]=BARCLAY_FOOTPRINT_XZ[1];
 const width=Math.hypot(bx-ax,bz-az), ex=(bx-ax)/width, ez=(bz-az)/width;
 const frame=vertices.map(([x,y,z])=>{
   const w=new Vector3(x,y,z).applyQuaternion(yaw).add(offset);
   return [((w.x-ax)*ex+(w.z-az)*ez).toFixed(2),((w.x-ax)*ez-(w.z-az)*ex).toFixed(2)].join(',');
 });
 assert.deepEqual([...new Set(frame)].sort(),['11.55,9.55','17.90,9.55','17.90,16.40','15.55,16.40','15.55,17.55','11.55,17.55'].sort());
});
test('scanned exterior textures use core PBR and preserve original facade geometry',()=>{
 const b=readFileSync('public/hybrid/barclay-maps.glb'),source=readFileSync('public/hero4c.glb');
 const json=(v:Buffer)=>JSON.parse(v.subarray(20,20+v.readUInt32LE(12)).toString());
 const d=json(b),old=json(source);
 let faces=0, windows=0, rear=0;
 const bin=b.subarray(28+b.readUInt32LE(12));
 for(const n of old.nodes.filter((x:{mesh?:number})=>x.mesh!==undefined)){
  if(n.name==='HERO_roof_tower')continue;
  const updated=d.nodes.find((x:{name:string})=>x.name===n.name);
  assert.ok(updated);
  const newPrimitives=d.meshes[updated.mesh].primitives;
  const oldPrimitives=old.meshes[n.mesh].primitives;
  function triangles(doc:any,buf:Buffer,pi:number):string[]{
   const a=doc.accessors[pi],v=doc.bufferViews[a.bufferView],offset=28+buf.readUInt32LE(12)+(v.byteOffset??0)+(a.byteOffset??0);
   const bytes=a.componentType===5123?2:4;
   return Array.from({length:a.count/3},(_,i)=>[0,1,2].map(j=>bytes===2?buf.readUInt16LE(offset+(i*3+j)*bytes):buf.readUInt32LE(offset+(i*3+j)*bytes)).join(','));
  }
  if(n.name==='HERO_RB_cartouche'){
   assert.equal(newPrimitives.length,2);
   assert.ok(newPrimitives.some((p:any)=>d.materials[p.material].name.includes('indicative ashlar joints')));
   assert.deepEqual(newPrimitives.flatMap((p:any)=>triangles(d,b,p.indices)).sort(),triangles(old,source,oldPrimitives[0].indices).sort());
  }
  for(const [i,p] of newPrimitives.entries()){
   const prior=n.name==='HERO_RB_cartouche'?oldPrimitives[0]:oldPrimitives[i],m=d.materials[p.material];
   assert.equal(p.attributes.POSITION,prior.attributes.POSITION);
   assert.equal(p.attributes.NORMAL,prior.attributes.NORMAL);
   if(n.name!=='HERO_RB_cartouche')assert.equal(p.indices,prior.indices);
   if(/^(Portland_stone|Burmantofts_white_glazed_faience)/.test(m.name)){
    faces++;const count=d.accessors[p.attributes.POSITION].count;
    for(const [attr,type] of Object.entries({COLOR_0:'VEC3',TEXCOORD_0:'VEC2',TANGENT:'VEC4'})){
     const a=d.accessors[p.attributes[attr]];assert.equal(a.count,count);assert.equal(a.type,type);
    }
    const tangent=d.accessors[p.attributes.TANGENT],view=d.bufferViews[tangent.bufferView];
    for(let j=0;j<count;j++){
     const offset=(view.byteOffset??0)+j*16;
     const [x,y,z,w]=[0,4,8,12].map(k=>bin.readFloatLE(offset+k));
     assert.ok(Math.abs(Math.hypot(x,y,z)-1)<1e-5);
     assert.ok(w===1||w===-1);
    }
    for(const idx of [m.pbrMetallicRoughness.baseColorTexture.index,m.pbrMetallicRoughness.metallicRoughnessTexture.index,m.normalTexture.index]){
     const image=d.images[d.textures[idx].source];assert.ok(image.bufferView!==undefined&&!image.uri);
    }
   }else if(/^Concrete_block(?:\.001)?$/.test(m.name)){
    rear++;
    assert.equal(m.normalTexture,undefined);
    assert.ok(m.pbrMetallicRoughness.baseColorTexture.index!==undefined);
    assert.equal(d.images[d.textures[m.pbrMetallicRoughness.baseColorTexture.index].source].mimeType,'image/jpeg');
    assert.equal(d.accessors[p.attributes.TEXCOORD_0].count,d.accessors[p.attributes.POSITION].count);
    assert.ok(p.attributes.COLOR_0!==undefined);
   }else if(m.name.startsWith('Glass_dark')){
    windows++;
    assert.equal(m.alphaMode,'OPAQUE');
    assert.equal(m.pbrMetallicRoughness.baseColorFactor[3],1);
    assert.ok(p.attributes.COLOR_0!==undefined);
   }
  }
 }
 assert.ok(faces>0&&windows>0&&rear>0);
});
test('native map mock adds independent house and matching 13-corner mask and restores both',()=>{
 const {map,children,lib}=harness();
 const detach=attachReplacement(map,lib,'https://example.invalid/model.glb',()=>assert.fail());
 assert.equal(children.length,2);
 assert.deepEqual(children[0].options,{src:'https://example.invalid/model.glb',position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:{heading:0,tilt:270,roll:0},scale:1});
 assert.deepEqual(children[1].options,{path:footprint});
 assert.equal(footprint.length,13);
 for(const [i,p] of footprint.entries()){
   const [x,z]=BARCLAY_FOOTPRINT_XZ[i];
   assert.ok(Math.abs((p.lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180)-x)<1e-6);
   assert.ok(Math.abs((p.lat-BARCLAY_ORIGIN.lat)*111290+z)<1e-6);
 }
 detach();detach();
 assert.ok(children.every(x=>x.removed));
});
test('native map mock reverts on model or flattener errors',()=>{
 for(const i of [0,1]){
 const {map,children,lib}=harness();let failures=0;
 attachReplacement(map,lib,'https://example.invalid/model.glb',()=>failures++);
 children[i].dispatchEvent(new Event('gmp-error'));
 children[i].dispatchEvent(new Event('error'));
 assert.equal(failures,1);
 assert.ok(children.every(x=>x.removed));
 }
});
test('west yard trial is bounded, optional and removed on failure',()=>{
  assert.deepEqual(yardPath(null),[]);
  assert.deepEqual(yardPath('999'),[]);
  assert.deepEqual(yardPath('off'),[]);
  for(const trial of ['middle']){
    const {map,children,lib}=harness();
    let failures=0;
    const detach=attachReplacement(map,lib,'test',()=>failures++,trial);
    assert.equal(children.length,3);
    for(const {lat,lng} of yardPath(trial)){
      const x=(lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180);
      const z=(BARCLAY_ORIGIN.lat-lat)*111290;
      assert.ok(x>-28 && x<-23 && z>-15.3 && z<0);
    }
    children[2].dispatchEvent(new Event('error'));
    detach();
    assert.equal(failures,1);
    assert.ok(children.every(el=>el.removed));
  }
});
test('corner and opposite yard edge are independently reversible',()=>{
  for(const [mode,count] of [['corner',3],['clean',8]] as const){
    const {map,children,lib}=harness();
    let errors=0;
    const detach=attachReplacement(map,lib,'test',()=>errors++,mode);
    assert.equal(children.length,count);
    for(const el of children.slice(2)){
      const {path,outerCoordinates=path}=el.options as {path:typeof footprint,outerCoordinates?:typeof footprint};
      for(const p of outerCoordinates){
        const x=(p.lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180);
        const z=(BARCLAY_ORIGIN.lat-p.lat)*111290;
        assert.ok(z>-16.5 && z<9 && x>-38.7 && x<-21.6);
        if(x<-32) assert.ok(z>-15 && x>-36.7-(z+9.64)*0.09);
      }
    }
    children[count-1].dispatchEvent(new Event('gmp-error'));
    detach();
    assert.equal(errors,1);
    assert.ok(children.every(el=>el.removed));
  }
});
test('missing native API does not change the mock map',()=>{
 const {map,children}=harness();
 assert.throws(()=>attachReplacement(map,{} as google.maps.Maps3DLibrary,'',()=>{}));
 assert.equal(children.length,0);
});

test('entrance glyphs are upright, centered and registered on the existing stone panel',()=>{
 const b=readFileSync('public/hybrid/barclay-maps.glb');
 const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 const text=d.nodes.find((n:any)=>n.name==='HERO_entrance_lettering'),panel=d.nodes.find((n:any)=>n.name==='HERO_entrance_sign');
 const p=d.meshes[panel.mesh].primitives[0],t=d.meshes[text.mesh].primitives[0];
 const a=d.accessors[p.attributes.POSITION],g=d.accessors[t.attributes.POSITION];
 const q=new Quaternion(...panel.rotation),orientation=new Quaternion(...text.rotation);
 const pos=new Vector3(...text.translation).sub(new Vector3(...panel.translation)).applyQuaternion(q.clone().invert());
 const rel=orientation.clone().premultiply(q.clone().invert());
 const up=new Vector3(0,0,-1).applyQuaternion(rel);
 assert.ok(up.distanceTo(new Vector3(0,1,0))<1e-6);
 const center=new Vector3((g.min[0]+g.max[0])/2,(g.min[1]+g.max[1])/2,(g.min[2]+g.max[2])/2).multiplyScalar(text.scale[0]).applyQuaternion(rel).add(pos);
 assert.ok(Math.abs(center.x-(a.min[0]+a.max[0])/2)<1e-6);
 assert.ok(Math.abs(center.y-(a.min[1]+a.max[1])/2)<1e-6);
 assert.ok(center.z>a.max[2]&&center.z<a.max[2]+.01);
 assert.ok(d.materials[t.material].pbrMetallicRoughness.baseColorFactor[0]<d.materials[p.material].pbrMetallicRoughness.baseColorFactor[0]);
});


test('north overlap is opt-in, entirely inside the house footprint, and reversible',()=>{
  assert.deepEqual(northInteriorPath(null),[]);
  assert.deepEqual(northInteriorPath('off'),[]);
  const {map,children,lib}=harness();
  let errors=0;
  const detach=attachReplacement(map,lib,'test',()=>errors++,'clean','inside');
  assert.equal(children.length,9);
  assert.deepEqual(children[1].options,{path:footprint});
  const {path}=children[4].options as {path:typeof footprint};
  assert.deepEqual(path,northInteriorPath('inside'));
  const asXZ=({lat,lng}:typeof footprint[number]):[number,number]=>[
    (lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180),
    (BARCLAY_ORIGIN.lat-lat)*111290,
  ];
  const inside=(x:number,z:number)=>{
    let hits=0;
    for(const [i,[a,b]] of BARCLAY_FOOTPRINT_XZ.entries()){
      const [c,d]=BARCLAY_FOOTPRINT_XZ[(i+1)%BARCLAY_FOOTPRINT_XZ.length];
      const cross=(x-a)*(d-b)-(z-b)*(c-a);
      if(Math.abs(cross)<1e-6 && x>=Math.min(a,c)-1e-8 && x<=Math.max(a,c)+1e-8 &&
        z>=Math.min(b,d)-1e-8 && z<=Math.max(b,d)+1e-8) return true;
      if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) hits++;
    }
    return hits%2===1;
  };
  assert.equal(path.length,4);
  const [a,b,c,d]=path.map(asXZ);
  for(let i=0;i<=20;i++) for(let j=0;j<=20;j++){
    const u=i/20,v=j/20;
    const p=(n:0|1)=>a[n]*(1-u)*(1-v)+b[n]*u*(1-v)+c[n]*u*v+d[n]*(1-u)*v;
    assert.ok(inside(p(0),p(1)));
  }
  children[4].dispatchEvent(new Event('gmp-error'));
  detach();
  assert.equal(errors,1);
  assert.ok(children.every(el=>el.removed));
});

test('east preview follows each wall without bridging the access recess',()=>{
  const {map,children,lib}=harness();
  const detach=attachReplacement(map,lib,'test',()=>assert.fail(),'clean',null,true);
  assert.equal(children.length,13);
  for(const i of [4,5,6,11,12]){
    const opts=children[i].options as {path:typeof footprint,outerCoordinates?:typeof footprint};
    const path=opts.outerCoordinates??opts.path;
    assert.equal(path.length,i===11?7:4);
    for(const p of path){
      const x=(p.lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180);
      const z=(BARCLAY_ORIGIN.lat-p.lat)*111290;
      if(i===11) assert.ok(x>10.9 && x<18.7 && z>-3.21 && z<7);
      else if(i===6) assert.ok(z>=-3.21 && z<=4.61 && x>12 && x<18.7 && x>13.3+0.515*(z+1.22));
      else assert.ok(x>3 && x<15 && (i===4 ? z>-20.65 && z<-1.22 : z>1.31 && z<9.8));
    }
  }
  detach();
  assert.ok(children.every(el=>el.removed));
});
test('rear seam cleanup stays within the tested 0.55m rear-edge margin and is independently reversible',()=>{
  const asXZ=({lat,lng}:typeof footprint[number]):[number,number]=>[
    (lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180),
    (BARCLAY_ORIGIN.lat-lat)*111290,
  ];
  const paths=rearSeamPaths(); assert.equal(paths.length,6);
  for(const [index,i] of [9,10].entries()){
    const [x,z]=BARCLAY_FOOTPRINT_XZ[i],[xx,zz]=BARCLAY_FOOTPRINT_XZ[i+1];
    const len=Math.hypot(xx-x,zz-z),tx=(xx-x)/len,tz=(zz-z)/len;
    assert.equal(paths[index].length,4);
    for(const p of paths[index].map(asXZ)){
      const along=(p[0]-x)*tx+(p[1]-z)*tz,off=-(p[0]-x)*tz+(p[1]-z)*tx;
      assert.ok(along>=.38-1e-6&&along<=len-.38+1e-6);
      assert.ok(off>=-1.2-1e-6&&off<=.55+1e-6);
    }
  }
  for(const [j,i] of [9,11,10].entries()){
    const [x,z]=BARCLAY_FOOTPRINT_XZ[i];assert.equal(paths[j+2].length,8);
    for(const p of paths[j+2].map(asXZ))assert.ok(Math.hypot(p[0]-x,p[1]-z)<.480001);
  }
  const [x,z]=BARCLAY_FOOTPRINT_XZ[8],[xx,zz]=BARCLAY_FOOTPRINT_XZ[9];
  const len=Math.hypot(xx-x,zz-z),tx=(xx-x)/len,tz=(zz-z)/len;
  assert.equal(paths[5].length,4);
  for(const p of paths[5].map(asXZ)){
    const along=(p[0]-x)*tx+(p[1]-z)*tz,off=-(p[0]-x)*tz+(p[1]-z)*tx;
    assert.ok(along>=len-2-1e-6&&along<=len+1e-6);
    assert.ok(off>=-1-1e-6&&off<=.55+1e-6);
  }
  const a=harness(),b=harness();
  const detachA=attachReplacement(a.map,a.lib,'test',()=>assert.fail(),'clean','full',true,false);
  const detachB=attachReplacement(b.map,b.lib,'test',()=>assert.fail(),'clean','full',true,true);
  assert.equal(b.children.length,a.children.length+paths.length);
  assert.deepEqual(b.children[1].options,{path:footprint});
  for(const path of paths)assert.ok(b.children.some(child=>JSON.stringify(child.options)===JSON.stringify({path})));
  detachA();detachB();assert.ok(b.children.every(child=>child.removed));
});

test('west rear-wall trial is opt-in and stays south of mapped towpath centreline',()=>{
  const paths=westRearWallTrialPaths();
  const north=(x:number)=>-16.96+(x+22.88)*(-17.24+16.96)/(-35.43+22.88)+.40;
  assert.equal(paths.length,3);
  for(const path of paths)for(const p of path){
    const x=(p.lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180);
    const z=(BARCLAY_ORIGIN.lat-p.lat)*111290;
    assert.ok(x>=-35.65-1e-6&&x<=-24.2+1e-6);
    assert.ok(z>=north(x)-1e-6);
  }
  const a=harness(),b=harness();
  const da=attachReplacement(a.map,a.lib,'test',()=>assert.fail(),'clean','full',true,true,false);
  const db=attachReplacement(b.map,b.lib,'test',()=>assert.fail(),'clean','full',true,true,true);
  assert.equal(b.children.length,a.children.length+3);
  for(const path of paths)assert.ok(b.children.some(child=>JSON.stringify(child.options)===JSON.stringify({path})));
  da();db();assert.ok(b.children.every(child=>child.removed));
});

test('native append instrumentation marks constructor and synchronous append without altering element options',()=>{
 const {map,children,lib}=harness(), events:string[]=[];
 const detach=attachReplacement(map,lib,'https://example.invalid/model.glb',()=>assert.fail(),null,null,false,false,false,e=>events.push(e));
 assert.deepEqual(events,['model-constructor-start','model-constructor-end','map-append-start','map-append-end']);
 assert.deepEqual(children[0].options,{src:'https://example.invalid/model.glb',position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:{heading:0,tilt:270,roll:0},scale:1});
 assert.deepEqual(children[1].options,{path:footprint});detach();assert.ok(children.every(x=>x.removed));
});
