import * as T from 'three';
import source from './frontTwinOrielSource.json';
// Existing E02-A/E03-A plan graphic: approximate side/centre/side .22/.56/.22.
// Preserve existing source extents, floor heights and central projection; no survey dimensions.
export const orielGraphicFractions=[.22,.56,.22] as const;
export const orielUnits=[{lo:4.49698543548584,hi:8.640376091003418,oldA:5.958115339279175,oldB:7.179245471954346},{lo:28.894941329956055,hi:33.038330078125,oldA:30.35607147216797,oldB:31.57720184326172}] as const;
export function frontTwinOrielRequested(search:string,westReady:boolean){const f=new URLSearchParams(search).getAll('frontTwinOrielReview');return westReady&&(f.length===0||(f.length===1&&f[0]==='1'));}
// Evidence: both supplied Apple street photographs show three centre-face columns
// on each F1/F2 oriel, not the two-column model proxy. Side faces remain unchanged.
// Only existing central bar source tuples are moved/duplicated, preserving width.
const centreMullionOrdinals:Readonly<Record<number,readonly number[]>>={10:[2472,2592],13:[2220,2340]};
export function frontOrielCentreRequested(search:string){const f=new URLSearchParams(search).getAll('frontOrielCentreReview');return f.length===1&&f[0]==='1';}
// Observed stacked horizontal crown bands; exact profile depths are unmeasured.
// Fractions are an editable graphic approximation within existing cap envelope.
const crownOrdinals=[1048,1144] as const;
const crownY0=12.628,crownY1=13.078;
const crownProfile=[[0,.90],[.04,.95],[.16,.95],[.19,.86],[.62,.86],[.65,.96],[.76,.96],[.79,.89],[.86,.89],[.89,1],[1,1]] as const;
export function frontOrielFinishRequested(search:string){const f=new URLSearchParams(search).getAll('frontOrielFinishReview');return f.length===1&&f[0]==='1';}
function crownPoint(p:T.Vector3){
 const y=T.MathUtils.clamp((p.y-crownY0)/(crownY1-crownY0),0,1);let d=1;
 for(let i=1;i<crownProfile.length;i++){const [a,v]=crownProfile[i-1],[b,w]=crownProfile[i];if(y<=b){d=T.MathUtils.lerp(v,w,(y-a)/(b-a));break;}}
 return new T.Vector3(p.x,p.y,.4+(p.z-.4)*d);
}
export function orielPoint(p:T.Vector3,unit:typeof orielUnits[number]){
 const {lo,hi,oldA,oldB}=unit,w=hi-lo,a=lo+w*.22,b=hi-w*.22;let x=p.x,f=2/15; // preserve existing .08 model frame-depth at the outer return; not surveyed
 if(x>=lo&&x<=oldA){const t=(x-lo)/(oldA-lo);x=lo+(a-lo)*t;f+=(1-f)*t;}
 else if(x>oldA&&x<oldB){x=a+(b-a)*(x-oldA)/(oldB-oldA);f=1;}
 else if(x>=oldB&&x<=hi){const t=(hi-x)/(hi-oldB);x=hi-(hi-b)*t;f+=(1-f)*t;}
 // Entire backing plane z=.4 remains fixed in depth. Source roof/sill maximum depth
 // is preserved at the central facet; no new depth extends beyond the old box.
 return new T.Vector3(x,p.y,.4+(p.z-.4)*f);
}
type W=[number,number,number];
const init:W[]=[[1,0,0],[0,1,0],[0,0,1]];
function clip(poly:W[],xs:number[],cut:number,sign:number){const out:W[]=[];const side=(w:W)=>sign*(w.reduce((v,a,k)=>v+a*xs[k],0)-cut);for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],fa=side(a),fb=side(b);if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push(a.map((v,i)=>v+t*(b[i]-v)) as W)}}return out;}
function point(v:T.Vector3[],w:W){return new T.Vector3().addScaledVector(v[0],w[0]).addScaledVector(v[1],w[1]).addScaledVector(v[2],w[2]);}
function key(i:ArrayLike<number>,t:number){return `${i[t*3]},${i[t*3+1]},${i[t*3+2]}`;}
function derive(mesh:T.Mesh,frontToLocal:T.Matrix4,localToFront:T.Matrix4,selected:number[],centreKeys:ReadonlySet<string>,crownKeys:ReadonlySet<string>){
 const g=mesh.geometry,ix=g.getIndex()!,p=g.getAttribute('position'),attrs=Object.entries(g.attributes).filter(([n])=>!['position','normal','tangent'].includes(n));
 const data=new Map(attrs.map(([n])=>[n,[] as number[]]));const pos:number[]=[],norm:number[]=[],indices:number[]=[];
 for(const t of selected){const ids=[ix.getX(t*3),ix.getX(t*3+1),ix.getX(t*3+2)],v=ids.map(i=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(localToFront)),xs=v.map(q=>q.x),mid=xs.reduce((s,x)=>s+x,0)/3,unit=orielUnits[mid<18?0:1];
  const changeCentre=centreKeys.has(key(ix.array,t)),changeCrown=crownKeys.has(key(ix.array,t));
  if(changeCrown&&v.some(q=>q.y<crownY0-.0001||q.y>crownY1+.0001))throw Error('Twin oriel crown source guard');
  if(changeCentre&&xs.some(x=>Math.abs(x-(unit.oldA+unit.oldB)/2)>.0251))throw Error('Twin oriel centre mullion source guard');
  const shifts=changeCentre?[-(unit.oldB-unit.oldA-.18)/6,(unit.oldB-unit.oldA-.18)/6]:[0];
  if(xs.some(x=>x<unit.lo-.2||x>unit.hi+.2)||v.some(q=>q.y<5.4||q.y>13.1||q.z<.35-1e-4||q.z>1.201))throw Error('Twin oriel source position guard');
  // Split at true geometric breaks before mapping; all original source properties
  // are interpolated on triangle edges. Shared seams use the same affine formula.
  const cuts=[-Infinity,unit.lo,unit.oldA,unit.oldB,unit.hi,Infinity];
  let segs=xs.every(x=>Math.abs(x-xs[0])<1e-7)?[init]:cuts.slice(0,-1).map((lo,i)=>{let poly=init;if(Number.isFinite(lo))poly=clip(poly,xs,lo,1);if(Number.isFinite(cuts[i+1]))poly=clip(poly,xs,cuts[i+1],-1);return poly;});
  if(changeCrown){const ys=v.map(q=>q.y);if(!ys.every(y=>Math.abs(y-ys[0])<1e-7)){const yCuts=[-Infinity,...crownProfile.slice(1,-1).map(([y])=>crownY0+(crownY1-crownY0)*y),Infinity];segs=segs.flatMap(poly=>yCuts.slice(0,-1).map((lo,i)=>{let p=poly;if(Number.isFinite(lo))p=clip(p,ys,lo,1);if(Number.isFinite(yCuts[i+1]))p=clip(p,ys,yCuts[i+1],-1);return p;}));}}
  for(const shift of shifts)for(const poly of segs)for(let k=1;k<poly.length-1;k++){const ws=[poly[0],poly[k],poly[k+1]],old=ws.map(w=>point(v,w)),newp=old.map(q=>orielPoint(changeCrown?crownPoint(q):shift===0?q:q.clone().add(new T.Vector3(shift,0,0)),unit).applyMatrix4(frontToLocal)),oldArea=old[1].clone().sub(old[0]).cross(old[2].clone().sub(old[0])).length();if(oldArea<1e-8)continue;
   const normal=newp[1].clone().sub(newp[0]).cross(newp[2].clone().sub(newp[0]));if(normal.length()<1e-10||!newp.every(q=>Number.isFinite(q.x+q.y+q.z)))throw Error('Twin oriel degenerate deformation '+mesh.name+' '+t+' oldArea='+oldArea+' newArea='+normal.length()+' old='+old.map(p=>p.toArray()).join(';'));normal.normalize();
   for(let corner=0;corner<3;corner++){indices.push(pos.length/3);pos.push(...newp[corner].toArray());norm.push(...normal.toArray());for(const [name,a] of attrs){for(let j=0;j<a.itemSize;j++)data.get(name)!.push(ids.reduce((sum,id,r)=>sum+ws[corner][r]*a.getComponent(id,j),0));}}
  }
 }
 if(!indices.length)throw Error('Twin oriel empty geometry');const result=new T.BufferGeometry();result.setAttribute('position',new T.Float32BufferAttribute(pos,3));result.setAttribute('normal',new T.Float32BufferAttribute(norm,3));for(const [name,a] of attrs)result.setAttribute(name,new T.Float32BufferAttribute(data.get(name)!,a.itemSize));result.setIndex(indices);result.computeBoundingBox();result.computeBoundingSphere();return result;
}
export function installFrontTwinOrielReview(model:T.Object3D,centreReview=false,finishReview=false){
 model.updateMatrixWorld(true);const all:T.Mesh[]=[];model.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))all.push(o)});
 const front=all.find(o=>o.geometry.getAttribute('position')?.count===2478&&o.name.replace(/ /g,'_').startsWith('HERO_RB_cartouche'));if(!front)throw Error('Twin oriel no exact front frame');
 const frontWorld=front.matrixWorld.clone(),inv=frontWorld.clone().invert(),prepared:{mesh:T.Mesh;retained:T.BufferGeometry;child:T.Mesh}[]=[];
 try{for(const spec of source){const sourceKeys=new Set(spec.triples.map(x=>x.join(','))),seen=new Set<string>(),centreKeys=new Set<string>(),crownKeys=new Set<string>();
   if(finishReview&&spec.mesh===9)for(const start of crownOrdinals)for(let n=start;n<start+12;n++){const i=spec.ordinals.indexOf(n);if(i<0)throw Error('Twin oriel crown source ordinal missing');crownKeys.add(spec.triples[i].join(','));}
   if(centreReview)for(const start of centreMullionOrdinals[spec.mesh]??[])for(let n=start;n<start+12;n++){const i=spec.ordinals.indexOf(n);if(i<0)throw Error('Twin oriel centre source ordinal missing');centreKeys.add(spec.triples[i].join(','));}
   const matching=all.filter(o=>o.geometry.getAttribute('position')?.count===spec.vertices&&o.material instanceof T.MeshStandardMaterial&&o.material.name===spec.material&&(o.name.replace(/ /g,'_').startsWith(spec.node)||o.parent?.name.replace(/ /g,'_').startsWith(spec.node)));
   for(const o of matching){const g=o.geometry,ix=g.getIndex();if(!ix||g.groups.length||Object.keys(g.morphAttributes).length)throw Error('Twin oriel source index layout');const pick:number[]=[],keep:number[]=[];for(let t=0;t<ix.count/3;t++){const k=key(ix.array,t);if(sourceKeys.has(k)){if(seen.has(k))throw Error('Twin oriel duplicate exact source face');seen.add(k);pick.push(t);}else keep.push(ix.getX(t*3),ix.getX(t*3+1),ix.getX(t*3+2));}if(!pick.length)continue;
    const a=inv.clone().multiply(o.matrixWorld),back=o.matrixWorld.clone().invert().multiply(frontWorld),next=derive(o,back,a,pick,centreKeys,crownKeys),retained=new T.BufferGeometry();for(const [n,attr] of Object.entries(g.attributes))retained.setAttribute(n,attr);retained.setIndex(keep);retained.boundingBox=g.boundingBox?.clone()??null;retained.boundingSphere=g.boundingSphere?.clone()??null;
    const child=new T.Mesh(next,o.material);child.name='Front_twin_oriel_REVIEW_'+spec.mesh;child.castShadow=o.castShadow;child.receiveShadow=o.receiveShadow;child.frustumCulled=o.frustumCulled;child.renderOrder=o.renderOrder;child.layers.mask=o.layers.mask;prepared.push({mesh:o,retained,child});
   }if(seen.size!==sourceKeys.size)throw Error(`Twin oriel source coverage ${spec.mesh}: ${seen.size}/${sourceKeys.size}`);
  }
 }catch(e){for(const p of prepared){p.retained.dispose();p.child.geometry.dispose();}throw e;}
 // All selected source triangles resolve exactly once before modifying the scene.
 for(const {mesh,retained,child} of prepared){mesh.geometry=retained;mesh.add(child);}
 return prepared.reduce((sum,p)=>sum+p.child.geometry.getIndex()!.count/3,0);
}


