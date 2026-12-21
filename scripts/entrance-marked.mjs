import {BoxGeometry,Matrix4,Quaternion,SphereGeometry,Vector3} from 'three';

const TYPES={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const WIDTH={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const X=18.768;
const visibility=(min,max)=>({min,max});
const box=(x0,y0,z0,x1,y1,z1)=>[[x0,x1],[y0,y1],[z0,z1]];

export function readModel(file){
  const end=20+file.readUInt32LE(12);
  if(file.readUInt32LE(end+4)!==0x004e4942 || end+8+file.readUInt32LE(end)!==file.length)throw Error('Expected single BIN chunk');
  return {doc:JSON.parse(file.toString('utf8',20,end)),prefix:file.subarray(end+8),file,end};
}
export function writeModel(model){
  const {doc,file,end}=model, parts=model.parts??[model.prefix], bytes=parts.reduce((n,b)=>n+b.length,0);
  doc.buffers[0].byteLength=bytes;
  const json=Buffer.from(JSON.stringify(doc)),aligned=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const head=Buffer.from(file.subarray(0,20)), bin=Buffer.from(file.subarray(end,end+8));
  head.writeUInt32LE(28+aligned.length+bytes,8);head.writeUInt32LE(aligned.length,12);bin.writeUInt32LE(bytes,0);
  return Buffer.concat([head,aligned,bin,...parts]);
}
function createEditor(model){
  const {doc,prefix}=model, parts=model.parts=[prefix];
  let written=prefix.length;
  function read(id){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],T=TYPES[a.componentType],w=WIDTH[a.type];
    if(!T||!w||a.sparse)throw Error('Unsupported entrance source attribute');
    const o=prefix.byteOffset+(v.byteOffset??0)+(a.byteOffset??0);
    return Array.from({length:a.count},(_,i)=>Array.from(new T(prefix.buffer,o+i*(v.byteStride??(w*T.BYTES_PER_ELEMENT)),w)));
  }
  function write(array,spec){
    const {componentType,type,target,normalized}=spec;
    const values=type==='SCALAR'?array:array.flat();
    const cast=new TYPES[componentType](componentType===5126?values:values.map(Math.round));
    const bytes=Buffer.from(cast.buffer);
    const pad=Buffer.alloc((4-bytes.length%4)%4);
    const bufferView=doc.bufferViews.push({buffer:0,byteOffset:written,byteLength:bytes.length,target})-1;
    parts.push(bytes,pad);written+=bytes.length+pad.length;
    const mm=spec.bounds?visibility([0,1,2].map(k=>Math.min(...array.map(v=>v[k]))),
      [0,1,2].map(k=>Math.max(...array.map(v=>v[k])))):{};
    return doc.accessors.push({bufferView,componentType,count:array.length,type,...(normalized?{normalized}:{}),...mm})-1;
  }
  const matrices=new Map();
  function visit(index,parent){
    const n=doc.nodes[index];
    const m=parent.clone().multiply(n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(
      new Vector3(...(n.translation??[])),new Quaternion(...(n.rotation??[])),new Vector3(...(n.scale??[1,1,1]))));
    matrices.set(index,m);
    for(const c of n.children??[])visit(c,m);
  }
  for(const i of doc.scenes[doc.scene??0].nodes)visit(i,new Matrix4());
  const frame=doc.nodes.findIndex(n=>n.name==='HERO_front_frame');
  if(frame===-1)throw Error('Missing entrance model frame');
  const frameMatrix=matrices.get(frame), inv=frameMatrix.clone().invert();
  function clipNode(names,limits){
    const matched=[];
    for(const [i,world] of matrices){
      const n=doc.nodes[i],m=doc.meshes[n.mesh];
      if(!m || !names.includes(n.name))continue;
      const toFrame=inv.clone().multiply(world), before=m.primitives, next=[];
      let changed=false;
      for(const primitive of before){
        if(primitive.mode!==undefined&&primitive.mode!==4)throw Error('Unexpected doorway topology');
        const fields=Object.keys(primitive.attributes), pIndex=fields.indexOf('POSITION');
        const arrays=fields.map(k=>read(primitive.attributes[k]));
        const points=arrays[pIndex].map(v=>new Vector3(...v).applyMatrix4(toFrame).toArray());
        const source=read(primitive.indices).map(v=>v[0]), result=[];
        let touched=false;
        const lerp=(a,b,t)=>({p:a.p.map((x,j)=>x+t*(b.p[j]-x)),v:a.v.map((v,j)=>v.map((x,k)=>x+t*(b.v[j][k]-x)))});
        function slice(poly,axis,at,sign){
          const inside=[],outside=[];
          for(let j=0;j<poly.length;j++){
            const a=poly[j],b=poly[(j+1)%poly.length],u=(a.p[axis]-at)*sign,v=(b.p[axis]-at)*sign;
            (u>=-1e-7?inside:outside).push(a);
            if((u<-1e-7&&v>=-1e-7)||(u>=-1e-7&&v<-1e-7)){
              const p=lerp(a,b,u/(u-v));
              inside.push(p);outside.push(p);
            }
          }
          return [inside,outside];
        }
        for(let j=0;j<source.length;j+=3){
          const ids=source.slice(j,j+3), tri=ids.map(k=>points[k]);
          if(limits.some(([lo,hi],axis)=>tri.every(v=>v[axis]<=lo+1e-7)||tri.every(v=>v[axis]>=hi-1e-7))){
            result.push(...ids);continue;
          }
          let poly=ids.map(id=>({id,p:points[id],v:arrays.map(a=>a[id])}));
          const fragments=[];
          for(let k=0;k<3&&poly.length>=3;k++){
            for(const [at,sign] of [[limits[k][0],1],[limits[k][1],-1]]){
              const [inside,outside]=slice(poly,k,at,sign); if(outside.length>=3)fragments.push(outside);
              poly=inside;if(poly.length<3)break;
            }
          }
          if(poly.length<3){result.push(...ids);continue;}
          touched=true;
          for(const fragment of fragments){
            const corners=fragment.map(v=>{
              if(v.id!==undefined)return v.id;
              const id=arrays[0].length;
              arrays.forEach((a,k)=>a.push(v.v[k]));return id;
            });
            for(let k=1;k<corners.length-1;k++)result.push(corners[0],corners[k],corners[k+1]);
          }
        }
        if(!touched){next.push(primitive);continue;}
        changed=true;
        if(!result.length)continue;
        const edited={...primitive,attributes:{}};
        fields.forEach((field,j)=>{
          const original=doc.accessors[primitive.attributes[field]];
          edited.attributes[field]=write(arrays[j],{...original,target:34962,bounds:field==='POSITION'});
        });
        edited.indices=write(result,{type:'SCALAR',componentType:arrays[0].length>65535?5125:5123,target:34963});
        next.push(edited);
      }
      if(!changed)continue;
      matched.push(n.name);
      if(!next.length)delete n.mesh;
      else n.mesh=doc.meshes.push({...m,primitives:next})-1;
    }
    return matched;
  }
  function appendGeometry(groups,name){
    const primitives=[];
    for(const group of groups.values()){
      const material=doc.materials.push({name:group.name,pbrMetallicRoughness:{
        baseColorFactor:group.color,metallicFactor:group.metal??0,roughnessFactor:group.roughness??.83}})-1;
      const attributes={
        POSITION:write(group.p,{type:'VEC3',componentType:5126,target:34962,bounds:true}),
        NORMAL:write(group.n,{type:'VEC3',componentType:5126,target:34962}),
      };
      const indices=write(group.i,{type:'SCALAR',componentType:group.p.length>65535?5125:5123,target:34963});
      primitives.push({attributes,indices,material});
    }
    const mesh=doc.meshes.push({name,primitives})-1;
    doc.scenes[doc.scene??0].nodes.push(doc.nodes.push({name,mesh,matrix:frameMatrix.toArray()})-1);
  }
  return {clipNode,appendGeometry};
}

function geometry(historic){
  const groups=new Map(),Y=new Vector3(0,1,0);
  const palette={
    stone:['Portland stone entrance profiles',[.57,.53,.45,1]],
    relief:['Portland stone carved entrance relief',[.54,.49,.40,1]],
    ground:['Portland stone threshold, weathered',[.30,.28,.23,1]],
    lead:['Tarnished glazing-came metal',[.26,.235,.18,1],.43],
    dark:['Entrance recess, in shadow',[.085,.073,.057,1]],
    warm:['Entrance plaster within recess',[.24,.20,.15,1]],
    tread:['Historic stone stair visual proxy',[.17,.145,.115,1]],
  };
  function part(mat,g,t,orient,scale){
    if(!groups.has(mat)){
      const [name,color,metal]=palette[mat];groups.set(mat,{name,color,metal,p:[],n:[],i:[]});
    }
    const a=groups.get(mat),o=a.p.length,p=g.attributes.position,n=g.attributes.normal;
    for(let j=0;j<p.count;j++){
      const v=new Vector3().fromBufferAttribute(p,j),u=new Vector3().fromBufferAttribute(n,j);
      if(scale){v.multiply(scale);u.divide(scale).normalize();}
      if(orient){v.applyQuaternion(orient);u.applyQuaternion(orient);}
      a.p.push(v.add(t).toArray());a.n.push(u.toArray());
    }
    for(let j=0;j<g.index.count;j++)a.i.push(o+g.index.getX(j));
    g.dispose();
  }
  function block(mat,x,y,z,w,h,d,orient){
    part(mat,new BoxGeometry(w,h,d),new Vector3(x,y,z),orient);
  }
  function link(mat,aa,bb,w,d=w){
    const a=new Vector3(...aa),b=new Vector3(...bb),q=b.clone().sub(a);
    block(mat,...a.lerp(b,.5).toArray(),w,q.length(),d,new Quaternion().setFromUnitVectors(Y,q.normalize()));
  }
  function bead(mat,x,y,z,w,h,d,angle=0){
    part(mat,new SphereGeometry(1,9,7),new Vector3(x,y,z),new Quaternion().setFromAxisAngle(new Vector3(0,0,1),angle),
      new Vector3(w/2,h/2,d/2));
  }
  function curl(cx,cy,z,r,hand){
    let prev;
    for(let k=0;k<=16;k++){
      const t=k/16,a=.3+t*5.35,rr=r*(1-t*.92),p=[cx+hand*rr*Math.cos(a),cy+rr*Math.sin(a),z];
      if(prev)link('relief',prev,p,.024,.027);
      prev=p;
    }
  }
  // Four stepped lines define the dressing of the fanlight, separate from the
  // frieze lintel under it. Keep the current glass and near door opening intact.
  for(const [y,w,z,h,d] of [[5.072,2.23,1.227,.033,.038],[5.163,2.19,1.227,.030,.036],
    [3.663,2.65,.56,.061,.142],[3.724,2.47,.49,.043,.09]])block('stone',X,y,z,w,h,d);
  for(const side of [-1,1]){
    const s=x=>X+side*x;
    block('stone',s(1.215),4.30,.492,.087,1.125,.13);
    block('stone',s(1.286),4.30,.575,.067,1.21,.14);
    for(let k=0;k<16;k++)block('relief',s(1.289),3.804+k*.061,.665,.036,.017,.018);
    // Visually recessed jambs and outer carved foliage strap, not painted lines.
    block('stone',s(1.167),1.73,.263,.079,3.26,.205);
    block('stone',s(1.247),1.74,.493,.083,3.28,.214);
    block('stone',s(1.354),1.74,.784,.104,3.28,.258);
    block('relief',s(1.436),1.73,1.079,.083,3.25,.232);
    for(let k=0;k<8;k++){
      const y=.44+k*.358,x=s(1.44),z=1.207;
      link('relief',[x-.043,y-.105,z],[x+.046,y+.092,z],.024);
      bead('relief',x+side*.04,y+.053,z+.014,.096,.117,.044,side*-.65);
      bead('relief',x-side*.047,y+.014,z+.014,.094,.107,.047,side*.60);
    }
    // Pink annotated pillar locations: stepped pilaster, carved cap and pendant.
    const p=s(1.725),pZ=1.047;
    block('stone',p,2.56,pZ,.219,4.38,.275);
    block('stone',p,1.83,pZ+.14,.148,2.63,.068);
    block('stone',p,3.99,pZ+.14,.149,.63,.071);
    for(const y of [3.46,3.67,4.38,4.62]){
      block('stone',p,y,pZ+.067,.249,.068,.226);
    }
    block('relief',p,4.84,pZ+.128,.234,.47,.236);
    bead('relief',p,4.88,1.293,.189,.244,.136);
    bead('relief',p,4.804,1.312,.113,.104,.098);
    for(const j of [-1,1]){
      curl(p+j*.072,4.9,1.36,.076,j);
      bead('relief',p+j*.065,4.778,1.29,.099,.172,.08,j*.3);
      bead('relief',p+j*.07,3.46,1.263,.078,.20,.086,j*.2);
    }
    bead('relief',p,3.37,1.297,.097,.205,.118);
    bead('relief',p,3.29,1.271,.083,.085,.078);
    for(let k=0;k<4;k++){
      const y=.53+k*.71;
      bead('relief',p+side*.030,y,1.224,.085,.124,.030,-side*.66);
      bead('relief',p-side*.031,y+.10,1.225,.073,.113,.032,side*.58);
    }
    block('ground',s(1.455),.17,.86,.36,.30,.43);
  }
  // Short carved lintel band above the inscription (not on top of the glyphs).
  for(let k=0;k<13;k++){
    const x=X-1.12+k*.186,y=3.638;
    bead('relief',x,y,.661,.128,.033,.038,k%2?-.26:.26);
  }
  block('ground',X,.036,.465,2.44,.072,.64);
  if(historic){
    const gl=17.733,gr=19.8,gb=3.80,gt=4.77,z=.371;
    for(const y of [gb,4.106,4.492,gt])link('lead',[gl,y,z],[gr,y,z],.024,.026);
    for(let k=0;k<=4;k++){
      const x=gl+(gr-gl)*k/4;
      link('lead',[x,gb,z],[x,gt,z],.028,.027);
      if(k===4)continue;
      const dx=(gr-gl)/4,l=x+.039,r=x+dx-.039,m=(l+r)/2;
      const points=[[l,4.30,z],[m,4.50,z],[r,4.30,z],[m,4.10,z],[l,4.30,z]];
      for(let j=0;j<4;j++)link('lead',points[j],points[j+1],.016,.016);
    }
    // Open historical reference: continuous internal cheeks, a lit near sill,
    // a dark rear landing. Fit only to visible perspective; not a measured stair.
    for(const side of [-1,1]){
      block('warm',X+side*1.055,1.66,-1.43,.16,3.26,3.02);
      block('dark',X+side*1.087,1.64,-2.835,.17,3.28,.56);
    }
    block('dark',X,3.321,-1.413,2.15,.14,3.16);
    block('dark',X,1.66,-3.14,2.19,3.32,.10);
    block('ground',X,.117,.36,2.09,.09,.37);
    block('ground',X,.19,.055,2.03,.11,.28);
    for(let i=0;i<10;i++){
      const z=-.10-i*.254,y=.26+i*.142;
      block('tread',X,y-.059,z,1.92,.149,.278);
      block('ground',X,y+.021,z+.121,1.91,.028,.035);
    }
    block('dark',X,1.46,-2.80,1.94,.11,.43);
    block('dark',X,-.025,-1.41,2.17,.08,3.01);
  }
  return groups;
}

export function appendMarkedEntrance(file,historic=false) {
  const model=readModel(file), editor=createEditor(model);
  let cut=[];
  if(historic){
    cut=editor.clipNode(['HERO_body','HERO_cornice','Heritage Window_frame_black_metal',
      'Door_entrance_L_leaf','Door_entrance_R_leaf','Heritage Door_dark.001','Heritage Aged brass','Floor_01'],
      box(17.58,.00,-3.25,19.96,3.403,.44));
    if(!cut.includes('HERO_body')||!cut.includes('Door_entrance_L_leaf')||!cut.includes('Door_entrance_R_leaf')||!cut.includes('Floor_01')) {
      throw Error('Historical door opening not verified in the source GLB');
    }
  }
  editor.appendGeometry(geometry(historic), historic?'EntranceMarkedHistorical':'EntranceMarkedCurrent');
  const scene=model.doc.scenes[model.doc.scene??0];
  scene.extras={...(scene.extras??{}),barclayMarkedEntrance:historic?'historic':'current',localPortalChanges:cut};
  return writeModel(model);
}

export function withBakedCounts(file,counts){
  const model=readModel(file), scene=model.doc.scenes[model.doc.scene??0];
  if(!scene.extras?.barclayMarkedEntrance)throw Error('Not an entrance variant');
  scene.extras.entranceAoCounts=counts;
  return writeModel(model);
}
