import assert from 'node:assert/strict';
import {localG13NeuralServe} from '../../../localG13NeuralServe.ts';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const home=process.env.USERPROFILE;
const env={G13_LOCAL_NEURAL_DIR:path.join(home,'bh-g13-local-nerf-proof','actual-local-proof')};
const variants=[
['G13_LOCAL_GAUSSIAN','bh-g13-gaussian-local-preview','export','/__g13-local-gaussian/',4080415],
['G13_LOCAL_GAUSSIAN_UNION','bh-g13-gaussian-union-preview','export-union','/__g13-local-gaussian-union/',4779727],
['G13_LOCAL_GAUSSIAN_PHASE2','bh-g13-gaussian-phase2-preview','export-phase2-union','/__g13-local-gaussian-phase2/',5097559],
['G13_LOCAL_GAUSSIAN_FITTED','bh-g13-gaussian-fitted-preview','phase2-fit-001','/__g13-local-gaussian-fitted/',5097559]];
for(const [prefix,dir,folder] of variants){env[prefix+'_DIR']=path.join(home,dir);env[prefix+'_PLY']=prefix.endsWith('_FITTED')?path.join(home,'bh-g13-gaussian-phase2-preview',folder,'learned-color-opacity.ply'):path.join(home,'bh-g13-depth-proof',folder,'g13-geometry-initializer.ply')}
Object.assign(process.env,env);
process.chdir(path.join(home,'bh-g13-neural-local-app'));
function mockSetup(){let cb;localG13NeuralServe().configureServer({middlewares:{use(fn){cb=fn}}});return cb;}
const req=(cb,url,method='HEAD',host='127.0.0.1:5391')=>{const ans={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},end(x){this.body=x},};cb({url,method,headers:{host}},ans,()=>ans.next=true);return ans;}
let cb=mockSetup();
for(const [prefix,dir,folder,scope,bytes] of variants){
 const x=req(cb,scope+'initializer.ply');assert.equal(x.statusCode,200);assert.equal(x.headers['Content-Length'],bytes);
 const h=req(cb,scope+'index.html','GET'); assert.equal(h.statusCode,200);
 assert.ok(h.body.includes(scope+'three/')&&h.body.includes(scope+'cameras.json')&&h.body.includes(scope+'initializer.ply'));
 assert.ok(!h.body.includes('"/three/'));
 assert.equal(req(cb,scope+'gaussians-initial.npz').statusCode,404);
 assert.equal(req(cb,scope+'initializer.ply','POST').statusCode,405);
 assert.equal(req(cb,scope+'initializer.ply','HEAD','example.com').statusCode,403);
}
assert.equal(req(cb,'/__g13-local-neural/learned-nerf.npz').statusCode,404);
assert.equal(req(cb,'/__g13-local-neural/interactive-nerf.html').statusCode,200);
process.env.G13_LOCAL_GAUSSIAN_PHASE2_PLY=env.G13_LOCAL_GAUSSIAN_UNION_PLY;
cb=mockSetup();assert.equal(req(cb,variants[2][3]+'initializer.ply').statusCode,404);assert.equal(req(cb,variants[1][3]+'initializer.ply').statusCode,200);
console.log('PASS 4 independent exact SHA/length modes, rebased assets, no NPZ/POST/remote host, mismatch fail closed, old modes unchanged');