"""Build minimal local anonymized RGB-only transfer payload from exact complete-ledger train captures.
Never uploads, and never reads heldout/reserve images, depth, source drawings or model files.
"""
import argparse, hashlib, json, math, shutil, struct
from pathlib import Path

CAPS=(('depth','2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52',12),('alternate','5d71a1b05e2d11af4e85abe1a29ae2def57e8dec5eee5ad0f64a5f2bd8634e24',12),('phase2','c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0',16))
SCENE='88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9'
POSE='8fbb77da83e889f77bf7067c9117e86a63c6ca6929430f0fc196782403540538'
EXCLUDED={'c02','c05','c31','c41','c03','c16','c20','c35'}
SOURCE_CATEGORIES={'original procedural proxy','existing procedural/fallback slot; rights pending'}
TEX_CATEGORIES={'original solid texel, no source image','existing procedural renderer; rights pending'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build(root,out):
    assert not out.exists(); selected=[]; seen=set(); centres=set(); source_hashes=[]; reference_audit=None
    for name,h,n in CAPS:
        d=root/name;p=d/'capture-metadata.json';assert sha(p)==h;m=json.loads(p.read_text());source_hashes.append(h)
        assert m['sceneSha256']==SCENE and m['planSha256']==POSE and m['uniqueFrames']==m['training']==n and m['heldOut']==0 and len(m['frames'])==n+1
        assert m['assets']==[] and m['deniedLocalRequests']==[] and m['errors']==[]
        assert m['frames'][0]['sha256']==m['frames'][-1]['sha256'] and sha(d/m['frames'][-1]['file'])==m['frames'][-1]['sha256']
        for f in m['frames'][:-1]:
            pose=f['pose'];assert pose['split']=='train' and pose['centerId'] not in EXCLUDED and pose['id'] not in seen;seen.add(pose['id']);centres.add(pose['centerId'])
            a=f['rightsAudit'];assert not a['rejected'] and len(a['slots'])==177 and len(a['textures'])==1218
            assert {s['source'] for s in a['slots']}==SOURCE_CATEGORIES and {t['source'] for t in a['textures']}==TEX_CATEGORIES
            assert sum(s['source']=='original procedural proxy' for s in a['slots'])==174
            assert all(s['assetKey']=='tv_display' for s in a['slots'] if s['source']!='original procedural proxy')
            assert all(s['source']=='original procedural proxy' for s in a['slots'] if s['assetKey'] in ('soundbar','dishwasher_integrated'))
            assert {t['type'] for t in a['textures']}<= {'CanvasTexture','DataTexture','RenderTargetTexture'}
            if reference_audit is None:reference_audit=a
            assert a==reference_audit and f['backdropAudit']['remainingStreetPhotoMaterialReferences']==0 and all(t['mapDetached'] for t in f['backdropAudit']['entries'])
            assert f['width']==1024 and f['height']==683
            image=d/f['file'];data=image.read_bytes();assert hashlib.sha256(data).hexdigest()==f['sha256'] and data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1024,683)
            # All raw metadata remains local. Payload gets only the RGB and essential camera fields.
            selected.append((image,f))
    assert len(selected)==40 and len(centres)==20
    # Relative frame: origin = first allowed train camera, not site/world coordinates. No origin written to payload.
    reference=selected[0][1]['c2wOpenCV'];origin=[reference[i][3] for i in range(3)]
    out.mkdir(exist_ok=False);images=out/'rgb';images.mkdir();frames=[];rgb_bytes=0
    for i,(source,f) in enumerate(selected):
        dest=images/f'{i:04d}.png';shutil.copyfile(source,dest);assert sha(dest)==f['sha256'];rgb_bytes+=dest.stat().st_size
        c2w=[list(row) for row in f['c2wOpenCV']];assert len(c2w)==4 and all(len(r)==4 and all(math.isfinite(v) for v in r) for r in c2w)
        for j in range(3):c2w[j][3]-=origin[j]
        k=f['K'];assert all(math.isfinite(k[v]) for v in ('fx','fy','cx','cy')) and k['fx']>0 and k['fy']>0
        frames.append({'image':f'rgb/{dest.name}','sha256':f['sha256'],'width':1024,'height':683,'intrinsics':{v:k[v] for v in ('fx','fy','cx','cy')},'c2w':c2w})
    manifest={'schema':'local-rgb-perspective-v1','coordinate_convention':'OpenCV camera c2w: +Z forward +Y camera down, right-handed relative world meters, pixel centers from image edges; origin first camera','frames':frames}
    manifest_path=out/'manifest.json';manifest_path.write_text(json.dumps(manifest,separators=(',',':'))+'\n',encoding='utf-8');assert len(list(out.iterdir()))==2 and len(list(images.iterdir()))==40 and all(sha(out/f['image'])==f['sha256'] for f in frames)
    assert rgb_bytes==22642788
    print(json.dumps({'status':'LOCAL_RGB_ONLY_40_COMPLETE_LEDGER_PAYLOAD_NO_UPLOAD','count':len(frames),'training_centres':len(centres),'rgb_bytes':rgb_bytes,'manifest_bytes':manifest_path.stat().st_size,'total_bytes':rgb_bytes+manifest_path.stat().st_size,'manifest_sha256':sha(manifest_path),'source_metadata_sha256':source_hashes,'relative_origin':'first allowed train camera (not serialized)','heldout_or_reserve_count':0,'extras':0,'rights':'owner-confirmed project output rights; original third-party model/image bytes excluded; complete source-denial capture ledgers'},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('root',type=Path);a.add_argument('output',type=Path);r=a.parse_args();build(r.root,r.output)
