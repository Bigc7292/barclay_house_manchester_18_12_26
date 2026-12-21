import * as T from 'three';
import visibility from './visibility.json';
import {surfaceDetail} from './surfaceDetail';

const index:Record<string,{offset:number;counts:number[]}>=visibility;
let cache:Promise<Uint8Array|null>|undefined;

// Always leave the original GLTF intact if an asset is updated or unavailable.
export async function shadeModel(root:T.Object3D,url:string,strength=0.33) {
  const layout=index[url];
  if(!layout)return;
  cache ??= fetch('/finish/visibility.bin?v=128b',{signal:AbortSignal.timeout?.(8500)})
    .then(async r=>r.ok?new Uint8Array(await r.arrayBuffer()):null).catch(()=>null);
  const bytes=await cache;
  if(!bytes)return;
  const meshes:T.Mesh[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o)});
  if(meshes.length!==layout.counts.length || meshes.some((m,i)=>m.geometry.attributes.position.count!==layout.counts[i]))return;
  let start=layout.offset;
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

const tiles=new Map<string,Promise<T.Texture|null>>();
async function tile(kind:string){
  if(!tiles.has(kind)){
    const mobile=matchMedia('(max-width: 700px)').matches;
    tiles.set(kind,new T.TextureLoader().loadAsync('/finish/'+kind+(mobile?'-m':'')+'.png').then(t=>{
      t.wrapS=t.wrapT=T.RepeatWrapping;
      t.anisotropy=mobile?1:4;
      return t;
    }).catch(()=>null));
  }
  return tiles.get(kind)!;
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
