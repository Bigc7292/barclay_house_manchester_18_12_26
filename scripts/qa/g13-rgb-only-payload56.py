"""Extend the validated local 40-frame RGB-only payload after BOTH strict Phase3 batches pass.
No upload. Keep first40 payload and captured originals intact. No heldout or depth reads.
"""
import argparse,hashlib,json,math,os,shutil,struct,collections
from pathlib import Path
BASE_MANIFEST='ae866aa4d5fe11a4395f1a63cc35c7b7eddd4067da2e07714010e550f584e8eb'
B1='d8a1d734009e973425313263935b977bb4d7277ead4cd7ef8bd33cb978bc4bac'
SCENE='88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9';POSE='8fbb77da83e889f77bf7067c9117e86a63c6ca6929430f0fc196782403540538'
EXCLUDED={'c02','c05','c31','c41','c03','c16','c20','c35'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
def png(p,h):
 b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==h and b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(1024,683)
 i=8
 while i<len(b):
  n=struct.unpack_from('>I',b,i)[0];assert b[i+4:i+8] in (b'IHDR',b'IDAT',b'IEND');i+=n+12
 assert i==len(b);return len(b)
def extend(root,base,out,batch2_hash):
 assert not out.exists() and sha(base/'manifest.json')==BASE_MANIFEST
 bm=load(base/'manifest.json');frames=bm['frames'];assert len(frames)==40 and set(bm)=={'schema','coordinate_convention','frames'}
 for i,f in enumerate(frames):assert f['image']==f'rgb/{i:04d}.png' and set(f)=={'image','sha256','width','height','intrinsics','c2w'};png(base/f['image'],f['sha256'])
 orig=root/'depth'/'capture-metadata.json';assert sha(orig)=='2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52';old0=load(orig)['frames'][0];origin=[old0['c2wOpenCV'][i][3] for i in range(3)];audit=old0['rightsAudit']
 prior=root/'phase3-combined'/'capture-metadata.json';assert sha(prior)=='1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e';old={f['pose']['id']:f for f in load(prior)['frames'][:-1]};assert len(old)==16
 selected=[];seen=set();ledgers=[];metas=[]
 for part,dir_,expected in [(1,'phase3-strict-rgb-batch1-corrected',B1),(2,'phase3-strict-rgb-batch2',batch2_hash)]:
  d=root/dir_;mfile=d/'capture-metadata.json';assert sha(mfile)==expected;m=load(mfile);l=load(d/'strict-request-ledger.json');assert sha(d/'strict-request-ledger.json')==m['strictLedgerSha256'];ledgers.append(m['strictLedgerSha256']);metas.append(expected)
  assert m['strictRgbBatch']==l['batch']==part and m['mode']=='rgb' and m['sceneSha256']==SCENE and m['planSha256']==POSE and m['training']==m['uniqueFrames']==8 and m['heldOut']==0 and len(m['frames'])==9
  assert not m['errors'] and not m['assets'] and not m['deniedLocalRequests'] and not l['badResponses'] and l['requests'] and l['responses']
  assert all(r['allowed'] or r['url'].startswith('https://fonts.googleapis.com/css2?') for r in l['requests'])
  assert sum(r.get('syntheticEmptyFavicon',False) for r in l['requests'])==1
  assert all(r['url'].startswith('http://127.0.0.1:5453/') for r in l['responses'])
  assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'];png(d/m['frames'][-1]['file'],m['frames'][-1]['sha256'])
  for f in m['frames'][:-1]:
   i=f['pose']['id'];assert i not in seen and i in old and f['pose']['centerId'] not in EXCLUDED and f['pose']['split']=='train'
   assert f['sha256']==old[i]['sha256'] and f['pose']==old[i]['pose'] and f['K']==old[i]['K'] and f['c2wOpenCV']==old[i]['c2wOpenCV'] and f['rightsAudit']==audit and f['backdropAudit']['remainingStreetPhotoMaterialReferences']==0 and all(e['mapDetached'] for e in f['backdropAudit']['entries']) and 'depth' not in f
   png(d/f['file'],f['sha256']);selected.append((d/f['file'],f));seen.add(i)
 assert len(seen)==len(selected)==16 and set(old)==seen
 out.mkdir(exist_ok=False);images=out/'rgb';images.mkdir();links=0
 for f in frames:
  source=base/f['image'];dest=out/f['image'];
  try:os.link(source,dest);links+=1
  except OSError:shutil.copyfile(source,dest)
  assert sha(dest)==f['sha256']
 for i,(source,f) in enumerate(selected,40):
  dest=images/f'{i:04d}.png';shutil.copyfile(source,dest);assert sha(dest)==f['sha256'];c2w=[list(r) for r in f['c2wOpenCV']];assert all(math.isfinite(v) for r in c2w for v in r)
  for j in range(3):c2w[j][3]-=origin[j]
  frames.append({'image':f'rgb/{dest.name}','sha256':f['sha256'],'width':1024,'height':683,'intrinsics':{v:f['K'][v] for v in ('fx','fy','cx','cy')},'c2w':c2w})
 bm['frames']=frames;mp=out/'manifest.json';mp.write_text(json.dumps(bm,separators=(',',':'))+'\n');assert len(frames)==56 and len(list(images.iterdir()))==56 and set(d.name for d in out.iterdir())=={'manifest.json','rgb'}
 rgb=sum(png(out/f['image'],f['sha256']) for f in frames);assert rgb==31013702 and sha(base/'manifest.json')==BASE_MANIFEST
 print(json.dumps({'status':'LOCAL_RGB_ONLY_56_SOURCE_DENIED_COMPLETE_LEDGER_SET_NO_UPLOAD','count':56,'train_centres':28,'rgb_bytes':rgb,'manifest_bytes':mp.stat().st_size,'total_bytes':rgb+mp.stat().st_size,'manifest_sha256':sha(mp),'strict_batch_metadata_sha256':metas,'strict_batch_ledger_sha256':ledgers,'first40_payload_hardlinks':links,'first40_manifest_unchanged':True,'heldout_reserve_count':0,'extra_files':0,'png_exif_text_chunks':0},indent=2))
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('base40',type=Path);a.add_argument('out',type=Path);a.add_argument('batch2_hash');r=a.parse_args();extend(r.root,r.base40,r.out,r.batch2_hash)
