"""Second local-only lower west Noon compensation: matched world-y course samples.
No global light, material identity, texture, UV0/AO or front source edits.
"""
import argparse,hashlib,shutil,json
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);a=ap.parse_args();r=a.fixture.resolve();assert r.name.startswith('west-visual-fixture-');p=r/'candidate/src/three/exteriorMasonry.ts';bak=r/'candidate-exteriorMasonry-before-course-gradient.ts';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(p)=='ebc684720c6fcd159a1608cd70d33f7be4dbf0556faaa2ac6f09316266de31f8'and not bak.exists();shutil.copyfile(p,bak);s=p.read_text()
anchor='export function captureExteriorMasonry(model: Object3D): MasonryColors {'
extra='''// Fixture-only exact-name lower west course correction. Measured same-view world-y
// swatches, no global light changes; max combined Noon diffuse scalar < .68.
const westCourseUniforms = new WeakMap<MeshStandardMaterial, { value: number }>();
function installWestCourseNoon(material: MeshStandardMaterial) {
  if (material.name !== 'Portland stone west first-bay REVIEW' || westCourseUniforms.has(material)) return;
  const flag = { value: 0 };
  westCourseUniforms.set(material, flag);
  const prior = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.westCourseNoon = flag;
    // applyExteriorPatina has already provided model-space vPatinaPos on this exact stone family.
    shader.fragmentShader = `uniform float westCourseNoon;
      vec3 westCourseGain(float y) {
        vec3 a=vec3(1.169,1.199,1.212), b=vec3(1.153,1.166,1.195), c=vec3(1.106,1.120,1.147), d=vec3(1.060,1.058,1.086), e=vec3(1.044,1.044,1.071);
        if(y<1.7) return mix(a,b,clamp((y-0.9)/0.8,0.0,1.0));
        if(y<2.5) return mix(b,c,(y-1.7)/0.8);
        if(y<3.3) return mix(c,d,(y-2.5)/0.8);
        if(y<4.1) return mix(d,e,(y-3.3)/0.8);
        return mix(e,vec3(1.0),clamp((y-4.1)/0.9,0.0,1.0));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(vec3(1.0),westCourseGain(vPatinaPos.y),westCourseNoon);`);
  };
  material.customProgramCacheKey = () => key + '|west-lower-course-noon-v2';
  material.needsUpdate = true;
}

'''
assert s.count(anchor)==1;s=s.replace(anchor,extra+anchor);anchor2='      if (kind) materials.set(material, { original: material.color.clone(), kind });';assert s.count(anchor2)==1;s=s.replace(anchor2,'''      if (kind) {
        installWestCourseNoon(material);
        materials.set(material, { original: material.color.clone(), kind });
      }''');anchor3='    material.color.copy(original).multiplyScalar(scale[kind]);';assert s.count(anchor3)==1;s=s.replace(anchor3,anchor3+"\n    const westCourse = westCourseUniforms.get(material);\n    if (westCourse) westCourse.value = time === 'noon' ? 1 : 0;");p.write_text(s);report={'priorFixtureSHA':sha(bak),'candidateLocalSHA':sha(p),'calibrationProfile':{'y0.9':[1.169,1.199,1.212],'y1.7':[1.153,1.166,1.195],'y2.5':[1.106,1.12,1.147],'y3.3':[1.06,1.058,1.086],'y4.1':[1.044,1.044,1.071],'y5.0':[1,1,1]},'maxCombinedNoonDiffuse':.31*1.79*1.212,'nightUnchanged':True,'frontNoChange':True,'sourceAssetAOAndUVUntouched':True,'fixtureOnly':True,'actualGatePending':True};(r/'west-course-gradient-proposal.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
