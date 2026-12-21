import {BoxGeometry} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// Front-frame coordinates, measured on the inherited model, not a building survey.
// The two outer apexes sit behind the projecting bays and are intentionally untouched.
const targetX = [[9.84,10.73],[13.63,14.52],[23.09,23.98],[26.77,27.66]];
const capTop = 6.49;
const tuckY = 6.45;

export function appendEntranceLedge(file) {
  const model = readModel(file), {doc,prefix} = model;
  const frame = doc.nodes.find(n => n.name === 'HERO_front_frame');
  const voussoir = doc.nodes.find(n => n.name === 'HERO_voussoir_046');
  const material = doc.materials.findIndex(m => m.name === 'Dressed stone courses');
  if (!frame || !voussoir || !frame.children?.includes(doc.nodes.indexOf(voussoir)) ||
      voussoir.matrix || voussoir.rotation || voussoir.scale || voussoir.translation || material < 0)
    throw Error('Unsupported front frame for continuous arch ledge');

  const parts = model.parts = [prefix];
  let offset = prefix.length;
  function append(values,type,target,bounds=false) {
    const array = ArrayBuffer.isView(values) ? values : new Float32Array(values);
    const bytes = Buffer.from(array.buffer,array.byteOffset,array.byteLength);
    const width = type==='SCALAR' ? 1 : type==='VEC2' ? 2 : 3;
    const bufferView = doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
    const accessor = {bufferView,componentType:array instanceof Uint16Array ? 5123 : 5126,count:array.length/width,type};
    if(bounds){
      accessor.min = [Infinity,Infinity,Infinity];accessor.max = [-Infinity,-Infinity,-Infinity];
      for(let i=0;i<array.length;i++){
        const a=i%3;
        accessor.min[a]=Math.min(accessor.min[a],array[i]);accessor.max[a]=Math.max(accessor.max[a],array[i]);
      }
    }
    const pad = Buffer.alloc((4-bytes.length%4)%4);
    parts.push(bytes,pad);offset+=bytes.length+pad.length;
    return doc.accessors.push(accessor)-1;
  }

  const variantArch = structuredClone(doc.meshes[voussoir.mesh]);
  const arch = variantArch.primitives[0];
  const original = doc.accessors[arch.attributes.POSITION], view = doc.bufferViews[original.bufferView];
  if (original.componentType !== 5126 || original.type !== 'VEC3' || original.sparse ||
      view.buffer !== 0 || Math.abs(original.max[1]-6.577) > .01)
    throw Error('Unexpected original arch geometry');
  const arches = new Float32Array(original.count*3), hits = targetX.map(()=>0);
  for(let i=0;i<original.count;i++){
    const o=(view.byteOffset??0)+(original.byteOffset??0)+i*(view.byteStride??12);
    const x=prefix.readFloatLE(o),y=prefix.readFloatLE(o+4),z=prefix.readFloatLE(o+8);
    const pin=targetX.findIndex(([a,b])=>x>=a && x<=b);
    // Only the four protrusions above the visible course change. The new solid
    // face is ahead of Z=.64, so the buried end is never a visible clipped face.
    const tuck=pin>=0 && y>tuckY && z>=.399 && z<=.641;
    if(tuck) hits[pin]++;
    arches.set([x,tuck?tuckY:y,z],i*3);
  }
  if(hits.some(n=>n!==12)) throw Error('Expected twelve raised vertices per marked keystone: '+hits.join(','));
  // Leave the original BIN bytes and all other arch attributes/indices intact.
  arch.attributes.POSITION=append(arches,'VEC3',34962,true);
  voussoir.mesh=doc.meshes.push(variantArch)-1;

  const primitives=[];
  for(const [x0,y0,z0,x1,y1,z1] of [
    [-.25,5.80,.36,37.785,6.415,.743],
    [-.25,6.415,.35,37.785,capTop,.781],
  ]) {
    const g = new BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x1+x0)/2,(y1+y0)/2,(z1+z0)/2);
    const p=g.getAttribute('position'), n=g.getAttribute('normal'), uv=[];
    for(let i=0;i<p.count;i++) uv.push(p.getX(i)*.5+n.getX(i)*p.getZ(i)*.5,p.getY(i)*.5+Math.abs(n.getY(i))*p.getZ(i)*.5);
    primitives.push({material,attributes:{
      POSITION:append(p.array,'VEC3',34962,true), NORMAL:append(n.array,'VEC3',34962), TEXCOORD_0:append(uv,'VEC2',34962),
    },indices:append(g.index.array,'SCALAR',34963)});
    g.dispose();
  }
  const name='Entrance arch ledge (four marked tips)';
  const mesh=doc.meshes.push({name,primitives})-1;
  frame.children.push(doc.nodes.push({name,mesh,extras:{barclayArchLedge:{tips:hits.length,top:capTop}}})-1);
  return writeModel(model);
}
