import * as T from 'three';

export const rearRenderName = (name: string) => /^(Concrete_block(?:\.001)?|West concrete|Concrete_block\.001 - west|Floor_slab(?:\.001)?|MAT_Canal_Render)$/.test(name);

const SIZE = 128;
const wrap = (x: number, n: number) => (x % n + n) % n;
function noise(x: number, y: number, period: number, seed: number) {
  const ax = Math.floor(x), ay = Math.floor(y);
  const fx = x - ax, fy = y - ay;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const sample = (a: number, b: number) => {
    let h = Math.imul(wrap(a, period) + 11, 374761393) ^
      Math.imul(wrap(b, period) + 7, 668265263) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  return (sample(ax, ay) * (1 - sx) + sample(ax + 1, ay) * sx) * (1 - sy) +
    (sample(ax, ay + 1) * (1 - sx) + sample(ax + 1, ay + 1) * sx) * sy;
}

export function rearRenderPixels() {
  const out = new Uint8Array(SIZE * SIZE * 4);
  let o = 0;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const broad = noise(x * 8 / SIZE, y * 8 / SIZE, 8, 3917);
    const fine = noise(x * 36 / SIZE, y * 36 / SIZE, 36, 74);
    const grit = noise(x * 64 / SIZE, y * 64 / SIZE, 64, 811);
    out[o++] = Math.round(128 + 66 * (fine - 0.5) + 43 * (grit - 0.5));
    out[o++] = Math.round(192 + 32 * broad + 14 * fine);
    out[o++] = 0;
    out[o++] = 255;
  }
  return out;
}

export function createRearRenderDetail() {
  const map = new T.DataTexture(rearRenderPixels(), SIZE, SIZE, T.RGBAFormat);
  map.name = 'Procedural rear render micro-surface';
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function applyRearRenderFinish(material: T.MeshStandardMaterial, detail: T.Texture, canalWall = false) {
  material.bumpMap = detail;
  material.bumpScale = 0.045;
  material.roughnessMap = detail;
  material.roughness = 0.98;
  // Retain the source tint and scan. Add restrained weathering only to upright
  // render; do not paint speculative joints, openings or surface repairs.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vRearPos;\nvarying vec3 vRearNormal;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vRearPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vRearNormal = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = `
      varying vec3 vRearPos;
      varying vec3 vRearNormal;
      float rearHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float rearNoise(vec2 p) {
        vec2 k = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(rearHash(k),rearHash(k+vec2(1.0,0.0)),f.x),
                   mix(rearHash(k+vec2(0.0,1.0)),rearHash(k+vec2(1.0,1.0)),f.x),f.y);
      }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float upright = 1.0 - smoothstep(0.17, 0.85, abs(vRearNormal.y));
      float coarseRear = rearNoise(vRearPos.xz * 0.92 + vec2(0.0, vRearPos.y * 0.55));
      float run = smoothstep(0.63, 0.94, rearNoise(vRearPos.xz * 2.1 + vec2(vRearPos.y * 0.024, 0.0)));
      float plinth = 1.0 - smoothstep(0.05, 3.35, vRearPos.y + (coarseRear - 0.5) * 0.75);
      float weather = upright * (0.15 * plinth * (0.60 + 0.40 * coarseRear) + 0.061 * run);
      diffuseColor.rgb *= 1.0 - weather + upright * (coarseRear - 0.5) * 0.095;
      ${canalWall ? `// Apply only to the existing canal-facing casing, not roofs or returns.
      float facingCanal = upright * max(smoothstep(0.56, 0.88, abs(vRearNormal.z)), smoothstep(0.56, 0.88, abs(vRearNormal.x)));
      vec3 render = diffuseColor.rgb;
      float renderLuma = dot(render, vec3(0.2126, 0.7152, 0.0722));
      // Preserve local tonal contrast and texture; soften (not strip) the warm
      // cast so the canal casing sits with the warm stone-grey render tint.
      vec3 grayRender = mix(render, vec3(renderLuma), 0.65) * vec3(0.48, 0.45, 0.36);
      diffuseColor.rgb = mix(render, grayRender, facingCanal);` : ''}`);
  };
  material.customProgramCacheKey = () => canalWall ? 'barclay-rear-render-v6-canal' : 'barclay-rear-render-v6';
}
