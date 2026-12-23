import argparse,importlib.util,json
from pathlib import Path
from PIL import Image,ImageChops
spec=importlib.util.spec_from_file_location('cal',Path(__file__).with_name('west-first-bay-noon-calibration.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
ap=argparse.ArgumentParser();ap.add_argument('--before',type=Path,required=True);ap.add_argument('--after',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();assert not a.out.exists();before=m.sample(a.before);after=m.sample(a.after)
def diff(p,q,box=None):
 x=Image.open(p).convert('RGB');y=Image.open(q).convert('RGB');d=ImageChops.difference(x,y);r,g,b=d.split();d=ImageChops.lighter(ImageChops.lighter(r,g),b);d=d.crop(box)if box else d;h=d.histogram();return {'count':sum(h),'nonzero':sum(h[1:]),'ge3':sum(h[3:]),'max':max(i for i,n in enumerate(h)if n),'mean':sum(i*n for i,n in enumerate(h))/sum(h)}
out={'before':before,'after':after,'errors':{},'identity':{}}
for name in before:
 out['errors'][name]={}
 for f in ('upper','lower'):
  out['errors'][name][f]=[round(x-y,3)for x,y in zip(after[name][f+'Side']['medianRGB'],after[name][f+'Front']['medianRGB'])]
  out['errors'][name][f+'Prior']=[round(x-y,3)for x,y in zip(before[name][f+'Side']['medianRGB'],before[name][f+'Front']['medianRGB'])]
for name,plain in [('01-full-noon',(390,91,748,750)),('02-close-noon',(445,49,922,750)),('03-front-noon',None),('05-full-night',None)]:
 out['identity'][name]=diff(a.before/(name+'.png'),a.after/(name+'.png'),plain)
out['thresholds']='Noon medians target |channel difference|<=5 preferred in both fixed views; tolerance 8 pragmatic for varied texel/lighting. Front and unchanged Night expected exact, plain-west diff checked separately. Geometry/chosen ROI remain imperfect; this is display color fit, not calibrated physical reflectance.'
a.out.write_text(json.dumps(out,indent=2));print(json.dumps({'errors':out['errors'],'identity':out['identity']},indent=2))
