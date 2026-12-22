"""Read-only registration of source glass and 2018 drawing IDs. Raster-plan centres are indicative, never survey."""
import argparse, pathlib,struct,json,math,collections,csv,hashlib
p=argparse.ArgumentParser();p.add_argument('--source-public',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args();P=a.source_public
locks={'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415','hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'}
assert {k:hashlib.sha256((P/k).read_bytes()).hexdigest() for k in locks}==locks
b=(P/'stage/plain.glb').read_bytes();l=struct.unpack_from('<I',b,12)[0];J=json.loads(b[20:20+l]);B=b[28+l:]
def arr(ai):
 t=J['accessors'][ai];v=J['bufferViews'][t['bufferView']];fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[t['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[t['type']];size=struct.calcsize('<'+fmt);st=v.get('byteOffset',0)+t.get('byteOffset',0);return [struct.unpack_from('<'+fmt,B,st+k*v.get('byteStride',size)) for k in range(t['count'])]
def trans(p,node):
 t=node.get('translation',[0,0,0]);r=node.get('rotation',[0,0,0,1]);s=2*r[1]*r[3];c=1-2*r[1]**2;x,y,z=p;x,z=c*x+s*z+t[0],-s*x+c*z+t[2];x,z=x-J['nodes'][6]['translation'][0],z-J['nodes'][6]['translation'][2];q=J['nodes'][6]['rotation'];s=2*q[1]*q[3];c=1-2*q[1]**2;return(c*x-s*z,y,s*x+c*z)
# Transcribed nominal PD-D dimensions and actual 300/301 plan centre marks.
# Original render scale bar 345 px =12.5m; crops enlarged 2x, hence 55.2px/m.
# x=0 graphic anchor is first facade wall edge, not a survey tie. Pixel picks have ~±0.1m graphical uncertainty.
centres1=[159,330,397,464,553,657,761,865,969,1073,1177,1281,1385,1488,1592,1681,1749,1817,1985]
centres2=[156,327,394,461,550,654,758,862,966,1070,1174,1278,1382,1485,1589,1678,1746,1814,1982]
centres3=[159,330,399,466,553,657,761,865,969,1073,1177,1281,1385,1488,1592,1681,1749,1817,1985]
widths={1:[1229,648,1238,648]+[1389]*5+[1151]+[1389]*5+[648,1238,648,1070],2:[1229,648,1229,648]+[1389]*5+[1151]+[1389]*5+[648,1238,648,1070],3:[1229,685,921,685]+[1389]*5+[1151]+[1389]*5+[685,921,685,1070]}
height={1:2550,2:2040,3:2110};pixelsets={1:(centres1,30),2:(centres2,28),3:(centres3,30)}
# Same front local system as Window_01_frame; glass merged by positional adjacency, not material panes.
rows=[];components=[];unused=[];floor_summary=[]
for floor,ni in [(1,11),(2,14),(3,18)]:
 node=J['nodes'][ni];pr=J['meshes'][node['mesh']]['primitives'][0];pts=[trans(v,node) for v in arr(pr['attributes']['POSITION'])];idx=[v[0] for v in arr(pr['indices'])];parent=list(range(len(pts)));seen={}
 def root(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 def union(i,j):parent[root(i)]=root(j)
 for i,v in enumerate(pts):
  k=tuple(round(x,4) for x in v)
  if k in seen:union(i,seen[k])
  else:seen[k]=i
 for k in range(0,len(idx),3):union(idx[k],idx[k+1]);union(idx[k],idx[k+2])
 groups=collections.defaultdict(list)
 for k in range(0,len(idx),3):groups[root(idx[k])].append(k//3)
 data=[]
 for g in groups.values():
  vs=[pts[i] for i in {idx[3*t+c] for t in g for c in range(3)}];lo=[min(v[k] for v in vs) for k in range(3)];hi=[max(v[k] for v in vs) for k in range(3)];c=[(x+y)/2 for x,y in zip(lo,hi)];d=[y-x for x,y in zip(lo,hi)];
  if -1<c[0]<38 and -1.5<c[2]<2:data.append({'center':c,'dims':d,'low':lo,'high':hi,'ordinals':g})
 data.sort(key=lambda d:(d['center'][0],d['center'][2]));flat=sorted([v for v in data if abs(v['center'][2]-.13)<.001],key=lambda d:d['center'][0]);projected=[v for v in data if abs(v['center'][2]-.93)<.001]
 assert len(flat)==21 and len(projected)==(2 if floor<3 else 0) and len(data)==(23 if floor<3 else 21)
 for i,v in enumerate(flat):v['component']=f'F{floor}-flat-{i+1:02}'
 for i,v in enumerate(projected):v['component']=f'F{floor}-oriel-front-{i+1}'
 for v in sorted(flat+projected,key=lambda d:d['center'][0]):components.append({'floor':floor,'node':ni,'component':v['component'],'center_x_m':round(v['center'][0],6),'center_y_m':round(v['center'][1],6),'center_z_m':round(v['center'][2],6),'raw_glass_width_mm':round(v['dims'][0]*1000,3),'raw_glass_height_mm':round(v['dims'][1]*1000,3),'depth_mm':round(v['dims'][2]*1000,3),'source_tri_ordinals':' '.join(map(str,v['ordinals']))})
 picks,origin=pixelsets[floor];mapped=set();prefix=9 if floor==1 else 7
 for i,(pix,w) in enumerate(zip(picks,widths[floor])):
  ref=f'W/F{floor}/{prefix+i:02}';planx=(pix-origin)/55.2
  if i<4:possible=[flat[i]];family='corner' if i==0 else 'oriel-three (behind-plane)' if floor<3 else 'three flat over oriel'
  elif i>=15:possible=[flat[i+2]];family='corner' if i==18 else 'oriel-three (behind-plane)' if floor<3 else 'three flat over oriel'
  else:possible=flat[4:17];family='central repeated'
  v=min(possible,key=lambda o:abs(o['center'][0]-planx));assert v['component'] not in mapped,(floor,ref,v['component']);mapped.add(v['component']);delta=v['center'][0]-planx
  caveat='Nearby glass component only; not a one-to-one registered structural opening.'
  profile='HOLD structural opening and frame pose'
  if family.startswith('oriel'):caveat+=' 3 behind-plane proxies + separate broad projected slab; do not count panes as structural frames.'
  if floor==2 and i in [8,9,10]:profile='Photo-backed 3/2/3 frame grid already baked, preserve; structural ID/width HOLD';caveat+=' Three prior registered photo profiles present at source exact ordinals2700–2891.'
  # exact nominal dimensions, approximate graphical centre and exact raw source pane bounds kept separate.
  rows.append({'drawing_id':ref,'drawing_PD_D_page':1 if floor==1 and i<5 else 2 if floor==1 else 3 if floor==2 else 4 if i<8 else 5,'drawing_plan':'300 Rev A' if floor==1 else '301 Rev A','structural_width_mm':w,'structural_height_mm':height[floor],'family':family,'plan_crop_center_px':pix,'plan_graphic_x_m_approx':round(planx,3),'candidate_source_component':v['component'],'source_center_x_m':round(v['center'][0],6),'delta_x_m_source_minus_graphic_approx':round(delta,3),'source_glass_width_mm':round(v['dims'][0]*1000,3),'source_glass_height_mm':round(v['dims'][1]*1000,3),'width_delta_mm_raw_minus_structural':round(v['dims'][0]*1000-w,3),'height_delta_mm_raw_minus_structural':round(v['dims'][1]*1000-height[floor],3),'source_glass_low_y_m':round(v['low'][1],6),'source_glass_high_y_m':round(v['high'][1],6),'source_glass_center_z_m':round(v['center'][2],6),'profile_status':profile,'evidence_caveat':caveat})
 for v in flat:
  if v['component'] not in mapped:unused.append({'floor':floor,'component':v['component'],'center_x_m':v['center'][0],'width_mm':v['dims'][0]*1000,'reason':'No separate drawn ID in monotonic nearest graphical register; do not simply delete without wall/reveal/carving registration'})
 assert len(mapped)==19 and sum(c['floor']==floor for c in unused)==2
 floor_summary.append({'floor':floor,'structural_ids':19,'flat_components':len(flat),'projecting_front_slabs':len(projected),'central_structural_ids':11,'central_flat_raw_components':13,'raw_glass_height_mm':round(flat[4]['dims'][1]*1000,3),'sill_y_m':flat[4]['low'][1]})
assert len(rows)==57 and len(components)==67
# Verify the prior center photo grid is actually on disk: three bars groups at precise geometry/ordinal bounds.
f=J['meshes'][13]['primitives'][0];assert J['nodes'][13]['name']=='Window_03_frame' and J['meshes'][13]['name']=='HERO_glazing_bar.265';pos=arr(f['attributes']['POSITION']);idx=[q[0] for q in arr(f['indices'])];assert len(idx)//3==2892 and len(pos)==5808
profiles=[]
for name,start,end,x,columns in [('left torch',2700,2772,16.63686,3),('fan',2772,2820,18.20396,2),('right torch',2820,2892,19.77106,3)]:
 box=[]
 for o in range(start,end,12):
  vs=[pos[k] for k in idx[o*3:(o+12)*3]];box.append([[min(v[k]for v in vs),max(v[k]for v in vs)]for k in range(3)])
 assert len(box)==2+2*(columns-1)
 def near(a,b):return abs(a-b)<.0002
 y0=10.438;y1=y0+1.99*.23;y2=y0+1.99*.61
 assert near(box[0][0][0],x) and near(box[0][0][1],x+1.24) and near(box[0][1][0],y1-.022) and near(box[0][1][1],y1+.022)
 assert near(box[1][1][0],y2-.015) and near(box[1][1][1],y2+.015)
 for i in range(1,columns):
  u=x+1.24*i/columns;up,low=box[2*i:2*i+2];assert near(up[0][0],u-.015) and near(up[0][1],u+.015) and near(low[0][0],u-.023) and near(low[0][1],u+.023)
 profiles.append({'name':name,'columns':columns,'startTriangle':start,'endExclusive':end,'newProfileExists':True,'boxBounds':box})
# No new mesh: the only clearly photo-backed profiles are already exact, and central structural mismatch remains.
a.out.mkdir(parents=True,exist_ok=True)
def savecsv(name,data):
 with (a.out/name).open('w',newline='',encoding='utf-8') as f:w=csv.DictWriter(f,fieldnames=list(data[0]));w.writeheader();w.writerows(data)
savecsv('front-upper-57-ID-register.csv',rows);savecsv('front-upper-67-raw-glass-components.csv',components);savecsv('front-upper-unmatched-generic-components.csv',unused)
(a.out/'front-upper-registration-proof.json').write_text(json.dumps({'protected':locks,'floor_summary':floor_summary,'previous_photo_profiles':profiles,'status':'Geometry HOLD; photo-backed grids already present; no new overlay','graphical_uncertainty':'Manual 1:250 raster centre approx ±0.1m orientation/anchor; no survey tie; raw glass bounds not structural rough opening'},indent=2)+'\n');print(json.dumps({'floor_summary':floor_summary,'unused':unused,'photo_profiles':[{k:v for k,v in p.items() if k!='boxBounds'} for p in profiles]},indent=2))
