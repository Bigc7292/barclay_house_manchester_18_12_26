exec(open(str(__import__('pathlib').Path(__file__).parent/'audit.py'),encoding='utf-8-sig').read().split("cols=g['images']")[0])
q=json.loads((__import__('pathlib').Path(__file__).parent/'components.json').read_text());mask=sorted(sum([a['triangles'] for a in q if a['id'] in (2,13,14)],[]));runs=[]
for i in mask:
 if runs and runs[-1][0]+runs[-1][1]==i:runs[-1][1]+=1
 else:runs.append([i,1])
def fnv(a):
 h=2166136261
 for x in a:h=((h^int(x))*16777619)&0xffffffff
 return h
print('runs',len(runs),'mask',len(mask),'FNV',fnv(v.astype('<f4').view('<u4').ravel()),fnv(n.astype('<f4').view('<u4').ravel()),fnv(uv.astype('<f4').view('<u4').ravel()),fnv(t.ravel()))
(__import__('pathlib').Path(__file__).parent/'source-mask.json').write_text(json.dumps({'triangleCount':len(t),'vertexCount':len(v),'maskedTriangles':len(mask),'runs':runs,'positionFNV':fnv(v.astype('<f4').view('<u4').ravel()),'normalFNV':fnv(n.astype('<f4').view('<u4').ravel()),'uvFNV':fnv(uv.astype('<f4').view('<u4').ravel()),'indexFNV':fnv(t.ravel())}))
