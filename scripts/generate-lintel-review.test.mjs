import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {appendLintelReview,buildOpenEntrance} from './generate-lintel-review.mjs';
import {appendMarkedEntrance,readModel,withBakedCounts} from './entrance-marked.mjs';
import {read} from './bake-visibility.mjs';
import {lionDepth,makeLion} from './entrance-lion-masks.mjs';

const ordinary='/hybrid/heritage-depth.glb', building='/hybrid/heritage-entrance.glb';
const pick=(doc,name)=>doc.nodes.find(n=>n.name===name);
test('three April 2025 middle-tier apertures get only the traced sash grid',async()=>{
  const ordinaryGlb=fs.readFileSync('public'+ordinary), currentGlb=fs.readFileSync('public'+building);
  const base=readModel(ordinaryGlb), change=readModel(currentGlb);
  const want=pick(change.doc,'Window_03_frame'), original=pick(base.doc,'Window_03_frame');
  const old=base.doc.meshes[original.mesh].primitives[0],[wallFrame,traced]=change.doc.meshes[want.mesh].primitives;
  assert.deepEqual(wallFrame.attributes,old.attributes,'all retained frame vertex bytes are reused');
  assert.equal(change.doc.accessors[wallFrame.indices].count,base.doc.accessors[old.indices].count-21*36);
  assert.equal(change.doc.accessors[traced.indices].count,16*36);
  assert.equal(traced.material,old.material);
  for(const n of base.doc.nodes.filter(n=>/^Window_\d\d_glass$/.test(n.name)))
    assert.deepEqual(pick(change.doc,n.name),n,'no glazing nodes, glass texture or linkage changed');
  const scene=await read(building);scene.updateMatrixWorld(true);
  const frame=scene.getObjectByName('Window_03_frame');
  assert.ok(frame);
  function hit(x,y){
    const a=new Vector3(x,y,2).applyMatrix4(frame.matrixWorld),b=new Vector3(x,y,-1).applyMatrix4(frame.matrixWorld);
    return new Raycaster(a,b.sub(a).normalize(),0,3).intersectObject(scene,true)[0]?.object.material?.name;
  }
  for(const [x,columns] of [[16.63686,3],[18.20396,2],[19.77106,3]]){
    for(let j=1;j<columns;j++)assert.match(hit(x+1.24*j/columns,11.43),/Window_frame_black_metal/);
    for(let j=0;j<columns;j++)for(const y of [10.71,11.34,12.11])
      assert.match(hit(x+1.24*(j+.5)/columns,y),/Glass_dark/);
    assert.match(hit(x+.12,10.438+1.99*.23),/Window_frame_black_metal/);
    assert.match(hit(x+.12,10.438+1.99*.61),/Window_frame_black_metal/);
    assert.match(hit(x+.12,11.234),/Glass_dark/,'old extra middle bar removed');
  }
});


test('Building has one open entrance while keeping all source glyph/asset bytes',()=>{
  const a=fs.readFileSync('public'+ordinary),b=fs.readFileSync('public'+building);
  const original=readModel(a), next=readModel(b), scene=next.doc.scenes[next.doc.scene??0];
  assert.equal(b.readUInt32LE(8),b.length);
  assert.ok(next.prefix.subarray(0,original.prefix.length).equals(original.prefix));
  assert.deepEqual(next.doc.meshes.slice(0,original.doc.meshes.length),original.doc.meshes,'original mesh definitions');
  assert.deepEqual(next.doc.materials.slice(0,original.doc.materials.length),original.doc.materials,'original materials');
  assert.equal(pick(next.doc,'HERO_entrance_lettering').mesh,pick(original.doc,'HERO_entrance_lettering').mesh);
  assert.ok(pick(next.doc,'HERO_entrance_lettering').translation[1]>3.4 &&
    pick(next.doc,'HERO_entrance_lettering').translation[1]<3.7);
  assert.equal(scene.extras.barclayMarkedEntrance,'historic');
  assert.ok(scene.extras.localPortalChanges.includes('Floor_01'));
  assert.ok(pick(next.doc,'EntranceMarkedHistorical'),'keeping the actual recreated stair geometry');
  assert.equal(pick(next.doc,'EntranceMarkedCurrent'),undefined);
  const {entranceAoCounts}=scene.extras;
  const slice=fs.readFileSync('public/hybrid/heritage-entrance-visibility.bin');
  assert.equal(slice.length,entranceAoCounts.reduce((sum,n)=>sum+n,0));
  assert.ok(slice.length<fs.statSync('public/finish/visibility.bin').size);
  assert.deepEqual(withBakedCounts(buildOpenEntrance(a),entranceAoCounts),b,'exact deterministic Building candidate');
});

test('the physical opening does not hit the ordinary Maps door or inherited floor slab',async()=>{
  const rayEntrance=async(file)=>{
    const scene=await read(file);scene.updateMatrixWorld(true);
    const frame=scene.getObjectByName('HERO_front_frame');
    assert.ok(frame);
    const a=new Vector3(18.55,1.98,2.8).applyMatrix4(frame.matrixWorld);
    const b=new Vector3(18.55,1.98,-4).applyMatrix4(frame.matrixWorld);
    const ray=new Raycaster(a,b.sub(a).normalize(),0,6.8), hits=ray.intersectObject(scene,true);
    assert.ok(hits.length);
    const first=frame.worldToLocal(hits[0].point.clone());
    return {first,hits,frame};
  };
  const maps=await rayEntrance(ordinary),open=await rayEntrance(building);
  assert.ok(maps.first.z>.075,'preserve Maps door without modifying its asset');
  assert.ok(open.first.z<-1,'the review opening must reveal actual recessed depth');
  assert.ok(!open.hits.some(h=>h.object.name.startsWith('Floor_01')&&open.frame.worldToLocal(h.point.clone()).z>-2.95));
});

test('all nine marked pins are corrected without editing other arch vertices',()=>{
  const base=fs.readFileSync('public'+ordinary);
  const draft=readModel(appendMarkedEntrance(appendLintelReview(base)));
  const model=readModel(fs.readFileSync('public'+building));
  const mesh=(m,name)=>m.doc.meshes[pick(m.doc,name).mesh];
  const prim=(m,name)=>mesh(m,name).primitives[0];
  const pos=(m,i)=>{
    const a=m.doc.accessors[i],v=m.doc.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    return Array.from({length:a.count},(_,k)=>[0,1,2].map(j=>
      m.prefix.readFloatLE((v.byteOffset??0)+(a.byteOffset??0)+k*(v.byteStride??12)+4*j)));
  };
  const before=pos(draft,prim(draft,'HERO_voussoir_046').attributes.POSITION);
  const after=pos(model,prim(model,'HERO_voussoir_046').attributes.POSITION);
  const limits=[[9.84,10.73],[13.63,14.52],[23.09,23.98],[26.77,27.66]];
  const counts=[0,0,0,0];
  assert.equal(before.length,after.length);
  before.forEach(([x,y,z],i)=>{
    assert.equal(after[i][0],x);assert.equal(after[i][2],z);
    if(after[i][1]===y)return;
    const pin=limits.findIndex(([a,b])=>x>=a&&x<=b);
    assert.ok(pin>=0 && y>6.45 && Math.abs(after[i][1]-6.45)<.0001);
    counts[pin]++;
  });
  assert.deepEqual(counts,[12,12,12,12]);
  const ledge=model.doc.nodes.find(n=>n.extras?.barclayArchLedge);
  assert.equal(ledge.extras.barclayArchLedge.top,6.49);
  const crest=model.doc.nodes.filter(n=>n.name.startsWith('HERO_end_RB_cartouche_'));
  assert.deepEqual(crest.map(n=>n.name),['HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right']);
  const removed=(name)=>mesh(draft,name).primitives.map((p,i)=>
    draft.doc.accessors[p.indices].count-model.doc.accessors[mesh(model,name).primitives[i].indices].count);
  assert.deepEqual(removed('HERO_cornice'),[2*184*3]);
  assert.deepEqual(removed('HERO_RB_cartouche'),[(3*922+24+5*24)*3,3*18*3]);
});
test('the two lion masks are closed raised corbels with a real carved mouth recess',()=>{
  const file=readModel(fs.readFileSync('public/hybrid/heritage-entrance.glb'));
  const masks=file.doc.nodes.filter(n=>n.name.startsWith('EntranceLionMask_'));
  assert.deepEqual(masks.map(n=>n.name),['EntranceLionMask_left','EntranceLionMask_right']);
  const frame=pick(file.doc,'HERO_front_frame');
  assert.ok(masks.every(n=>frame.children.includes(file.doc.nodes.indexOf(n))));
  for(const node of masks){
    const p=file.doc.meshes[node.mesh].primitives[0];
    assert.equal(file.doc.materials[p.material].name,'Portland_stone.001');
    const bounds=file.doc.accessors[p.attributes.POSITION];
    assert.ok(bounds.max[1]-bounds.min[1] > 1.22*(bounds.max[0]-bounds.min[0]));
    assert.ok(bounds.max[1]<5.18 && bounds.min[1]>4.66);
  }
  assert.ok(lionDepth(0,-.09)-lionDepth(0,-.44)>.08);
  const shell=makeLion(18.768), counts=new Map(),ix=shell.index.array;
  for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
    const a=ix[i+j],b=ix[i+(j+1)%3],key=a<b?a+':'+b:b+':'+a;
    counts.set(key,(counts.get(key)||0)+1);
  }
  assert.ok(counts.size>5000 && [...counts.values()].every(k=>k===2));
  shell.dispose();
});
test('both carved fields stand in front of the projecting return and seat through the original stone',async()=>{
  const scene=await read(building);scene.updateMatrixWorld(true);
  const frame=scene.getObjectByName('HERO_front_frame');
  const hit=(x,y)=>{
    const a=frame.localToWorld(new Vector3(x,y,4));
    const b=frame.localToWorld(new Vector3(x,y,.9));
    return new Raycaster(a,b.sub(a).normalize(),0,3.1).intersectObject(scene,true);
  };
  for(const [name,cx,inside] of [['left',17.043,.06],['right',20.493,-.06]]){
    for(const x of [cx-.115,cx,cx+.115]){
      for(const y of [4.83,4.93,5.03]){
        const first=hit(x,y)[0];
        assert.equal(first?.object.name,'EntranceLionMask_'+name,'front view must expose the carved field');
      }
    }
    const seat=hit(cx+inside,4.93).find(h=>h.object.name.includes('Dressed_stone_courses'));
    assert.ok(seat,'inherited return remains solid behind the sculpture');
    const base=frame.worldToLocal(seat.point.clone()).z;
    assert.ok(base>1.11 && base<1.442,'backing intersects the return without burying the carved face');
  }
});
test('the three upper motifs and lower winged panel stay distinct, with no wide end-cartouche duplication',()=>{
  const {doc}=readModel(fs.readFileSync('public/hybrid/heritage-entrance.glb'));
  const names=['HERO_upper_crossed_torches_left','HERO_upper_central_fan_rosette','HERO_upper_crossed_torches_right','F04 lower central winged wreath'];
  const panels=names.map(name=>{
    const nodes=doc.nodes.filter(n=>n.name===name);
    assert.equal(nodes.length,1,name);
    const p=doc.meshes[nodes[0].mesh].primitives[0];
    return {node:nodes[0],material:doc.materials[p.material].name,bounds:doc.accessors[p.attributes.POSITION]};
  });
  for(const panel of panels.slice(0,3)){
    assert.equal(panel.material,'Burmantofts_white_glazed_faience.001');
    assert.ok(panel.bounds.min[1]>12.46&&panel.bounds.max[1]<13.62);
  }
  assert.equal(panels[3].material,'F04 carved faience');
  assert.equal(panels[3].node.extras.seatChecks,25);
  assert.ok(panels[3].bounds.min[1]>8.7&&panels[3].bounds.max[1]<10.4);
  const centre=(p)=>(p.bounds.min[0]+p.bounds.max[0])/2;
  assert.ok(centre(panels[0])<centre(panels[1]) && centre(panels[1])<centre(panels[2]));
  assert.ok(Math.abs(centre(panels[1])-centre(panels[3]))<.16);
  assert.equal(doc.nodes.filter(n=>n.name.startsWith('HERO_end_RB_cartouche_')).length,2);
});

test('ornament silhouettes mirror the central glazing axis on one level course',async()=>{
  const scene=await read(building);scene.updateMatrixWorld(true);
  const u=new Vector3(.9969,0,.0783).normalize(),n=new Vector3(-.0783,0,.9969).normalize();
  const [left,fan,right,lower]=['HERO_upper_crossed_torches_left','HERO_upper_central_fan_rosette',
    'HERO_upper_crossed_torches_right','F04_lower_central_winged_wreath'].map(name=>{
    const mesh=scene.getObjectByName(name);assert.ok(mesh,name);
    const p=mesh.geometry.getAttribute('position'),v=new Vector3(),xs=[],ys=[];
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);xs.push(v.dot(u));ys.push(v.y);}
    return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
  });
  assert.ok(Math.abs(fan[0]+4.937)<1e-5 && Math.abs(lower[0]-fan[0])<1e-5);
  assert.ok(Math.abs(fan[0]-left[0]-1.567)<1e-5 && Math.abs(right[0]-fan[0]-1.567)<1e-5);
  // Rasterise front-normal visible relief area, independent of vertex density.
  const optical=(name,cx)=>{
    const mesh=scene.getObjectByName(name), geometry=mesh.geometry;
    const position=geometry.getAttribute('position'),indices=geometry.index.array;
    const p=new Vector3(), xs=new Float64Array(position.count), ys=xs.slice(), zs=xs.slice();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);xs[i]=p.dot(u);ys[i]=p.y;zs[i]=p.dot(n);
    }
    const step=.008,x0=cx-.364,y0=12.724,width=92,height=91,area=new Uint8Array(width*height);
    const ceil=(v,o)=>Math.ceil((v-o)/step), floor=(v,o)=>Math.floor((v-o)/step);
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=indices.subarray(i,i+3);
      if(Math.max(zs[a],zs[b],zs[c])<=12.299)continue;
      const ax=xs[a],ay=ys[a],bx=xs[b]-ax,by=ys[b]-ay,dx=xs[c]-ax,dy=ys[c]-ay;
      const det=bx*dy-by*dx;if(Math.abs(det)<1e-11)continue;
      const loX=Math.max(0,ceil(Math.min(ax,xs[b],xs[c]),x0)),hiX=Math.min(width-1,floor(Math.max(ax,xs[b],xs[c]),x0));
      const loY=Math.max(0,ceil(Math.min(ay,ys[b],ys[c]),y0)),hiY=Math.min(height-1,floor(Math.max(ay,ys[b],ys[c]),y0));
      for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
        const px=x0+x*step-ax,py=y0+y*step-ay;
        const qb=(px*dy-py*dx)/det,qc=(bx*py-by*px)/det,qa=1-qb-qc;
        if(Math.min(qa,qb,qc)>=-1e-8 && qa*zs[a]+qb*zs[b]+qc*zs[c]>12.299)area[y*width+x]=1;
      }
    }
    let weight=0,sum=0;
    for(let j=0;j<area.length;j++)if(area[j]){sum+=y0+Math.floor(j/width)*step;weight++;}
    assert.ok(weight>350,'projected silhouette has a visible carved field');
    return sum/weight;
  };
  const heights=['HERO_upper_crossed_torches_left','HERO_upper_central_fan_rosette',
    'HERO_upper_crossed_torches_right'].map((name,i)=>optical(name,[left,fan,right][i][0]));
  assert.ok(Math.abs(heights[0]-heights[2])<1e-5,'pair has equivalent silhouette height');
  assert.ok(Math.abs(heights[0]-heights[1])<.006,`matched optical centres: ${heights}`);
  const hit=(x,y)=>new Raycaster(u.clone().multiplyScalar(x).addScaledVector(n,16).add(new Vector3(0,y,0)),
    n.clone().negate(),0,4).intersectObject(scene,true);
  for(const x of [left[0],fan[0],right[0]]) for(const y of [12,14.5]){
    assert.match(hit(x,y)[0]?.object.material.name,y===12&&x!==fan[0]?/^Glass_dark/:/^Window_frame_black_metal/,'pair centered on corresponding window lights');
  }
  for(const x of [-.14,0,.14])for(const y of [-.12,0,.12]){
    const hits=hit(fan[0]+x,fan[1]+y);
    assert.equal(hits[0]?.object.name,'HERO_upper_central_fan_rosette');
    const stone=hits.find(h=>h.object.name!=='HERO_upper_central_fan_rosette');
    assert.match(stone?.object.material.name,/^Burmantofts_white_glazed_faience/);
  }
});

test('paired centre piers reveal the original glazing without cutting new openings',async()=>{
  const scene=await read(building);scene.updateMatrixWorld(true);
  const u=new Vector3(.9969,0,.0783).normalize(),n=new Vector3(-.0783,0,.9969).normalize();
  const pair=[scene.getObjectByName('HERO_central_pilaster_left'),scene.getObjectByName('HERO_central_pilaster_right')];
  pair.forEach(x=>assert.ok(x));
  assert.equal(pair[0].material.name,pair[1].material.name);
  const sample=(x,y)=>new Raycaster(u.clone().multiplyScalar(x).addScaledVector(n,16).add(new Vector3(0,y,0)),
    n.clone().negate(),0,4).intersectObject(scene,true)[0];
  for(const y of [6.70,7.80,9.00,12.95,14.75,15.40]){
    const hits=[sample(-5.72125,y),sample(-4.15425,y)];
    assert.deepEqual(hits.map(h=>h?.object.name),pair.map(p=>p.name));
    assert.ok(Math.abs(hits[0].point.dot(n)-hits[1].point.dot(n))<1e-5);
  }
  for(const [i,centre] of [-5.72125,-4.15425].entries()){
    const p=pair[i].geometry.getAttribute('position'),v=new Vector3();
    const halfGap=.1634, nominalWidth=.304;
    let left=Infinity,right=-Infinity;
    for(let k=0;k<p.count;k++){
      const x=v.fromBufferAttribute(p,k).applyMatrix4(pair[i].matrixWorld).dot(u);
      left=Math.min(left,x);right=Math.max(right,x);
    }
    assert.ok(Math.abs(right-left-nominalWidth)<1e-5);
    assert.ok(left>centre-halfGap+.01 && right<centre+halfGap-.01);
    assert.ok(pair[i].geometry.getAttribute('color'),'course patina is baked as mesh vertex tint');
    const scan=(y)=>Array.from({length:75},(_,j)=>sample(centre-.148+.004*j,y));
    for(const y of [7.8,11.8,14.5]){
      const hits=scan(y);
      assert.ok(hits.every(h=>h?.object.name===pair[i].name));
      const depths=hits.map(h=>h.point.dot(n));
      assert.ok(Math.max(...depths)-Math.min(...depths)>(y<12.4?.039:.008), String([i,y,Math.min(...depths),Math.max(...depths)]));
      if(y<12.4)assert.ok(depths.slice(1,-1).filter((d,j)=>d<depths[j]&&d<depths[j+2]).length>=3,'the return has real shadow-catching channels');
    }
  }
  assert.equal(sample(-4.937,12.55)?.object.name,'HERO_central_moulded_crosshead');
  for(const x of [-5.47,-4.937,-4.44])assert.match(sample(x,12.425)?.object.material.name,/Window_frame_black_metal|Glass_dark/);
  for(const y of [7.8,11.8,14.5]){
    for(const x of [-6.504,-4.937,-3.37]){
      assert.match(sample(x,y)?.object.material.name,/Window_frame_black_metal|Glass_dark/);
    }
  }
});

test('only the traced jambs and head have the smoother glazed material',()=>{
  const {doc}=readModel(fs.readFileSync('public'+building));
  const idx=doc.materials.findIndex(m=>m.name==='Burmantofts / central moulded glaze');
  const stone=doc.materials.find(m=>m.name==='Burmantofts_white_glazed_faience.001');
  const glaze=doc.materials[idx];
  assert.equal(glaze.pbrMetallicRoughness.baseColorTexture.index,stone.pbrMetallicRoughness.baseColorTexture.index);
  assert.ok(glaze.normalTexture.scale<stone.normalTexture.scale/2);
  assert.ok(glaze.pbrMetallicRoughness.roughnessFactor>.35 && glaze.pbrMetallicRoughness.roughnessFactor<.6);
  assert.deepEqual(doc.nodes.filter(n=>doc.meshes[n.mesh]?.primitives.some(p=>p.material===idx)).map(n=>n.name),
    ['HERO_central_pilaster_left','HERO_central_pilaster_right','HERO_central_moulded_crosshead']);
});

test('the five exposed intermediate slab overlays are gone but the original jointed wall remains',async()=>{
  const scene=await read(building);scene.updateMatrixWorld(true);
  const u=new Vector3(.9969,0,.0783).normalize(),n=new Vector3(-.0783,0,.9969).normalize();
  const sample=(x,y)=>new Raycaster(u.clone().multiplyScalar(x).addScaledVector(n,16).add(new Vector3(0,y,0)),
    n.clone().negate(),0,4).intersectObject(scene,true)[0];
  for(const x of [-13.55649,-10.42229,-7.28809,-1.01969,2.11451])for(const y of [6.82,7.66,8.54,9.63,10.77,11.68,12.52,13.42,14.12,15.33]){
    const hit=sample(x,y);
    assert.ok(hit,`A wall or reveal covers ${x}, ${y}`);
    assert.match(hit.object.material.name,/^Burmantofts_white_glazed_faience/);
    assert.ok(hit.point.dot(n)<12.46,`The projection is absent at ${x}, ${y}`);
  }
  for(const x of [-19.70759,9.7201]){
    const hit=sample(x,11.8);
    assert.equal(hit.object.name,'HERO_RB_cartouche_1');
    assert.ok(hit.point.dot(n)>12.51,'broad end corners retained');
  }
  for(const x of [-15.12359,5.24871])assert.ok(sample(x,11.8).point.dot(n)>12.88,'projecting oriel surrounds retained');
  for(const x of [-6.504,-3.37]){
    assert.match(sample(x,11.8).object.material.name,/Window_frame_black_metal|Glass_dark/);
  }
});
