import {BufferAttribute,BufferGeometry,Matrix4,Quaternion,Vector3} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// April 2025 street image and full frontage show matching slender, continuous
// piers immediately flanking the central window stack, unlike the misplaced
// broad right pier in the reference GLB. Fits below are model coordinates, not
// site dimensions; only shallow macro-fluting is asserted by the photos.
const A=.9969/Math.hypot(.9969,.0783),B=.0783/Math.hypot(.9969,.0783);
const U=new Vector3(A,0,B),N=new Vector3(-B,0,A);
const BAYS=[
  {name:'HERO_central_pilaster_left',centre:-5.72125,gap:[-5.88465,-5.55785]},
  {name:'HERO_central_pilaster_right',centre:-4.15425,gap:[-4.31765,-3.99085]}
];
// Depths remain behind the original right pilaster/cap face. Side returns root
// into the existing faience panel; the shaft runs across all three window rows.
const PROFILE=[
  [5.763,.143,12.453,false],[5.790,.146,12.475,false],[5.858,.146,12.475,false],
  [5.892,.132,12.452,false],[5.954,.132,12.442,false],[6.003,.109,12.427,true],
  [15.425,.109,12.427,true],[15.479,.125,12.448,false],[15.523,.126,12.456,false],
  [15.549,.142,12.481,false],[15.638,.142,12.481,false],[15.671,.148,12.496,false],
  [15.728,.148,12.496,false],[15.751,.141,12.478,false]
];

function shaft({centre,gap}){
  const positions=[],faces=[];
  const add=(x,y,d)=>{
    const u=centre+x;
    if(u<=gap[0]+.01||u>=gap[1]-.01)throw Error('Central pier overlaps existing opening');
    return positions.push([A*u-B*d,y,B*u+A*d])-1;
  };
  const rings=PROFILE.map(([y,w,d,fluted])=>{
    // A bevel and three shallow rounded flute facets, not details borrowed
    // from an unrelated stone column. Common ring count keeps continuity.
    const facets=[[-.88,0],[-.70,0],[-.56,0],[-.45,-1],[-.34,0],
      [-.14,0],[0,-1],[.14,0],[.34,0],[.45,-1],[.56,0],[.70,0],[.88,0]];
    const front=facets.map(([x,z])=>add(w*x,y,d+(fluted?z*.016:0)));
    return [add(-w,y,12.270),add(-w,y,d-.020),...front,add(w,y,d-.020),add(w,y,12.270)];
  });
  const n=rings[0].length;
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
    const j=(i+1)%n,a=rings[k],b=rings[k+1];
    faces.push([a[i],a[j],b[j]],[a[i],b[j],b[i]]);
  }
  const low=add(0,PROFILE[0][0],12.36),high=add(0,PROFILE.at(-1)[0],12.36);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;faces.push([low,rings[0][j],rings[0][i]],[high,rings.at(-1)[i],rings.at(-1)[j]]);
  }
  let volume=0;const centrePoint=new Vector3(...positions[low]);
  for(const tri of faces){
    const [a,b,c]=tri.map(i=>new Vector3(...positions[i]).sub(centrePoint));
    if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-17)throw Error('Degenerate central pier');
    volume+=a.dot(b.cross(c));
  }
  if(Math.abs(volume)<1e-10)throw Error('Unoriented central pier');
  if(volume<0)for(const tri of faces)tri.reverse();
  const pos=Float32Array.from(positions.flat()),idx=Uint16Array.from(faces.flat());
  const g=new BufferGeometry().setAttribute('position',new BufferAttribute(pos,3));
  g.setIndex(new BufferAttribute(idx,1));g.computeVertexNormals();
  const normal=g.getAttribute('normal').array, tangent=new Float32Array(positions.length*4);
  for(let i=0;i<positions.length;i++){
    const n=new Vector3().fromArray(normal,i*3),t=U.clone().addScaledVector(n,-n.dot(U));
    if(t.lengthSq()<1e-9)t.set(0,1,0).addScaledVector(n,-n.y);
    tangent.set([...t.normalize().toArray(),1],4*i);
  }
  return {pos,idx,normal,tangent,uv:Float32Array.from(positions.flatMap(([x,y,z])=>[(A*x+B*z)/2,y/2]))};
}

export function appendCentralPilasters(file){
  const model=readModel(file),{doc,prefix}=model,scene=doc.scenes[doc.scene??0];
  if(doc.buffers.length!==1||doc.buffers[0].uri||prefix.length%4)throw Error('Expected aligned central pilaster input');
  if(doc.nodes.some(n=>BAYS.some(b=>b.name===n.name)))throw Error('Central pilasters already appended');
  let source,transform;
  function visit(i,parent){
    const n=doc.nodes[i],m=parent.clone().multiply(n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(
      new Vector3(...(n.translation??[])),new Quaternion(...(n.rotation??[])),new Vector3(...(n.scale??[1,1,1]))));
    if(n.name==='HERO_RB_cartouche'){
      if(source)throw Error('Duplicate façade carriage');
      source=n;transform=m;
    }
    for(const j of n.children??[])visit(j,m);
  }
  for(const i of scene.nodes)visit(i,new Matrix4());
  const mesh=doc.meshes[source?.mesh];
  if(!mesh||mesh.primitives.length!==2)throw Error('Missing central pilaster source');
  const [p,secondary]=mesh.primitives,material=p.material;
  if(doc.materials[material]?.name!=='Burmantofts_white_glazed_faience.001'||(p.mode??4)!==4)
    throw Error('Unexpected central pilaster material/topology');

  function read(id,type,types,width){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    const T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(a.type!==type||!types.includes(a.componentType)||v.buffer!==0||a.sparse)throw Error('Invalid pier accessor');
    const stride=v.byteStride??T.BYTES_PER_ELEMENT*width,start=prefix.byteOffset+(v.byteOffset??0)+(a.byteOffset??0);
    return Array.from({length:a.count},(_,i)=>new T(prefix.buffer,start+i*stride,width));
  }
  const points=read(p.attributes.POSITION,'VEC3',[5126],3).map(v=>{
    const a=new Vector3(...v).applyMatrix4(transform);return [a.dot(U),a.y,a.dot(N)];
  });
  const idx=read(p.indices,'SCALAR',[5123,5125],1).map(v=>v[0]), kept=[];
  let shaftRemoved=0,capRemoved=0;
  for(let i=0;i<idx.length;i+=3){
    const t=idx.slice(i,i+3),q=t.map(j=>points[j]);
    if(q.every(([u,y,d])=>u>-4.535&&u<-3.772&&y>5.761&&y<15.753&&d>12.296&&d<12.600)){
      if(q.every(([u,y,d])=>u>-4.475&&u<-3.832&&y>15.449&&d<12.600))capRemoved++;
      else shaftRemoved++;
    }else kept.push(...t);
  }
  if(shaftRemoved!==12||capRemoved!==12)throw Error('Right pier atlas changed: '+shaftRemoved+' shaft, '+capRemoved+' cap');
  let offset=prefix.length;const parts=model.parts=[prefix];
  function put(data,type,width,componentType,target,bounds=false){
    const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength),pad=Buffer.alloc((4-bytes.length%4)%4);
    const n=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
    parts.push(bytes,pad);offset+=bytes.length+pad.length;
    const a={bufferView:n,count:data.length/width,type,componentType};
    if(bounds){
      a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<data.length;i++){
        const k=i%3;a.min[k]=Math.min(a.min[k],data[i]);a.max[k]=Math.max(a.max[k],data[i]);
      }
    }
    return doc.accessors.push(a)-1;
  }
  const kind=doc.accessors[p.indices].componentType,Index=kind===5123?Uint16Array:Uint32Array;
  const replacement={...p,indices:put(Index.from(kept),'SCALAR',1,kind,34963)};
  source.mesh=doc.meshes.push({...mesh,primitives:[replacement,secondary]})-1;
  for(const b of BAYS){
    const {pos,idx,normal,tangent,uv}=shaft(b);
    const attributes={POSITION:put(pos,'VEC3',3,5126,34962,true),
      NORMAL:put(normal,'VEC3',3,5126,34962),TEXCOORD_0:put(uv,'VEC2',2,5126,34962),
      TANGENT:put(tangent,'VEC4',4,5126,34962)};
    const indices=put(idx,'SCALAR',1,5123,34963);
    const mesh=doc.meshes.push({name:b.name,primitives:[{attributes,indices,material,mode:4}]})-1;
    scene.nodes.push(doc.nodes.push({name:b.name,mesh,extras:{source:'April 2025 Street View and front frontage; indicative full-height profile'}})-1);
  }
  return writeModel(model);
}
