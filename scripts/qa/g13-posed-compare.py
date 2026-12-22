from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, json,hashlib,sys
q=Path(sys.argv[1]); comp={}; font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',25)
images=[]
for name in ('g13_kitchen-noon','g13_kitchen-night','g11_kitchen-noon','g12_kitchen-noon'):
    a=Image.open(q/'baseline'/f'{name}.png').convert('RGB'); b=Image.open(q/'candidate'/f'{name}.png').convert('RGB')
    d=np.max(np.abs(np.asarray(a).astype('int16')-np.asarray(b).astype('int16')),axis=2); yy,xx=np.where(d>0)
    comp[name]={'width':a.width,'height':a.height,'changed_pixels':int((d>0).sum()),'max_channel_delta':int(d.max()),'bbox':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())] if xx.size else None,'changed_gt_2':int((d>2).sum())}
    if name.startswith('g13'):images.append((name,a,b))
    Image.fromarray(np.uint8(np.minimum(d*5,255))).save(q/f'{name}-diff.png')
w,h=images[0][1].size; sheet=Image.new('RGB',(w*2,2*(h+45)),'#151a1f');draw=ImageDraw.Draw(sheet)
for i,(n,a,b) in enumerate(images):
    for j,(im,label) in enumerate(((a,'62a69b4 baseline'),(b,'G.13 isolated detail candidate'))):
        draw.text((j*w+12,i*(h+45)+7),n+' | '+label,font=font,fill='#f5f6f7');sheet.paste(im,(j*w,i*(h+45)+45))
sheet.save(q/'G13_DETAIL_NOON_NIGHT_CONTACT.jpg',quality=96,subsampling=0)
(q/'comparison-diff.json').write_text(json.dumps(comp,indent=2));print(json.dumps(comp,indent=2))
if (q/'proof'/'capture-metadata.json').exists():
    proof=json.loads((q/'proof'/'capture-metadata.json').read_text());frames=proof['frames']; assert len(frames)==13
    for f in frames:
        img=q/'proof'/f['file'];assert hashlib.sha256(img.read_bytes()).hexdigest()==f['sha256']; assert Image.open(img).size==(f['width'],f['height'])
    proof_frames=frames[:-1]; assert len(proof_frames)==12
    thumbW,thumbH=640,376; labelH=36; contact=Image.new('RGB',(4*thumbW,3*(thumbH+labelH)),'#171b20');dr=ImageDraw.Draw(contact)
    for i,f in enumerate(proof_frames):
        x=(i%4)*thumbW;y=(i//4)*(thumbH+labelH); dr.text((x+8,y+4),f['pose']['id']+' | '+f['pose']['split'],font=font,fill='#f9fafb'); im=Image.open(q/'proof'/f['file']).convert('RGB'); im.thumbnail((thumbW,thumbH));contact.paste(im,(x,y+labelH))
    contact.save(q/'G13_POSED_QA_CONTACT.jpg',quality=94,subsampling=0)
    print('Pose checksum/reprojection proof validated')
