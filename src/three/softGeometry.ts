import * as T from 'three';
import forms from './soft.json';

export function softGeometry(part:keyof typeof forms) {
  const data=forms[part];
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
  geometry.setIndex(data.i);
  geometry.computeVertexNormals();
  if(part==='pillow'){
    const normals=geometry.getAttribute('normal');
    for(let j=0;j<=32;j++){
      const first=j*73,last=first+72;
      const n=new T.Vector3().fromBufferAttribute(normals,first)
        .add(new T.Vector3().fromBufferAttribute(normals,last)).normalize();
      normals.setXYZ(first,n.x,n.y,n.z);
      normals.setXYZ(last,n.x,n.y,n.z);
    }
  }
  return geometry;
}
