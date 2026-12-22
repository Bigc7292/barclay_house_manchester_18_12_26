import json,struct,numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
D=ROOT / 'public/hybrid'
pts=np.array([[-24.62,10],[12.8,12.94],[13.07,12.04],[13.15,11.33],[13.16,10.63],[13.01,9.8],[8.62,1.31],[10.83,0.19],[13.59,-1.22],[3.59,-20.65],[-10.87,-17.37],[-22.75,-16.22],[-23.23,-15.55]])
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
def edge(i):
 a=pts[i]; v=pts[(i+1)%len(pts)]-a;l=np.linalg.norm(v);u=v/l;n=np.array([-u[1],u[0]]); return a,u,n,l
