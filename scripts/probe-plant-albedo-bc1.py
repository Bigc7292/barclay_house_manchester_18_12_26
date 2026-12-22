import hashlib,io,json,math,struct,sys
from pathlib import Path
from PIL import Image
import numpy as np
f=Path(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
s=np.asarray(Image.open(f).convert('RGB')).astype('float32')/255
lin=np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
rows=[]
for k in range(11):
 n=1024>>k
 ref=np.stack([np.asarray(Image.fromarray(lin[:,:,c]).resize((n,n),Image.Resampling.BOX)) for c in range(3)],axis=2)
 ref=np.round(np.clip(np.where(ref<=.0031308,12.92*ref,1.055*np.maximum(ref,0)**(1/2.4)-.055),0,1)*255).astype('uint8')
 buf=io.BytesIO(); Image.fromarray(ref).save(buf,format='DDS',pixel_format='DXT1')
 raw=buf.getvalue(); assert raw[:4]==b'DDS ' and raw[84:88]==b'DXT1'; payload=raw[128:]
 assert len(payload)==math.ceil(n/4)**2*8
 got=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'))
 e=got.astype('float32')-ref.astype('float32');mse=float(np.mean(e*e))
 alpha_blocks=sum(x<y for x,y in struct.iter_unpack('<HH4x',payload))
 # Compare channel code values to original role-correct linear-light mips.
 row=dict(level=k,side=n,bytes=len(payload),PSNR=20*math.log10(255/math.sqrt(mse)) if mse else None,p95=float(np.percentile(abs(e),95)),max=float(abs(e).max()),potentialBC1ThreeColorBlocks=alpha_blocks)
 rows.append(row)
 (out/f'{k:02d}.bc1').write_bytes(payload)
 (out/f'{k:02d}.dds').write_bytes(raw)
print(json.dumps(rows))
(out/'metrics.json').write_text(json.dumps(dict(source=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),sourceBytes=f.stat().st_size,payloadBytes=sum(x['bytes']for x in rows),levels=rows),indent=2)+'\n')
