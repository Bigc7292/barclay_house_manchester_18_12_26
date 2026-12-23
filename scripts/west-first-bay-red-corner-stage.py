import argparse,hashlib,json,shutil
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--fixture',type=Path,required=True);p.add_argument('--gains',type=Path,required=True);a=p.parse_args();r=a.fixture.resolve();src=r/'candidate/src/three/exteriorMasonry.ts';backup=r/'candidate-exteriorMasonry-before-red-corner.ts';dst=src.with_name('redCornerNoonReview.ts');sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert r.name.startswith('west-visual-fixture-') and sha(src)=='1c96783c1f7035c3c9b38c5e405b2710080af49bdcdd0d3cfac3aca9df46ad56' and not backup.exists() and not dst.exists();g=json.loads(a.gains.read_text());assert set(g)=={'8','974','1022','167','183','2'};assert all(1<=v<=3.15 for vals in g.values()for v in vals)
specs=[{'material':'Burmantofts_white_glazed_faience.001','vertices':2478,'indices':3732,'faces':[{'pair':[x,x+1],'gain':g[str(x)]}for x in [8,974,1022,167,183]]},{'material':'Dressed stone courses','vertices':48,'indices':72,'faces':[{'pair':[2,3],'gain':g['2']}]}]
body='''import {Mesh, MeshStandardMaterial, Vector3, type Object3D} from 'three';
// Detached fixture only: exact source rectangle-pairs from owner red markup.
// No geometry/index/UV/AO/normal mutation. Material clone per source primitive.
const specs = SPECS as {material:string;name?:string;vertices:number;indices:number;faces:{pair:number[];gain:number[]}[]}[];
const glsl=(v:Vector3|number[])=>`vec3(${(Array.isArray(v)?v:v.toArray()).map(n=>n.toFixed(8)).join(',')})`;
export function installRedCornerNoon(model:Object3D, uniforms:WeakMap<MeshStandardMaterial,{value:number}>) {
  model.updateMatrixWorld(true);
  const prepared:{mesh:Mesh;source:MeshStandardMaterial;code:string;id:number}[]=[];
  for (const [id,spec] of specs.entries()) {
    const found:Mesh[]=[];
    model.traverse(o=>{if(o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.name===spec.material && o.geometry.getAttribute('position').count===spec.vertices && o.geometry.getIndex()?.count===spec.indices && (!spec.name||o.name===spec.name)) found.push(o);});
    if(found.length!==1) throw Error('Red corner exact source signature mismatch '+id+' '+found.length);
    const mesh=found[0],pos=mesh.geometry.getAttribute('position'),idx=mesh.geometry.getIndex()!;
    const code=spec.faces.map(face=>{
      const points:Vector3[]=[];
      for(const ord of face.pair)for(let k=0;k<3;k++){
        const v=new Vector3().fromBufferAttribute(pos,idx.getX(ord*3+k)).applyMatrix4(mesh.matrixWorld);
        if(!points.some(p=>p.distanceToSquared(v)<1e-12))points.push(v);
      }
      if(points.length!==4)throw Error('Red corner rectangle vertex mismatch');
      const a=points[0],edges=points.slice(1).map(p=>p.clone().sub(a)).sort((a,b)=>a.lengthSq()-b.lengthSq());
      const [u,v,d]=edges;
      if(Math.abs(u.dot(v))>0.0001 || u.clone().add(v).distanceTo(d)>0.0001 || u.lengthSq()<1e-8||v.lengthSq()<1e-8)throw Error('Red corner rectangle not orthogonal');
      const n=u.clone().cross(v).normalize(),lo=points.reduce((x,p)=>x.min(p),points[0].clone()).addScalar(-.0003),hi=points.reduce((x,p)=>x.max(p),points[0].clone()).addScalar(.0003);
      return `if(all(greaterThanEqual(vPatinaPos,${glsl(lo)})) && all(lessThanEqual(vPatinaPos,${glsl(hi)}))) { vec3 q=vPatinaPos-${glsl(a)}; float uu=dot(q,${glsl(u.clone().divideScalar(u.lengthSq()))}); float vv=dot(q,${glsl(v.clone().divideScalar(v.lengthSq()))}); if(abs(dot(q,${glsl(n)}))<0.0003 && uu>=-0.00005 && uu<=1.00005 && vv>=-0.00005 && vv<=1.00005) redGain=${glsl(face.gain)}; }`;
    }).join('\\n');
    prepared.push({mesh,source:mesh.material as MeshStandardMaterial,code,id});
  }
  // Only after both exact identities and six rectangle pairs passed.
  for(const {mesh,source,code,id}of prepared){
    const clone=source.clone(),prior=source.onBeforeCompile.bind(source),key=source.customProgramCacheKey();const flag={value:0};uniforms.set(clone,flag);
    clone.onBeforeCompile=(shader,renderer)=>{prior(shader,renderer);shader.uniforms.redCornerNoon=flag;shader.fragmentShader='uniform float redCornerNoon;\\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\\n vec3 redGain=vec3(1.0); ${code} diffuseColor.rgb*=mix(vec3(1.0),redGain,redCornerNoon);`);};
    clone.customProgramCacheKey=()=>key+'|owner-red-corner-v1-'+id;clone.needsUpdate=true;mesh.material=clone;
  }
}
'''.replace('SPECS',json.dumps(specs,separators=(',',':')))
# Existing patina replacement retains #include <color_fragment>, so insert at end of
# its code (multiply commutes). Existing capture tracks the clone in the same map.
shutil.copyfile(src,backup);dst.write_text(body);s=src.read_text();s="import { installRedCornerNoon } from './redCornerNoonReview';\n"+s;anchor='  const materials = new Map<MeshStandardMaterial, MasonryColor>();';assert s.count(anchor)==1;s=s.replace(anchor,'  installRedCornerNoon(model, westCourseUniforms);\n'+anchor);src.write_text(s);report={'fixtureOnly':True,'previousMasonrySHA':sha(backup),'newMasonrySHA':sha(src),'helperSHA':sha(dst),'specs':specs,'geometryUnchanged':True,'NoonOnly':True,'maxGain':max(max(v)for v in g.values()),'priorSourceAssetsUnchanged':True,'maxPairTestsPerFragment':5};(r/'red-corner-stage-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))

