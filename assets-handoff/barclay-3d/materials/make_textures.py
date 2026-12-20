"""Build compact portable PBR maps from the CC0 Sandstone Cracks study."""
from PIL import Image, ImageStat
from pathlib import Path
import sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
img=Image.open(src/'Diffuse.jpg').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
mean=ImageStat.Stat(img).mean
base=(207,197,178)
color=Image.merge('RGB',tuple(ch.point(lambda x: max(0,min(255,round(base[i]+.64*(x-mean[i]))))) for i,ch in enumerate(img.split())))
color.save(out/'ashlar-color.jpg',quality=90,subsampling=0,optimize=True)
g=Image.open(src/'Rough.jpg').convert('L').resize((256,256),Image.Resampling.LANCZOS)
rough=g.point(lambda x:max(0,min(255,round(193+.26*(x-160)))))
Image.merge('RGB',(Image.new('L',rough.size,255),rough,Image.new('L',rough.size,0))).save(out/'ashlar-orm.png',optimize=True)
normal=Image.open(src/'Normal-GL.png').convert('RGB').resize((256,256),Image.Resampling.LANCZOS)
normal.save(out/'ashlar-normal.png',optimize=True)

# Only the model's broad upper backing panels receive these visual joints.
# Rows and blocks are indicative, not a survey of the actual façade.
def joint(u,v):
    row=int(v*6); yf=(v*6)%1
    xf=(u*3+(.5 if row%2 else 0))%1
    dist=min(min(yf,1-yf)*2/6,min(xf,1-xf)*2/3)
    return max(0, min(1, (.010-dist)/.006))
pixels=color.copy()
for y in range(512):
    for x in range(512):
        a=joint(x/512,y/512)
        src_col=pixels.getpixel((x,y))
        pixels.putpixel((x,y),tuple(round(value*(1-.26*a)+i*a) for value,i in zip(src_col,(0,0,0))))
pixels.save(out/'ashlar-jointed.jpg',quality=90,subsampling=0,optimize=True)

# Low-contrast neutral render for the rear/side elevations, not ashlar.
rearbase=(207,207,201)
rear=Image.merge('RGB',tuple(ch.point(lambda x:max(0,min(255,round(rearbase[i]+.18*(x-mean[i]))))) for i,ch in enumerate(img.split())))
rear.save(out/'rear-render.jpg', quality=89,subsampling=0,optimize=True)
