import {BufferGeometry,Float32BufferAttribute} from 'three';
import {readModel,writeModel} from './entrance-marked.mjs';

// Reference-fitted sculpt, not a scan. Wider cheeks, taller mane, open mouth,
// rounded nose and paired recessed eyes are the distinctions in the close-up.
// Seat the sculpt through the surviving pilaster, with the carved field in front
// of the striped stone return (front-ray sweep: its deepest overlap is 1.425).
const H=.46,W=.348, FR=1.442,BACK=1.11, Y=4.925, X=18.768;
const RINGS=38, AROUND=88;
const gauss=(x,y,cx,cy,w,h)=>Math.exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const both=(x,y,cx,cy,w,h)=>gauss(x,y,cx,cy,w,h)+gauss(x,y,-cx,cy,w,h);
export function lionDepth(x,y){
  const r=Math.hypot(x,y*.96), angle=Math.atan2(y+.02,x);
  const strand=(1+Math.cos(18*angle+12*r+.95*Math.sin(angle*3)))/2;
  const mane=Math.exp(-(((r-.77)/.227)**2))*(0.017+.014*strand**2);
  const brow=both(x,y,.38,.35,.26,.115)*.041;
  const eyes=both(x,y,.36,.235,.15,.09)*.038;
  const pin=both(x,y,.36,.228,.055,.048)*.012;
  const nose=gauss(x,y,0,.012,.27,.235)*.061+gauss(x,y,0,-.145,.278,.089)*.049;
  const nostrils=both(x,y,.167,-.162,.086,.045)*.033;
  const lips=both(x,y,.235,-.285,.23,.152)*.047;
  const whiskers=both(x,y,.47,-.195,.16,.215)*.014;
  const mouth=gauss(x,y,0,-.441,.340,.143)*.073;
  const corners=both(x,y,.285,-.404,.083,.083)*.014;
  const jaw=gauss(x,y,0,-.632,.37,.12)*.049;
  const ears=both(x,y,.67,.65,.15,.19)*.025;
  const earNotch=both(x,y,.62,.643,.068,.12)*.015;
  const forehead=gauss(x,y,0,.44,.53,.30)*.027;
  const facialField=gauss(x,y,0,.08,.76,.75)*.031;
  return FR+clamp(.021+mane+brow-eyes+pin+nose-nostrils+lips+whiskers-mouth-corners+jaw+ears-earNotch+forehead+facialField,.004,.164);
}

function outline(a){
  const c=Math.cos(a),s=Math.sin(a);
  const d=(Math.abs(c)**3+Math.abs(s)**3)**(-1/3);
  const ripple=1+.023*Math.cos(11*a)+.011*Math.cos(19*a);
  return [d*c*ripple*(.95+.045*s),d*s*ripple];
}
export function makeLion(centre){
  const p=[],uv=[],ix=[];
  function point(x,y,z){
    p.push(centre+x*W/2,Y+y*H/2,z);
    uv.push(.23+(x*W/2)*.8,.39+(y*H/2)*.8);
  }
  point(0,0,lionDepth(0,0));
  const rim=Array.from({length:AROUND},(_,j)=>outline(j*2*Math.PI/AROUND));
  const id=(r,k)=>1+(r-1)*AROUND+k;
  for(let i=1;i<=RINGS;i++){
    for(const [ox,oy] of rim){
      const x=ox*i/RINGS,y=oy*i/RINGS;point(x,y,lionDepth(x,y));
    }
  }
  for(let j=0;j<AROUND;j++){
    const k=(j+1)%AROUND;
    ix.push(0,id(1,j),id(1,k));
    for(let i=1;i<RINGS;i++)ix.push(id(i,j),id(i+1,j),id(i+1,k),id(i,j),id(i+1,k),id(i,k));
  }
  const back=p.length/3;
  for(const [x,y] of rim)point(x,y,BACK);
  point(0,0,BACK);
  for(let j=0;j<AROUND;j++){
    const k=(j+1)%AROUND;
    ix.push(id(RINGS,j),back+j,back+k,id(RINGS,j),back+k,id(RINGS,k),back+AROUND,back+k,back+j);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();
  return g;
}

export function appendLionMasks(file){
  const model=readModel(file), {doc,prefix}=model;
  const frame=doc.nodes.find(n=>n.name==='HERO_front_frame');
  const material=doc.materials.findIndex(m=>m.name==='Portland_stone.001');
  if(!frame||!Array.isArray(frame.children)||material<0)throw Error('Entrance lion anchors not found');
  const parts=model.parts=[prefix];
  let off=prefix.length;
  function write(data,width,type,target,componentType,withBounds=false){
    const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength), pad=Buffer.alloc((4-bytes.length%4)%4);
    const bufferView=doc.bufferViews.push({buffer:0,byteOffset:off,byteLength:bytes.length,target})-1;
    off+=bytes.length+pad.length;parts.push(bytes,pad);
    const a={bufferView,componentType,type,count:data.length/width};
    if(withBounds){
      a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<data.length;i++){const k=i%3;a.min[k]=Math.min(a.min[k],data[i]);a.max[k]=Math.max(a.max[k],data[i]);}
    }
    return doc.accessors.push(a)-1;
  }
  for(const sign of [-1,1]){
    const geometry=makeLion(X+sign*1.725);
    const name='EntranceLionMask_'+(sign<0?'left':'right');
    const attributes={
      POSITION:write(geometry.attributes.position.array,3,'VEC3',34962,5126,true),
      NORMAL:write(geometry.attributes.normal.array,3,'VEC3',34962,5126),
      TEXCOORD_0:write(geometry.attributes.uv.array,2,'VEC2',34962,5126),
    };
    const mesh=doc.meshes.push({name,primitives:[{attributes,material,
      indices:write(geometry.index.array,1,'SCALAR',34963,5123)}]})-1;
    frame.children.push(doc.nodes.push({name,mesh,extras:{
      entranceLionMask:'carved relief fitted to the referenced corbel proportions',
    }})-1);
    geometry.dispose();
  }
  return writeModel(model);
}
