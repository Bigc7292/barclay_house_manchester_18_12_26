import * as T from 'three';

export const LGF_PICK_ONLY_LAYER = 30;
export const LGF_PICK_LAYER_MASK = (1 << LGF_PICK_ONLY_LAYER) | 1;

function bytesEqual(a: ArrayBufferView, b: ArrayBufferView): boolean {
  if (a.constructor !== b.constructor || a.byteLength !== b.byteLength) return false;
  if (a.buffer === b.buffer && a.byteOffset === b.byteOffset) return true;
  const x = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const y = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  for(let i=0;i<x.length;i++) if(x[i]!==y[i])return false;
  return true;
}
function equalAttribute(a:T.BufferAttribute,b:T.BufferAttribute):boolean {
  return a.itemSize===b.itemSize && a.normalized===b.normalized && a.gpuType===b.gpuType && bytesEqual(a.array,b.array);
}
export function identicalStaticGeometry(a:T.BufferGeometry,b:T.BufferGeometry):boolean {
  if(a===b)return true;
  const names=Object.keys(a.attributes).sort(), other=Object.keys(b.attributes).sort();
  if(names.join('|')!==other.join('|') || a.drawRange.start!==b.drawRange.start || a.drawRange.count!==b.drawRange.count || JSON.stringify(a.groups)!==JSON.stringify(b.groups))return false;
  for(const name of names){const x=a.getAttribute(name),y=b.getAttribute(name);if(!(x instanceof T.BufferAttribute)||!(y instanceof T.BufferAttribute)||!equalAttribute(x,y))return false;}
  return a.index && b.index ? equalAttribute(a.index,b.index) : a.index===b.index;
}
function allowedParent(parent:T.Object3D):boolean {
  return /^Wall_[\w]+$/.test(parent.name)||/^stair_g1[123]$/.test(parent.name)||parent.name==='Ceiling_LowerGF';
}
function geometryAllowed(g:T.BufferGeometry):boolean {
  return Object.keys(g.morphAttributes).length===0 && Object.keys(g.attributes).every(k=>['position','normal','uv','uv1','color','tangent'].includes(k)&&g.getAttribute(k) instanceof T.BufferAttribute);
}
function orthogonalPositive(m:T.Matrix4):boolean {
  const e=m.elements;if(!e.every(Number.isFinite)||m.determinant()<=0)return false;
  const x=new T.Vector3(e[0],e[1],e[2]),y=new T.Vector3(e[4],e[5],e[6]),z=new T.Vector3(e[8],e[9],e[10]);
  if(Math.min(x.lengthSq(),y.lengthSq(),z.lengthSq())<1e-12)return false;
  x.normalize();y.normalize();z.normalize();return Math.max(Math.abs(x.dot(y)),Math.abs(x.dot(z)),Math.abs(y.dot(z)))<1e-6;
}
function eligible(o:T.Object3D,collidable:Set<T.Object3D>,interactive:Set<T.Object3D>):o is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial> {
  if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh||!o.parent||!allowedParent(o.parent)||!o.visible||o.layers.mask!==1||!o.matrixAutoUpdate||o.children.length||collidable.has(o))return false;
  for(let a:T.Object3D|null=o;a;a=a.parent)if(interactive.has(a)||/door|curtain|drape|glass|mirror|fallback|proc|water|assetSlot/i.test(a.name))return false;
  if(o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||o.onBeforeShadow!==T.Object3D.prototype.onBeforeShadow||o.onAfterShadow!==T.Object3D.prototype.onAfterShadow||o.customDepthMaterial||o.customDistanceMaterial)return false;
  const m=o.material;if(!(m instanceof T.MeshStandardMaterial)||m instanceof T.MeshPhysicalMaterial||!m.visible||m.transparent||m.alphaTest!==0||m.opacity!==1||!m.depthWrite||!m.depthTest||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return false;
  if(!geometryAllowed(o.geometry))return false;
  o.updateMatrix();return orthogonalPositive(o.matrix);
}
function versions(g:T.BufferGeometry):string {
  return Object.keys(g.attributes).sort().map(k=>`${k}:${(g.getAttribute(k) as T.BufferAttribute).version}`).join('|')+':'+(g.index?.version??-1);
}
export function batchLowerGfStaticSiblings(root:T.Object3D,collidable:readonly T.Object3D[],interactive:readonly T.Object3D[]) {
  const coll=new Set(collidable), interact=new Set(interactive);
  const candidates:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
  let layerConflict=false;
  root.traverse(o=>{if(o.layers.mask&(1<<LGF_PICK_ONLY_LAYER))layerConflict=true;if(eligible(o,coll,interact))candidates.push(o);});
  const groups:typeof candidates[]=[];
  if(!layerConflict)for(const mesh of candidates){
    const group=groups.find(g=>{const a=g[0];return a.parent===mesh.parent&&a.material===mesh.material&&a.castShadow===mesh.castShadow&&a.receiveShadow===mesh.receiveShadow&&a.renderOrder===mesh.renderOrder&&a.frustumCulled===mesh.frustumCulled&&identicalStaticGeometry(a.geometry,mesh.geometry);});
    if(group)group.push(mesh);else groups.push([mesh]);
  }
  const active=groups.filter(g=>g.length>1).map(group=>{
    const first=group[0],parent=first.parent!;
    const batch=new T.InstancedMesh(first.geometry,first.material,group.length);
    batch.name='LowerGF_StaticRenderBatch';batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder;batch.frustumCulled=first.frustumCulled;
    batch.raycast=()=>{}; // Originals preserve exact face/vertex picking and IDs.
    const originals=group.map((mesh,i)=>{
      batch.setMatrixAt(i,mesh.matrix);mesh.layers.set(LGF_PICK_ONLY_LAYER);
      return {mesh,geometry:mesh.geometry,material:mesh.material,versions:versions(mesh.geometry),position:mesh.position.clone(),rotation:mesh.quaternion.clone(),scale:mesh.scale.clone(),cast:mesh.castShadow,receive:mesh.receiveShadow,renderOrder:mesh.renderOrder,frustum:mesh.frustumCulled};
    });
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);
    return {batch,parent,originals};
  });
  const restore=(group:typeof active[number])=>{
    group.batch.removeFromParent();group.batch.dispose();
    for(const {mesh} of group.originals)if(mesh.layers.mask===(1<<LGF_PICK_ONLY_LAYER))mesh.layers.set(0);
  };
  return {
    layerConflict,
    get batches(){return active.length;},
    get savedDrawUpperBound(){return active.reduce((n,g)=>n+g.originals.length-1,0);},
    get originals(){return active.reduce((n,g)=>n+g.originals.length,0);},
    validate(){
      // Parent visibility can change as a whole (ceiling for Walk/Orbit); preserve it.
      // Any individual mesh mutation dissolves its exact batch before the next draw.
      for(let i=active.length-1;i>=0;i--){const g=active[i];if(g.originals.some(o=>o.mesh.parent!==g.parent||!o.mesh.visible||o.mesh.layers.mask!==(1<<LGF_PICK_ONLY_LAYER)||o.mesh.geometry!==o.geometry||o.mesh.material!==o.material||versions(o.mesh.geometry)!==o.versions||!o.mesh.position.equals(o.position)||!o.mesh.quaternion.equals(o.rotation)||!o.mesh.scale.equals(o.scale)||o.mesh.castShadow!==o.cast||o.mesh.receiveShadow!==o.receive||o.mesh.renderOrder!==o.renderOrder||o.mesh.frustumCulled!==o.frustum)){restore(g);active.splice(i,1);}}
    },
    dispose(){for(const g of active)restore(g);active.length=0;},
  };
}
