import {BufferAttribute, BufferGeometry, Vector3} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// Front gallery: https://manchesterhistory.net/manchester/tours/tour7/area7page38.html
// Full front and Colin's carving sheet resolve a crossed torch/wreath pair with
// a smaller shell/fan in the middle, all between the same two window courses.
// Coordinates fit the existing model, not a measured carving restoration.
const A=.9969/Math.hypot(.9969,.0783),B=.0783/Math.hypot(.9969,.0783),D0=12.274;
// The marked purple axis bisects the central glazing (not the lower, offset
// entrance). Both torches keep their window-bay pitch. The carved silhouettes
// are level by front-plane projected area, not vertex density or perimeter.
const CENTRAL_GLAZING_U=-4.937, BAY_PITCH=1.567;
const TORCH_ANCHOR_Y=13.07, FAN_ANCHOR_Y=13.09002;
const TARGETS=[
  {name:'HERO_upper_crossed_torches_left',u:CENTRAL_GLAZING_U-BAY_PITCH,y:TORCH_ANCHOR_Y,kind:'torch'},
  {name:'HERO_upper_central_fan_rosette',u:CENTRAL_GLAZING_U,y:FAN_ANCHOR_Y,kind:'fan'},
  {name:'HERO_upper_crossed_torches_right',u:CENTRAL_GLAZING_U+BAY_PITCH,y:TORCH_ANCHOR_Y,kind:'torch'}
];
const angle=(a)=>a*Math.PI/180;
const polar=(a,r)=>[r*Math.cos(a),r*Math.sin(a)];

function build({u,y,kind}){
  const p=[],f=[];
  const add=(x,h,d)=>{
    if(Math.abs(x)>.38||y+h<=12.46||y+h>=13.62||d>12.485)throw Error('Upper relief exceeded stone bay bounds');
    return p.push([A*(u+x)-B*d,y+h,B*(u+x)+A*d])-1;
  };
  // Layered closed forms with rounded rims and a convex, individually lit face.
  // Every component except intentional forward profile ridges sinks into its base stone.
  function sculpt(x,h,corners,bands){
    const first=f.length, n=corners.length;
    const rings=bands.map(([s,d])=>corners.map(([a,b])=>add(x+s*a,h+s*b,d)));
    for(let layer=0;layer<rings.length-1;layer++)for(let i=0;i<n;i++){
      const j=(i+1)%n,r=rings[layer],t=rings[layer+1];
      f.push([r[i],r[j],t[j]],[r[i],t[j],t[i]]);
    }
    const back=add(x,h,bands[0][1]),front=add(x,h,bands.at(-1)[1]+.001);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      f.push([back,rings[0][j],rings[0][i]],[front,rings.at(-1)[i],rings.at(-1)[j]]);
    }
    const o=new Vector3(...p[back]);let volume=0;
    for(let i=first;i<f.length;i++){
      const [a,b,c]=f[i].map(j=>new Vector3(...p[j]).sub(o));
      if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()<1e-17)throw Error('Degenerate carving face');
      volume+=a.dot(b.cross(c));
    }
    if(Math.abs(volume)<1e-11)throw Error('Zero carving volume');
    if(volume<0)for(let i=first;i<f.length;i++)f[i].reverse();
  }
  function oval(x,h,w,height,z,t=0,n=18,skew=0){
    const corners=Array.from({length:n},(_,i)=>{
      const a=2*Math.PI*i/n,Y=height*Math.sin(a),X=w*Math.cos(a)*(1+skew*Math.sin(a));
      return [X*Math.cos(t)-Y*Math.sin(t),X*Math.sin(t)+Y*Math.cos(t)];
    });
    sculpt(x,h,corners,[[.85,D0],[1,12.306],[.96,z-.031],[.58,z-.010],[.21,z]]);
  }
  function spindle(x1,y1,x2,y2,w,d,skew=0){
    const dx=x2-x1,dy=y2-y1;
    oval((x1+x2)/2,(y1+y2)/2,w,Math.hypot(dx,dy)/2,d,Math.atan2(-dx,dy),14,skew);
  }
  function annulus(x,y,w,h,thick,front){
    const n=28,base=p.length;
    for(const [a,d] of [[1,D0],[1,front-.023],[.94,front],[1-thick,front-.010],[1-thick,D0]]) {
      for(let k=0;k<n;k++){const t=2*Math.PI*k/n;add(x+w*a*Math.cos(t),y+h*a*Math.sin(t),d);}
    }
    // Both outer/inner walls are included so the cut-through rim reads obliquely.
    for(let a=0;a<5;a++)for(let k=0;k<n;k++){
      const b=(a+1)%5,j=(k+1)%n,i=base+a*n+k,nx=base+a*n+j,o=base+b*n+k,ox=base+b*n+j;
      f.push([i,nx,ox],[i,ox,o]);
    }
  }
  if(kind==='torch'){
    annulus(0,-.039,.259,.236,.22,12.346);
    // Leaves climb toward both stems; paired, tapered lobes, with an offset
    // leaf vein. Actual photo shows the top ribbons curl inward, not a shield.
    for(const side of [-1,1])for(let i=0;i<7;i++){
      const a=angle(-83+i*27),[x,z]=polar(a,1),cx=side*x*.232,cy=-.039+z*.217;
      const slope=side*(a*.63-.28);
      oval(cx,cy,.038,.075,12.388,slope,15,-.34);
      oval(cx+.009*side,cy-.004,.009,.043,12.399,slope,10,-.28);
    }
    for(const side of [-1,1]){
      const layer=side*.012; // Avoid nearly coincident torch faces through the crossing.
      spindle(side*-.239,-.243,side*.231,.173,.045,12.415+layer,-.10);
      for(const k of [-1,0,1]){
        spindle(side*-.137+k*.016,-.126-k*.016,side*.159+k*.016,.096-k*.016,.008,12.430+layer);
      }
      oval(side*.232,.149, .075,.046,12.432+layer,side*-.55);
      oval(side*.241,.180,.067,.033,12.451+layer,side*-.55);
      for(const i of [-1,0,1]){
        spindle(side*(.242+i*.026),.179,side*(.241+i*.034),.294-(i===0?0:.023),.026,12.438, -.2);
      }
      spindle(side*.081,.243,side*.190,.283,.032,12.391,-.25);
    }
    annulus(0,.183,.061,.071,.42,12.429);
    oval(0,.032,.025,.099,12.447,0,16,-.38);
    oval(0,-.258,.076,.043,12.402,0,20,-.24);
  } else {
    // Small fan/shell with a clear rim and flutes radiating from a low hinge.
    oval(0,0,.205,.183,12.347);
    annulus(0,0,.194,.173,.075,12.367);
    for(let i=0;i<9;i++){
      const theta=angle(7+i*20);
      const [ex,ey]=polar(theta,.157);
      const [sx,sy]=polar(theta,.032);
      spindle(sx,-.104+sy,ex,-.020+ey,.013+Math.sin(theta)*.011,12.396,-.42);
      spindle(sx,-.106+sy,ex*.88,-.024+ey*.82,.006,12.404,-.40);
    }
    oval(0,-.119,.060,.029,12.403,0,20,-.27);
  }
  const positions=Float32Array.from(p.flat()),index=Uint16Array.from(f.flat());
  const geom=new BufferGeometry().setAttribute('position',new BufferAttribute(positions,3));
  geom.setIndex(new BufferAttribute(index,1));geom.computeVertexNormals();
  const normal=geom.getAttribute('normal').array,tan=new Float32Array(p.length*4);
  const tangentAxis=new Vector3(A,0,B);
  for(let i=0;i<p.length;i++){
    const n=new Vector3().fromArray(normal,i*3);
    if(Math.abs(n.lengthSq()-1)>.01)throw Error('Invalid upper ornament normal');
    const t=tangentAxis.clone().addScaledVector(n,-n.dot(tangentAxis));
    if(t.lengthSq()<1e-10)t.set(0,1,0).addScaledVector(n,-n.y);
    tan.set([...t.normalize().toArray(),1],i*4);
  }
  return {positions,index,normal,tan,uv:Float32Array.from(p.flatMap(([x,z,third])=>[(A*x+B*third)/2,z/2]))};
}

export function appendUpperCarvings(file){
  const model=readModel(file),{doc,prefix}=model;
  if(doc.buffers.length!==1||doc.buffers[0].uri||prefix.length%4)throw Error('Expected aligned upper carving input');
  if(TARGETS.some(t=>doc.nodes.some(n=>n.name===t.name)))throw Error('Upper carvings already appended');
  const material=doc.materials.findIndex(m=>m.name==='Burmantofts_white_glazed_faience.001');
  if(material<0)throw Error('Missing existing upper glazed terracotta material');
  const scene=doc.scenes[doc.scene??0],parts=model.parts=[prefix]; let offset=prefix.length;
  function put(data,type,width,kind,target,bounds=false){
    const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength), pad=Buffer.alloc((4-bytes.length%4)%4);
    const v=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
    parts.push(bytes,pad);offset+=bytes.length+pad.length;
    const meta={bufferView:v,count:data.length/width,type,componentType:kind};
    if(bounds){
      meta.min=[Infinity,Infinity,Infinity];meta.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<data.length;i++){
        const k=i%3;meta.min[k]=Math.min(meta.min[k],data[i]);meta.max[k]=Math.max(meta.max[k],data[i]);
      }
    }
    return doc.accessors.push(meta)-1;
  }
  for(const t of TARGETS){
    const g=build(t);
    const attributes={POSITION:put(g.positions,'VEC3',3,5126,34962,true),
      NORMAL:put(g.normal,'VEC3',3,5126,34962),TEXCOORD_0:put(g.uv,'VEC2',2,5126,34962),
      TANGENT:put(g.tan,'VEC4',4,5126,34962)};
    const indices=put(g.index,'SCALAR',1,5123,34963);
    const mesh=doc.meshes.push({name:t.name,primitives:[{attributes,indices,material,mode:4}]})-1;
    scene.nodes.push(doc.nodes.push({name:t.name,mesh,extras:{source:'historic close-up and full frontage, approximate relief'}})-1);
  }
  return writeModel(model);
}
