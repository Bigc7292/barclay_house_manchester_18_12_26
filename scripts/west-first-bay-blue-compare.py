"""Offline owner-markup blue/front hard-lock and side-field comparison."""
import argparse,json,statistics
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
ap=argparse.ArgumentParser();ap.add_argument('--before',required=True,type=Path);ap.add_argument('--after',required=True,type=Path);ap.add_argument('--planar-samples',required=True,type=Path);ap.add_argument('--height-samples',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();assert not a.out.exists()
BLUE={'upperFlat':[1005,147,1024,170],'midString':[1107,322,1130,339],'lowerStringA':[1132,415,1147,432],'lowerStringB':[1154,408,1169,425]}
TARGETS={'F1':[140,133,118],'F2':[138,131,116],'F3':[131,124,110],'F4':[148,141,126]}
def diff(x,y,box=None):
 d=ImageChops.difference(x,y);u,v,w=d.split();d=ImageChops.lighter(ImageChops.lighter(u,v),w);d=d.crop(box)if box else d;h=d.histogram();return {'pixels':sum(h),'nonzero':sum(h[1:]),'ge3':sum(h[3:]),'max':max(i for i,v in enumerate(h)if v),'mean':sum(i*v for i,v in enumerate(h))/sum(h)}
def median(img,xy):u,v=xy;return ImageStat.Stat(img.crop((u-2,v-2,u+3,v+3))).median
before=Image.open(a.before/'01-full-noon.png').convert('RGB');after=Image.open(a.after/'01-full-noon.png').convert('RGB');assert before.size==after.size==(1360,850);p=json.loads(a.planar_samples.read_text());heights=json.loads(a.height_samples.read_text());report={'actualMarkedBlueROIs':{},'sideFields':{},'sameHeightSamples':{},'fullFrontFacingApproxScreenROI':diff(before,after,(916,49,1360,775)),'farWest':diff(before,after,(390,91,680,750))}
for k,b in BLUE.items():report['actualMarkedBlueROIs'][k]={'beforeMedian':ImageStat.Stat(before.crop(b)).median,'afterMedian':ImageStat.Stat(after.crop(b)).median,'identity':diff(before,after,b)}
for k,v in p.items():
 rows=v['side'];before_vals=[x['rgb']for x in rows];after_vals=[median(after,x['xy'])for x in rows];f=lambda vv:[statistics.median(z[i]for z in vv)for i in range(3)];old,new=f(before_vals),f(after_vals);report['sideFields'][k]={'n':len(rows),'prior':old,'new':new,'target':TARGETS[k],'channelErrors':[new[i]-TARGETS[k][i]for i in range(3)]}
for y,data in heights.items():
 rows=data['westSamples'];rgb=[median(after,x['xy'])for x in rows];report['sameHeightSamples'][y]={'frontPriorMedian':data['frontMedian'],'priorSide':data['sideMedian'],'newSide':[statistics.median(z[i]for z in rgb)for i in range(3)]if rgb else None,'sideCount':len(rgb)}
for label in ('03-front-noon','05-full-night'):
 report[label]=diff(Image.open(a.before/(label+'.png')).convert('RGB'),Image.open(a.after/(label+'.png')).convert('RGB'))
report['limits']='Screen boxes are approximate projection; side samples reuse prior positions which may be newly occluded by approved raised trim. Inspect actual images; do not average raised normals/glass as flat stone. Pixel delta is actual, not a source modification claim.';a.out.write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))

