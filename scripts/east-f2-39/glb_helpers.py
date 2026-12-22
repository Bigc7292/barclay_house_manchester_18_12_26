import json,struct,copy,numpy as np
class G:
 def __init__(self,path):
  self.raw=path.read_bytes()
  n=struct.unpack_from('<I',self.raw,12)[0]; self.d=json.loads(self.raw[20:20+n]); self.b=self.raw[28+n:]; self.mat={}
  for i in self.d['scenes'][self.d.get('scene',0)]['nodes']: self.walk(i,np.eye(4))
 def walk(self,i,parent):
  node=self.d['nodes'][i]; t=node.get('translation',[0,0,0]); s=node.get('scale',[1,1,1]); x,y,z,w=node.get('rotation',[0,0,0,1]); m=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w,0],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w,0],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y,0],[0,0,0,1]]) @ np.diag([*s,1]); m[:3,3]=t
  if 'matrix'in node:m=np.array(node['matrix']).reshape((4,4),order='F')
  self.mat[i]=parent@m
  for j in node.get('children',[]):self.walk(j,self.mat[i])
 def acc(self,i):
  a=self.d['accessors'][i]; v=self.d['bufferViews'][a['bufferView']]; dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]); return np.ndarray((a['count'],dim),dt,self.b,int(v.get('byteOffset',0)+a.get('byteOffset',0)),strides=(v.get('byteStride',dim*dt.itemsize),dt.itemsize)).copy()
 def tri(self,i,k):
  p=self.d['meshes'][self.d['nodes'][i]['mesh']]['primitives'][k]; a=self.acc(p['attributes']['POSITION']); m=self.mat[i]; a=a@m[:3,:3].T+m[:3,3]; ids=self.acc(p['indices']).reshape(-1,3); return a[ids],ids

def output(doc,b,fn):
 j=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode(); j+=b' '*((-len(j))%4); b+=b'\0'*((-len(b))%4)
 out=struct.pack('<III',0x46546c67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
 fn.write_bytes(out)
class Builder:
 def __init__(self,g=None):
  self.d=copy.deepcopy(g.d) if g else dict(asset={'version':'2.0','generator':'east-return separate review patch'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],buffers=[{'byteLength':0}],bufferViews=[],accessors=[],textures=[],images=[],samplers=[])
  self.b=bytearray(g.b if g else b'')
 def view(self,buf,target=None):
  offset=len(self.b); assert offset%4==0
  self.b.extend(buf); self.b.extend(b'\0'*((-len(buf))%4))
  v=dict(buffer=0,byteOffset=offset,byteLength=len(buf))
  if target:v['target']=target
  self.d['bufferViews'].append(v); return len(self.d['bufferViews'])-1
 def acc(self,a,typ,target=34962,component=5126):
  a=np.asarray(a,dtype='<f4' if component==5126 else '<u4')
  v=self.view(a.tobytes(),target); desc=dict(bufferView=v,componentType=component,count=len(a),type=typ)
  if typ=='VEC3':desc.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  self.d['accessors'].append(desc);return len(self.d['accessors'])-1
 def material(self,m):
  self.d['materials'].append(m); return len(self.d['materials'])-1
 def copy_material(self,g,idx):
  m=copy.deepcopy(g.d['materials'][idx])
  def walk(x):
   if not isinstance(x,dict): return
   for k,v in x.items():
    if isinstance(v,dict):
     if k.endswith('Texture') and 'index' in v:
      t=copy.deepcopy(g.d['textures'][v['index']]); image=copy.deepcopy(g.d['images'][t['source']]); ov=g.d['bufferViews'][image['bufferView']]; o=ov.get('byteOffset',0); image['bufferView']=self.view(g.b[o:o+ov['byteLength']]); self.d['images'].append(image); t['source']=len(self.d['images'])-1
      if 'sampler' in t:self.d['samplers'].append(copy.deepcopy(g.d['samplers'][t['sampler']]));t['sampler']=len(self.d['samplers'])-1
      self.d['textures'].append(t);v['index']=len(self.d['textures'])-1
     else:walk(v)
  walk(m);return self.material(m)
 def mesh(self,name,attrs,mat,indices=None):
  attrs={k:self.acc(a,{2:'VEC2',3:'VEC3',4:'VEC4'}[np.asarray(a).shape[1]]) for k,a in attrs.items()}
  count=self.d['accessors'][attrs['POSITION']]['count']; inds=np.arange(count,dtype=np.uint32) if indices is None else np.array(indices,np.uint32)
  primitive={'attributes':attrs,'indices':self.acc(inds,'SCALAR',34963,5125),'material':mat}
  self.d['meshes'].append({'name':name,'primitives':[primitive]});self.d['nodes'].append({'name':name,'mesh':len(self.d['meshes'])-1,'extras':{'phase':'isolated drawing-registered review only'}});self.d['scenes'][self.d.get('scene',0)]['nodes'].append(len(self.d['nodes'])-1)
 def finish(self,path):
  self.d['buffers'][0]['byteLength']=len(self.b); output(self.d,bytes(self.b),path)
