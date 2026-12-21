import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from 'three';
import { readModel, writeModel } from './entrance-marked.mjs';

// Marks 1, 2 and 7–9. Landmark placement is from the full front; the close-up
// https://manchesterhistory.net/manchester/tours/tour7/barclayhouse5.jpg
// informs the oval, crest/folds and low relief script, not model dimensions.
// Colin confirmed RB at both ends. The exact second-side letter cuts are inferred.
// No photo pixels, font textures, or upper ornaments were added.
const A = .9969 / Math.hypot(.9969, .0783), B = .0783 / Math.hypot(.9969, .0783);
const END_CENTRES = [-21.734, 11.747], UPPER_CENTRES = [-14.491, 5.404, 9.007];
const HEIGHT = 4.702;
const project = ({x,y,z}) => [A*x+B*z,y,-B*x+A*z];
const world = (u,y,d) => [A*u-B*d,y,B*u+A*d];
const FIELD = [
  [.305,.397,11.882,0,0],[.305,.397,12.392,0,0],[.291,.378,12.474,0,0],
  [.241,.327,12.513,0,0],[.206,.289,12.466,0,0],
  [.188,.265,12.477,0,0],[.150,.224,12.492,0,0],[.036,.065,12.512,0,.005]
];

// The close-up shows slanted intertwined capitals, a curling R leg and two
// bowls on the B, over a smaller "& Co." line. These carved curves are recreated
// as contiguous rounded strokes: not a claim about each surviving tool mark.
const MARKS = [
  [[-.100,.117],[-.080,.151],[-.043,.153],[-.013,.127],[-.023,.088],[-.052,.065],[-.073,.065]],
  [[-.056,.151],[-.061,.099],[-.075,.043],[-.094,-.008],[-.115,-.017],[-.126,.001]],
  [[-.072,.064],[-.044,.059],[-.038,.020],[-.026,-.015],[.000,-.027],[.019,-.010]],
  [[.001,.113],[.020,.155],[.055,.151],[.077,.123],[.069,.091],[.045,.072],[.023,.069]],
  [[.035,.151],[.032,.103],[.025,.056],[.012,.010],[.003,-.021]],
  [[.024,.069],[.060,.069],[.084,.045],[.096,.007],[.086,-.022],[.057,-.031],[.034,-.022],[.032,-.006]],
  [[-.038,-.076],[-.032,-.059],[-.045,-.054],[-.055,-.067],[-.052,-.089],[-.028,-.116],[-.022,-.131],[-.046,-.133],[-.059,-.117],[-.055,-.100],[-.037,-.090]],
  [[.024,-.083],[.036,-.068],[.027,-.057],[.011,-.065],[.002,-.095],[.006,-.123],[.024,-.134],[.036,-.120]],
  [[.083,-.117],[.074,-.104],[.059,-.110],[.053,-.130],[.062,-.141],[.076,-.135],[.083,-.117]]
];
const FOLDS = [
  [-.122,.373,.118,.070,12.521],[.122,.373,.118,.070,12.521],[0,.414,.105,.097,12.541],
  [-.275,.174,.075,.145,12.512],[.275,.174,.075,.145,12.512],
  [-.282,-.115,.068,.145,12.505],[.282,-.115,.068,.145,12.505],
  [-.113,-.385,.120,.064,12.511],[.113,-.385,.120,.064,12.511],[0,-.434,.085,.071,12.517]
];

function shape(centre) {
  const p=[], f=[];
  const vertex=(x,z,d)=>p.push(world(centre+x,HEIGHT+z,d))-1;
  function sweep(n,rings,capStart,capEnd) {
    const first=f.length;
    for (let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){
      const j=(i+1)%n,a=rings[k][i],b=rings[k][j],c=rings[k+1][i],d=rings[k+1][j];
      f.push([a,b,d],[a,d,c]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      f.push([capStart,rings[0][j],rings[0][i]],[capEnd,rings.at(-1)[i],rings.at(-1)[j]]);
    }
    // Orient each closed component outward, independent of the ring frame.
    const origin=new Vector3(...p[capStart]); let volume=0;
    for(let i=first;i<f.length;i++){
      const [a,b,c]=f[i].map(j=>new Vector3(...p[j]).sub(origin));
      const cross=b.cross(c); volume+=a.dot(cross);
      if(new Vector3(...p[f[i][1]]).sub(new Vector3(...p[f[i][0]]))
        .cross(new Vector3(...p[f[i][2]]).sub(new Vector3(...p[f[i][0]]))).lengthSq()<1e-16)
        throw Error('Degenerate RB relief triangle');
    }
    if(Math.abs(volume)<1e-10)throw Error('Unoriented RB relief component');
    if(volume<0)for(let i=first;i<f.length;i++)f[i].reverse();
  }
  const radial = (n, profile) => {
    const rings=profile.map(([w,h,d,x,z])=>Array.from({length:n},(_,i)=>{
      const phi=2*Math.PI*i/n;return vertex(x+w*Math.cos(phi),z+h*Math.sin(phi),d);
    }));
    const start=profile[0],end=profile.at(-1);
    sweep(n,rings,vertex(start[3],start[4],start[2]),vertex(end[3],end[4],end[2]));
  };
  radial(40,FIELD);
  for(const [x,z,w,h,d] of FOLDS)
    radial(18,[[w*.88,h*.88,12.328,x,z],[w,h,12.438,x,z],[w*.82,h*.77,d-.016,x,z],[w*.26,h*.29,d,x,z+.006]]);
  const firstLetterVertex=p.length;
  const depth=(x,z)=>{
    const t=Math.min(1,Math.hypot(x/.150,z/.224));
    return 12.507 - .014*t;
  };
  for(let k=0;k<MARKS.length;k++){
    const path=new CatmullRomCurve3(MARKS[k].map(([x,z])=>new Vector3(x,z,0)));
    const segments=k<6?26:18, n=8;
    const points=path.getPoints(segments);
    const rings=points.map(({x,y},i)=>{
      const t=i/segments,{x:dx,y:dy}=path.getTangent(t);
      const taper=.35+.65*Math.sin(Math.PI*t)**.4;
      const width=(k<6?.0085:.0055)*taper*(.72+.28*Math.abs(dy));
      return Array.from({length:n},(_,j)=>{
        const a=2*Math.PI*j/n,mx=x-dy*width*Math.cos(a),mz=y+dx*width*Math.cos(a);
        return vertex(mx,mz,depth(mx,mz)+.017*Math.sin(a));
      });
    });
    const [s,e]=[points[0],points.at(-1)];
    sweep(n,rings,vertex(s.x,s.y,depth(s.x,s.y)),vertex(e.x,e.y,depth(e.x,e.y)));
  }
  if(p.some(v=>{const [u,y,d]=project(new Vector3(...v));return Math.abs(u-centre)>=.366||y>=5.233||y<3.95||d>12.55;}))
    throw Error('RB relief crosses the verified end-bay fit');
  const geom=new BufferGeometry();
  geom.setAttribute('position',new BufferAttribute(Float32Array.from(p.flat()),3));
  geom.setIndex(new BufferAttribute(Uint16Array.from(f.flat()),1));
  geom.computeVertexNormals();
  const normal=geom.getAttribute('normal').array;
  const uv=Float32Array.from(p.flatMap(v=>{const [u,y]=project(new Vector3(...v));return [u/2,y/2];}));
  const tangent=new Float32Array(p.length*4), u=new Vector3(A,0,B),up=new Vector3(0,1,0);
  for(let j=0;j<p.length;j++){
    const n=new Vector3().fromArray(normal,j*3);
    const t=u.clone().addScaledVector(n,-u.dot(n));
    if(t.lengthSq()<1e-12)t.copy(up).addScaledVector(n,-up.dot(n));
    tangent.set([...t.normalize().toArray(),1],j*4);
  }
  return {position:geom.getAttribute('position').array,normal,uv,tangent,
    indices:geom.index.array,firstLetterVertex};
}

export function appendRbRelief(file){
  const model=readModel(file),{doc,prefix}=model;
  const scene=doc.scenes[doc.scene??0],parts=model.parts=[prefix];
  if(doc.buffers.length!==1||doc.buffers[0].uri||prefix.length%4)throw Error('Expected aligned core RB input');
  let offset=prefix.length;
  function append(array,type,componentType,width,target,bounds=false){
    const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
    const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
    const pad=Buffer.alloc((4-bytes.length%4)%4);
    parts.push(bytes,pad); offset+=bytes.length+pad.length;
    const a={bufferView,componentType,count:array.length/width,type};
    if(bounds){
      a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<array.length;i++) {
        const k=i%3;a.min[k]=Math.min(a.min[k],array[i]);a.max[k]=Math.max(a.max[k],array[i]);
      }
    }
    return doc.accessors.push(a)-1;
  }
  function read(id,type,kind){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    const w=type==='VEC3'?3:1,T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(a.type!==type||!kind.includes(a.componentType)||v.buffer!==0||a.sparse)throw Error('Unexpected RB attribute');
    const stride=v.byteStride??T.BYTES_PER_ELEMENT*w, start=prefix.byteOffset+(v.byteOffset??0)+(a.byteOffset??0);
    return Array.from({length:a.count},(_,i)=>new T(prefix.buffer,start+i*stride,w));
  }
  const matches=new Map();
  function visit(i,parent){
    const n=doc.nodes[i],m=parent.clone().multiply(n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(
      new Vector3(...(n.translation??[])),new Quaternion(...(n.rotation??[])),new Vector3(...(n.scale??[1,1,1]))));
    if(['HERO_cornice','HERO_RB_cartouche'].includes(n.name)){
      if(matches.has(n.name))throw Error('Duplicate source RB target');
      matches.set(n.name,{node:n,transform:m});
    }
    for(const j of n.children??[])visit(j,m);
  }
  for(const i of scene.nodes)visit(i,new Matrix4());
  function clip(name,centres,inBox,expected) {
    const {node,transform}=matches.get(name)??{},mesh=doc.meshes[node?.mesh];
    if(!mesh||mesh.primitives.length!==expected.length)throw Error('Missing source RB topology: '+name);
    const primitives=[];
    for(let j=0;j<mesh.primitives.length;j++){
      const p=mesh.primitives[j],src=doc.accessors[p.indices];
      if((p.mode??4)!==4)throw Error('Unexpected RB primitive mode');
      const P=read(p.attributes.POSITION,'VEC3',[5126]).map(v=>project(new Vector3(...v).applyMatrix4(transform)));
      const indices=read(p.indices,'SCALAR',[5123,5125]).map(v=>v[0]),kept=[],removed=centres.map(()=>0);
      if(indices.length%3)throw Error('Misaligned RB triangles');
      for(let i=0;i<indices.length;i+=3){
        const t=indices.slice(i,i+3),n=centres.findIndex(x=>t.every(id=>inBox(P[id],x)));
        if(n===-1)kept.push(...t);else removed[n]++;
      }
      if(removed.some(v=>v!==expected[j]))throw Error(name+' atlas changed; refusing to remove unexpected triangles: '+removed);
      const T=src.componentType===5123?Uint16Array:Uint32Array;
      primitives.push({...p,indices:append(T.from(kept),'SCALAR',src.componentType,1,34963)});
    }
    node.mesh=doc.meshes.push({...mesh,primitives})-1;
    return mesh.primitives[0].material;
  }
  const material=clip('HERO_cornice',END_CENTRES,([u,y,d],x)=>Math.abs(u-x)<.551&&y>2.699&&y<3.701&&d>12.293&&d<12.752,[184]);
  if(doc.materials[material]?.name!=='Portland_stone.001')throw Error('RB relief requires existing Portland stone.');
  clip('HERO_RB_cartouche',UPPER_CENTRES,([u,y,d],x)=>Math.abs(u-x)<.482&&y>14.119&&y<15.283&&d>12.294&&d<12.760,[922,18]);
  for(let i=0;i<END_CENTRES.length;i++){
    const name='HERO_end_RB_cartouche_'+(i===0?'left':'right'), s=shape(END_CENTRES[i]);
    const attributes={POSITION:append(s.position,'VEC3',5126,3,34962,true),
      NORMAL:append(s.normal,'VEC3',5126,3,34962),TEXCOORD_0:append(s.uv,'VEC2',5126,2,34962),
      TANGENT:append(s.tangent,'VEC4',5126,4,34962)};
    const indices=append(s.indices,'SCALAR',5123,1,34963);
    const mesh=doc.meshes.push({name,primitives:[{attributes,indices,material,mode:4}]})-1;
    scene.nodes.push(doc.nodes.push({name,mesh,extras:{relief:'RB & Co.',placement:'end bay near outer arch crown',
      detail:i===0?'close-up style; source side unverified':'same owner-confirmed RB motif; second-side cuts inferred',
      reliefLetterVertexStart:s.firstLetterVertex}})-1);
  }
  return writeModel(model);
}
