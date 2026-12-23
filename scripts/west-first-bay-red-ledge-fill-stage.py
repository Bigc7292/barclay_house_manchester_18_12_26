"""Exact isolated 2-triangle ledge indirect irradiance approximation. No render."""
import argparse,hashlib,json,shutil
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);r=ap.parse_args().fixture.resolve();assert r.name.startswith('west-visual-fixture-');c=r/'candidate/src/three';helper=c/'redCornerIndexReview.ts';masonry=c/'exteriorMasonry.ts';manifest=c/'externalGeometryV3Manifest.json';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(helper)=='f159a577b69587563b3a9d126971cde040c8977039b20b3daed0008f4d603eba' and sha(masonry)=='26fb72f0cc2b02fadcf7342f9b00073fa098f08437d860c494908b31d3cdebc3' and sha(manifest)=='07564ed598c32408bc1b6857008712386218abf6265d0a6f3d882a60b6368159';hb=r/'candidate-redCornerIndexReview-before-ledge-fill.ts';mb=r/'candidate-exteriorMasonry-before-ledge-fill.ts';assert not hb.exists()and not mb.exists()
s=helper.read_text(encoding='utf-8-sig');a='export type RedIndexGains=WeakMap<MeshStandardMaterial,readonly number[]>;';assert s.count(a)==1;s=s.replace(a,a+'''
// Existing source material is identical to the adjacent front, but directional
// shaded return lacks bounce. This bounded review-only incident irradiance
// approximation modifies the exact ledge clone (2 triangles) only.
export const RED_LEDGE_BOUNCE = [0.39,0.39,0.36] as const;
const redLedgeFlags = new WeakMap<MeshStandardMaterial,{value:number}>();
export function setRedLedgeNoon(material:MeshStandardMaterial,noon:boolean){const f=redLedgeFlags.get(material);if(f)f.value=noon?1:0;}
function installLedgeBounce(clone:MeshStandardMaterial,source:MeshStandardMaterial){
  if(RED_LEDGE_BOUNCE.some(v=>!Number.isFinite(v)||v<0||v>.42))throw Error('Ledge indirect fill cap');
  const flag={value:0},prior=source.onBeforeCompile,key=source.customProgramCacheKey();redLedgeFlags.set(clone,flag);
  clone.onBeforeCompile=(shader,renderer)=>{
    prior.call(source,shader,renderer);const anchor='#include <lights_fragment_end>';
    if(shader.fragmentShader.split(anchor).length!==2)throw Error('Ledge indirect fill shader anchor mismatch');
    shader.uniforms.redLedgeNoon=flag;
    // Incident light only, evaluated by Three BRDF_Lambert against existing
    // albedo/patina/vertex AO and normal; aomap applies after this chunk.
    shader.fragmentShader='uniform float redLedgeNoon;\\n'+shader.fragmentShader.replace(anchor,`#if defined( RE_IndirectDiffuse )
      irradiance += vec3(${RED_LEDGE_BOUNCE.map(v=>v.toFixed(4)).join(',')}) * redLedgeNoon;
      #endif
      ${anchor}`);
  };
  clone.customProgramCacheKey=()=>key+'|red-ledge-local-incident-review-v1';clone.needsUpdate=true;
}
''');a='      const child=new Mesh(indexOnly(source,split.selected[i]),clone);';assert s.count(a)==1;s=s.replace(a,'''      // Exact previously reviewed mesh29/p0 rectangle2/3 only. No plinth.
      if(specIndex===1&&i===0){if(spec.name!=='Dressed stone courses'||pair.ords[0]!==2||pair.ords[1]!==3||split.selected[i].length!==6)throw Error('Ledge exact target mismatch');installLedgeBounce(clone,material);}
'''+a)
s=s.replace('// No shader injection, new program or non-red material assignment.','// Five upper clones preserve this hook/cache key; ledge-only exception below.');m=masonry.read_text(encoding='utf-8-sig');a="import { installRedIndexReview, type RedIndexGains } from './redCornerIndexReview';";assert m.count(a)==1;m=m.replace(a,"import { installRedIndexReview, setRedLedgeNoon, type RedIndexGains } from './redCornerIndexReview';");a='    const red = redIndexGains.get(material);';assert m.count(a)==1;m=m.replace(a,"    setRedLedgeNoon(material,time==='noon');\n"+a)
shutil.copyfile(helper,hb);shutil.copyfile(masonry,mb);helper.write_text(s,encoding='utf-8');masonry.write_text(m,encoding='utf-8');report={'sourceFixtureOnly':True,'priorHelper':sha(hb),'priorMasonry':sha(mb),'helper':sha(helper),'masonry':sha(masonry),'manifest':sha(manifest),'target':{'mesh':29,'primitive':0,'ordinals':[2,3],'triangles':2,'noPlinth':True},'incidentIrradianceRGB':[.39,.39,.36],'maxCap':.42,'emissive':False,'NightZero':True,'globalLightsUnchanged':True,'actualRenderPending':True};(r/'red-ledge-fill-stage-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
