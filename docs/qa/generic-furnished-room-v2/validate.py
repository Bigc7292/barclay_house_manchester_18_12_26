"""Independent checks for captured bytes, pose/split hygiene, and actual visible room coverage."""
from pathlib import Path
import argparse,hashlib,json
from itertools import combinations
import numpy as np
from PIL import Image,ImageDraw
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main(root,proof):
    m=json.loads((root/'manifest.json').read_text());t=json.loads((root/'transforms.json').read_text())
    assert (t['w'],t['h'],t['fl_x'],t['fl_y'])==(480,360,270.,270.)
    files={f['file']:f for f in m['frames']};assert len(files)==32
    by={s:[f for f in files.values() if f['split']==s] for s in ['train','val','test','relight-diagnostic']}
    assert [len(g) for g in by.values()]==[20,5,5,2]
    sets=[{f['center_id'] for f in by[s]} for s in ['train','val','test']]
    assert all(len(a&b)==0 for a,b in combinations(sets,2))
    assert set(f['center_id'] for f in by['relight-diagnostic'])<sets[2]
    assert set(f['file_path'] for f in t['frames'])=={f['file'] for f in files.values() if f['lighting']=='day-neutral'}
    for f in t['frames']:assert f['transform_matrix']==files[f['file_path']]['c2wOpenGL']
    for s in ['train','val','test']:assert t[s+'_filenames']==[f['file'] for f in by[s]]
    nearest_held=min(float(np.linalg.norm(np.array(h['position'])-np.array(f['position']))) for h in by['test']+by['val'] for f in by['train'])
    assert nearest_held>.40
    coverage={}; all_bytes=0; images={}
    for path,f in files.items():
        p=root/path;assert sha(p)==f['sha256'] and p.stat().st_size==f['bytes']
        all_bytes+=f['bytes']; im=Image.open(p);assert im.mode=='RGB' and im.size==(480,360);q=np.asarray(im)
        assert q.min()>0 and q.max()<=255 and q.std()>12
        images[path]=im
        cv=np.array(f['c2wOpenCV']);gl=np.array(f['c2wOpenGL'])
        assert np.allclose(cv@np.array(f['w2cOpenCV']),np.eye(4),atol=1e-12)
        assert np.allclose(gl@np.array(f['w2cOpenGL']),np.eye(4),atol=1e-12)
        assert np.allclose(cv@np.diag([1,-1,-1,1]),gl,atol=1e-12)
        assert abs(np.linalg.det(cv[:3,:3])-1)<1e-12
        assert np.allclose(cv[:3,3],f['position'])
        assert np.allclose(f['K'],[[270.,0,240.],[0,270.,180.],[0,0,1.]])
        vox=f['visibility_pixel_counts'];assert sum(vox.values())==480*360
        assert f['projected_depth_bounds_m']['near']>0
        for k,n in vox.items():coverage[k]=coverage.get(k,0)+n
    assert len({all_hash['sha256'] for all_hash in files.values()})==32
    assert {'floor','rug','sofa back','coffee table top','lamp shade','north abstract panel','console'}<=set(coverage)
    lights=[]
    for f in by['relight-diagnostic']:
        b=next(x for x in by['test'] if x['center_id']==f['center_id'])
        assert b['c2wOpenCV']==f['c2wOpenCV']
        q=np.asarray(images[f['file']]).astype(float);s=np.asarray(images[b['file']]).astype(float)
        lights.append({'center':f['center_id'],'changed_pixel_fraction':float(np.any(q!=s,axis=2).mean()),'mean_absolute_RGB_8bit':float(np.abs(q-s).mean())})
    assert min(x['changed_pixel_fraction'] for x in lights)>.4
    proof.mkdir(exist_ok=False)
    stats={'counts':{k:len(v) for k,v in by.items()},'unique_main_camera_centers':30,'minimum_held_out_to_train_m':nearest_held,'image_bytes':all_bytes,'verified_images':len(files),'image_size':[480,360],'scene_object_pixel_totals':coverage,'same_pose_relight':lights,'manifestSha256':sha(root/'manifest.json'),'transformsSha256':sha(root/'transforms.json'),'qualification':'CPU analytic synthetic dataset only; no training or photorealism result'}
    (proof/'geometry-capture-checks.json').write_text(json.dumps(stats,indent=2)+'\n',encoding='utf8')
    sheet=Image.new('RGB',(960,772),'white');d=ImageDraw.Draw(sheet)
    chosen=by['train'][::7][:3]+by['val'][:1]+by['test'][::2][:2]+by['relight-diagnostic']
    for i,f in enumerate(chosen):
        x=(i%4)*240;y=(i//4)*190
        d.text((x+5,y+3),f"{f['split']} {f['center_id']}",fill='black')
        sheet.paste(images[f['file']].resize((240,170)),(x,y+18))
    sheet.crop((0,0,960,382)).save(proof/'contact.jpg',quality=88)
    print(json.dumps({k:v for k,v in stats.items() if k!='scene_object_pixel_totals'}))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('dataset',type=Path);a.add_argument('proof',type=Path);x=a.parse_args();main(x.dataset,x.proof)
