import * as T from 'three';
import visibility from './visibility.json';
import {surfaceDetail} from './surfaceDetail';
import {makeFinishCache} from './finishCache';

const index:Record<string,{offset:number;counts:number[]}>=visibility;
const visibilityBytes = makeFinishCache<string, Uint8Array>(async url => {
  const response = await fetch(url,{signal:AbortSignal.timeout?.(8500)});
  return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
});

// Always leave the original GLTF intact if an asset is updated or unavailable.
export async function shadeModel(root:T.Object3D,url:string,strength=0.33,entranceVariant?:'current'|'historic') {
  const layout=index[url];
  if(!layout)return;
  const marked=entranceVariant && url==='/hybrid/heritage-depth.glb';
  const sidecar=entranceVariant==='historic'?'/hybrid/heritage-lintel-historic-visibility.bin':'/hybrid/heritage-lintel-visibility.bin';
  if(marked && root.userData.barclayMarkedEntrance!==entranceVariant)return;
  const counts=marked ? root.userData.entranceAoCounts as readonly number[] | undefined : layout.counts;
  if(!Array.isArray(counts)||counts.length>160||
    counts.some(n=>typeof n!=='number'||!Number.isInteger(n)||n<1||n>100000))return;
  const bytes = await visibilityBytes(marked?sidecar:'/finish/visibility.bin?v=128b');
  if(!bytes)return;
  const meshes:T.Mesh[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)});
  if(meshes.length!==counts.length || meshes.some((m,i)=>m.geometry.attributes.position.count!==counts[i]))return;
  if(marked && counts.reduce((sum,n)=>sum+n,0)!==bytes.length) return;
  let start=marked?0:layout.offset;
  const seen=new Set<T.BufferGeometry>();
  for(const mesh of meshes){
    const g=mesh.geometry, count=g.attributes.position.count, base=start;
    start+=count;
    if(start>bytes.length || seen.has(g) || g.attributes.color)continue;
    seen.add(g);
    const mat=mesh.material;
    if(!(mat instanceof T.MeshStandardMaterial)||mat.transparent||mat.alphaTest>0||
       /glass|glazing|backdrop|emissive|leaves|lamp_light|screen|mirror/i.test(mat.name))continue;
    const rgb=new Uint8Array(count*3);
    const amount=mat.aoMap?strength*0.48:strength;
    for(let i=0;i<count;i++){
      const v=Math.round(255-(255-bytes[base+i])*amount);
      rgb.fill(v,i*3,i*3+3);
    }
    g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true));
    mat.vertexColors=true;
    mat.needsUpdate=true;
  }
}

const decodedTile = makeFinishCache<string, T.Texture>(async variant => {
  const t = await new T.TextureLoader().loadAsync('/finish/'+variant+'.webp');
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=variant.endsWith('-m')?1:4;
  return t;
});
function tile(kind:string){
  const mobile=matchMedia('(max-width: 700px)').matches;
  return decodedTile(kind+(mobile?'-m':''));
}

// Run on each master once, before cloning. Preserve embedded scans and maps.
export async function refineMaster(root:T.Object3D,url:string) {
  const materials=new Set<T.MeshStandardMaterial>();
  root.traverse(o=>{
    if(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)materials.add(o.material);
  });
  await Promise.all([shadeModel(root,url),...[...materials].map(async m=>{
    const n=m.name;
    if(/^(Fabric|Towel|Sofa_01|GothicBed_01)/i.test(n)){
      const t=await tile('woven');
      if(t)surfaceDetail(m,t,2.45,0.66,0.00055);
    }else if(/^(Oak$|Oak_Board|Walnut|CoffeeTable|ClassicNightstand|ClassicConsole|wooden_|painted_wooden|carved_wooden)/i.test(n)){
      const t=await tile('oak');
      if(t)surfaceDetail(m,t,0.88,m.map?0.48:1.05,0.0008);
      if(/^(CoffeeTable|ClassicConsole|ClassicNightstand)/.test(n)){
        const base=m.onBeforeCompile, key=m.customProgramCacheKey();
        m.onBeforeCompile=function(shader,renderer){
          base.call(this,shader,renderer);
          shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
            #include <map_fragment>
            vec3 timber = max(diffuseColor.rgb,vec3(0.0));
            diffuseColor.rgb = mix(pow(timber,vec3(0.73,0.77,0.81)),timber,smoothstep(0.07,0.32,timber.r));
          `);
        };
        m.customProgramCacheKey=()=>key+'-dark-wood';
      }
    }else if(/^(Steel|Chrome|Brass|metal$)/i.test(n)){
      m.metalness=0.88;
      m.roughness=/polished|chrome/i.test(n)?0.19:0.36;
    }else if(/^(Ceramic|Gloss_White|Acrylic|Enamel)$/i.test(n)){
      m.roughness=0.25;m.metalness=0;
    }else if(/^(Concrete|Worktop)$/i.test(n)){
      const t=await tile('limestone');
      if(t)surfaceDetail(m,t,0.9,0.57,0.001);
    }
  })]);
}
