import argparse,runpy,pathlib,json,numpy as np,collections
REPO=pathlib.Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();assert not args.out.exists()
K=runpy.run_path(str(REPO/'scripts/west-first-bay-red-native-mapping-readonly.py'));r=K['ROOT'];d,b,*_=K['load'](r/'public/hybrid/canonical-review/native-scene-v3-packed.glb',K['PINS']['native']);audit=json.loads((r/'docs/qa/west-first-bay-lookdev-2026-12-23/native-west-retained-uv-material-aggregate.json').read_text());g=collections.defaultdict(set)
for row in audit['rows']:
 for t in row['trianglesDetail']:g[t['sourceNativeMesh'],t['sourceNativePrimitive']].add(t['sourceNativeOrdinal'])
records=[]
for (m,p),ords in sorted(g.items()):
 q=d['meshes'][m]['primitives'][p];ix=K['acc'](d,b,q['indices']).reshape(-1,3)[sorted(ords)];
 for k in ['NORMAL','TANGENT']:
  if k not in q['attributes']:continue
  V=K['acc'](d,b,q['attributes'][k])[ix].astype(float);assert np.all(np.ptp(V,axis=1)==0);length=np.linalg.norm(V[:,0,:3],axis=1);bad=np.where(abs(length-1)>1e-5)[0];unique=np.unique(V[:,0,:],axis=0);maxerr=float(np.max(np.abs(length-1)));rr=dict(mesh=m,primitive=p,material=q['material'],materialName=d['materials'][q['material']].get('name'),attribute=k,uniqueVectors=unique.tolist(),minimumLength=float(length.min()),maximumLength=float(length.max()),maxUnitError=maxerr,over1e5Ordinals=[sorted(ords)[i]for i in bad],over1e5Lengths=length[bad].tolist());records.append(rr);print(json.dumps(rr))
path=args.out;path.write_text(json.dumps({'nativeSHA':K['PINS']['native'],'records':records},indent=2)+'\n')
