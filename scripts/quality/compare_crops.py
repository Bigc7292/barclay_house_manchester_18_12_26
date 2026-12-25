"""Compare raw matched-camera image crops. Pillow required; no model or cloud call.
ROI JSON: {"wall":[x0,y0,x1,y1],"navy":[...]} integer pixel bounds, exclusive max.
The reported Y is display-referred Rec.709-coefficient luma from RGB channels, NOT linear luminance/lux.
"""
import argparse, hashlib, json, math, statistics
from pathlib import Path
from PIL import Image

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def metrics(im, box):
    x0,y0,x1,y1=box
    if not (0<=x0<x1<=im.width and 0<=y0<y1<=im.height):
        raise ValueError('ROI outside image or empty')
    rgb=list(im.crop(box).convert('RGB').getdata())
    y=sorted(.2126*r+.7152*g+.0722*b for r,g,b in rgb)
    n=len(y)
    def pct(p):return y[round((n-1)*p)]
    return {'pixels':n,'Ymean':round(statistics.fmean(y),3),'Ymedian':round(statistics.median(y),3),
      'Yp05':round(pct(.05),3),'Yp95':round(pct(.95),3),'Ysd':round(statistics.pstdev(y),3),
      'rgbMean':[round(statistics.fmean(t[k] for t in rgb),3) for k in range(3)],
      'chromaMean':round(statistics.fmean(max(t)-min(t) for t in rgb),3),
      'whiteClipAll245Fraction':round(sum(min(t)>=245 for t in rgb)/n,6),
      'anyChannel250Fraction':round(sum(max(t)>=250 for t in rgb)/n,6),
      'darkClipAll10Fraction':round(sum(max(t)<=10 for t in rgb)/n,6)}

def compare(before,after,regions):
    with Image.open(before) as b, Image.open(after) as a:
        if b.size != a.size:raise ValueError('fixed-camera comparison requires identical image dimensions')
        if b.mode not in ('RGB','RGBA') or a.mode not in ('RGB','RGBA'):raise ValueError('expected raw RGB/RGBA')
        if b.info.get('icc_profile')!=a.info.get('icc_profile'):raise ValueError('ICC profile differs; compare matched color-management settings')
        rows={}
        for name,box in regions.items():
            if not isinstance(box,list) or len(box)!=4 or any(type(i)!=int for i in box):raise ValueError('invalid ROI')
            old,new=metrics(b,box),metrics(a,box)
            rows[name]={'bounds':box,'baseline':old,'candidate':new,'YmeanDelta':round(new['Ymean']-old['Ymean'],3)}
        return {'status':'MEASURED_NOT_VISUALLY_APPROVED','baselineSha256':sha(before),'candidateSha256':sha(after),
          'imageSize':list(b.size),'regions':rows,'note':'Raw display-referred Y values and clip fractions, not lux/linear-light. Confirm same camera/exposure/white balance/light state and valid ROI; do not compare marketing images of unknown exposure as measured physical truth.'}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--baseline',required=True);p.add_argument('--candidate',required=True);p.add_argument('--regions',required=True);a=p.parse_args()
    try:print(json.dumps(compare(a.baseline,a.candidate,json.loads(Path(a.regions).read_text(encoding='utf-8-sig'))),indent=2))
    except (ValueError,OSError,TypeError,AttributeError) as ex:
        print(json.dumps({'status':'HOLD','error':str(ex)}));raise SystemExit(2)

