import * as T from 'three';

// Linear, packed Blender maps. R = relief, G = roughness, B = albedo variation.
// Project in metres to keep detail density independent of imported UV islands.
export function surfaceDetail(m:T.MeshStandardMaterial, map:T.Texture, scale:number, contrast:number, relief:number) {
  const previous = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  const enabled = {value:1};
  m.onBeforeCompile = function(shader,renderer){
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,{
      finishTile:{value:map}, finishStrength:enabled,
      finishParams:{value:new T.Vector3(scale,contrast,relief)},
    });
    shader.vertexShader = 'varying vec3 finishPos;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      vec4 detailVertex = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        detailVertex = instanceMatrix * detailVertex;
      #endif
      finishPos = (modelMatrix * detailVertex).xyz;`);
    shader.fragmentShader = `varying vec3 finishPos;
      uniform sampler2D finishTile;
      uniform vec3 finishParams;
      uniform float finishStrength;
      ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 surfaceAxis = abs(cross(dFdx(finishPos),dFdy(finishPos)));
      vec2 detailUV = surfaceAxis.y > max(surfaceAxis.x,surfaceAxis.z) ? finishPos.xz :
        (surfaceAxis.z > surfaceAxis.x ? finishPos.xy : finishPos.zy);
      vec3 detailData = texture2D(finishTile, detailUV * finishParams.x).rgb;
      float variation = (detailData.b - 0.51) * finishParams.y * finishStrength;
      diffuseColor.rgb *= 1.0 + variation;
      roughnessFactor = clamp(roughnessFactor + (detailData.g - 0.72)*0.34*finishStrength,0.08,1.);
      `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 detailDx = dFdx(-vViewPosition);
      vec3 detailDy = dFdy(-vViewPosition);
      vec3 detailR1 = cross(detailDy,normal);
      vec3 detailR2 = cross(normal,detailDx);
      float determinantDetail = dot(detailDx,detailR1);
      vec3 slope = (detailR1*dFdx(detailData.r) + detailR2*dFdy(detailData.r))
        * sign(determinantDetail) / max(1.e-10,abs(determinantDetail));
      normal = normalize(normal - clamp(slope * finishParams.z,vec3(-0.18),vec3(0.18))*finishStrength);
      `);
  };
  m.customProgramCacheKey = ()=>key+'-barclay-detail-1';
  return enabled;
}
