from pathlib import Path as P
import sys,struct,json,hashlib,io,collections
from PIL import Image
def info(p):
 b=p.read_bytes(); e=20+struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:e]); buf=b[e+8:]
 views=j['bufferViews']; ranges={}
 for i,v in enumerate(views): ranges[i]=((v.get('byteOffset',0),v['byteLength']))
 def payload(i):
  o,s=ranges[i];return buf[o:o+s]
 sha=lambda data:hashlib.sha256(data).hexdigest()
 geo={a['bufferView'] for a in j['accessors']}
 image_views={i['bufferView'] for i in j['images'] if 'bufferView'in i}
 stats=[]
 for i,im in enumerate(j['images']):
  if 'bufferView' not in im: continue
  vi=im['bufferView']; data=payload(vi); img=Image.open(io.BytesIO(data)); ts=[k for k,t in enumerate(j['textures']) if t.get('source')==i]
  mats=[]
  for k,m in enumerate(j['materials']):
   for role,t in list(m.items())+list(m.get('pbrMetallicRoughness',{}).items()):
    if role.endswith('Texture') and isinstance(t,dict) and t.get('index') in ts:mats.append([k,m.get('name'),role])
  stats.append(dict(index=i,view=vi,bytes=len(data),sha=sha(data),mime=im['mimeType'],size=img.size,mode=img.mode,info=list(img.info),mats=mats))
 uniq={x['sha']:x for x in stats}; dup=collections.defaultdict(list)
 for x in stats:dup[x['sha']].append(x)
 def total(views):return sum(s for _,s in {ranges[k]for k in views})
 bins=list({(o,s):sha(buf[o:o+s])for o,s in ranges.values()}.items())
 hd=collections.defaultdict(list)
 for v,x in bins:hd[x].append(v)
 return dict(bytes=len(b),sha=sha(b),prefix=e+8,bin=len(buf),imageViewsBytes=total(image_views),geoViewsBytes=total(geo),imageGeoViewOverlap=list(image_views&geo),imageMimeBytes={mime:sum(x['bytes']for x in uniq.values() if x['mime']==mime)for mime in {x['mime']for x in stats}},uniqueImageContent=len(uniq),imageObjects=len(stats),accessors=len(j['accessors']),duplicateRangesBytes=sum(sum(s for _,s in d[1:])for d in hd.values()),duplicates=[dict(indices=[x['index']for x in a],views=[x['view']for x in a],bytes=a[0]['bytes']) for a in dup.values() if len(a)>1],top=sorted(uniq.values(),key=lambda x:-x['bytes']))
o= {p.name:info(p) for p in map(P,sys.argv[1:-1])}
P(sys.argv[-1]).write_text(json.dumps(o,indent=2)+'\n')
for k,j in o.items():
 print(k,{a:b for a,b in j.items()if a not in ('top','duplicates')})
 for v in j['top'][:11]:print(v['index'],v['bytes'],v['mime'],v['size'],v['mode'],v['info'],[x[2]for x in v['mats']][:8])
