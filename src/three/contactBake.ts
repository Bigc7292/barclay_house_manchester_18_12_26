import * as T from 'three';

const resolution=80;
const contacts=new WeakMap<T.BufferGeometry,Map<string,T.Mesh>>();
const floorItems=/^(sofa_main|coffee_table|tv_console|dining_table|dining_chair|double_bed|fitted_wardrobe|bedside_nightstand|utility_cabinet|bathtub|toilet_wc|plant_floor_tall|floor_lamp|bar_stool|hall_console|hall_bench|study_desk|study_chair|fridge_freezer|kitchen_base_cabinet|kitchen_range_cooker|kitchen_washing_machine|kitchen_sink_unit)$/;

// Rasterize underside height in fitted model coordinates once per master size.
// Blur separate bands so feet cast tighter shadows than elevated upholstery.
export function bakeContact(root:T.Object3D,size:T.Vector3) {
  const n=resolution,w=size.x+0.52,d=size.z+0.52;
  const depth=new Float32Array(n*n).fill(10);
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const g=o.geometry,p=g.attributes.position,idx=g.index;
    const points=new Float32Array(p.count*3),v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      points[i*3]=(v.x/w+0.5)*n;
      points[i*3+1]=(0.5-v.z/d)*n;
      points[i*3+2]=v.y;
    }
    for(let k=0;k<(idx?.count??p.count);k+=3){
      const a=3*(idx?idx.getX(k):k),b=3*(idx?idx.getX(k+1):k+1),c=3*(idx?idx.getX(k+2):k+2);
      const x=points[a],y=points[a+1],u=points[b]-x,v=points[b+1]-y,q=points[c]-x,r=points[c+1]-y;
      const det=u*r-v*q;
      if(Math.abs(det)<1e-6 || Math.min(points[a+2],points[b+2],points[c+2])>0.85)continue;
      const maxX=Math.min(n-1,Math.max(x,x+u,x+q)),maxY=Math.min(n-1,Math.max(y,y+v,y+r));
      for(let j=Math.max(0,Math.ceil(Math.min(y,y+v,y+r)));j<=maxY;j++)
        for(let i=Math.max(0,Math.ceil(Math.min(x,x+u,x+q)));i<=maxX;i++){
          const s=((i-x)*r-(j-y)*q)/det,t=((j-y)*u-(i-x)*v)/det;
          if(s<0||t<0||s+t>1)continue;
          const h=points[a+2]*(1-s-t)+points[b+2]*s+points[c+2]*t;
          depth[j*n+i]=Math.min(depth[j*n+i],h);
        }
    }
  });
  const alpha=new Float32Array(n*n);
  for(const [height,opacity,sigma] of [[0.075,0.5,0.028],[0.9,0.37,0.115]]){
    let src=depth.map(h=>opacity*Math.exp(-Math.max(h,0)/height));
    for(const axis of [0,1]){
      const std=Math.max(0.85,sigma*n/(axis?d:w)),radius=Math.ceil(2.8*std);
      const weights=Array.from({length:radius*2+1},(_,i)=>Math.exp(-0.5*((i-radius)/std)**2));
      const norm=weights.reduce((a,b)=>a+b,0);
      const out=new Float32Array(n*n);
      for(let i=0;i<n*n;i++){
        const j=axis?Math.floor(i/n):i%n;
        for(let k=Math.max(-j,-radius);k<=Math.min(radius,n-1-j);k++)
          out[i]+=src[i+k*(axis?n:1)]*weights[k+radius]/norm;
      }
      src=out;
    }
    for(let i=0;i<n*n;i++)alpha[i]+=src[i];
  }
  return {alpha,w,d};
}

export function attachContact(key:string,model:T.Group,size:T.Vector3,slot:T.Group){
  if(!floorItems.test(key))return;
  const first=model.getObjectByProperty('isMesh',true) as T.Mesh|undefined;
  if(!first)return;
  const cached=contacts.get(first.geometry)??new Map<string,T.Mesh>();
  contacts.set(first.geometry,cached);
  const id=key+size.toArray().join(',');
  let master=cached.get(id);
  if(!master){
    const {alpha,w,d}=bakeContact(model,size);
    const pixels=new Uint8Array(alpha.length*4).fill(255);
    alpha.forEach((v,i)=>pixels[4*i+3]=Math.round(255*v));
    const map=new T.DataTexture(pixels,resolution,resolution);
    map.minFilter=map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    const mat=new T.MeshBasicMaterial({map,color:0x21170e,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
    master=new T.Mesh(new T.PlaneGeometry(w,d),mat);
    master.rotation.x=-Math.PI/2;
    master.position.y=key==='coffee_table'?0.024:0.005;
    master.name='Baked floor contact';
    master.userData.sharedAssetClone=true;
    cached.set(id,master);
  }
  const shadow=master.clone();
  shadow.raycast=()=>{};
  slot.add(shadow);
}
