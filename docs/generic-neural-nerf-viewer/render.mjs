/* Neural volume rendering, exactly learned 2x32 positional MLP. CPU only. */
export function renderNerf(p,camera,width=80,height=60){
 const M=camera.c2wOpenCV,K=camera.K,origin=M.map(row=>Math.fround(row[3]));
 const f=Math.fround;
 const delta=(9-.05)/32;
 const pos=new Float32Array(33),de=new Float32Array(15),h=new Float32Array(32),j=new Float32Array(32);
 const rgba=new Uint8ClampedArray(width*height*4);
 const sigmoid=v=>1/(1+Math.exp(-Math.max(-30,Math.min(30,v))));
 function enc(out,x,y,z,L){
  out[0]=x;out[1]=y;out[2]=z;const cs=3+3*L;
  for(let l=0;l<L;l++){const k=f(Math.PI*2**l),a=f(x*k),b=f(y*k),c=f(z*k);const index=3+3*l;out[index]=Math.sin(a);out[index+1]=Math.sin(b);out[index+2]=Math.sin(c);out[cs+3*l]=Math.cos(a);out[cs+3*l+1]=Math.cos(b);out[cs+3*l+2]=Math.cos(c);}
 }
 const colorBias=new Float64Array(3);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const u=((x+.5)*480/width-K[0][2])/K[0][0],v=((y+.5)*360/height-K[1][2])/K[1][1];
   let dx=M[0][0]*u+M[0][1]*v+M[0][2],dy=M[1][0]*u+M[1][1]*v+M[1][2],dz=M[2][0]*u+M[2][1]*v+M[2][2];
   const norm=Math.hypot(dx,dy,dz);dx=f(dx/norm);dy=f(dy/norm);dz=f(dz/norm);enc(de,dx,dy,dz,2);
   for(let k=0;k<3;k++){let q=p.bc[k];for(let t=0;t<15;t++)q+=de[t]*p.wc[(32+t)*3+k];colorBias[k]=q;}
   let trans=1,red=0,green=0,blue=0;
   for(let s=0;s<32;s++){
    const t=f(.05+f(delta*(s+.5)));
    enc(pos,f(f(origin[0]+f(t*dx))/4),f(f(origin[1]+f(t*dy))/4),f(f(origin[2]+f(t*dz))/4),5);
    h.set(p.b1); for(let i=0;i<33;i++){const row=i*32,q=pos[i];for(let k=0;k<32;k++)h[k]+=q*p.w1[row+k];}
    for(let k=0;k<32;k++)h[k]=Math.max(0,h[k]);
    j.set(p.b2);for(let i=0;i<32;i++){const row=i*32,q=h[i];for(let k=0;k<32;k++)j[k]+=q*p.w2[row+k];}
    let raw=p.bd[0],r=colorBias[0],g=colorBias[1],b=colorBias[2];
    for(let i=0;i<32;i++){const q=Math.max(j[i],0);raw+=q*p.wd[i];r+=q*p.wc[3*i];g+=q*p.wc[3*i+1];b+=q*p.wc[3*i+2];}
    const sigma=Math.max(raw,0)+Math.log1p(Math.exp(-Math.abs(raw))), tau=sigma*delta, T=Math.exp(-tau),weight=trans*(-Math.expm1(-tau));
    red+=weight*sigmoid(r);green+=weight*sigmoid(g);blue+=weight*sigmoid(b);trans*=T;
   }
   const n=(y*width+x)*4; rgba[n]=255*(red+.5*trans);rgba[n+1]=255*(green+.5*trans);rgba[n+2]=255*(blue+.5*trans);rgba[n+3]=255;
 }
 return rgba;
}
