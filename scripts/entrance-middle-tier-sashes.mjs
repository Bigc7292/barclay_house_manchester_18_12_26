import {BoxGeometry} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// The flat middle-tier apertures directly below the left torch, fan rosette,
// and right torch (April 2025 Street View). No changes to glazing or surround.
const BAYS=[
  {name:'left torch',start:51,x:16.63686,columns:3},
  {name:'centre below fan',start:61,x:18.20396,columns:2},
  {name:'right torch',start:71,x:19.77106,columns:3},
];
const LOW=10.438,HIGH=12.428,WIDTH=1.24,STRIDE=36;
const Y1=LOW+(HIGH-LOW)*.23, Y2=LOW+(HIGH-LOW)*.61;
const near=(a,b)=>Math.abs(a-b)<.0002;

function reader({doc,prefix},id,type){
  const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
  const T={5123:Uint16Array,5126:Float32Array}[a.componentType];
  const n={SCALAR:1,VEC3:3}[type];
  if(!T||a.sparse||v.buffer!==0||a.type!==type)throw Error('Unexpected middle-tier window attribute');
  const offset=prefix.byteOffset+(v.byteOffset??0)+(a.byteOffset??0);
  return Array.from({length:a.count},(_,i)=>Array.from(new T(prefix.buffer,offset+i*(v.byteStride??n*T.BYTES_PER_ELEMENT),n)));
}

export function fitMiddleTierWindowSashes(file){
  const model=readModel(file),{doc,prefix}=model;
  const owner=doc.nodes.find(n=>n.name==='Window_03_frame'), mesh=doc.meshes[owner?.mesh], p=mesh?.primitives[0];
  if(mesh?.name!=='HERO_glazing_bar.265'||mesh.primitives.length!==1||
     doc.materials[p.material]?.name!=='Window_frame_black_metal'||
     doc.accessors[p.indices].componentType!==5123||(p.mode??4)!==4||
     Object.keys(p.attributes).sort().join()!=='NORMAL,POSITION')throw Error('Unexpected middle-tier frame mesh');
  const pos=reader(model,p.attributes.POSITION,'VEC3'), normals=reader(model,p.attributes.NORMAL,'VEC3');
  const indices=reader(model,p.indices,'SCALAR').flat();
  if(indices.length!==8856||pos.length!==5904||normals.length!==pos.length)
    throw Error('Middle-tier frame topology changed');
  const omitted=new Set();
  function bounds(box){
    const ids=indices.slice(box*STRIDE,(box+1)*STRIDE);
    if(new Set(ids).size!==24)throw Error('Expected intact rectangular source bar');
    const q=ids.map(j=>pos[j]);
    return [Math.min,Math.max].map(fn=>[0,1,2].map(k=>fn(...q.map(x=>x[k]))));
  }
  for(const b of BAYS){
    for(let j=0;j<7;j++){
      const n=b.start+j,[[x,y,z],[X,Y,Z]]=bounds(n);
      if(!(near(z,.12)&&near(Z,.18)&&(j<3
         ?near(x+.025,b.x+WIDTH*(j+1)/4)&&near(X-x,.05)&&near(y,LOW)&&near(Y,HIGH)
         :near(x,b.x)&&near(X,b.x+WIDTH)&&near(y+.025,LOW+(HIGH-LOW)*(j-2)/5)&&near(Y-y,.05))))
        throw Error('Cannot confidently locate original interior bars at '+b.name);
      omitted.add(n);
    }
    // The two side jambs, original sill rail, glass and wall are deliberately retained.
    const [[jamb],[exteriorJamb]]=bounds(b.start+7), [[sillX,sillY],[sillEnd]]=bounds(b.start+9);
    if(!near(jamb+.04,b.x)||!near(exteriorJamb-.04,b.x)||!near(sillX,b.x)||
       !near(sillEnd,b.x+WIDTH)||!near(sillY,LOW))throw Error('Unexpected aperture perimeter at '+b.name);
  }
  const kept=indices.filter((_,i)=>!omitted.has(Math.floor(i/STRIDE)));
  const nextPos=[],nextNorm=[],nextIndices=[];
  function box(x0,x1,y0,y1,z0,z1){
    const g=new BoxGeometry(x1-x0,y1-y0,z1-z0), v=g.getAttribute('position'), n=g.getAttribute('normal'),offset=nextPos.length/3;
    for(let i=0;i<v.count;i++){
      nextPos.push(v.getX(i)+(x0+x1)/2,v.getY(i)+(y0+y1)/2,v.getZ(i)+(z0+z1)/2);
      nextNorm.push(n.getX(i),n.getY(i),n.getZ(i));
    }
    for(const i of g.index.array)nextIndices.push(i+offset);
    g.dispose();
  }
  for(const b of BAYS){
    const x=b.x,X=x+WIDTH;
    // Thin fixed lights above; shorter lower sash line is visibly deeper.
    // Scale normalized fits to the model opening; these are not surveyed dimensions.
    box(x,X,Y1-.022,Y1+.022,.103,.173);
    box(x,X,Y2-.015,Y2+.015,.108,.178);
    for(let j=1;j<b.columns;j++){
      const u=x+WIDTH*j/b.columns;
      box(u-.015,u+.015,Y1+.022,HIGH,.108,.178);
      box(u-.023,u+.023,LOW+.06,Y1-.022,.101,.162);
    }
  }
  let offset=prefix.length;
  model.parts=[prefix];
  function put(data,type,width,componentType,target,withBounds=false){
    const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength),pad=Buffer.alloc((4-bytes.length%4)%4);
    const bv=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
    model.parts.push(bytes,pad);offset+=bytes.length+pad.length;
    const acc={bufferView:bv,componentType,count:data.length/width,type};
    if(withBounds){
      acc.min=[Infinity,Infinity,Infinity];acc.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<data.length;i++){
        acc.min[i%width]=Math.min(acc.min[i%width],data[i]);acc.max[i%width]=Math.max(acc.max[i%width],data[i]);
      }
    }
    return doc.accessors.push(acc)-1;
  }
  const indexed=d=>put(Uint16Array.from(d),'SCALAR',1,5123,34963);
  owner.mesh=doc.meshes.push({...mesh,primitives:[
    {...p,indices:indexed(kept)},
    {mode:4,material:p.material,indices:indexed(nextIndices),attributes:{
      POSITION:put(Float32Array.from(nextPos),'VEC3',3,5126,34962,true),
      NORMAL:put(Float32Array.from(nextNorm),'VEC3',3,5126,34962),
    }},
  ]})-1;
  return writeModel(model);
}
