from pathlib import Path
import json,numpy as np
from PIL import Image
root=Path.home()/'bh-g13-gaussian-storage-return-preview'
roi={
'c05-a0': [('opaque_left_wall',(42,55,106,145)),('opaque_tv_wall',(150,56,236,77))],
'c05-a2':[('opaque_right_partition',(225,55,294,132))],
'c31-a2':[('opaque_rear_wall_above_cabinets',(148,52,230,86)),('opaque_right_return',(287,70,316,120))],
'c41-a2':[('opaque_window_corner_surround',(145,35,175,100)),('transparent_context_left',(7,50,40,150)),('transparent_context_right',(199,57,215,127))]
}
report=[]
for view,regions in roi.items():
    a=np.asarray(Image.open(root/f'baseline-512-{view}.png').convert('RGB'),dtype=np.float32)
    b=np.asarray(Image.open(root/f'storage-512-{view}.png').convert('RGB'),dtype=np.float32)
    assert a.shape==b.shape
    h,w=a.shape[:2];d=np.abs(a-b);row=dict(view=view,browser_canvas_screenshot_size=[w,h],frame_mae_8bit=float(d.mean()),frame_pct_changed_gt3=float((d.max(2)>3).mean()*100),regions={})
    for name,(x0,y0,x1,y1) in regions:
        sl=np.s_[round(y0*h/213):round(y1*h/213),round(x0*w/320):round(x1*w/320)]
        row['regions'][name]=dict(mae8bit=float(d[sl].mean()),pct_changed_gt3=float((d[sl].max(2)>3).mean()*100),baseline_mean_rgb=a[sl].mean((0,1)).tolist(),candidate_mean_rgb=b[sl].mean((0,1)).tolist())
    report.append(row)
a=np.asarray(Image.open(root/'baseline-640-c31-a2.png').convert('RGB'),dtype=np.float32)
b=np.asarray(Image.open(root/'storage-640-c31-a2.png').convert('RGB'),dtype=np.float32)
assert a.shape==b.shape
h,w=a.shape[:2];d=np.abs(a-b);sl=np.s_[round(70*h/213):round(120*h/213),round(287*w/320):round(316*w/320)]
report.append(dict(view='c31-a2 at640',browser_canvas_screenshot_size=[w,h],frame_mae_8bit=float(d.mean()),frame_pct_changed_gt3=float((d.max(2)>3).mean()*100),regions={'opaque_right_return':dict(mae8bit=float(d[sl].mean()),pct_changed_gt3=float((d[sl].max(2)>3).mean()*100),baseline_mean_rgb=a[sl].mean((0,1)).tolist(),candidate_mean_rgb=b[sl].mean((0,1)).tolist())}))
(root/'browser-paired-pixel-diagnostic.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
