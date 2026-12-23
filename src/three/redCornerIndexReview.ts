import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Object3D } from 'three';
// Detached proposal. Original source binary/AO/normal/UV/texture descriptors unchanged.
// Runtime after AO + existing patina, original nonred material/program path retained.
export const redIndexSpecs = [
  { name:'Burmantofts_white_glazed_faience.001', vertices:2478, indices:3732, pairs:[
    { ords:[8,9], gain:[2.297,2.359,2.517] }, { ords:[974,975], gain:[1.821,1.849,1.962] },
    { ords:[1022,1023], gain:[1.950,2.006,2.126] }, { ords:[167,168], gain:[1.635,1.653,1.681] },
    { ords:[183,184], gain:[1.806,1.870,1.981] },
  ]},
  { name:'Dressed stone courses', vertices:48, indices:72, pairs:[ {ords:[2,3],gain:[1.695,1.731,1.768]} ]},
] as const;

type IndexArray=Uint8Array|Uint16Array|Uint32Array;
export function partitionRedIndices(input:IndexArray, pairs:readonly (readonly number[])[]) {
  if(input.length%3)throw Error('Red partition non-triangular source');
  const count=input.length/3, owner=new Map<number,number>();
  pairs.forEach((pair,k)=>{if(pair.length!==2)throw Error('Expected rectangle pair');for(const t of pair){
    if(!Number.isSafeInteger(t)||t<0||t>=count||owner.has(t))throw Error('Invalid red ordinal');owner.set(t,k);
  }});
  const sourceCtor=input.constructor as new(values:number[])=>IndexArray;
  const retained:number[]=[],selected=pairs.map(()=>[] as number[]),ordinalBuckets=pairs.map(()=>[] as number[]),retainedOrdinals:number[]=[];
  for(let t=0;t<count;t++){
    const k=owner.get(t),bucket=k===undefined?retained:selected[k],ord=k===undefined?retainedOrdinals:ordinalBuckets[k];
    bucket.push(input[3*t],input[3*t+1],input[3*t+2]);ord.push(t);
  }
  // Strict reconstruct every original ordered triple from disjoint ordinal lists.
  const reconstructed=new sourceCtor(Array.from({length:input.length},()=>0));
  const put=(a:number[],ords:number[])=>ords.forEach((t,i)=>reconstructed.set(a.slice(3*i,3*i+3),3*t));
  put(retained,retainedOrdinals);selected.forEach((a,k)=>put(a,ordinalBuckets[k]));
  if(retainedOrdinals.length+ordinalBuckets.flat().length!==count || !input.every((v,i)=>v===reconstructed[i]))throw Error('Red partition reconstruction failed');
  return {retained:new sourceCtor(retained),selected:selected.map(a=>new sourceCtor(a)),retainedOrdinals,selectedOrdinals:ordinalBuckets};
}

function indexOnly(source:BufferGeometry, indices:IndexArray) {
  // All vertex attribute objects reference the exact post-AO source buffers.
  // No vertex duplication, reindexing, normals, UV or material changes.
  const g=new BufferGeometry();
  for(const [name,attr]of Object.entries(source.attributes))g.setAttribute(name,attr);
  g.setIndex(new BufferAttribute(indices,1));g.name=source.name;
  g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;
  return g;
}
export type RedIndexGains=WeakMap<MeshStandardMaterial,readonly number[]>;
export function installRedIndexReview(model:Object3D,gains:RedIndexGains) {
  const prepared:{mesh:Mesh;retained:BufferGeometry;children:{mesh:Mesh;gain:readonly number[]}[]}[]=[];
  // Resolve every unique source signature before any scene mutation.
  for(const [specIndex,spec]of redIndexSpecs.entries()){
    const found:Mesh[]=[];model.traverse(o=>{if(o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.name===spec.name && o.geometry.getAttribute('position')?.count===spec.vertices && o.geometry.getIndex()?.count===spec.indices)found.push(o);});
    if(found.length!==1)throw Error('Red index source identity mismatch '+specIndex+' '+found.length);
    const mesh=found[0],source=mesh.geometry,material=mesh.material as MeshStandardMaterial,originalIndex=source.getIndex()!;
    if(source.groups.length || Object.keys(source.morphAttributes).length || source.drawRange.start!==0 || (source.drawRange.count!==Infinity&&source.drawRange.count!==originalIndex.count) || originalIndex.normalized)throw Error('Unexpected source primitive layout');
    const arr=originalIndex.array;if(!(arr instanceof Uint8Array||arr instanceof Uint16Array||arr instanceof Uint32Array))throw Error('Unexpected source index component');
    const split=partitionRedIndices(arr,spec.pairs.map(p=>p.ords));
    const retained=indexOnly(source,split.retained);
    const children=spec.pairs.map((pair,i)=>{
      const clone=material.clone();
      // Material.clone does not copy hooks. Preserve source's existing patina and program key EXACTLY.
      // No shader injection, new program or non-red material assignment.
      clone.onBeforeCompile=material.onBeforeCompile;
      clone.customProgramCacheKey=material.customProgramCacheKey;
      const child=new Mesh(indexOnly(source,split.selected[i]),clone);
      child.name=`Owner_red_corner_review_${specIndex}_${i}`;child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;
      child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;
      if(Object.keys(source.attributes).some(name=>child.geometry.getAttribute(name)!==source.getAttribute(name)||retained.getAttribute(name)!==source.getAttribute(name)))throw Error('Red partition attribute identity failure');
      return {mesh:child,gain:pair.gain};
    });prepared.push({mesh,retained,children});
  }
  for(const p of prepared){
    // Identity local child transforms inherit exact source world transform;
    // non-red mesh/material/name/render flags and its draw path remain original.
    p.mesh.geometry=p.retained;
    for(const c of p.children){gains.set(c.mesh.material as MeshStandardMaterial,c.gain);p.mesh.add(c.mesh);}
  }
}
