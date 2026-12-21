import {appendCentralPilasters} from './entrance-central-pilasters.mjs';
import fs from 'node:fs';
import {fitMiddleTierWindowSashes} from './entrance-middle-tier-sashes.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {seatEntranceLettering} from './entrance-lintel.mjs';
import {appendMarkedEntrance,withBakedCounts} from './entrance-marked.mjs';
import {appendEntranceLedge} from './entrance-arch-ledge.mjs';
import {appendRbRelief} from './entrance-rb-cartouches.mjs';
import {appendLionMasks} from './entrance-lion-masks.mjs';
import {appendUpperCarvings} from './entrance-upper-carvings.mjs';
import {appendEntranceWingedCrest} from './entrance-winged-crest.mjs';

export function appendLintelReview(file) {
  const end=20+file.readUInt32LE(12);
  if(file.readUInt32LE(end+4)!==0x004e4942 || end+8+file.readUInt32LE(end)!==file.length) {
    throw Error('Expected core GLB with a single BIN chunk');
  }
  const doc=JSON.parse(file.toString('utf8',20,end)), binary=file.subarray(end+8);
  function attribute(id) {
    const a=doc.accessors[id],view=doc.bufferViews[a.bufferView];
    const offset=(view.byteOffset??0)+(a.byteOffset??0);
    if(a.type==='SCALAR' && [5123,5125].includes(a.componentType)) {
      const Type=a.componentType===5123?Uint16Array:Uint32Array;
      return new Type(binary.buffer,binary.byteOffset+offset,a.count);
    }
    if(a.type!=='VEC3'||a.componentType!==5126) throw Error('Unexpected lintel review attribute');
    return Array.from({length:a.count},(_,i)=>new Float32Array(binary.buffer,
      binary.byteOffset+offset+i*(view.byteStride??12),3));
  }
  seatEntranceLettering(doc,attribute);
  const json=Buffer.from(JSON.stringify(doc)),aligned=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(file.subarray(0,20));
  header.writeUInt32LE(20+aligned.length+8+binary.length,8);header.writeUInt32LE(aligned.length,12);
  return Buffer.concat([header,aligned,file.subarray(end)]);
}

export function buildOpenEntrance(file) {
  const base=appendRbRelief(appendEntranceLedge(appendMarkedEntrance(appendLintelReview(file))));
  return fitMiddleTierWindowSashes(appendCentralPilasters(appendEntranceWingedCrest(appendUpperCarvings(appendLionMasks(base)))));
}
export async function generateBuildingEntrance() {
  const source='/hybrid/heritage-depth.glb', target='/hybrid/heritage-entrance.glb';
  const model=buildOpenEntrance(fs.readFileSync('public'+source));
  const {read,bake}=await import('./bake-visibility.mjs');
  const {counts,bytes}=bake(await read(target,model),128,true);
  if(bytes.length!==counts.reduce((sum,n)=>sum+n,0))throw Error('Building entrance AO layout mismatch');
  fs.writeFileSync('public'+target,withBakedCounts(model,counts));
  fs.writeFileSync('public/hybrid/heritage-entrance-visibility.bin',bytes);
  console.log('Building entrance AO',bytes.length);
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await generateBuildingEntrance();
