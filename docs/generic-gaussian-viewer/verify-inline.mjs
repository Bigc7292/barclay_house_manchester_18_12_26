import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));const html=fs.readFileSync(path.join(here,'offline-viewer.html'),'utf8');
const m=JSON.parse(fs.readFileSync(path.join(here,'viewer-manifest.json'),'utf8')),bin=fs.readFileSync(path.join(here,'gaussians.f32'));
assert.equal(createHash('sha256').update(bin).digest('hex'),m.sha256);
assert.equal(bin.length,m.count*m.stride*4);
assert.ok(!/<script\b[^>]*src=|<link\b[^>]*href=|<img\b[^>]*src=/i.test(html),'local document must not request assets');
const els={views:{children:[],selectedIndex:0,appendChild(x){this.children.push(x);},set value(v){this.selectedIndex=Number(v);},get value(){return this.selectedIndex;}},prev:{},next:{},status:{},display:{getContext(){return {putImageData(im){els.display.im=im;}}}}};
const context={document:{getElementById:id=>els[id],createElement:()=>({})},ImageData:class{constructor(data,w,h){this.data=data;this.width=w;this.height=h;}},performance,atob,Uint8Array,Float32Array,Uint8ClampedArray,Math,console};
vm.runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],context);
assert.equal(els.views.children.length,24);
assert.equal(els.display.im.width,160);assert.equal(els.display.im.height,120);
for(const cam of m.cameras.filter(c=>c.center_id==='c05'||c.center_id==='c11')){
 els.views.value=m.cameras.indexOf(cam);els.views.onchange();
 const expected=fs.readFileSync(path.join(here,'proof',cam.center_id+'-view'+cam.view+'.rgba'));
 assert.deepEqual(Buffer.from(els.display.im.data),expected);
}
const idx=els.views.selectedIndex;els.next.onclick();assert.equal(els.views.selectedIndex,(idx+1)%24);els.prev.onclick();assert.equal(els.views.selectedIndex,idx);
console.log('PASS exact HTML inline script, 24 cameras, four held-out Canvas ImageData buffers match offline Node raster; navigation event handlers verified in mocked DOM (not physical browser).');
