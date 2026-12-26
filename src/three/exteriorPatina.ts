import * as T from 'three';

// Display weather, not surveyed grime or geometry. Do not change the
// original GLB, PBR maps, baked AO, windows, lighting or topology.
export function exteriorWeatherKind(name:string): 'stone'|'render'|'roof'|undefined {
  if (/^(Inferred aged sill stone$|Inferred limestone return trim$|MAT_Arch_Rustication|MAT_Facade_Limestone|Portland[ _]stone\b|Dressed stone courses\b|Burmantofts|F04 carved faience$)/.test(name)) return 'stone';
  if (/^(Inferred painted masonry reveal$|Concrete_block(?:\.001)?|MAT_Canal_Render)$/.test(name)) return 'render';
  if (/^Roof(?:\.001)?$/.test(name)) return 'roof';
}
// Candidate admission is specific to the original, default-hook, mapless
// reveal/sill materials. Never inherit this receipt via material.clone().
const narrowFamilies = new Map<string, { weather: 'stone'|'render'; masonry: 'reveal'|'sillTrim' }>([
  ['Inferred painted masonry reveal', { weather: 'render', masonry: 'reveal' }],
  ['Inferred aged sill stone', { weather: 'stone', masonry: 'sillTrim' }],
  ['Inferred limestone return trim', { weather: 'stone', masonry: 'sillTrim' }],
]);
type PatinaReceipt = {
  name: string; kind: 'stone'|'render'; baseKey: string;
  hook: T.Material['onBeforeCompile']; keyHook: T.Material['customProgramCacheKey'];
  owners: { mesh: T.Mesh; geometry: T.BufferGeometry }[];
};
const originalPatina = new WeakMap<T.MeshStandardMaterial, PatinaReceipt>();
function originalMapless(m: T.MeshStandardMaterial) {
  const defines = m.defines;
  return m.constructor === T.MeshStandardMaterial && defines != null && Object.keys(defines).length === 1 &&
    Object.hasOwn(defines, 'STANDARD') && defines.STANDARD === '' &&
    !m.map && !m.alphaMap && !m.aoMap && !m.lightMap && !m.bumpMap &&
    !m.normalMap && !m.displacementMap && !m.roughnessMap && !m.metalnessMap &&
    !m.emissiveMap && !m.envMap && m.alphaTest === 0 && !m.transparent;
}
// Verify both function identities and exact original key; same-name clones,
// local shader stages, index-only splits of an admitted owner, and future
// names/kinds or map substitutions are intentionally ineligible.
export function narrowPatinaBaseKey(m: T.MeshStandardMaterial, masonry: string): string|undefined {
  const receipt = originalPatina.get(m), family = narrowFamilies.get(m.name);
  if (!receipt || !family || family.masonry !== masonry || family.weather !== receipt.kind ||
      m.name !== receipt.name || !originalMapless(m) ||
      m.onBeforeCompile !== receipt.hook || m.customProgramCacheKey !== receipt.keyHook ||
      m.customProgramCacheKey() !== receipt.baseKey + '|barclay-patina-v3-' + receipt.kind ||
      receipt.owners.length === 0 ||
      receipt.owners.some(({mesh, geometry}) => mesh.material !== m || mesh.geometry !== geometry)) return;
  return receipt.baseKey;
}
export function applyExteriorPatina(root:T.Object3D, narrowReview = false) {
  const owners = new WeakMap<T.MeshStandardMaterial, PatinaReceipt['owners']>();
  if (narrowReview) root.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) ||
        !narrowFamilies.has(o.material.name)) return;
    const list = owners.get(o.material) ?? [];
    list.push({mesh:o, geometry:o.geometry});
    owners.set(o.material,list);
  });
  const seen=new Set<T.MeshStandardMaterial>();
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||seen.has(o.material))return;
    const m=o.material,kind=exteriorWeatherKind(m.name);
    if(!kind)return;
    seen.add(m);
    const prior=m.onBeforeCompile.bind(m),priorKey=m.customProgramCacheKey.bind(m);
    const key=priorKey();
    const family = narrowReview ? narrowFamilies.get(m.name) : undefined;
    const sourceOwners = owners.get(m);
    const admit = !!family && kind === family.weather && originalMapless(m) &&
      m.onBeforeCompile === T.Material.prototype.onBeforeCompile &&
      m.customProgramCacheKey === T.Material.prototype.customProgramCacheKey &&
      key === T.Material.prototype.onBeforeCompile.toString() &&
      !!sourceOwners?.length;
    m.onBeforeCompile=(shader,renderer)=>{
      prior(shader,renderer);
      shader.vertexShader='varying vec3 vPatinaPos;\nvarying vec3 vPatinaNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vPatinaPos=(modelMatrix*vec4(transformed,1.0)).xyz;
        vPatinaNormal=normalize(mat3(modelMatrix)*normal);`);
      shader.fragmentShader=`varying vec3 vPatinaPos;
        varying vec3 vPatinaNormal;
        float patHash(vec2 q){return fract(sin(dot(q,vec2(42.83,117.27)))*42157.83);}
        float patNoise(vec2 q){
          vec2 k=floor(q),f=fract(q); f=f*f*(3.0-2.0*f);
          return mix(mix(patHash(k),patHash(k+vec2(1,0)),f.x),mix(patHash(k+vec2(0,1)),patHash(k+vec2(1,1)),f.x),f.y);
        }
        float patRun(float y,float lip,float reach){
          float d=lip-y;return step(0.0,d)*exp(-max(d,0.0)/reach);
        }
        `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float wall=1.0-smoothstep(.15,.95,abs(vPatinaNormal.y));
        float cloud=patNoise(vPatinaPos.xz*2.7+vec2(vPatinaPos.y*.9));
        float drips=smoothstep(.40,.90,patNoise(vPatinaPos.xz*3.8+vec2(vPatinaPos.y*.11,0.0)));
        float y=vPatinaPos.y;
        float ledges=patRun(y,19.78,.48)+patRun(y,16.30,.38)+patRun(y,12.98,.42)+patRun(y,9.69,.50)+patRun(y,5.76,.55);
        float damp=exp(-max(y,0.0)/(.55+.8*cloud));
        float patWeather=${kind==='roof'?'(.025+.085*cloud)':'wall*(.015+.07*cloud+.12*drips*ledges+.18*damp*(.45+.55*cloud))'};
        diffuseColor.rgb*=vec3(1.0-patWeather,1.0-patWeather*.95,1.0-patWeather*1.04);
        `);
    };
    m.customProgramCacheKey=()=>key+'|barclay-patina-v3-'+kind;
    if (admit && family && sourceOwners) originalPatina.set(m, {
      name:m.name, kind:family.weather, baseKey:key,
      hook:m.onBeforeCompile, keyHook:m.customProgramCacheKey, owners:sourceOwners,
    });
    m.needsUpdate=true;
  });
}

