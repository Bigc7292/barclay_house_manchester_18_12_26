"""G13 storage-west pre-door face gate: actual measured depth only, no geometry generation."""
import numpy as np
# Source g13_st_west: x=-2.75 center, type1 .132m, z1.35..4.8, y0..2.45.
# First door opening starts at t=.34 => z2.523. Strictly isolate solid pre-door face.
FACE_X=-2.75-.132/2
Z_BOUNDS=(1.35,1.35+.34*(4.8-1.35))
Y_BOUNDS=(0.,2.45)
PLANE_TOL=.01
EDGE_INSET=.01
NORMAL_DOT=.99

def face_candidates(world,valid,camera):
    assert world.shape[:-1]==valid.shape and world.shape[-1]==3 and len(camera)==3
    x,y,z=np.moveaxis(world,-1,0)
    return (valid & np.isfinite(world).all(axis=-1) & (camera[0]<FACE_X-EDGE_INSET)
      & (abs(x-FACE_X)<=PLANE_TOL) & (z>=Z_BOUNDS[0]+EDGE_INSET) & (z<=Z_BOUNDS[1]-EDGE_INSET)
      & (y>=Y_BOUNDS[0]+EDGE_INSET) & (y<=Y_BOUNDS[1]-EDGE_INSET))

def face_normals(candidate,normal):
    assert normal.shape[:-1]==candidate.shape and normal.shape[-1]==3
    return candidate & np.isfinite(normal).all(axis=-1) & (-normal[...,0]>=NORMAL_DOT)
