from pathlib import Path
import json,hashlib,sys
q=Path(sys.argv[1]); source=q/'proof'/'capture-metadata.json'; m=json.loads(source.read_text()); frames=m['frames']; c=json.loads((q/'candidate'/'capture-metadata.json').read_text()); b=json.loads((q/'baseline'/'capture-metadata.json').read_text()); diff=json.loads((q/'comparison-diff.json').read_text())
redacted=Path('docs/qa/INT-2026-12-22-001-G13-contact-redacted.jpg')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
lightHash=hashlib.sha256(json.dumps(frames[0]['lights'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(frames)==13 and frames[0]['sha256']==frames[-1]['sha256']
assert all(f['lights']==frames[0]['lights'] and f['pose']['clearance']['inside'] and not f['pose']['clearance']['hits'] for f in frames)
assert all(sha(q/'proof'/f['file'])==f['sha256'] for f in frames)
assert all(f['shaderInfo']==frames[0]['shaderInfo'] for f in frames)
assert not m['errors']
rawBytes=sum((q/'proof'/f['file']).stat().st_size for f in frames)
proof=[]
for f in frames:
    compact={k:v for k,v in f.items() if k!='lights'}
    compact['lightSignatureSha256']=lightHash
    compact['rawBytes']=(q/'proof'/f['file']).stat().st_size
    compact['datasetRole']='repeat-QA-only' if f['file'].startswith('repeat-') else f['pose']['split']
    proof.append(compact)
result={'task':'INT-2026-12-22-001','schema':'g13-synthetic-posed-proof-v1','scope':'Existing G.13 lounge/dining/kitchen synthetic model; one eye height, 6 centres, 2 directions each; narrow proof, NOT dense real-world dataset or training result','candidateCommit':'92c56c7e067cfd5bbf895a907854084d7a91b1e0','captureStartedFromHead':m['head'],'sceneGitBlob':'eda41370e44046671a05dbc0a3992f4303785617','sceneSha256WorkingTree':m['sceneSha256'],'cameraHarnessSha256WorkingTree':m['qaScriptSha256'],'coordinateConvention':m['convention'],'source':m['source'],'rawFullMetadataSha256':sha(source),'rawFramesCount':13,'uniqueFrames':12,'training':8,'heldOut':4,'repeatOnly':1,'rawPngTotalBytes':rawBytes,'lights':frames[0]['lights'],'lightSignatureSha256':lightHash,'maxProjectionErrorPx':max(p['errorPx'] for f in frames for p in f['probes']),'maxInverseError':max(f['inverseError'] for f in frames),'repeatIdenticalSha256':frames[0]['sha256'],'runtimeExceptions':len(m['errors']),'assetResponseCount':len(m['assets']),'rawFramesBackedUpToGit':False,'localRawFilesRelative':'../qa/INT-2026-12-22-001/proof/','reviewContact':{'path':redacted.name,'sha256':sha(redacted),'bytes':redacted.stat().st_size,'notice':'existing photograph-based window context redacted; QA display only, never training data; checksums in frames are of raw unredacted renders'},'comparison':{f['file']:{'baselineSha256':b['frames'][i]['sha256'],'candidateSha256':f['sha256'],'changedPixels':diff[f['file'][:-4]]['changed_pixels'],'maxChannelDelta':diff[f['file'][:-4]]['max_channel_delta'],'bounds':diff[f['file'][:-4]]['bbox']} for i,f in enumerate(c['frames'])},'frames':proof}
Path('docs/qa/INT-2026-12-22-001-G13-camera-proof.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print('sanitized camera proof metadata complete:',len(proof),rawBytes)
