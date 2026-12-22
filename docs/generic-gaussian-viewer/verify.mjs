import fs from 'node:fs';import path from 'node:path';import {performance} from 'node:perf_hooks';import {fileURLToPath} from 'node:url';import {renderGaussians} from './raster.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const m=JSON.parse(fs.readFileSync(path.join(here,'viewer-manifest.json')));
const data=new Float32Array(Uint8Array.from(fs.readFileSync(path.join(here,'gaussians.f32'))).buffer);
const dest=process.argv[2];fs.mkdirSync(dest,{recursive:true});
const metadata=[];
for(const c of m.cameras.filter(c=>c.split!=='train')){
 const t=performance.now(),r=renderGaussians(data,c);const elapsed=performance.now()-t;
 const name=c.center_id+'-view'+c.view;
 fs.writeFileSync(path.join(dest,name+'.rgba'),r.rgba);
 metadata.push({camera:name,ms:elapsed,visible:r.visible,samples:r.samples});
}
fs.writeFileSync(path.join(dest,'raster-timings.json'),JSON.stringify(metadata,null,2));
console.log(metadata);
