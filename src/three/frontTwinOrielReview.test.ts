import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as T from 'three';import source from './frontTwinOrielSource.json';import manifest from './westCornerReviewManifest.json';import {frontTwinOrielRequested, frontOrielCentreRequested, frontOrielFinishRequested, installFrontTwinOrielReview,orielUnits,orielPoint} from './frontTwinOrielReview';
const buffer=readFileSync('public/stage/plain.glb'),n=buffer.readUInt32LE(12),j=JSON.parse(buffer.subarray(20,20+n).toString()),bin=buffer.subarray(28+n);
function attribute(id:number){const a=j.accessors[id],v=j.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type as string]!,b=a.componentType===5121?1:a.componentType===5123?2:4,base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*b;const vals=Array.from({length:a.count*size},(_,i)=>{const off=base+Math.floor(i/size)*stride+(i%size)*b;return a.componentType===5126?bin.readFloatLE(off):a.componentType===5125?bin.readUInt32LE(off):a.componentType===5123?bin.readUInt16LE(off):bin.readUInt8(off);});return new T.BufferAttribute(a.componentType===5126?new Float32Array(vals):a.componentType===5125?new Uint32Array(vals):a.componentType===5123?new Uint16Array(vals):new Uint8Array(vals),size,!!a.normalized);}
function fixture(){const root=new T.Group();const names:Record<string,string>={POSITION:'position',NORMAL:'normal',TANGENT:'tangent',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color'};for(const s of source){const p=j.meshes[s.mesh].primitives[0],g=new T.BufferGeometry(),node=j.nodes.find((o:{mesh?:number})=>o.mesh===s.mesh);for(const [k,id]of Object.entries(p.attributes))g.setAttribute(names[k],attribute(id as number));const a=attribute(p.indices),pick=new Set(s.ordinals),old=Array.from(a.array);assert.deepEqual(s.triples,s.ordinals.map(o=>old.slice(o*3,o*3+3)));const skip=new Set(manifest.canonicalMasks.find(m=>m.mesh===s.mesh&&m.primitive===0)?.triangles??[]);assert.ok(s.ordinals.every(o=>!skip.has(o)));const red=s.mesh===9?new Set([8,9,974,975,1022,1023,167,168,183,184]):new Set<number>();const keep:number[]=[],child:number[]=[];for(let t=0;t<a.count/3;t++){if(skip.has(t))continue;(red.has(t)?child:keep).push(...old.slice(t*3,t*3+3));}g.setIndex(keep);const mesh=new T.Mesh(g,new T.MeshStandardMaterial({name:s.material}));mesh.name=s.node;mesh.position.fromArray(node.translation??[0,0,0]);mesh.quaternion.fromArray(node.rotation??[0,0,0,1]);root.add(mesh);
 if(child.length){const c=new T.BufferGeometry();for(const [k,v]of Object.entries(g.attributes))c.setAttribute(k,v);c.setIndex(child);const o=new T.Mesh(c,mesh.material);o.name='Owner_red_corner_review';mesh.add(o);} }return root;}
test('verified standalone default, explicit rollback and malformed/duplicate fail closed',()=>{for(const q of ['', '?frontTwinOrielReview=1'])assert.equal(frontTwinOrielRequested(q,true),true);for(const q of ['?frontTwinOrielReview=0','?frontTwinOrielReview=','?frontTwinOrielReview=true','?frontTwinOrielReview=2','?frontTwinOrielReview=1&frontTwinOrielReview=1','?frontTwinOrielReview=0&frontTwinOrielReview=1'])assert.equal(frontTwinOrielRequested(q,true),false);for(const q of ['', '?frontTwinOrielReview=1'])assert.equal(frontTwinOrielRequested(q,false),false);});
test('registered historic plan ratio preserves source outer x, levels and central depth',()=>{for(const u of orielUnits){for(const x of [u.lo,u.hi]){const p=orielPoint(new T.Vector3(x,5.913,.4),u);assert.ok(Math.abs(p.x-x)<1e-9&&p.y===5.913&&p.z===.4);}const a=orielPoint(new T.Vector3(u.oldA,9.138,1),u),b=orielPoint(new T.Vector3(u.oldB,10.038,1),u);assert.ok(Math.abs((b.x-a.x)/(u.hi-u.lo)-.56)<1e-9&&a.y===9.138&&b.y===10.038&&a.z===1&&b.z===1);}});
test('all exact source tuples removed from original draws only, untouched attributes same, new finite nondegenerate facets',()=>{const root=fixture();const old:T.Mesh[]=[];root.traverse(o=>{if(o instanceof T.Mesh)old.push(o);});const prev=old.map(o=>({o,g:o.geometry,material:o.material,ix:Array.from(o.geometry.getIndex()!.array)}));const count=installFrontTwinOrielReview(root);assert.ok(count>source.reduce((s,x)=>s+x.ordinals.length,0));let removed=0;for(const {o,g,material,ix}of prev){assert.equal(o.material,material);const selected=source.find(s=>s.vertices===g.getAttribute('position').count)!.triples;const keys=new Set(selected.map(t=>t.join(',')));const want:number[]=[];for(let i=0;i<ix.length;i+=3){const t=ix.slice(i,i+3);if(keys.has(t.join(',')))removed++;else want.push(...t);}assert.deepEqual(Array.from(o.geometry.getIndex()!.array),want);for(const [k,v]of Object.entries(g.attributes))assert.equal(o.geometry.getAttribute(k),v);}
 assert.equal(removed,source.reduce((s,x)=>s+x.ordinals.length,0));let checked=0;root.traverse(o=>{if(!(o instanceof T.Mesh)||!o.name.startsWith('Front_twin_oriel_REVIEW_'))return;const g=o.geometry,i=g.getIndex()!,p=g.getAttribute('position');for(let t=0;t<i.count;t+=3){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,i.getX(t+k)));assert.ok(v.every(p=>Number.isFinite(p.x+p.y+p.z)));assert.ok(v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length()>1e-9);checked++;}});assert.equal(checked,count);console.log('source triangles removed',removed,'new registered facet triangles',count);});


test('centre review requires one exact explicit flag; existing default is untouched',()=>{
 for(const q of ['', '?frontOrielCentreReview=0','?frontOrielCentreReview=','?frontOrielCentreReview=true','?frontOrielCentreReview=1&frontOrielCentreReview=1'])assert.equal(frontOrielCentreRequested(q),false);
 assert.equal(frontOrielCentreRequested('?frontOrielCentreReview=1'),true);
});
function signatures(root:T.Group){
 const out=new Map<string,string[]>();root.updateMatrixWorld(true);
 root.traverse(o=>{if(!(o instanceof T.Mesh)||!o.name.startsWith('Front_twin_oriel_REVIEW_'))return;
 const list=out.get(o.name)??[],g=o.geometry,ix=g.getIndex()!,p=g.getAttribute('position');
 for(let j=0;j<ix.count;j+=3)list.push([0,1,2].flatMap(k=>new T.Vector3().fromBufferAttribute(p,ix.getX(j+k)).applyMatrix4(o.matrixWorld).toArray()).map(v=>String(v)).join(','));
 out.set(o.name,list);
 });return out;
}
test('centre three-column proof changes exactly four original bars, no stone/glass/outer facets',()=>{
 const baseline=fixture(),candidate=fixture();const n0=installFrontTwinOrielReview(baseline),n1=installFrontTwinOrielReview(candidate,true);assert.equal(n1-n0,48);
 const a=signatures(baseline),b=signatures(candidate);const frame=candidate.children.find(o=>o.name==='HERO_RB_cartouche')!;const inv=frame.matrixWorld.clone().invert();
 assert.deepEqual([...a.keys()],[...b.keys()]);
 for(const [name,old] of a){const next=b.get(name)!;
 if(!name.endsWith('_10')&&!name.endsWith('_13'))assert.deepEqual(next,old,name);
 else{const A=new Set(old),B=new Set(next);assert.equal(old.filter(x=>!B.has(x)).length,24,name);const added=next.filter(x=>!A.has(x));assert.equal(added.length,48,name);
 const clusters=orielUnits.flatMap(unit=>[-1,1].map(sign=>({unit,sign,points:[] as T.Vector3[],triangles:0})));const y=name.endsWith('_10')?[5.913,9.138]:[10.038,12.628];
 for(const sig of added){const vals=sig.split(',').map(Number),points=[0,3,6].map(i=>new T.Vector3(vals[i],vals[i+1],vals[i+2]).applyMatrix4(inv));const mid=points.reduce((s,p)=>s+p.x,0)/3;const cl=clusters.find(c=>{const u=c.unit;return mid>=u.lo&&mid<=u.hi&&Math.sign(mid-(u.lo+u.hi)/2)===c.sign;})!;assert.ok(cl);cl.points.push(...points);cl.triangles++;}
 for(const {unit:u,sign,points,triangles} of clusters){assert.equal(triangles,12);const newCentre=(u.oldA+u.oldB)/2+sign*(u.oldB-u.oldA-.18)/6;
 const expectX=[-.025,.025].map(dx=>orielPoint(new T.Vector3(newCentre+dx,0,.95),u).x);
 for(let dim=0;dim<3;dim++){const actual=[Math.min(...points.map(p=>p.getComponent(dim))),Math.max(...points.map(p=>p.getComponent(dim)))];const expected=[expectX,y,[.92,.98]][dim];assert.ok(actual.every((v,k)=>Math.abs(v-expected[k])<.0002),String({name,sign,dim,actual,expected}));}
 }
}
 }
});

test('oriel finish opt-in single exact flag',()=>{
 for(const q of ['', '?frontOrielFinishReview=0','?frontOrielFinishReview=','?frontOrielFinishReview=true','?frontOrielFinishReview=1&frontOrielFinishReview=1'])assert.equal(frontOrielFinishRequested(q),false);
 assert.equal(frontOrielFinishRequested('?frontOrielFinishReview=1'),true);
});
test('crown profile changes only two cap boxes, keeps original upper and lower envelope',()=>{
 const before=fixture(),after=fixture();const n0=installFrontTwinOrielReview(before,true,false),n1=installFrontTwinOrielReview(after,true,true);assert.ok(n1>n0);
 const a=signatures(before),b=signatures(after),frame=after.children.find(o=>o.name==='HERO_RB_cartouche')!,inv=frame.matrixWorld.clone().invert();assert.deepEqual([...a.keys()],[...b.keys()]);
 for(const [name,old] of a){const next=b.get(name)!;if(!name.endsWith('_9'))assert.deepEqual(next,old,name);else{
 const A=new Set(old),B=new Set(next),removed=old.filter(x=>!B.has(x)),added=next.filter(x=>!A.has(x));assert.ok(removed.length>0&&added.length>removed.length);
 const points=(xs:string[])=>xs.flatMap(sig=>{const v=sig.split(',').map(Number);return [0,3,6].map(i=>new T.Vector3(v[i],v[i+1],v[i+2]).applyMatrix4(inv));});const oldP=points(removed),newP=points(added);assert.ok([...oldP,...newP].every(q=>q.y>=12.6279&&q.y<=13.0781&&q.z>=.3999&&q.z<=1.2001));
 for(const u of orielUnits){const pts=newP.filter(q=>q.x>u.lo&&q.x<u.hi),central=pts.filter(q=>q.x>=u.lo+(u.hi-u.lo)*.22-.001&&q.x<=u.hi-(u.hi-u.lo)*.22+.001);assert.ok(central.length>0);const front=central.filter(q=>q.z>1);assert.ok(front.some(q=>Math.abs(q.z-1.2)<.0002));assert.ok(front.some(q=>Math.abs(q.z-(.4+.8*.86))<.0002));}
 }
 }
 let count=0;after.traverse(o=>{if(!(o instanceof T.Mesh)||!o.name.startsWith('Front_twin_oriel_REVIEW_'))return;const g=o.geometry,ix=g.getIndex()!,p=g.getAttribute('position');for(let j=0;j<ix.count;j+=3){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,ix.getX(j+k)));assert.ok(v.every(q=>Number.isFinite(q.x+q.y+q.z)));assert.ok(v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length()>1e-9);count++;}});assert.equal(count,n1);console.log('crown profile triangles',n0,n1);
});
