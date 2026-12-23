"""Colin blue-reference upper west field matching, exact named side clone only.
Front/raised trim/lower/global lights/AO untouched. Local fixture only.
"""
import argparse,hashlib,shutil,json
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);a=ap.parse_args();r=a.fixture.resolve();p=r/'candidate/src/three/exteriorMasonry.ts';bak=r/'candidate-exteriorMasonry-before-blue-upper.ts';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert r.name.startswith('west-visual-fixture-')and sha(p)=='cd587b8236cd044dba4a670abbdc1f87df298b23a58e8c4e0cb16266b9deca9f'and not bak.exists();shutil.copyfile(p,bak);s=p.read_text();anchor='export function captureExteriorMasonry(model: Object3D): MasonryColors {'
func='''// Fixture-only blue main-front reference, not old darker corner. Upper flat side
// clone only; raised trim uses a separate material and is measured separately.
function installWestBlueUpperNoon(material: MeshStandardMaterial) {
  if (material.name !== 'Burmantofts white glazed faience west first-bay REVIEW' || westCourseUniforms.has(material)) return;
  const flag = { value: 0 };
  westCourseUniforms.set(material, flag);
  const prior = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.westBlueUpperNoon = flag;
    shader.fragmentShader = `uniform float westBlueUpperNoon;
      vec3 westBlueGain(float y) {
        vec3 a=vec3(1.413,1.419,1.420), b=vec3(1.282,1.303,1.299), c=vec3(1.132,1.118,1.158), d=vec3(1.430,1.433,1.428);
        if(y<11.6) return mix(a,b,clamp((y-7.5)/4.1,0.0,1.0));
        if(y<14.9) return mix(b,c,(y-11.6)/3.3);
        return mix(c,d,clamp((y-14.9)/3.126,0.0,1.0));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(vec3(1.0),westBlueGain(vPatinaPos.y),westBlueUpperNoon);`);
  };
  material.customProgramCacheKey = () => key + '|west-upper-blue-noon-v1';
  material.needsUpdate = true;
}

'''
assert s.count(anchor)==1;s=s.replace(anchor,func+anchor);anchor2='        installWestCourseNoon(material);';assert s.count(anchor2)==1;s=s.replace(anchor2,anchor2+'\n        installWestBlueUpperNoon(material);');p.write_text(s);report={'priorFixtureSHA':sha(bak),'candidateLocalSHA':sha(p),'blueReferenceOwnerDotTopWorldY':18.02595,'upperTargetAndObservedRGB':{'F1':{'reference':[140,133,118],'observed':[115,108,94],'source':'193 planar front samples, mesh9 p1'},'F2':{'reference':[138,131,116],'observed':[120,112,98],'source':'same model y11.6 planar and median mesh9 face samples'},'F3':{'reference':[131,124,110],'observed':[122,116,100],'source':'same model y14.9 stable flat samples'},'F4':{'reference':[148,141,126],'observed':[122,115,101],'source':'owner blue top marked flat; same model y18.026 side samples'}},'gainProfile':{'y7.5':[1.413,1.419,1.420],'y11.6':[1.282,1.303,1.299],'y14.9':[1.132,1.118,1.158],'y18.026':[1.430,1.433,1.428]},'maxCombinedUpperNoonDiffuse':.35*1.03*1.433,'lowerUnchanged':True,'raisedTrimSeparate':True,'nightUnchanged':True,'frontNoChange':True,'fixtureOnly':True,'actualGatePending':True};(r/'west-blue-upper-proposal.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
