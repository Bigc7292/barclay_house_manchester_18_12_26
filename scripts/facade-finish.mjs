import fs from 'node:fs';
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';

const directory = new URL('../assets-handoff/barclay-3d/materials/', import.meta.url);
const stone = /^(Portland_stone|Burmantofts_white_glazed_faience)/;
const rear = /^Concrete_block(?:\.001)?$/;
const glaze = /^Glass_dark/;
const UP = new Vector3(0,1,0);
const clamp01 = x=>Math.max(0,Math.min(1,x));
const smooth = (a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};

// The original mesh and all index/position/normal data stay unchanged.
// Native Maps only accepts core glTF PBR. No runtime shader extensions.
export function addFacadeFinish(doc, source) {
  if (doc.buffers.length!==1 || doc.buffers[0].uri) throw Error('Expected embedded exterior');
  const blocks=[source];let used=source.length;
  function append(bytes,target) {
    const pad=(4-used%4)%4;if(pad){blocks.push(Buffer.alloc(pad));used+=pad;}
    const id=doc.bufferViews.push({buffer:0,byteOffset:used,byteLength:bytes.length,...(target?{target}:{})})-1;
    blocks.push(bytes);used+=bytes.length;return id;
  }
  function floats(values,type,components) {
    const bytes=Buffer.alloc(values.length*4);
    for(let i=0;i<values.length;i++)bytes.writeFloatLE(values[i],i*4);
    return doc.accessors.push({bufferView:append(bytes,34962),componentType:5126,count:values.length/components,type})-1;
  }
  function vectors(index) {
    const a=doc.accessors[index], v=doc.bufferViews[a.bufferView];
    if(a.type!=='VEC3' || a.componentType!==5126 || a.sparse || v.buffer!==0) throw Error('Expected embedded float3 attribute');
    const off=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??12;
    return Array.from({length:a.count},(_,i)=>new Vector3(...[0,4,8].map(k=>source.readFloatLE(off+i*stride+k))));
  }
  doc.images??=[];doc.textures??=[];doc.samplers??=[];
  const sampler=doc.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
  function texture(name, file, mimeType) {
    const bufferView=append(fs.readFileSync(new URL(file,directory)));
    const image=doc.images.push({name,bufferView,mimeType})-1;
    return doc.textures.push({name,source:image,sampler})-1;
  }
  const color=texture('CC0 sandstone · tinted ashlar color','ashlar-color.jpg','image/jpeg');
  const orm=texture('CC0 sandstone · mapped roughness (R neutral)','ashlar-orm.png','image/png');
  const normal=texture('CC0 sandstone · OpenGL tangent normal','ashlar-normal.png','image/png');
  const jointed=texture('Indicative upper ashlar joint pattern','ashlar-jointed.jpg','image/jpeg');
  const render=texture('CC0 stone · neutral rear render approximation','rear-render.jpg','image/jpeg');
  for(const m of doc.materials) {
    if(stone.test(m.name)) {
      m.pbrMetallicRoughness={
        baseColorFactor:[1,1,1,1],baseColorTexture:{index:color},
        metallicFactor:0,roughnessFactor:m.name.startsWith('Burmantofts') ? .92 : 1,
        metallicRoughnessTexture:{index:orm},
      };
      m.normalTexture={index:normal,scale:.28};
    } else if(rear.test(m.name)) {
      // Contractor photos show pale rendered rear elevations, not the dark
      // coarse-block texture in the source. Approximate the finish, keep shape.
      const base=m.name.endsWith('.001')?[.83,.84,.85,1]:[1,1,1,1];
      m.pbrMetallicRoughness={baseColorFactor:base,baseColorTexture:{index:render},metallicFactor:0,roughnessFactor:.84};
      delete m.normalTexture;
    } else if(glaze.test(m.name)) {
      // Opaque exterior-only reflection approximation, not a transparent window view.
      m.pbrMetallicRoughness={baseColorFactor:[.105,.143,.165,1],roughnessFactor:.21,metallicFactor:0};
      m.alphaMode='OPAQUE';delete m.alphaCutoff;
    } else if(m.name.startsWith('Window_frame_black_metal')) {
      m.pbrMetallicRoughness={baseColorFactor:[.025,.029,.030,1],metallicFactor:0,roughnessFactor:.46};
    } else if(m.name.startsWith('Rustication_channel')) {
      m.pbrMetallicRoughness={baseColorFactor:[.20,.176,.145,1],metallicFactor:0,roughnessFactor:.9};
    }
  }
  const originalUpper=doc.materials.find(m=>m.name.startsWith('Burmantofts_white_glazed_faience'));
  const jointMat=structuredClone(originalUpper);
  jointMat.name=originalUpper.name+' / indicative ashlar joints';
  jointMat.pbrMetallicRoughness.baseColorTexture={index:jointed};
  const jointMaterial=doc.materials.push(jointMat)-1;
  function worldFor(node) {
    const local=node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(
      new Vector3(...(node.translation??[0,0,0])),new Quaternion(...(node.rotation??[0,0,0,1])),new Vector3(...(node.scale??[1,1,1])));
    const parent=doc.nodes.find(n=>n.children?.includes(doc.nodes.indexOf(node)));
    return parent?worldFor(parent).multiply(local):local;
  }
  const body=doc.nodes.find(n=>n.name==='HERO_body');
  const roofIndex=doc.materials.findIndex(m=>m.name.startsWith('Roof'));
  const roof=doc.meshes[body.mesh].primitives.find(p=>p.material===roofIndex);
  const [a,b]=vectors(roof.attributes.POSITION);
  // Body is registered at the project origin, with units in metres.
  const east=b.clone().sub(a).setY(0).normalize();
  const north=new Vector3(east.z,0,-east.x);

  function selectIndices(accessorIndex) {
    const a=doc.accessors[accessorIndex],v=doc.bufferViews[a.bufferView];
    if(a.type!=='SCALAR'||![5123,5125].includes(a.componentType)||a.sparse)throw Error('Unexpected front-panel index format');
    const bytes=a.componentType===5123?2:4;
    const start=(v.byteOffset??0)+(a.byteOffset??0);
    return {bytes,type:a.componentType,values:Array.from({length:a.count},(_,i)=>bytes===2?source.readUInt16LE(start+i*bytes):source.readUInt32LE(start+i*bytes))};
  }
  function appendIndices(values,bytes,type) {
    const data=Buffer.alloc(values.length*bytes);
    values.forEach((n,i)=>bytes===2?data.writeUInt16LE(n,i*bytes):data.writeUInt32LE(n,i*bytes));
    return doc.accessors.push({bufferView:append(data,34963),componentType:type,count:values.length,type:'SCALAR'})-1;
  }
  const seen=new Set();
  for(const node of doc.nodes) {
    if(node.mesh==null)continue;
    let mesh=doc.meshes[node.mesh];
    if(!mesh.primitives.some(p=>stone.test(doc.materials[p.material]?.name??'')||rear.test(doc.materials[p.material]?.name??'')||glaze.test(doc.materials[p.material]?.name??'')))continue;
    // The baked geographic weathering must not be shared by differently placed instances.
    if(seen.has(node.mesh)) {
      mesh=structuredClone(mesh);node.mesh=doc.meshes.push(mesh)-1;
    }
    seen.add(node.mesh);
    const world=worldFor(node),inv=world.clone().invert();
    const nm=new Matrix3().getNormalMatrix(world);

    const additional=[];
    for(const p of mesh.primitives) {
      const mat=doc.materials[p.material]; if(!mat||(!stone.test(mat.name)&&!rear.test(mat.name)&&!glaze.test(mat.name))) continue;
      const points=vectors(p.attributes.POSITION), normals=vectors(p.attributes.NORMAL);
      const colors=[],uvs=[],tangents=[];
      for(let i=0;i<points.length;i++) {
        const position=points[i].clone().applyMatrix4(world), ln=normals[i].clone().normalize(), n=ln.clone().applyMatrix3(nm).normalize();
        const x=position.dot(east), z=position.dot(north), y=position.y;
        if(stone.test(mat.name)||rear.test(mat.name)) {
          let u= east,v=UP;
          if(Math.abs(n.y)>.72){u=east;v=north;}
          else if(Math.abs(n.dot(east))>Math.abs(n.dot(north))){u=north;v=UP;}
          uvs.push(position.dot(u)/2,position.dot(v)/2);
          // Author tangent frames; normal maps are ordinary core glTF PBR.
          const t=u.clone().transformDirection(inv);t.addScaledVector(ln,-t.dot(ln));
          if(t.lengthSq()<1e-8)throw Error('Invalid façade tangent');
          t.normalize();
          const vb=v.clone().transformDirection(inv);
          const sign=ln.clone().cross(t).dot(vb)>=0?1:-1;
          tangents.push(t.x,t.y,t.z,sign);

          // Restrained, low-frequency variations. These are artistic dirt masks,
          // not a claim to have captured exact real-world stains.
          const macro=.5+.25*Math.sin(x*.91+z*.57)+.25*Math.sin(y*1.31-z*.22);
          const damp=(1-smooth(.10,1.15,y))*(.55+.45*macro);
          const under=smooth(.12,.72,-n.y);
          const grain=.5+.5*Math.sin(x*2.65+z*.36+Math.cos(y*.33));
          const streak=.05*Math.pow(grain,6)*(1-smooth(0,1,Math.max(0,n.y)));
          const shade=clamp01(1-(rear.test(mat.name) ? .055:.10)*macro-.23*damp-.12*under-streak);
          colors.push(shade,shade*(1-.03*damp),shade*(1-.06*damp));
        } else {
          // Gentle variation in apparent glazing rather than identical black panes.
          const variation=.5+.5*Math.sin(Math.floor(x/1.5)*1.99+Math.floor(y/3.1)*2.32+Math.floor(z/1.6)*.71);
          const light=.64+.36*variation;
          colors.push(light,light,light);
        }
      }
      if(stone.test(mat.name)||rear.test(mat.name)) {
        p.attributes.TEXCOORD_0=floats(uvs,'VEC2',2);
        if(stone.test(mat.name))p.attributes.TANGENT=floats(tangents,'VEC4',4);
      }
      p.attributes.COLOR_0=floats(colors,'VEC3',3);
      // This source node intentionally combines flat backing panels and ornament.
      // Partition only coplanar street-facing planes at the verified local depths.
      // The original triangles and all their vertex positions stay in the export.
      if(node.name==='HERO_RB_cartouche' && mat.name.startsWith('Burmantofts')) {
        const idx=selectIndices(p.indices),flat=[],detail=[];
        for(let i=0;i<idx.values.length;i+=3) {
          const tri=idx.values.slice(i,i+3);
          const zs=tri.map(k=>points[k].z);
          const depth=(zs[0]+zs[1]+zs[2])/3;
          const backing=tri.every(k=>normals[k].z>.90)
            && Math.max(...zs)-Math.min(...zs)<.006
            && [0.12,0.40].some(value=>Math.abs(depth-value)<.006);
          (backing?flat:detail).push(...tri);
        }
        if(flat.length===0||detail.length===0)throw Error('Review upper backing-panel partition');
        const attrs={...p.attributes};
        const mode=p.mode;
        p.indices=appendIndices(detail,idx.bytes,idx.type);
        additional.push({attributes:attrs,material:jointMaterial,indices:appendIndices(flat,idx.bytes,idx.type),...(mode!==undefined?{mode}:{})});
      }
    }
    mesh.primitives.push(...additional);
  }
  doc.buffers[0].byteLength=used;
  const pad=(4-used%4)%4;if(pad)blocks.push(Buffer.alloc(pad));
  return Buffer.concat(blocks);
}
