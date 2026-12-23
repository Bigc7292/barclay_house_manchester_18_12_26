"""Calibrate only two named, detached west corner review material clones.
No source GLB/AO/UV, front material, global light or native runtime modifications.
Use only on isolated visual fixture; exact original source backed locally.
"""
import argparse,hashlib,json,shutil
from pathlib import Path
from PIL import Image,ImageStat

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inverse_approx(c):
 v=c/255;v=v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 # Narkowicz approximation for a provisional linear gain. Actual Three ACES
 # has a different fit and matrices; rendered verification, not this estimate,
 # is authoritative. Never claim a measured material color from screenshot RGB.
 lo,hi=0.,10.
 for _ in range(60):
  t=(lo+hi)/2;f=t*(2.51*t+.03)/(t*(2.43*t+.59)+.14)
  if f<v:lo=t
  else:hi=t
 return (lo+hi)/2
SWATCHES={
 '01-full-noon':{'upperSide':[866,255,887,287],'upperFront':[917,267,930,293],'lowerSide':[792,626,854,650],'lowerFront':[920,616,941,637]},
 '02-close-noon':{'upperSide':[1146,163,1175,190],'upperFront':[1212,166,1236,193],'lowerSide':[1010,400,1090,418],'lowerFront':[1214,437,1243,449]},
 '05-full-night':{'upperSide':[866,255,887,287],'upperFront':[917,267,930,293],'lowerSide':[792,626,854,650],'lowerFront':[920,616,941,637]},
}
def sample(root):
 out={}
 for name,boxes in SWATCHES.items():
  im=Image.open(root/(name+'.png')).convert('RGB');assert im.size==(1360,850)
  a={k:{'box':b,'medianRGB':ImageStat.Stat(im.crop(b)).median,'meanRGB':ImageStat.Stat(im.crop(b)).mean}for k,b in boxes.items()}
  for family in ('upper','lower'):
   x=a[family+'Side']['medianRGB'];y=a[family+'Front']['medianRGB'];a[family+'ApproxGain']=[inverse_approx(t)/inverse_approx(s)for s,t in zip(x,y)]
  out[name]=a
 return out

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);ap.add_argument('--reference-qa',required=True,type=Path);args=ap.parse_args();r=args.fixture.resolve();assert r.name.startswith('west-visual-fixture-');base=r/'baseline/src/three/exteriorMasonry.ts';p=r/'candidate/src/three/exteriorMasonry.ts';bak=r/'candidate-exteriorMasonry-before-west-calibration.ts';assert not bak.exists() and sha(base)==sha(p);shutil.copyfile(p,bak);s=p.read_text();anchor="  for (const [material, { original, kind }] of materials) material.color.copy(original).multiplyScalar(scale[kind]);"
 # Explicitly preserve existing front and other elevations bitwise arithmetic:
 # the default line is unchanged, with exact name side-only compensation after.
 replacement='''  for (const [material, { original, kind }] of materials) {
    material.color.copy(original).multiplyScalar(scale[kind]);
    // Local QA-only apparent daylit match, based on adjacent fixed Noon swatches.
    // Original AO/color attributes and all global lighting/other names untouched.
    // Night unchanged: target gain would exceed physically bounded diffuse factor.
    if (time === 'noon' && material.name === 'Portland stone west first-bay REVIEW') {
      material.color.setRGB(material.color.r*1.77, material.color.g*1.79, material.color.b*1.79);
    } else if (time === 'noon' && material.name === 'Burmantofts white glazed faience west first-bay REVIEW') {
      material.color.setRGB(material.color.r, material.color.g*1.014, material.color.b*1.03);
    }
  }'''
 assert s.count(anchor)==1;p.write_text(s.replace(anchor,replacement));swatches=sample(args.reference_qa);report={'oldSHA':sha(bak),'newLocalFixtureSHA':sha(p),'referenceSwatches':swatches,'lowerNoonLinearGain':[1.77,1.79,1.79],'upperNoonLinearGain':[1,1.014,1.03],'lowerMaxDiffuseScalarAtNoon':.31*1.79,'upperMaxDiffuseScalarAtNoon':.35*1.03,'nightUnchanged':True,'fixtureOnly':True,'frontGeometryMaterialAndGlobalLightUnchanged':True,'noAOorUVMutation':True,'renderGatePending':True};(r/'west-calibration-proposal.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':main()
