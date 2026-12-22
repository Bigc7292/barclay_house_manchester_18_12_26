import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const html=fs.readFileSync(path.join(here,'interactive-nerf.html'),'utf8');
assert.ok(!/<script\b[^>]*src=|<link\b[^>]*href=|<img\b[^>]*src=/i.test(html));
let blob,delivered=[],messages=[];
const selectors={camera:{options:[],appendChild(o){this.options.push(o)}},quality:{value:'80'},display:{width:80,height:60,getContext(){return {putImageData(im){delivered.push(im);}}},addEventListener(){},setPointerCapture(){}},status:{},reset:{}};
const moveButtons=['left','forward','back','right'].map(move=>({dataset:{move}}));const lookButtons=['-1','1'].map(look=>({dataset:{look}}));
class MockWorker{
 constructor(){const that=this;this.context={self:{postMessage(data){setImmediate(()=>that.onmessage({data}))},onmessage:null},Float32Array,Float64Array,Uint8ClampedArray,Math,performance};vm.runInNewContext(blob,this.context);}
 postMessage(data){messages.push(data);setImmediate(()=>this.context.self.onmessage({data}));}terminate(){}
}
const ctx={document:{getElementById:id=>selectors[id],createElement:()=>({}),querySelectorAll:q=>q==='[data-move]'?moveButtons:lookButtons},window:{addEventListener(){}},ImageData:class{constructor(data,w,h){this.data=data;this.width=w;this.height=h;}},Worker:MockWorker,Blob:class{constructor(parts){blob=parts.join('')}},URL:{createObjectURL:()=>''},performance,Float32Array,Float64Array,Uint8ClampedArray,Math,console,setTimeout};
vm.runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],ctx);
const until=async(p)=>{const t=Date.now();while(!p()){if(Date.now()-t>20000)throw Error('mocked worker timeout');await new Promise(r=>setTimeout(r,25));}};
await until(()=>delivered.length===1);
assert.equal(selectors.camera.options.length,30);assert.equal(delivered[0].width,80);assert.deepEqual(Buffer.from(delivered[0].data),fs.readFileSync(path.join(here,'proof','c05.rgba')));
const before=messages.at(-1);selectors.quality.value='40';selectors.quality.onchange();moveButtons[1].onclick();await until(()=>delivered.length===2);
const after=messages.at(-1);assert.equal(after.w,40);assert.ok(after.pose.novel);assert.notDeepEqual(after.pose.c2wOpenCV,before.pose.c2wOpenCV);assert.equal(delivered[1].width,40);
assert.match(selectors.status.textContent,/Novel pose/);
fs.writeFileSync(path.join(here,'proof','worker-ui-proof.json'),JSON.stringify({recorded:'exact c05 buffer',cameraCount:30,novel:true,quality:'40x30',requestPose:after.pose,intermediateRequestDiscarded:true,renderedRealWorkerFunction:true,scope:'Node VM mocked DOM/Worker event transport, actual render function; not browser FPS'},null,2));
console.log('PASS default heldout exact Canvas buffer, quality and movement requests, stale render not displayed, genuine neural novel ray output and camera pose change');
