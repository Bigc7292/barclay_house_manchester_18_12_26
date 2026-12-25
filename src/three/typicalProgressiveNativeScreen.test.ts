import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeExactScreenBatches,nativeScreenTopology,warmExactScreenBatches} from './typicalProgressiveNativeScreen';
import {createProgressiveQualityGate} from './typicalProgressivePreview';
const fixture=()=>{
 const source=new T.Scene(),cam=new T.PerspectiveCamera(),geometry=new T.BoxGeometry(),mat=new T.MeshStandardMaterial(),a=new T.Mesh(geometry,mat),b=new T.Mesh(geometry,mat),c=new T.Mesh(geometry,mat);c.receiveShadow=true;const hidden=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());hidden.visible=false;source.add(a,b,c,hidden,new T.PointLight());return{source,cam,geometry,mat,a,c};
};
test('exact visible screen batches deduplicate only same geometry/material/features and leave source intact',()=>{
 const f=fixture(),b=makeExactScreenBatches(f.source,f.cam,1)!;assert.equal(b.length,2);
 assert.equal((b[0].children[0] as T.Mesh).geometry,f.geometry);assert.equal((b[0].children[0] as T.Mesh).material,f.mat);assert.equal(b[1].children[0].receiveShadow,true);
 assert.equal(f.a.parent,f.source);assert.equal(f.source.children.length,5);
});
test('native screen uses target original scene, yields between batches, verifies all raw program readiness, cannot admit other passes',async()=>{
 const f=fixture();let calls=0,yields=0,ready=false;const program={cacheKey:'native-key',isReady:()=>ready};
 const renderer={getRenderTarget:()=>null,info:{programs:[program]},compileAsync:async(_g:T.Object3D,c:T.Camera,target:T.Scene)=>{assert.equal(c,f.cam);assert.equal(target,f.source);calls++;return new T.Group();}} as unknown as Parameters<typeof warmExactScreenBatches>[0]['renderer'];
 const result=await warmExactScreenBatches({renderer,source:f.source,camera:f.cam,deadline:performance.now()+1000,alive:()=>true,yieldToInput:async()=>{if(++yields===2)ready=true;}});
 assert.equal(calls,1);assert.equal(result.completed,1);assert.deepEqual(result.keys,['native-key']);assert.equal(result.proof?.screen,true);
 assert.equal(result.proof?.shadow,false);assert.equal(result.proof?.mirror,false);assert.equal(result.proof?.transmission,false);assert.equal(result.proof?.pointVariant,false);
 const gate=createProgressiveQualityGate();gate.previewReturned();gate.preparing();assert.equal(gate.admit(result.proof!,nativeScreenTopology(f.source,f.cam)),false);
});
test('light topology change during native preparation invalidates proof, no render or source mutation',async()=>{
 const f=fixture();const renderer={getRenderTarget:()=>null,info:{programs:[]},compileAsync:async()=>{f.source.add(new T.PointLight());return new T.Group();}} as unknown as Parameters<typeof warmExactScreenBatches>[0]['renderer'];
 const result=await warmExactScreenBatches({renderer,source:f.source,camera:f.cam,deadline:performance.now()+1000,alive:()=>true,yieldToInput:async()=>{}});
 assert.equal(result.proof,null);assert.equal(result.reason,'stale-or-deadline');
});

test('real r187 DoubleSide transparent prepareMaterial version increments do not invalidate unchanged semantic topology; true shader changes do',()=>{
 const f=fixture();f.mat.transparent=true;f.mat.side=T.DoubleSide;const start=nativeScreenTopology(f.source,f.cam),v=f.mat.version;
 // Exact temporary side sequence from pinned WebGLRenderer.prepareMaterial.
 f.mat.side=T.BackSide;f.mat.needsUpdate=true;f.mat.side=T.FrontSide;f.mat.needsUpdate=true;f.mat.side=T.DoubleSide;assert.equal(f.mat.version,v+2);assert.equal(nativeScreenTopology(f.source,f.cam),start);
 f.mat.side=T.FrontSide;assert.notEqual(nativeScreenTopology(f.source,f.cam),start);f.mat.side=T.DoubleSide;assert.equal(nativeScreenTopology(f.source,f.cam),start);
 const tex=new T.Texture();f.mat.map=tex;assert.notEqual(nativeScreenTopology(f.source,f.cam),start);const mapToken=nativeScreenTopology(f.source,f.cam);tex.channel=1;assert.notEqual(nativeScreenTopology(f.source,f.cam),mapToken);
 f.mat.map=null;f.mat.alphaTest=.5;assert.notEqual(nativeScreenTopology(f.source,f.cam),start);f.mat.alphaTest=0;assert.equal(nativeScreenTopology(f.source,f.cam),start);
 const light=f.source.children.find(o=>(o as T.PointLight).isPointLight) as T.PointLight;light.intensity=2;assert.notEqual(nativeScreenTopology(f.source,f.cam),start);
});
