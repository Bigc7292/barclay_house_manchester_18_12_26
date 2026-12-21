import {surfaceDetail} from './surfaceDetail';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { canalPrototypeLayout } from './canalPrototype';
import { exteriorLights } from './exteriorLighting';
import type { TimeOfDayKey } from '../data/barclayGeo';

const waterShader = {
  name: 'BarclayCanalWater',
  uniforms: {
    tDiffuse: { value: null as T.Texture | null },
    textureMatrix: { value: new T.Matrix4() },
    color: { value: new T.Color() },
    time: { value: 0 },
    skyTint: { value: new T.Color() },
    sunTint: { value: new T.Color() },
    sunDirection: { value: new T.Vector3() },
    dayScale: { value: 1 },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec2 canalUv;
    varying vec3 canalWorld;
    varying vec4 canalMirror;
    void main() {
      canalUv = uv;
      canalWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      canalMirror = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec3 color;
    uniform vec3 skyTint;
    uniform vec3 sunTint;
    uniform vec3 sunDirection;
    uniform float dayScale;
    uniform float time;
    varying vec2 canalUv;
    varying vec3 canalWorld;
    varying vec4 canalMirror;
    void main() {
      vec2 xz = canalWorld.xz;
      xz += 0.21 * vec2(sin(xz.y*1.8+sin(xz.x*1.31)+time*0.32),cos(xz.x*1.17+sin(xz.y*1.26)-time*0.24));
      vec2 k1 = vec2(2.15, 4.65);
      vec2 k2 = vec2(-3.25, 6.1);
      vec2 k3 = vec2(0.85, 11.5);
      float p1 = dot(xz,k1) + 0.72 * sin(dot(xz,vec2(0.23,0.38))) - 0.86 * time;
      float p2 = dot(xz,k2) + 0.91 * cos(dot(xz,vec2(-0.31,0.16))) + 1.12 * time;
      float p3 = dot(xz,k3) - 1.27 * time;
      vec2 slope = 0.007*k1*cos(p1) + 0.003*k2*cos(p2) + 0.0010*k3*cos(p3);
      vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
      vec3 eye = normalize(cameraPosition - canalWorld);
      float grazing = 1.0 - clamp(dot(normal, eye), 0.0, 1.0);
      float fresnel = 0.055 + 0.66 * pow(grazing, 3.5);
      vec3 reflected = skyTint;
      #ifdef CANAL_PLANAR
        vec2 proj = canalMirror.xy / max(canalMirror.w, 0.001);
        vec2 offset = slope * 0.09;
        vec2 uv = clamp(proj + offset, vec2(0.008), vec2(0.992));
        vec3 planar = texture2D(tDiffuse, uv).rgb;
        planar = planar * 0.50 + 0.25 * texture2D(tDiffuse, uv + vec2(0.0027,0.0)).rgb
                                + 0.25 * texture2D(tDiffuse, uv - vec2(0.0027,0.0)).rgb;
        reflected = mix(skyTint, planar, 0.61);
      #endif
      float edge = smoothstep(0.0, 0.13, min(canalUv.y, 1.0 - canalUv.y));
      vec3 water = color * (0.71 + 0.29 * edge + 0.012 * sin(p1+p3) + 0.009 * sin(p2));
      float glint = pow(max(0.0, dot(normalize(eye + sunDirection), normal)), 80.0);
      vec3 outColor = mix(water, reflected, fresnel) + 0.07 * dayScale * glint * sunTint;
      gl_FragColor = vec4(outColor, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

export function createCanalWater(bounds: T.Box3, planar: boolean, texture?:T.Texture) {
  const layout = canalPrototypeLayout(bounds.min.x,bounds.max.x,bounds.min.z);
  const cluster = new T.Group();
  cluster.name = 'Illustrative canal-water study';
  const geometry = new T.PlaneGeometry(layout.width, layout.span);
  const surface = planar
    ? new Reflector(geometry, { shader:waterShader, textureWidth:256, textureHeight:256, multisample:0, clipBias:0.003 })
    : new T.Mesh(geometry, new T.ShaderMaterial({...waterShader, uniforms:T.UniformsUtils.clone(waterShader.uniforms)}));
  const material = surface.material as T.ShaderMaterial;
  if(planar)material.defines.CANAL_PLANAR = 1;
  surface.rotation.x = -Math.PI/2;
  surface.position.set(layout.x,layout.waterY, (layout.near+layout.far)/2);
  cluster.add(surface);
  // Thin retaining edges explain the water cut without inventing street assets.
  const stone = new T.MeshStandardMaterial({ color:0x68665f, roughness:0.95 });
  const bank = new T.MeshStandardMaterial({ color:0x969184, roughness:0.94 });
  if(texture){
    surfaceDetail(stone,texture,0.72,1.3,0.005);
    surfaceDetail(bank,texture,0.8,1.05,0.004);
  }
  const edgeShape = new T.BoxGeometry(layout.width,0.64,0.19);
  const pathShape = new T.BoxGeometry(layout.width,0.12,2.15);
  const nearPathShape = new T.BoxGeometry(layout.width,0.12,3);
  for(const side of [-1,1]){
    const z=side>0?layout.near:layout.far;
    const wall=new T.Mesh(edgeShape,stone);
    wall.position.set(layout.x,layout.deckY-0.32,z);
    const path=new T.Mesh(side>0?nearPathShape:pathShape,bank);
    path.position.set(layout.x,layout.deckY-0.06,z+(side>0?1.5:-1.075));
    path.receiveShadow=true;
    cluster.add(wall,path);
  }
  const uniforms = material.uniforms;
  const setLight=(t:TimeOfDayKey)=>{
    const light=exteriorLights[t];
    uniforms.color.value.setHex(t==='night'?0x253337:t==='golden'?0x526254:0x425953);
    uniforms.skyTint.value.setHex(t==='night'?0x32455e:t==='golden'?0xafb4a5:0xa9bec8);
    uniforms.sunTint.value.setHex(light.sunColor);
    uniforms.sunDirection.value.fromArray(light.sun).normalize();
    uniforms.dayScale.value=t==='night'?0.14:1;
  };
  return {
    cluster,
    setLight,
    setTime(seconds:number){uniforms.time.value=seconds;},
    dispose(){
      cluster.removeFromParent();
      if(surface instanceof Reflector)surface.dispose();
      else material.dispose();
      geometry.dispose();edgeShape.dispose();pathShape.dispose();nearPathShape.dispose();stone.dispose();bank.dispose();
    },
  };
}
