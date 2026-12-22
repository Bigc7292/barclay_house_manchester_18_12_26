import fs from 'node:fs';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));
const dep=process.argv[2];const {GaussianSplatPLYLoader}=await import(pathToFileURL(path.join(dep,'three/examples/jsm/loaders/GaussianSplatPLYLoader.js')).href);
const b=fs.readFileSync(path.join(here,'gaussians-degree0.ply'));
const g=new GaussianSplatPLYLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
const p=g.getAttribute('position'), cov=g.getAttribute('covariance'),color=g.getAttribute('color');const data=new Float32Array(Uint8Array.from(fs.readFileSync(path.join(here,'gaussians.f32'))).buffer);
let maxPos=0,maxCov=0,maxColor=0;
for(let i=0;i<p.count;i++){
 const a=data.subarray(i*14,i*14+14);
 for(let j=0;j<3;j++)maxPos=Math.max(maxPos,Math.abs(p.array[i*3+j]-a[j]));
 const n=Math.hypot(...a.slice(6,10)),[w,x,y,z]=Array.from(a.slice(6,10),v=>v/n);
 const R=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];
 [[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]].forEach(([j,k],c)=>{const value=R[j].reduce((sum,v,l)=>sum+v*R[k][l]*a[l+3]**2,0);maxCov=Math.max(maxCov,Math.abs(cov.array[i*6+c]-value));});
 for(let j=0;j<4;j++)maxColor=Math.max(maxColor,Math.abs(color.array[i*4+j]-255*a[j===3?10:11+j]));
}
assert.equal(p.count,4650);assert.equal(cov.count,p.count);assert.equal(color.count,p.count);assert.equal(maxPos,0);assert.ok(maxCov<1e-6);assert.ok(maxColor<1.001);
const out={count:p.count,maxPos,maxCov,maxColor,warning:'Loader packs RGBA8; its GaussianSplat object requires WebGPURenderer, not current WebGLRenderer. No GPU render verified; learned colors trained in display RGB, output color conversion/compositing must be measured.'};
fs.writeFileSync(path.join(here,'proof','three-loader.json'),JSON.stringify(out,null,2));console.log(out);
