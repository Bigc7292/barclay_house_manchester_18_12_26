"""Archive exact dense camera/validation metadata to private review Git; no raw images or asset URLs."""
from pathlib import Path
import hashlib,json,sys
q=Path(sys.argv[1]);folder=q/'dense';path=folder/'capture-metadata.json';meta=json.loads(path.read_text());validation=json.loads((folder/'validation.json').read_text());smoke=json.loads((q/'smoke'/'capture-metadata.json').read_text());frames=meta['frames'];unique=frames[:-1]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert meta['planSha256']==smoke['planSha256'] and meta['sceneSha256']==smoke['sceneSha256']
assert len(unique)==validation['uniqueFrames'] and len(frames)==len(unique)+1
assert all(sha(folder/f['file'])==f['sha256'] for f in frames)
byFile={f['file']:f['sha256'] for f in unique}; overlap={f['file']:byFile[f['file']]==f['sha256'] for f in smoke['frames'][:-1]};assert all(overlap.values()),'Smoke overlap mismatch'
assert not meta['errors'] and frames[0]['sha256']==frames[-1]['sha256']
assert all(f['lights']==frames[0]['lights'] and f['backdropAudit']==frames[0]['backdropAudit'] and f['shaderInfo']==frames[0]['shaderInfo'] for f in frames)
contact=Path('docs/qa/INT-2026-12-22-002-G13-center-sample.jpg');provenance=Path('docs/qa/INT-2026-12-22-002-G13-provenance.json')
proof=[]
for f in frames:
    p={k:v for k,v in f.items() if k not in ['lights','backdropAudit','shaderInfo']};p['datasetRole']='repeat-QA-only' if f['file'].startswith('repeat-') else f['pose']['split'];p['rawBytes']=(folder/f['file']).stat().st_size;proof.append(p)
result={'task':'INT-2026-12-22-002','schema':'g13-dense-neutral-synthetic-camera-v2','sourceCandidateCommit':'92c56c7e067cfd5bbf895a907854084d7a91b1e0','sceneGitBlob':'eda41370e44046671a05dbc0a3992f4303785617','captureStartedFromHead':meta['head'],'smokeHarnessCommit':'db7c4cd4da4ec44012492fcad791023083a19ac4','sceneSha256WorkingTree':meta['sceneSha256'],'qaScriptSha256WorkingTree':meta['qaScriptSha256'],'coordinateConvention':meta['convention'],'source':meta['source'],'planSha256':meta['planSha256'],'rawFullMetadataSha256':sha(path),'rawPngTotalBytes':validation['totalRawPngBytes'],'rawFramesBackedUpToGit':False,'localRawFilesRelative':'../qa/INT-2026-12-22-002/dense/','rightsGate':'HOLD source rights / hosted-service terms / owner authorization unresolved; raw renders local only; no training or uploads','externalImageProvenanceSha256':sha(provenance),'neutralAudit':meta['neutralAudit'],'restoredBackdropAudit':meta['restoredBackdropAudit'],'lights':frames[0]['lights'],'shaderInfo':frames[0]['shaderInfo'],'smokeOverlapExact':overlap,'validation':{k:v for k,v in validation.items() if k!='stats'},'qaDisplayContact':{'path':contact.name,'sha256':sha(contact),'bytes':contact.stat().st_size,'notice':'compact sample of one native-render view per centre; downsampled QA display only, not training data'},'frames':proof}
Path('docs/qa/INT-2026-12-22-002-G13-dense-camera-metadata.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')
print('sanitized exact camera metadata',len(proof),'frames',validation['totalRawPngBytes'],'raw bytes; smoke overlap',len(overlap),'identical')
