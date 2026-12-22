/* CPU reference viewer; scalar color trained in sRGB, no tone mapping.
 * Layout: xyz, sigmaXYZ, quaternion WXYZ, alpha, rgb (14 float32). */
export function renderGaussians(data, camera, width=160, height=120) {
  if(data.length%14) throw new Error('invalid packed Gaussian array');
  const W=camera.w2cOpenCV, K=camera.K, fx=K[0][0]*width/320, fy=K[1][1]*height/240, cx=K[0][2]*width/320,cy=K[1][2]*height/240;
  const projected=[];
  for(let i=0;i<data.length;i+=14){
    const a=data.subarray(i,i+14), [x,y,z,sx,sy,sz,qw,qx,qy,qz,opacity]=a;
    const vx=W[0][0]*x+W[0][1]*y+W[0][2]*z+W[0][3],vy=W[1][0]*x+W[1][1]*y+W[1][2]*z+W[1][3],vz=W[2][0]*x+W[2][1]*y+W[2][2]*z+W[2][3];
    if(vz<=.05||vz>=30||opacity<=0) continue;
    const qnorm=Math.hypot(qw,qx,qy,qz), [w,j,k,l]=[qw,qx,qy,qz].map(q=>q/qnorm);
    const M=[[1-2*(k*k+l*l),2*(j*k-l*w),2*(j*l+k*w)],[2*(j*k+l*w),1-2*(j*j+l*l),2*(k*l-j*w)],[2*(j*l-k*w),2*(k*l+j*w),1-2*(j*j+k*k)]];
    const P=W.slice(0,3).map(row=>[0,1,2].map(c=>(row[0]*M[0][c]+row[1]*M[1][c]+row[2]*M[2][c])*a[c+3]));
    const xx=Math.max(-cx/fx-.3*width/(2*fx),Math.min((width-cx)/fx+.3*width/(2*fx),vx/vz)), yy=Math.max(-cy/fy-.3*height/(2*fy),Math.min((height-cy)/fy+.3*height/(2*fy),vy/vz));
    const U=P[0].map((e,c)=>fx/vz*(e-xx*P[2][c])),V=P[1].map((e,c)=>fy/vz*(e-yy*P[2][c]));
    let A=.3,B=0,C=.3; for(let c=0;c<3;c++){ A+=U[c]*U[c]; B+=U[c]*V[c]; C+=V[c]*V[c]; }
    const det=A*C-B*B; if(det<=0)continue;
    const px=fx*vx/vz+cx, py=fy*vy/vz+cy;
    const rx=Math.ceil(3.33*Math.sqrt(A)),ry=Math.ceil(3.33*Math.sqrt(C));
    if(px+rx<0||px-rx>=width||py+ry<0||py-ry>=height)continue;
    projected.push({i,px,py,z:vz,rx,ry,ia:C/det,ib:-B/det,ic:A/det,opacity,r:a[11],g:a[12],b:a[13]});
  }
  projected.sort((a,b)=>a.z-b.z||a.i-b.i);
  const pix=width*height, trans=new Float32Array(pix).fill(1), accum=new Float32Array(pix*3);
  let samples=0;
  for(const s of projected){
    const minX=Math.max(0,Math.floor(s.px-s.rx)),maxX=Math.min(width-1,Math.ceil(s.px+s.rx)),minY=Math.max(0,Math.floor(s.py-s.ry)),maxY=Math.min(height-1,Math.ceil(s.py+s.ry));
    for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++){
      const p=y*width+x,t=trans[p]; if(t<1e-4)continue;
      const dx=x+.5-s.px,dy=y+.5-s.py;
      const power=-.5*(s.ia*dx*dx+2*s.ib*dx*dy+s.ic*dy*dy);
      if(power>0)continue;
      const alpha=Math.min(.999,s.opacity*Math.exp(power)); if(alpha<1/255)continue;
      const f=t*alpha;
      accum[p*3]+=f*s.r;accum[p*3+1]+=f*s.g;accum[p*3+2]+=f*s.b;
      trans[p]=t*(1-alpha);samples++;
    }
  }
  const rgba=new Uint8ClampedArray(pix*4);
  for(let p=0;p<pix;p++){
    for(let c=0;c<3;c++)rgba[p*4+c]=(accum[p*3+c]+.5*trans[p])*255;
    rgba[p*4+3]=255;
  }
  return {rgba,visible:projected.length,samples};
}
