import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const locks={
 'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4',
 'stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde',
 'stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415',
 'hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80',
 'hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806',
 'hybrid/native-speed-review/v4-lossless.glb':'2251909c80cdd12a722c593aa9edba34d26e95f98b716903a89f44ee9b4ef7ca',
 'startup/barclay-v4-front.webp':'5a302f4e20a75ba91008e006bf340b18d586f345d7c179aafe665ddb8573dcb5'
};
const base=process.argv[2]||'public';
for(const [name,expected] of Object.entries(locks)){
 const bytes=fs.readFileSync(`${base}/${name}`);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,name);
 if(name.endsWith('v4-lossless.glb')){assert.equal(bytes.length,17917996);assert.equal(bytes.readUInt32LE(8),bytes.length);assert.ok(bytes.readUInt32LE(12)+28<=131072);}
 console.log(`PASS ${name} ${bytes.length}`);
}
