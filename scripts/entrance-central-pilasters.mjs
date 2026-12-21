import {BufferAttribute,BufferGeometry,Matrix4,Quaternion,Vector3} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// April 2025 street image and full frontage show matching slender, continuous
// moulded jambs flanking the central window stack, unlike the misplaced
// broad right pier in the reference GLB. Fits below are model coordinates, not
// site dimensions. The photo is traced into the surviving jamb clearances.
const A=.9969/Math.hypot(.9969,.0783),B=.0783/Math.hypot(.9969,.0783);
const U=new Vector3(A,0,B),N=new Vector3(-B,0,A);
const BAYS=[
  {name:'HERO_central_pilaster_left',centre:-5.72125,gap:[-5.88465,-5.55785]},
  {name:'HERO_central_pilaster_right',centre:-4.15425,gap:[-4.31765,-3.99085]}
];
// Registration of barclayhouse3.jpg to the measured openings of this mesh
// (not as-built dimensions). Use the average of each tilted left/right mark.
const PHOTO_LEVELS=[[179,12.44],[326,10.43],[407,9.14],[565,6.50]];
function level(px){
  const i=Math.max(0,PHOTO_LEVELS.findIndex((p,k)=>k<3&&px<=PHOTO_LEVELS[k+1][0]));
  const [x,a]=PHOTO_LEVELS[i], [z,b]=PHOTO_LEVELS[i+1];return a+(b-a)*(px-x)/(z-x);
}
const SEAMS=[194,211,244,264,293,327,343,371,390,426,440,466,490,520,542,559].map(level);
const WRAPS=[222.5,278,308,352.5,407.5,460,511].map(level);
const HALF=.152;
// local lateral positions from stone shoulder to central opening. Slightly
// faceted roll at the reveal, with shallow paired vertical tooling lines.
const GROOVED=[[-.152,12.425],[-.143,12.447],[-.101,12.451],
  [-.092,12.429],[-.081,12.429],[-.073,12.453],[-.053,12.472],
  [-.036,12.483],[-.027,12.461],[-.017,12.460],[-.005,12.487],
  [.016,12.493],[.029,12.468],[.039,12.468],[.051,12.490],
  [.069,12.487],[.082,12.463],[.091,12.462],[.104,12.478],
  [.121,12.471],[.134,12.455],[.152,12.421]];
const plain=x=>12.433+.014*Math.min(1,(HALF-Math.abs(x))/.018);
function jambDepth(x,y){
  let i=GROOVED.findIndex(q=>q[0]>=x); if(i<=0)i=1;
  const [a,b]=GROOVED[i-1],[c,d]=GROOVED[i];
  const t=Math.max(0,Math.min(1,(12.58-y)/.18));
  const base=plain(x)*(1-t)+(b+(d-b)*(x-a)/(c-a))*t;
  const seam=SEAMS.reduce((v,k)=>Math.max(v,Math.max(0,1-Math.abs(y-k)/.021)),0);
  return base-.020*seam;
}
function sculpt(centre,mirror,head=false){
  const positions=[],faces=[];
  const add=(x,y,d)=>{
    const u=centre+x;
    if(!head&&Math.abs(x)>HALF+1e-10)throw Error('Central pier overlaps existing opening');
    return positions.push([A*u-B*d,y,B*u+A*d])-1;
  };
  const orient=(start,stop)=>{
    const q=new Vector3(...positions[faces[start][0]]);
    let vol=0;
    for(let i=start;i<stop;i++){
      const [a,b,c]=faces[i].map(j=>new Vector3(...positions[j]).sub(q));
      if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-17)throw Error('Degenerate central masonry');
      vol+=a.dot(b.cross(c));
    }
    if(Math.abs(vol)<1e-10)throw Error('Unoriented central masonry');
    if(vol<0)for(let i=start;i<stop;i++)faces[i].reverse();
  };
  function solid(rings,lo,hi){
    const start=faces.length,n=rings[0].length;
    for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n,a=rings[k-1],b=rings[k];
      faces.push([a[i],a[j],b[j]],[a[i],b[j],b[i]]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;faces.push([lo,rings[0][j],rings[0][i]],[hi,rings.at(-1)[i],rings.at(-1)[j]]);
    }
    orient(start,faces.length);
  }
  if(head){
    // Moulding below the fan, seated only in the existing middle spandrel.
    const profile=[[12.443,12.332],[12.452,12.455],[12.469,12.497],
      [12.495,12.496],[12.515,12.536],[12.563,12.537],[12.582,12.503],
      [12.597,12.515],[12.632,12.515],[12.651,12.479],[12.675,12.465],
      [12.694,12.466],[12.705,12.325]];
    const reach=.785;
    const ends=[-reach,-reach+.022,-reach+.073,reach-.073,reach-.022,reach];
    const rings=ends.map((x,i)=>profile.map(([y,d])=>add(x,y,d-([0,5].includes(i)?.087:[1,4].includes(i)?.03:0))));
    solid(rings,add(-reach,12.55,12.385),add(reach,12.55,12.385));
  }else{
    const yList=[5.763,6.45,6.50,12.40,12.58,15.66,15.751,
      ...SEAMS.flatMap(y=>[y-.021,y-.007,y+.007,y+.021]),
      ...[13.65,14.11,14.59,15.05].flatMap(y=>[y-.014,y,y+.014])].sort((a,b)=>a-b);
    const joints=[13.65,14.11,14.59,15.05];
    const rings=yList.map(y=>[add(mirror*-HALF,y,12.257),...GROOVED.map(([x])=>
      add(mirror*x,y,jambDepth(x,y)-joints.reduce((v,k)=>Math.max(v,Math.max(0,1-Math.abs(y-k)/.014)),0)*.013)),
      add(mirror*HALF,y,12.257)]);
    solid(rings,add(0,yList[0],12.349),add(0,yList.at(-1),12.349));
    // Observed ribbon bindings alternating from the soft shoulder to the
    // inner edge. A narrow raised strip follows the surface, not a cylinder.
    const ribbon=(pattern,y)=>{
      const start=faces.length;
      const rings=pattern.map(([x,h],i)=>{
        const [a,b]=pattern[Math.max(i-1,0)],[c,d]=pattern[Math.min(i+1,pattern.length-1)];
        const s=Math.hypot(c-a,d-b), dx=(d-b)/s*.011, dy=-(c-a)/s*.011;
        const corners=[[-dx,-dy,-.005],[-dx,-dy,.020],[dx,dy,.020],[dx,dy,-.005]];
        return corners.map(([p,q,r])=>add(mirror*(x+p),y+h+q,jambDepth(x+p,y+h+q)+r));
      });
      // End rings are planar at this scale; the quad caps avoid adding
      // artificial tapered points to the photographed band.
      for(let k=1;k<rings.length;k++)for(let i=0;i<4;i++){
        const j=(i+1)%4,a=rings[k-1],b=rings[k];
        faces.push([a[i],a[j],b[j]],[a[i],b[j],b[i]]);
      }
      const a=rings[0],b=rings.at(-1);faces.push([a[0],a[2],a[1]],[a[0],a[3],a[2]],[b[0],b[1],b[2]],[b[0],b[2],b[3]]);
      orient(start,faces.length);
    };
    WRAPS.forEach((y,k)=>{
      ribbon([[-.123,-.019],[-.076,-.005],[-.030,.019],[.015,.025],[.068,.011],[.121,-.017]],y);
      ribbon([[-.110,.045],[-.062,.027],[-.014,-.012],[.033,-.034],[.086,-.036],[.119,-.020]],y);
      if(k===0||k===3||k===5)ribbon([[-.105,.082],[-.060,.059],[-.010,.033],[.045,.015],[.102,-.006]],y);
    });
  }
  const shared=new BufferGeometry().setAttribute('position',new BufferAttribute(Float32Array.from(positions.flat()),3));
  shared.setIndex(new BufferAttribute(Uint16Array.from(faces.flat()),1));
  const g=shared.toNonIndexed();g.computeVertexNormals();
  // Retain hard creases, but share coplanar vertices along the long courses.
  // Position alone would smooth out the shadow lines and visible joints.
  const p=g.getAttribute('position').array,norm=g.getAttribute('normal').array;
  const map=new Map(), positionsOut=[], normalsOut=[], indices=[];
  for(let i=0;i<p.length;i+=3){
    const v=p.subarray(i,i+3),n=norm.subarray(i,i+3);
    const key=[...v,...n.map(c=>Math.round(c*500))].join(',');
    if(!map.has(key)){
      map.set(key,positionsOut.length/3);positionsOut.push(...v);normalsOut.push(...n);
    }
    indices.push(map.get(key));
  }
  const pos=Float32Array.from(positionsOut),count=pos.length/3;
  if(count>=65536)throw Error('Central masonry index size');
  const idx=Uint16Array.from(indices),normal=Float32Array.from(normalsOut);
  const tangent=new Float32Array(count*4),color=new Float32Array(count*3),uv=new Float32Array(count*2);
  for(let i=0;i<count;i++){
    const n=new Vector3().fromArray(normal,i*3),t=U.clone().addScaledVector(n,-n.dot(U));
    if(t.lengthSq()<1e-9)t.set(0,1,0).addScaledVector(n,-n.y);
    tangent.set([...t.normalize().toArray(),1],4*i);
    const [x,y,z]=pos.subarray(i*3,i*3+3),localU=A*x+B*z,depth=-B*x+A*z;
    uv.set([localU/2,y/2],i*2);
    const courses=SEAMS.filter(q=>q<y).length;
    const shifts=[.97,.99,.94,.981,.953,1,.965,.984];
    const variation=shifts[(courses+(mirror<0?3:0))%shifts.length];
    const face=depth>12.35, recess=face?.035*Math.max(0,(12.459-depth)/.035):0;
    const shade=variation-Math.min(.10,recess);
    color.set([shade,shade*.994,shade*.98],i*3);
  }
  return {pos,idx,normal,tangent,uv,color};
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
  // Ray picks at the marked red faces and the three other exposed intermediate
  // blanks of the same profile. The oriels and end corners are not matches.
  // Each detached box has exactly 12 shaft and 12 cap triangles; the jointed
  // masonry immediately underneath is a separate, retained primitive.
  const marked=[[-13.93649,-13.17649,12.29734],[-10.80229,-10.04229,12.29741],
    [-7.66809,-6.90809,12.29749],[-1.39969,-.63969,12.29764],[1.73451,2.49451,12.29771]];
  const removed=marked.map(()=>[0,0]);
  for(let i=0;i<idx.length;i+=3){
    const t=idx.slice(i,i+3),q=t.map(j=>points[j]);
    const mark=marked.findIndex(([a,b,z])=>q.every(([u,y,d])=>
      u>a-.001&&u<b+.001&&y>5.762&&y<15.752&&d>z-.001&&d<z+.302));
    if(mark>=0){
      const [a,b]=marked[mark];
      const cap=q.every(([u,y])=>u>a+.058&&u<b-.058&&y>15.45);
      removed[mark][cap?1:0]++;
    }
    else if(q.every(([u,y,d])=>u>-4.535&&u<-3.772&&y>5.761&&y<15.753&&d>12.296&&d<12.600)){
      if(q.every(([u,y,d])=>u>-4.475&&u<-3.832&&y>15.449&&d<12.600))capRemoved++;
      else shaftRemoved++;
    }else kept.push(...t);
  }
  if(shaftRemoved!==12||capRemoved!==12)throw Error('Right pier atlas changed: '+shaftRemoved+' shaft, '+capRemoved+' cap');
  if(removed.some(pair=>pair.some(count=>count!==12)))throw Error('Marked faux pier atlas changed: '+JSON.stringify(removed));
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
  // Keep the scan's gentle colour variation, but tone down its deep stone
  // grain on the moulded glazed inserts. This material is private to this bay.
  const glazed=structuredClone(doc.materials[material]);
  glazed.name='Burmantofts / central moulded glaze';
  glazed.normalTexture={...glazed.normalTexture,scale:.032};
  glazed.pbrMetallicRoughness={
    ...glazed.pbrMetallicRoughness,baseColorFactor:[.984,.991,1,1],roughnessFactor:.46
  };
  const glazedMaterial=doc.materials.push(glazed)-1;
  for(const [i,b] of [...BAYS,{name:"HERO_central_moulded_crosshead",centre:-4.937}].entries()){
    const {pos,idx,normal,tangent,uv,color}=sculpt(b.centre,i===1?-1:1,i===2);
    const attributes={POSITION:put(pos,'VEC3',3,5126,34962,true),
      NORMAL:put(normal,'VEC3',3,5126,34962),TEXCOORD_0:put(uv,'VEC2',2,5126,34962),
      COLOR_0:put(color,'VEC3',3,5126,34962),TANGENT:put(tangent,'VEC4',4,5126,34962)};
    const indices=put(idx,'SCALAR',1,5123,34963);
    const mesh=doc.meshes.push({name:b.name,primitives:[{attributes,indices,material:glazedMaterial,mode:4}]})-1;
    scene.nodes.push(doc.nodes.push({name:b.name,mesh,extras:{source:'Photo-traced central jamb courses and tooling: Manchester History barclayhouse3.jpg'}})-1);
  }
  return writeModel(model);
}
