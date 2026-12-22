from PIL import Image,ImageDraw
from pathlib import Path
out=Path('proof'); pairs=sorted(out.glob('*-truth.png')); assert len(pairs)==4
im=Image.new('RGB',(660,540),(22,26,30)); draw=ImageDraw.Draw(im)
draw.text((12,8),'HELD-OUT GENERIC GAUSSIAN RGB PROOF — TRUTH LEFT / FIT RIGHT',fill='white')
for i,p in enumerate(pairs):
    pred=p.with_name(p.name.replace('-truth','-pred')); y=28+i*126
    draw.text((10,y+6),p.stem.replace('-truth',''),fill='white')
    for j,q in enumerate((p,pred)):
        with Image.open(q) as src: im.paste(src.resize((160,120),Image.Resampling.NEAREST),(140+j*170,y))
im.save(out/'heldout-contact-sheet.png')
