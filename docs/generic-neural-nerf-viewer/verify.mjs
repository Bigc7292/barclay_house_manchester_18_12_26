import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {renderNerf} from './render.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),m=JSON.parse(fs.readFileSync(path.join(here,'viewer-model.json'))),out=path.join(here,'proof');fs.mkdirSync(out,{recursive:true});
const metrics=[];
for(const c of m.cameras.filter(c=>c.split==='test')){
 const start=performance.now(),rgba=renderNerf(m.weights,c);fs.writeFileSync(path.join(out,c.center_id+'.rgba'),rgba);metrics.push({camera:c.center_id,ms:performance.now()-start});
}
const c=structuredClone(m.cameras.find(c=>c.split==='test'));c.c2wOpenCV[0][3]+=.15;c.c2wOpenCV[1][3]-=.05;const start=performance.now(),rgba=renderNerf(m.weights,c,40,30);fs.writeFileSync(path.join(out,'novel-40x30.rgba'),rgba);metrics.push({camera:'novel pose +.15X -.05Y',ms:performance.now()-start,pose:c});
fs.writeFileSync(path.join(out,'timings.json'),JSON.stringify(metrics,null,2));console.log(metrics);
