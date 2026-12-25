import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {typicalStaticScreenCompileRequested,supportsStaticScreenCompile,selectStaticScreenLeaves,staticCompileGroup,staticScreenSignature,scheduleStaticScreenCompile,STATIC_SCREEN_COMPILE_TIMEOUT_MS} from './typicalStaticScreenCompile';
import type {CompileClock} from './buildingCompile';
import {readFileSync} from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {typicalShowerPrefetchRequested} from './typicalShowerPrefetch';

const url='http://127.0.0.1:5487/?space=interior&preset=i_bath&walk=1&model=project&tod=noon&typicalShowerPrefetch=1&typicalFourStaticScreenCompile=1',cap={preset:'i_bath',walk:true,isMobile:false,isSoftwareGl:false};
test('compile-only local route requires prefetch, desktop, single exact flags',()=>{
 assert.equal(typicalStaticScreenCompileRequested(url,cap),true);assert.equal(typicalShowerPrefetchRequested(url,cap),true);
 assert.equal(typicalStaticScreenCompileRequested(url.replace('&typicalFourStaticScreenCompile=1',''),cap),false);
 for(const h of [url.replace('&typicalShowerPrefetch=1',''),url+'&typicalFourStaticScreenCompile=1',url.replace('Compile=1','Compile=%31'),url.replace('i_bath','i_living'),url.replace('127.0.0.1','example.com'),url+'&mode=pro'])assert.equal(typicalStaticScreenCompileRequested(h,cap),false);
 assert.equal(typicalStaticScreenCompileRequested(url,{...cap,isMobile:true}),false);
 assert.equal(typicalStaticScreenCompileRequested(url,{...cap,isSoftwareGl:true}),false);
});
test('renderer capability requires exact supported physical path, no target, no XR',()=>{
 const mock={isWebGLRenderer:true,compileAsync:()=>Promise.resolve(),extensions:{get:()=>({})},getRenderTarget:()=>null,xr:{enabled:false},outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,shadowMap:{enabled:true,type:T.PCFShadowMap}};
 const cast=(o:unknown)=>o as T.WebGLRenderer;assert.ok(supportsStaticScreenCompile(cast(mock)));
 for(const patch of [{extensions:{get:()=>null}},{getRenderTarget:()=>({})},{xr:{enabled:true}},{toneMapping:T.NoToneMapping},{shadowMap:{enabled:false,type:T.PCFShadowMap}},{compileAsync:undefined}])assert.equal(supportsStaticScreenCompile(cast({...mock,...patch})),false);
});
const rows=[
 ['Floor_bathroom_tile','Tile_grey_600x1200',['aoMap','map'],['uv','uv1'],true],
 ['Floor_continuous_oak','Floor_light_oak',['aoMap','map','normalMap','roughnessMap'],['uv','uv1'],true],
 ['Mirror_black_frame','PaletteMaterial001',['map','metalnessMap','roughnessMap'],['uv'],true],
 ['wooden_display_shelves_01001','wooden_display_shelves_01',['map','metalnessMap','normalMap','roughnessMap'],['uv'],true]
] as const;
function sceneFixture(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(80,1,.03,200);camera.lookAt(0,0,-1);
 const leaves=rows.map(([name,mat,maps,attrs,receive])=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,-3,1,-1,-3,0,1,-3],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));for(const k of attrs)g.setAttribute(k,new T.Float32BufferAttribute([0,0,1,0,.5,1],2));const m=new T.MeshStandardMaterial({name:mat,side:T.DoubleSide});for(const k of maps)(m as any)[k]=new T.Texture();const leaf=new T.Mesh(g,m);leaf.name=name;leaf.receiveShadow=receive;leaf.castShadow=true;scene.add(leaf);return leaf;});
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();sun.castShadow=true;scene.add(hemi,sun);for(let i=0;i<7;i++)scene.add(new T.PointLight(0xffffff,0));
 return{scene,camera,leaves};
}
test('exact four visible leaves, detached clones preserve object parameters, never reparent or change original scene',()=>{
 const {scene,camera,leaves}=sceneFixture();const selected=selectStaticScreenLeaves(scene,camera)!;assert.deepEqual(selected,leaves);
 const before=scene.children.slice(),group=staticCompileGroup(selected);assert.equal(group.parent,null);assert.equal(group.children.length,4);
 group.children.forEach((o,i)=>{const m=o as T.Mesh;assert.notEqual(m,leaves[i]);assert.equal(m.geometry,leaves[i].geometry);assert.equal(m.material,leaves[i].material);assert.equal(m.castShadow,leaves[i].castShadow);assert.equal(m.receiveShadow,leaves[i].receiveShadow);assert.equal(m.layers.mask,leaves[i].layers.mask);assert.equal(leaves[i].parent,scene);});assert.deepEqual(scene.children,before);
 assert.ok(staticScreenSignature(scene,camera,selected));
});
test('ambiguous hidden or changed source, unsafe material/hook, wrong layers and light topology fail closed',()=>{
 for(const change of [(o:T.Mesh)=>{o.visible=false},(o:T.Mesh)=>{o.name='other'},(o:T.Mesh)=>{(o.material as T.Material).transparent=true},(o:T.Mesh)=>{(o.material as T.Material).onBeforeCompile=()=>{}},(o:T.Mesh)=>{o.layers.set(1)},(o:T.Mesh)=>{o.geometry.deleteAttribute('uv')},(o:T.Mesh)=>{o.position.x=1000},(o:T.Mesh)=>{o.add(new T.Group())}]){
  const {scene,camera,leaves}=sceneFixture();change(leaves[0]);assert.equal(selectStaticScreenLeaves(scene,camera),null);
 }
 const {scene,camera,leaves}=sceneFixture();scene.add(new T.PointLight());assert.equal(staticScreenSignature(scene,camera,leaves),null);
 const x=sceneFixture(),before=staticScreenSignature(x.scene,x.camera,x.leaves);x.camera.position.x=1;x.camera.updateMatrixWorld(true);assert.notEqual(staticScreenSignature(x.scene,x.camera,x.leaves),before);
});
function fake(){let i=0;const frames=new Map<number,()=>void>(),timers=new Map<number,()=>void>();let timeout=0;const clock:CompileClock={request:cb=>{const k=++i;frames.set(k,cb);return k;},cancel:k=>{frames.delete(k);},timeout:(cb,ms)=>{timeout=ms;const k=++i;timers.set(k,cb);return k as unknown as ReturnType<typeof setTimeout>},clear:k=>{timers.delete(k as unknown as number);}};const run=(q:Map<number,()=>void>)=>{for(const [k,cb] of [...q])if(q.delete(k))cb();};return{clock,frame:()=>run(frames),expire:()=>run(timers),get timeout(){return timeout},timers};}
test('one bounded compile with correct timeout, stale/rejection/cleanup and no late callbacks',async()=>{
 const f=fake(),controller=new AbortController(),results:string[]=[];let calls=0,resolve!:()=>void,current=true;const job=new Promise<void>(r=>{resolve=r;});
 scheduleStaticScreenCompile({clock:f.clock,signal:controller.signal,compile:()=>{calls++;return job;},isCurrent:()=>current,finish:s=>results.push(s)});f.frame();assert.equal(calls,0);f.frame();assert.equal(calls,1);assert.equal(f.timeout,STATIC_SCREEN_COMPILE_TIMEOUT_MS);f.expire();assert.deepEqual(results,['timeout']);resolve();await Promise.resolve();assert.deepEqual(results,['timeout']);
 const g=fake();current=false;scheduleStaticScreenCompile({clock:g.clock,signal:new AbortController().signal,compile:()=>{calls++;return Promise.resolve()},isCurrent:()=>current,finish:s=>results.push(s)});g.frame();g.frame();await Promise.resolve();assert.deepEqual(results,['timeout','stale']);assert.equal(calls,1);
 current=true;const h=fake(),kill=new AbortController();scheduleStaticScreenCompile({clock:h.clock,signal:kill.signal,compile:()=>{calls++;return Promise.resolve()},isCurrent:()=>true,finish:s=>results.push(s)});h.frame();kill.abort();h.frame();await Promise.resolve();assert.equal(calls,1);assert.deepEqual(results,['timeout','stale']);
 const c=fake();scheduleStaticScreenCompile({clock:c.clock,signal:new AbortController().signal,compile:()=>Promise.reject(Error('unsupported')),isCurrent:()=>true,finish:s=>results.push(s)});c.frame();c.frame();await Promise.resolve();assert.deepEqual(results,['timeout','stale','rejected']);
 const d=fake();scheduleStaticScreenCompile({clock:d.clock,signal:new AbortController().signal,compile:()=>Promise.resolve(),isCurrent:()=>true,finish:s=>results.push(s)});d.frame();d.frame();await Promise.resolve();assert.deepEqual(results,['timeout','stale','rejected','compiled']);
});

test('known nonleaf Ceiling deliberately excluded, four true leaves preserved without compiling descendants',()=>{
 const {scene,camera,leaves}=sceneFixture();const ceiling=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:'PaletteMaterial002'}));ceiling.name='Ceiling';for(let i=0;i<55;i++)ceiling.add(new T.Group());scene.add(ceiling);const reasons:string[]=[];
 const selected=selectStaticScreenLeaves(scene,camera,r=>reasons.push(r))!;assert.deepEqual(selected,leaves);assert.deepEqual(reasons,[]);assert.equal(ceiling.children.length,55);const group=staticCompileGroup(selected);assert.equal(group.children.length,4);assert.ok(group.children.every(o=>o.name!=='Ceiling'&&o.children.length===0));
});

test('verified actual source GLB confirms four exact leaves and excluded Ceiling 55 children',()=>{
 const p=path.join(process.env.TYPICAL_RUNTIME_ASSET_ROOT??'public','twobed_v5.glb'),b=readFileSync(p);assert.equal(createHash('sha256').update(b).digest('hex'),'d194ffc13e586ec1bd8e44d36a5b3bbeeb804c417a9b627ba4320a016ed93ac0');
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());const names=rows.map(x=>x[0]);
 for(const name of names){const found=j.nodes.filter((n:any)=>T.PropertyBinding.sanitizeNodeName(n.name)===name);assert.equal(found.length,1);assert.equal(found[0].children?.length??0,0);assert.equal(j.meshes[found[0].mesh].primitives.length,1);}
 assert.equal(j.nodes[95].name,'Ceiling');assert.equal(j.nodes[95].children.length,55);
});
