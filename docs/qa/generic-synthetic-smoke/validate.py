"""Dataset-only QA, never imports renderer or source project."""
import hashlib, json, sys
from collections import Counter
from pathlib import Path
import numpy as np
from PIL import Image

def check(root):
    m=json.loads((root/'manifest.json').read_text()); tr=json.loads((root/'transforms.json').read_text())
    rows=m['frames']; assert len(rows)==24
    assert len(set(r['file'] for r in rows))==24
    assert len(set(r['sha256'] for r in rows))==24
    assert len({r['center_id'] for r in rows})==12
    assert Counter(r['split'] for r in rows)==dict(train=16,val=4,test=4)
    centres={s:{r['center_id'] for r in rows if r['split']==s} for s in ('train','val','test')}
    assert [len(centres[s]) for s in ('train','val','test')]==[8,2,2]
    assert sum(map(len,centres.values()))==len(set.union(*centres.values()))
    assert all(v==2 for v in Counter(r['center_id'] for r in rows).values())
    assert set(x['file_path'] for x in tr['frames'])==set(r['file'] for r in rows)
    assert len(tr['frames'])==24
    assert set(p.relative_to(root).as_posix() for p in root.glob('images/*.png'))==set(r['file'] for r in rows)
    for s in centres: assert tr[s+'_filenames']==[r['file'] for r in rows if r['split']==s]
    images={}; worst_inverse=worst_reproj=0.
    for r,f in zip(rows,tr['frames']):
        p=root/r['file']; assert p.stat().st_size==r['bytes']; assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
        with Image.open(p) as im:
            assert im.size==(320,240) and im.mode=='RGB'; pixels=np.asarray(im)
            images[r['file']]=int(np.unique(pixels.reshape(-1,3),axis=0).shape[0]); assert images[r['file']]>20
        cv=np.array(r['c2wOpenCV']); gl=np.array(r['c2wOpenGL']); K=np.array(r['K']); assert np.array_equal(gl,np.array(f['transform_matrix'])) and f['file_path']==r['file']
        assert np.array_equal(cv@np.diag([1,-1,-1,1]),gl)
        assert np.allclose(cv[:3,:3].T@cv[:3,:3],np.eye(3),atol=1e-12)
        assert abs(np.linalg.det(cv[:3,:3])-1)<1e-12
        assert np.array_equal(K,[[tr['fl_x'],0,tr['cx']],[0,tr['fl_y'],tr['cy']],[0,0,1]])
        for c,w in [(cv,np.array(r['w2cOpenCV'])),(gl,np.array(r['w2cOpenGL']))]: worst_inverse=max(worst_inverse,float(np.max(abs(c@w-np.eye(4)))))
        points=np.array([[0.,0.,1.],[.25,-.10,2.],[-.3,.2,3.]])
        world=points@cv[:3,:3].T+cv[:3,3]; back=world@np.array(r['w2cOpenCV'])[:3,:3].T+np.array(r['w2cOpenCV'])[:3,3]
        project=lambda p:(p@K.T)[:,:2]/p[:,2,None]
        worst_reproj=max(worst_reproj,float(np.max(abs(project(points)-project(back)))))
    assert worst_inverse<1e-12 and worst_reproj<1e-9
    for c in set.union(*centres.values()):
        pp=[r['position'] for r in rows if r['center_id']==c]; assert pp[0]==pp[1]
    assert len(set(tuple(r['position']) for r in rows))==12
    return {'status':'PASS','frames':len(rows),'frame_counts':dict(Counter(r['split'] for r in rows)),'center_counts':{k:len(v) for k,v in centres.items()},'images_exact_sha256':24,'unique_images':24,'min_unique_rgb_colors':min(images.values()),'max_inverse_error':worst_inverse,'max_reprojection_px':worst_reproj,'png_bytes':sum(r['bytes'] for r in rows),'manifest_sha256':hashlib.sha256((root/'manifest.json').read_bytes()).hexdigest(),'transforms_sha256':hashlib.sha256((root/'transforms.json').read_bytes()).hexdigest(),'dataset_total_bytes':sum(p.stat().st_size for p in root.rglob('*') if p.is_file())}

if __name__=='__main__': print(json.dumps(check(Path(sys.argv[1])),indent=2))
