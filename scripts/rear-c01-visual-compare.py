#!/usr/bin/env python3
"""Offline C01 image comparator. Does not launch browser, renderer or server.

Use screenshots made after the root grants exclusive hardware and an isolated
matched-camera QA fixture logs the actual Three camera and model matrices.
The conservative projected mask is a measurement region, not proof of visible
geometry/occlusion. Nothing is inferred from screenshot file names alone.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import struct
from PIL import Image, ImageChops, ImageDraw, ImageFilter

BASE='eb9cce673aa2963101d8bc6ef834627ef1951264636134410f9c5811366944a9'
C01='dd80141c6bc10646ddac151dc834ee0f8c31bda86f48e85bd9b21f7d932bd95e'
BASE_COMPACT='4333d8053d65ed65b59eea008bc47eb9a25235ef69fd41dc64f6442a1f6ae144'
ROOT=Path(__file__).resolve().parents[1]

# THREE.Matrix4.elements are column-major.
def matvec(a,b):return [sum(a[c*4+r]*b[c] for c in range(4)) for r in range(4)]
def sha(p):return sha256(p.read_bytes()).hexdigest()

def project(v,world,view,proj,canvas):
    clip=matvec(proj,matvec(view,matvec(world,(*v,1))))
    assert clip[3]>0, 'Camera behind target; do not guess cropped region'
    x,y,z=[k/clip[3]for k in clip[:3]]
    # Far or near clipped target regions invalidate the fixed close pose.
    assert -1<=z<=1, 'Target depth clipped'
    l,t,w,h=canvas;return (l+(x+1)*w/2,t+(1-y)*h/2)

def source_tris():
    path=ROOT/'public/review-geometry-v3/upper-registration-e1-v3.glb';assert sha(path)==BASE
    b=path.read_bytes();size=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+size]); data=b[28+size:]
    def read(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0); s=struct.Struct('<'+{5126:'f',5125:'I'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']]);return [s.unpack_from(data,off+k*v.get('byteStride',s.size))for k in range(a['count'])]
    output={}
    for i,bays in ((2,2),(14,4)):
        p=d['meshes'][i]['primitives'][0]; ix=[v[0]for v in read(p['indices'])];positions=read(p['attributes']['POSITION']);output[str(i)]=[[positions[ix[k]]for k in range(3*(24*j+t),3*(24*j+t)+3)]for j in range(bays)for t in (14,15,22,23)]
    return output

def mask_for(meta,dims):
    mask=Image.new('L',dims); draw=ImageDraw.Draw(mask)
    if meta['case']=='front': return mask
    triangles=source_tris()
    assert set(meta['meshWorldMatrices'])==set(triangles)
    for key,tris in triangles.items():
        for tri in tris:draw.polygon([project(v,meta['meshWorldMatrices'][key],meta['cameraViewMatrix'],meta['cameraProjectionMatrix'],meta['canvasPixels'])for v in tri],fill=255)
    return mask.filter(ImageFilter.MaxFilter(5))  # 2 screenshot-pixel AA margin

def max_channel_delta(x,y):
    d=ImageChops.difference(x,y);r,g,b=d.split();return ImageChops.lighter(ImageChops.lighter(r,g),b)

def stats(diff,mask):
    hist=diff.histogram(mask=mask);count=sum(hist)
    return {'pixels':count,'meanMaxChannelDelta':sum(i*n for i,n in enumerate(hist))/count if count else 0,'maxDelta':max((i for i,n in enumerate(hist)if n),default=0),'deltaGE1':sum(hist[1:]),'deltaGE3':sum(hist[3:]),'deltaGE8':sum(hist[8:])}

def compare(a,repeat,b,mask,case):
    outside=ImageChops.invert(mask);noise=max_channel_delta(a,repeat);signal=max_channel_delta(a,b)
    # Compare candidate change against temporal drift of the same baseline.
    above=ImageChops.subtract(signal,noise); target=stats(above,mask); leakage=stats(above,outside); targetnoise=stats(noise,mask); outsidenoise=stats(noise,outside)
    valid=outsidenoise['deltaGE3']==0 and targetnoise['deltaGE3']==0
    identity=leakage['deltaGE3']==0
    strong=target['pixels']>=100 and target['deltaGE3']>=25
    if not valid: result='HOLD baseline repeat unstable'
    elif not identity:result='HOLD material spill or unmatched pose'
    elif case in ('E9-close','E10-close') and not strong:result='HOLD insufficient close-up signal above baseline noise'
    else:result='NUMERIC GATE ONLY; visual/perf review still required'
    return {'case':case,'targetSignalAboveRepeat':target,'outsideSignalAboveRepeat':leakage,'targetBaselineRepeat':targetnoise,'outsideBaselineRepeat':outsidenoise,'baselineStable':valid,'nonTargetIdentityAt3Levels':identity,'strongCloseSignal':strong,'result':result},above

def validate_meta(m,dims):
    assert m['case'] in ('canal-overview','E9-close','E10-close','front') and m['time']in('noon','night')
    assert m['baseFullAssetSHA256']==BASE and m['candidateFullAssetSHA256']==C01
    assert m['loadMode'] in ('compact','full-review')
    # Record the actual fetched byte hash; full-review visual checks cannot be
    # presented as compact route integration or comparative performance proof.
    if m['loadMode']=='compact':
        candidate_hash=m['verifiedCompactCandidateSHA256'];assert len(candidate_hash)==64 and all(c in '0123456789abcdef' for c in candidate_hash)
        assert m['compactCandidateOfflineParityVerified']is True
        assert m['loadedAssetSHA256']==[BASE_COMPACT,BASE_COMPACT,candidate_hash]
    else:assert m['loadedAssetSHA256']==[BASE,BASE,C01]
    assert m['baselineReady'] is True and m['baselineRepeatReady']is True and m['candidateReady']is True and m['noFallback']is True
    assert m['sameRendererAndLighting']is True and m['actualPoseExact']is True and m['waterOff']is True
    # A one-pixel camera/viewport drift invalidates the comparison. All matrices
    # and screenshot canvas rects must be recorded in every capture. No image align.
    assert m['capturePoses'][0]==m['capturePoses'][1]==m['capturePoses'][2]
    pose=m['capturePoses'][0];assert all(pose[k]==m[k]for k in ('cameraViewMatrix','cameraProjectionMatrix','meshWorldMatrices','canvasPixels'))
    assert len(m['cameraViewMatrix'])==len(m['cameraProjectionMatrix'])==16 and all(len(x)==16 for x in m['meshWorldMatrices'].values())
    l,t,w,h=m['canvasPixels'];assert 0<=l<l+w<=dims[0] and 0<=t<t+h<=dims[1]

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--baseline',type=Path,required=True);ap.add_argument('--repeat',type=Path,required=True);ap.add_argument('--candidate',type=Path,required=True);ap.add_argument('--meta',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
    out=args.out.resolve();assert not out.is_relative_to(ROOT) and out.name.startswith('c01-mask-');out.mkdir(parents=True,exist_ok=False)
    a,r,b=[Image.open(p).convert('RGB')for p in (args.baseline,args.repeat,args.candidate)];assert a.size==r.size==b.size
    meta=json.loads(args.meta.read_text(encoding='utf-8'));validate_meta(meta,a.size);mask=mask_for(meta,a.size)
    report,above=compare(a,r,b,mask,meta['case']);report.update({'time':meta['time'],'size':a.size,'baselineSHA256':sha(args.baseline),'repeatSHA256':sha(args.repeat),'candidateSHA256':sha(args.candidate),'metadataSHA256':sha(args.meta),'thresholds':'predeclared 3/255 max channel; 100 ROI pixels, 25 >=3 signal in close view; outside zero pixels >=3 over repeat; no automatic visual release'})
    mask.save(out/'conservative-projected-target-mask.png');above.save(out/'max-channel-difference-above-baseline-repeat.png');(out/'pixel-report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if __name__=='__main__':main()

