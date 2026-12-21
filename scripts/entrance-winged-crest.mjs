import {ExtrudeGeometry,Matrix4,Quaternion,Ray,Shape,Vector3} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// F04 fit established against the local heritage mesh, not site dimensions.
const U=new Vector3(.9969,0,.0783).normalize();
const Y=new Vector3(0,1,0), N=new Vector3(-.0783,0,.9969).normalize();
const cx=-4.937,cy=9.57,seat=12.2983;
const at=(x,y,d)=>U.clone().multiplyScalar(cx+x).addScaledVector(Y,cy+y).addScaledVector(N,seat+d);
const coordinates=(x,y,d)=>at(.86*x,y,d);
const name='F04 lower central winged wreath';

export function appendEntranceWingedCrest(file) {
  const model=readModel(file),{doc,prefix}=model;
  const scene=doc.scenes[doc.scene??0], matrixByNode=new Map();
  const visit=(i,parent)=>{
    const node=doc.nodes[i];
    const m=parent.clone().multiply(node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(
      new Vector3(...(node.translation??[0,0,0])),new Quaternion(...(node.rotation??[0,0,0,1])),new Vector3(...(node.scale??[1,1,1]))));
    matrixByNode.set(i,m);
    for(const c of node.children??[])visit(c,m);
  };
  for(const i of scene.nodes)visit(i,new Matrix4());
  const supportId=doc.nodes.findIndex(x=>x.name==='HERO_RB_cartouche'), support=doc.nodes[supportId];
  if(!support || !matrixByNode.has(supportId) || scene.nodes.some(i=>doc.nodes[i].name===name))
    throw Error('Unexpected F04 scene hierarchy');
  function read(id,width) {
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    const method=({5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'})[a.componentType];
    const stride=a.componentType===5123?2:4;
    if(!method||a.sparse||v.buffer!==0)throw Error('Unsupported F04 template accessor');
    const off=(v.byteOffset??0)+(a.byteOffset??0);
    return Array.from({length:a.count},(_,i)=>Array.from({length:width},(_,j)=>prefix[method](off+i*(v.byteStride??width*stride)+j*stride)));
  }
  const supports=doc.meshes[support.mesh].primitives.map(p=>{
    const points=read(p.attributes.POSITION,3).map(v=>new Vector3(...v).applyMatrix4(matrixByNode.get(supportId)));
    return {points,indices:read(p.indices,1).flat()};
  });
  const ray=new Ray(), direction=N.clone().negate(), hit=new Vector3();
  for(const x of [-.36,-.18,0,.18,.36])for(const y of [-.34,-.17,0,.17,.33]){
    ray.set(at(x,y,1),direction);
    let depth=-Infinity;
    for(const {points,indices} of supports)for(let i=0;i<indices.length;i+=3){
      if(ray.intersectTriangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]],false,hit))depth=Math.max(depth,hit.dot(N));
    }
    if(Math.abs(depth-seat)>.016)throw Error('F04 seat changed at '+[x,y,depth]);
  }
  const pos=[],nor=[],uv=[],tint=[];
  const push=(g,colour)=>{
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const q=coordinates(p.getX(i),p.getY(i),p.getZ(i));
      const nn=U.clone().multiplyScalar(n.getX(i)/.86).addScaledVector(Y,n.getY(i)).addScaledVector(N,n.getZ(i)).normalize();
      pos.push(...q.toArray());nor.push(...nn.toArray());uv.push(q.dot(U)*.5,q.y*.5);
      const k=colour*(.94+.06*Math.max(0,n.getZ(i)));
      tint.push(k,k*.993,k*.975);
    }
    g.dispose();
  };
  function slab(pts,d0,d1,bevel,colour=1) {
    const shape=new Shape();shape.moveTo(...pts[0]);
    for(const p of pts.slice(1))shape.lineTo(...p);
    shape.closePath();
    push(new ExtrudeGeometry(shape,{depth:d1-d0-2*bevel,steps:1,bevelEnabled:true,
      bevelSize:bevel*.8,bevelThickness:bevel,bevelSegments:1,curveSegments:6}).translate(0,0,d0+bevel),colour);
  }
  // The close-up shows a broken, gathered foliate wreath, not a round disk.
  const wreathPair=(sgn)=>{
    const arc=[];
    for(let i=0;i<=20;i++){
      const a=(-82+i*8.25)*Math.PI/180;
      arc.push([sgn*.314*Math.cos(a),-.025+.272*Math.sin(a)]);
    }
    const outline=[...arc.map(([x,y])=>[x*1.085,(y+.025)*1.085-.025]),
      ...arc.slice().reverse().map(([x,y])=>[x*.91,(y+.025)*.91-.025])];
    slab(outline,-.019,.045,.006,.87);
    for(let i=0;i<8;i++){
      const a=(-75+i*20.5)*Math.PI/180,c=[sgn*.307*Math.cos(a),-.025+.269*Math.sin(a)];
      const du=sgn*(-Math.sin(a)),dv=Math.cos(a),nx=sgn*Math.cos(a),ny=Math.sin(a);
      const leaf=(u,v)=>[c[0]+du*u+nx*v,c[1]+dv*u+ny*v];
      slab([leaf(-.028,0),leaf(-.010,.022),leaf(.020,.027),leaf(.042,.008),leaf(.028,-.018),leaf(-.011,-.016)],.018,.065+(i%3)*.003,.005,.93);
    }
  };
  wreathPair(1);wreathPair(-1);
  const wing=[[.065,-.075],[.144,-.105],[.215,-.075],[.273,-.025],[.342,.020],[.377,.081],
    [.349,.092],[.395,.145],[.367,.150],[.411,.209],[.385,.204],[.419,.288],
    [.360,.266],[.300,.238],[.243,.187],[.187,.125],[.143,.062],[.106,.018]];
  for(const s of [-1,1]){
    slab(wing.map(([x,y])=>[s*x,y+(s<0?.002:0)]),-.018,.067,.006,.88);
    // Stair-stepped primary-feather ridges follow the actual swept wing silhouette.
    for(const [i,tip] of [[0,[.405,.260]],[1,[.378,.196]],[2,[.364,.141]],[3,[.339,.087]],[4,[.304,.041]],[5,[.268,.002]],[6,[.230,-.032]]]){
      const [x,y]=tip;const root=[.097+i*.008,.063-i*.026];
      slab([[s*root[0],root[1]],[s*((root[0]+x)*.52),(root[1]+y)*.52+.017],[s*x,y],
        [s*(x-.011),y-.024],[s*((root[0]+x)*.46),(root[1]+y)*.49-.018],[s*(root[0]-.009),root[1]-.016]],
        .042,.097-i*.003,.004,.99);
    }
    slab([[s*.018,-.229],[s*.066,-.249],[s*.121,-.266],[s*.171,-.299],[s*.158,-.324],[s*.102,-.312],[s*.061,-.286],[s*.015,-.280]],
      -.013,.076,.007,.91);
    slab([[s*.270,-.230],[s*.321,-.234],[s*.350,-.266],[s*.338,-.299],[s*.299,-.316],[s*.265,-.306],[s*.273,-.280],[s*.297,-.274],[s*.308,-.290],[s*.319,-.283],[s*.310,-.255]],
      -.016,.059,.005,.91);
  }
  // Hooked, down-and-left head silhouette over a lapped breast. No claim about heraldic identity.
  slab([[-.135,.042],[-.121,.074],[-.084,.080],[-.071,.110],[-.024,.123],[.045,.113],[.088,.081],[.111,.027],
    [.097,-.039],[.072,-.095],[.051,-.152],[.046,-.210],[.006,-.255],[-.053,-.226],[-.077,-.157],[-.084,-.079],
    [-.096,-.015],[-.115,-.016],[-.131,-.050],[-.146,-.030],[-.151,.001]],-.016,.112,.011,.99);
  slab([[-.098,.048],[-.069,.076],[-.032,.081],[.012,.066],[.024,.043],[-.012,.037],[-.041,.044],[-.067,.038],[-.097,.021]],
    .093,.120,.004,.93);
  for(let i=0;i<6;i++){
    const y=.012-.028*i;
    slab([[-.063,y+.012],[-.028,y+.022],[.030,y+.018],[.063-i*.003,y],
      [.021,y-.024],[-.012,y-.013],[-.043,y-.019]],.078-i*.005,.115-i*.004,.004,i%2 ? .88:.96);
  }
  slab([[-.13,.265],[-.113,.307],[-.057,.309],[-.005,.280],[.059,.308],[.115,.308],[.131,.273],
    [.103,.241],[.054,.247],[.001,.268],[-.048,.244],[-.101,.242]],-.013,.079,.007,.97);
  for(const sign of [-1,1])slab([[sign*.014,.260],[sign*.037,.262],[sign*.033,.311],[sign*.013,.315]],.057,.092,.004,.93);
  slab([[-.055,-.263],[-.015,-.239],[.026,-.244],[.061,-.272],[.036,-.305],[.022,-.332],[-.017,-.337],[-.042,-.312]],
    -.015,.089,.006,.94);

  const parts=model.parts=[prefix];
  let offset=prefix.length;
  function append(arr,width,type,bounds){
    const a=type==="SCALAR"?Uint16Array.from(arr):Float32Array.from(arr), bytes=Buffer.from(a.buffer),pad=Buffer.alloc((4-bytes.length%4)%4);
    const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:type==="SCALAR"?34963:34962})-1;
    const spec={bufferView,componentType:type==="SCALAR"?5123:5126,count:a.length/width,type};
    if(bounds){
      spec.min=[Infinity,Infinity,Infinity];spec.max=[-Infinity,-Infinity,-Infinity];
      a.forEach((n,i)=>{const k=i%3;spec.min[k]=Math.min(spec.min[k],n);spec.max[k]=Math.max(spec.max[k],n);});
    }
    parts.push(bytes,pad);offset+=bytes.length+pad.length;
    return doc.accessors.push(spec)-1;
  }
  const faience=doc.materials.find(m=>/^Burmantofts_white_glazed_faience/.test(m.name)&&!m.name.includes('joints'));
  if(!faience?.pbrMetallicRoughness?.baseColorTexture)throw Error('F04 faience source not found');
  const material=doc.materials.push({name:'F04 carved faience',pbrMetallicRoughness:{
    baseColorTexture:faience.pbrMetallicRoughness.baseColorTexture,
    baseColorFactor:[.95,.92,.86,1],metallicFactor:0,roughnessFactor:.63,
  }})-1;
  // Weld only identical position/normal/UV/tint corners, retaining sculpted creases.
  const stamp=new Map(), idx=[], verts=[], normals=[], tex=[], colors=[];
  for(let i=0;i<pos.length/3;i++){
    const p=pos.slice(i*3,i*3+3),n=nor.slice(i*3,i*3+3),t=uv.slice(i*2,i*2+2),c=tint.slice(i*3,i*3+3);
    const k=[...p,...n,...t,...c].map(x=>Math.round(x*1e5)).join();
    let j=stamp.get(k);
    if(j===undefined){j=stamp.size;stamp.set(k,j);verts.push(...p);normals.push(...n);tex.push(...t);colors.push(...c);}
    idx.push(j);
  }
  if(stamp.size>=65536)throw Error('F04 exceeds core uint16 budget');
  const mesh=doc.meshes.push({name,primitives:[{material,indices:append(idx,1,'SCALAR'),attributes:{
    POSITION:append(verts,3,'VEC3',true),NORMAL:append(normals,3,'VEC3'),TEXCOORD_0:append(tex,2,'VEC2'),COLOR_0:append(colors,3,'VEC3'),
  }}]})-1;
  scene.nodes.push(doc.nodes.push({name,mesh,extras:{barclayRelief:'F04',referenceFit:'form only, not surveyed',seatChecks:25}})-1);
  return writeModel(model);
}
