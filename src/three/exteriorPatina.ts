import * as T from 'three';

// Display weather, not surveyed grime or geometry. Do not change the
// original GLB, PBR maps, baked AO, windows, lighting or topology.
export function exteriorWeatherKind(name:string): 'stone'|'render'|'roof'|undefined {
  if (/^(Inferred aged sill stone$|Inferred limestone return trim$|MAT_Arch_Rustication|MAT_Facade_Limestone|Portland[ _]stone\b|Dressed stone courses\b|Burmantofts|F04 carved faience$)/.test(name)) return 'stone';
  if (/^(Inferred painted masonry reveal$|Concrete_block(?:\.001)?|MAT_Canal_Render)$/.test(name)) return 'render';
  if (/^Roof(?:\.001)?$/.test(name)) return 'roof';
}
export function applyExteriorPatina(root:T.Object3D) {
  const seen=new Set<T.MeshStandardMaterial>();
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||seen.has(o.material))return;
    const m=o.material,kind=exteriorWeatherKind(m.name);
    if(!kind)return;
    seen.add(m);
    const prior=m.onBeforeCompile.bind(m),priorKey=m.customProgramCacheKey.bind(m);
    const key=priorKey();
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
    m.needsUpdate=true;
  });
}

