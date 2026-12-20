import {deflateSync} from 'node:zlib';
import {Matrix4, Quaternion, Vector3} from 'three';
import {buildPlanEnclosure} from './plan-enclosure.mjs';

// A compact, deterministic PNG for core glTF. The aerial photos inform the
// materials, not a measured layout. No reference pixels enter the export.
function png(size, sample) {
  const crcTable = Array.from({length:256}, (_, n) => {
    for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function chunk(type, bytes) {
    const body=Buffer.concat([Buffer.from(type),bytes]);
    let crc=0xffffffff;
    for (const value of body) crc=(crc>>>8)^crcTable[(crc^value)&255];
    const out=Buffer.alloc(body.length+8);
    out.writeUInt32BE(bytes.length);body.copy(out,4);
    out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);
    return out;
  }
  const header=Buffer.alloc(13);
  header.writeUInt32BE(size);header.writeUInt32BE(size,4);
  header[8]=8;header[9]=2; // RGB8
  const stride=1+size*3;
  const raw=Buffer.alloc(size*stride);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const value=Math.max(0,Math.min(255,Math.round(sample(x,y,size))));
    raw.fill(value,y*stride+1+3*x,y*stride+4+3*x);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}

export function addRoofFinish(doc, source, roofIndex, enclosureIndex, enclosure) {
  if (doc.buffers.length!==1 || doc.buffers[0].uri) throw Error('Expected embedded GLB data');
  const blocks=[source];
  let used=source.length;
  function append(bytes,target) {
    const pad=(4-used%4)%4;
    if (pad) {blocks.push(Buffer.alloc(pad));used+=pad;}
    const view={buffer:0,byteOffset:used,byteLength:bytes.length};
    if (target) view.target=target;
    blocks.push(bytes);used+=bytes.length;
    return doc.bufferViews.push(view)-1;
  }
  doc.images??=[];doc.textures??=[];doc.samplers??=[];
  const sampler=doc.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
  function texture(name, sample) {
    const bufferView=append(png(128,sample));
    const index=doc.images.push({name,bufferView,mimeType:'image/png'})-1;
    return doc.textures.push({name,source:index,sampler})-1;
  }
  const seamTexture=texture('Indicative welded lead-grey membrane', (x,y) => {
    const roll=x%64;
    const lap=(y+(x>=64?64:0))%128;
    return (roll<2 || lap<2 ? 212 : roll===2 || lap===2 ? 251 : 242)
      + ((x*17+y*31+(x^y)*13)%9)-4;
  });
  const claddingTexture=texture('Indicative dark enclosure ribbing', (x,y) => {
    // Lower half of the atlas is plain for the enclosure cap.
    if (y>=64) return 245;
    return (x<7 || x>122) ? 155 : 220+25*Math.sin(Math.PI*x/128);
  });
  doc.materials[roofIndex].pbrMetallicRoughness.baseColorTexture={index:seamTexture};
  doc.materials[enclosureIndex].pbrMetallicRoughness.baseColorTexture={index:claddingTexture};

  function vector(accessorIndex) {
    const a=doc.accessors[accessorIndex], v=doc.bufferViews[a.bufferView];
    if (a.type!=='VEC3' || a.componentType!==5126 || a.sparse || v.buffer!==0) {
      throw Error('Expected embedded float3 position or normal');
    }
    const offset=(v.byteOffset??0)+(a.byteOffset??0), stride=v.byteStride??12;
    return {count:a.count,get(i,j){return source.readFloatLE(offset+i*stride+j*4);}};
  }
  const legacy = doc.meshes[enclosure.mesh];
  if (legacy.primitives.length!==1 || doc.nodes.some(node=>node!==enclosure && node.mesh===enclosure.mesh)
      || enclosure.translation || enclosure.rotation || enclosure.scale) {
    throw Error('Unexpected shared or transformed enclosure mesh');
  }
  const body=doc.nodes.find(n=>n.name==='HERO_body');
  const roof=doc.meshes[body.mesh].primitives.find(p=>p.material===roofIndex);
  const corners=vector(roof.attributes.POSITION);
  const outline=Array.from({length:corners.count}, (_,i)=>[0,1,2].map(j=>corners.get(i,j)));
  function worldMatrix(node) {
    const local=node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(
      new Vector3(...(node.translation??[0,0,0])),
      new Quaternion(...(node.rotation??[0,0,0,1])),
      new Vector3(...(node.scale??[1,1,1])),
    );
    const index=doc.nodes.indexOf(node);
    const parent=doc.nodes.find(n=>n.children?.includes(index));
    return parent ? worldMatrix(parent).multiply(local) : local;
  }
  const roofToEnclosure=worldMatrix(enclosure).invert().multiply(worldMatrix(body));
  const geometry=buildPlanEnclosure(outline,roofToEnclosure,doc.accessors[legacy.primitives[0].attributes.POSITION]);
  function floats(values, type, dimensions, bounds=false) {
    const bytes=Buffer.alloc(values.length*4);
    for(let i=0;i<values.length;i++) bytes.writeFloatLE(values[i],i*4);
    const a={bufferView:append(bytes,34962),componentType:5126,count:values.length/dimensions,type};
    if(bounds) {
      a.min=[Infinity,Infinity,Infinity];
      a.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<values.length;i++) {
        a.min[i%3]=Math.min(a.min[i%3],values[i]);
        a.max[i%3]=Math.max(a.max[i%3],values[i]);
      }
    }
    return doc.accessors.push(a)-1;
  }
  const positions=geometry.attributes.position.array, normals=geometry.attributes.normal.array;
  const enclosureUv=[];
  for(let i=0;i<positions.length;i+=3) {
    const u=(Math.abs(normals[i])>Math.abs(normals[i+2])?positions[i+2]:positions[i])/.42;
    enclosureUv.push(u,Math.abs(normals[i+1])>.7 ? .75 : .25);
  }
  legacy.primitives=[{material:enclosureIndex,attributes:{
    POSITION:floats(positions,'VEC3',3,true), NORMAL:floats(normals,'VEC3',3),
    TEXCOORD_0:floats(enclosureUv,'VEC2',2)
  }}];
  geometry.dispose();

  for (const mesh of doc.meshes) for (const p of mesh.primitives) {
    if (p.material!==roofIndex) continue;
    const position=vector(p.attributes.POSITION);
    const result=Buffer.alloc(position.count*8);
    for (let i=0;i<position.count;i++){
      result.writeFloatLE(position.get(i,0)/3.7,i*8);
      result.writeFloatLE(position.get(i,2)/6,i*8+4);
    }
    // Preserve the original UV sets used by other materials.
    p.attributes.TEXCOORD_0=doc.accessors.push({bufferView:append(result,34962),
      componentType:5126,count:position.count,type:'VEC2'})-1;
  }
  doc.buffers[0].byteLength=used;
  const endPad=(4-used%4)%4;
  if(endPad)blocks.push(Buffer.alloc(endPad));
  return Buffer.concat(blocks);
}
