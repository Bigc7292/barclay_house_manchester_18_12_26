"""Local synthetic dataset integrity audit and compact QA-only contact sheets; no training/upload."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, json, hashlib,sys,collections,math
q=Path(sys.argv[1]); mode=sys.argv[2]; folder=q/mode; m=json.loads((folder/'capture-metadata.json').read_text()); plan=json.loads((folder/'pose-plan.json').read_text()); frames=m['frames']; unique=frames[:-1]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(folder/'pose-plan.json')==m['planSha256']
assert len(frames)==m['uniqueFrames']+1 and len(unique)==len({f['sha256'] for f in unique})
assert frames[0]['sha256']==frames[-1]['sha256'] and frames[-1]['file'].startswith('repeat-')
assert not m['errors'] and m['neutralAudit']['remainingStreetPhotoMaterialReferences']==0
assert all(f['lights']==frames[0]['lights'] and f['timeOfDay']=='noon' for f in frames)
assert all(f['backdropAudit']['remainingStreetPhotoMaterialReferences']==0 and all(x['mapDetached'] and x['hex']==0xb8c2cc for x in f['backdropAudit']['entries']) for f in frames)
assert all(not x['mapDetached'] for x in m['restoredBackdropAudit']['entries'])
assert all(f['pose']['clearance']['inside'] and not f['pose']['clearance']['hits'] and f['pose']['clearance']['boundaryMarginM']>=.34-1e-9 and f['pose']['centralWallDistanceM']>=1.05-1e-9 for f in frames)
assert {f['pose']['id'] for f in unique}=={p['id'] for p in plan['poses']} if mode=='dense' else len(unique)==(32 if mode=='medium' else 8)
if mode=='dense':assert len(unique)==plan['selectedCenters']*4 and 144<=len(unique)<=168
centres={}; stats=[]; maxRoundtrip=maxProjection=maxRotation=maxTargetError=0
for f in frames:
    p=folder/f['file']; assert sha(p)==f['sha256']; im=Image.open(p); assert im.size==(f['width'],f['height'])
    a=np.array(im.convert('RGB').resize((160,107)),dtype=float);lum=a.mean(axis=2); stats.append({'file':f['file'],'std':float(lum.std()),'range05_95':float(np.percentile(lum,95)-np.percentile(lum,5)),'meanEdge':float((np.abs(np.diff(lum,axis=0)).mean()+np.abs(np.diff(lum,axis=1)).mean())/2),'bytes':p.stat().st_size})
    assert lum.std()>9 and np.percentile(lum,95)-np.percentile(lum,5)>22, f'flat/blank render {f["file"]}'
    C=np.array(f['c2wOpenCV']);W=np.array(f['w2cOpenCV']);G=np.array(f['c2wOpenGL']); P=np.array(f['projection']); R=C[:3,:3];K=f['K'];w,h=f['width'],f['height'];pose=f['pose'];sign=np.diag([1,-1,-1,1]);
    maxRoundtrip=max(maxRoundtrip,float(np.abs(W@C-np.eye(4)).max()),float(np.abs(G@sign-C).max()));maxRotation=max(maxRotation,float(np.abs(R.T@R-np.eye(3)).max()),abs(float(np.linalg.det(R))-1));
    assert np.max(np.abs(C[:3,3]-np.array(pose['position'])))<1e-8
    direction=np.array(pose['target'])-np.array(pose['position']);direction/=np.linalg.norm(direction);maxTargetError=max(maxTargetError,float(np.linalg.norm(direction-C[:3,2])))
    assert np.allclose([K['fx'],K['fy'],K['cx'],K['cy']],[w*P[0,0]/2,h*P[1,1]/2,w*(1-P[0,2])/2,h*(1+P[1,2])/2],atol=1e-9)
    for probe in f['probes']:
        x=W@np.array(probe['world']+[1]);pix=[K['fx']*x[0]/x[2]+K['cx'],K['fy']*x[1]/x[2]+K['cy']];maxProjection=max(maxProjection,float(np.linalg.norm(np.array(pix)-probe['pixelFromRendererProjection'])))
    if not f['file'].startswith('repeat-'):
        c=centres.setdefault(pose['centerId'],{'position':pose['position'],'split':pose['split'],'headings':[]});assert c['split']==pose['split'] and c['position']==pose['position'];c['headings'].append([pose['yawDegrees'],pose['pitchDegrees']])
assert maxRoundtrip<1e-8 and maxRotation<1e-8 and maxTargetError<1e-8 and maxProjection<1e-6
if mode=='dense':assert all(len(c['headings'])==4 for c in centres.values())
if mode=='medium':assert len(centres)==16 and all(len(c['headings'])==2 for c in centres.values()) and sum(c['split']=='train' for c in centres.values())==12 and sum(c['split']=='holdout' for c in centres.values())==4
train=[np.array(c['position'])[[0,2]] for c in centres.values() if c['split']=='train']; hold=[np.array(c['position'])[[0,2]] for c in centres.values() if c['split']=='holdout']; assert train and hold
trainHoldMin=min(float(np.linalg.norm(a-b)) for a in train for b in hold)
summary={'mode':mode,'base':m['head'],'nativeResolution':[frames[0]['width'],frames[0]['height']],'uniqueFrames':len(unique),'repeatQAOnly':1,'repeatSha256':frames[0]['sha256'],'train':sum(f['pose']['split']=='train' for f in unique),'holdout':sum(f['pose']['split']=='holdout' for f in unique),'centres':len(centres),'trainCentres':len(train),'holdoutCentres':len(hold),'heightHistogram':dict(collections.Counter(str(c['position'][1]) for c in centres.values())),'yawQuadrants':dict(collections.Counter(str(int((f['pose']['yawDegrees']%360)//90)) for f in unique)),'pitchHistogram':dict(collections.Counter(str(round(f['pose']['pitchDegrees'])) for f in unique)),'minTrainHoldoutCenterSpacingM':trainHoldMin,'minBoundaryMarginM':min(f['pose']['clearance']['boundaryMarginM'] for f in unique),'minCentralWallDistanceM':min(f['pose']['centralWallDistanceM'] for f in unique),'maxMatrixRoundtrip':maxRoundtrip,'maxRotationError':maxRotation,'maxTargetDirectionError':maxTargetError,'maxProjectionErrorPx':maxProjection,'minImageStd':min(s['std'] for s in stats),'minImageRange':min(s['range05_95'] for s in stats),'minImageMeanEdge':min(s['meanEdge'] for s in stats),'totalRawPngBytes':sum(s['bytes'] for s in stats),'captureElapsedMs':m['elapsedMs'],'runtimeErrors':len(m['errors']),'assetResponses':len(m['assets']),'blockedExternalOrigins':m['blockedExternalOrigins'],'planSha256':m['planSha256'],'sourceSha256':m['sceneSha256'],'qaScriptSha256':m['qaScriptSha256'],'neutralAudit':m['neutralAudit'],'rawFramesLocalOnly':True,'rightsGate':'HOLD external transfer/training pending source review and explicit authorization','stats':stats}
(folder/'validation.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k!='stats'},indent=2))
font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',16)
def sheet(fs,name,columns=4,tw=320,th=214):
    title=30; label=24; rows=math.ceil(len(fs)/columns); out=Image.new('RGB',(columns*tw,rows*(th+label)+title),'#141a20');dr=ImageDraw.Draw(out)
    dr.text((8,5),'G.13 neutral-backdrop synthetic render QA • display only, no training',font=font,fill='#f0f0f0')
    for i,f in enumerate(fs):
        x=(i%columns)*tw;y=(i//columns)*(th+label)+title;dr.text((x+6,y+3),f['pose']['id']+' | '+f['pose']['split'],font=font,fill='#f0f0f0')
        im=Image.open(folder/f['file']).convert('RGB');im.thumbnail((tw,th));out.paste(im,(x,y+label))
    out.save(folder/name,quality=88,subsampling=2)
if mode=='smoke':sheet(unique,'SMOKE_QA_CONTACT.jpg')
elif mode=='medium':sheet(unique,'MEDIUM_QA_CONTACT.jpg',4,320,214)
else:
    for i in range(0,len(unique),24):sheet(unique[i:i+24],f'DENSE_QA_{i//24+1:02d}.jpg',6,300,200)
    # Compact sample from all positions (one view per centre); local review artifact, not training.
    sample=[f for f in unique if f['pose']['id'].endswith('-a0')];sheet(sample,'DENSE_QA_CENTER_SAMPLE.jpg',7,240,160)
