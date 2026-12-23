"""G13 source-registered adjacent face gate. No sample generation, no rendering."""
import numpy as np

# Pinned source LOWER_GF_WALLS g13_bath_north: center segment (-6.25,2.35)->(-4.25,2.35),
# type1 thickness .132m, y[-.7,2.45], no openings. Lounge-facing box face z=2.284.
FACE_Z=2.35-.132/2
X_BOUNDS=(-6.25,-4.25)
Y_BOUNDS=(-.7,2.45)
PLANE_TOL=.01  # existing geometry p95 tolerance; per-sample maximum, not enlarged to fit results
EDGE_INSET=.01 # strict geometric face interior; omit end/reveal, no adjacent wall extension
NORMAL_DOT=.99

def face_candidates(world,valid,camera):
    """Candidate input is only already observed calibrated opaque valid depth pixels."""
    assert world.shape[:-1]==valid.shape and world.shape[-1]==3 and len(camera)==3
    x,y,z=np.moveaxis(world,-1,0)
    # Require camera on lounge-facing side, as well as the upstream registered train-pose checks.
    return (valid & np.isfinite(world).all(axis=-1) & (camera[2]<FACE_Z-EDGE_INSET)
       & (abs(z-FACE_Z)<=PLANE_TOL) & (x>=X_BOUNDS[0]+EDGE_INSET) & (x<=X_BOUNDS[1]-EDGE_INSET)
       & (y>=Y_BOUNDS[0]+EDGE_INSET) & (y<=Y_BOUNDS[1]-EDGE_INSET))

def face_normals(candidate,normal):
    """Normals are existing unit depth normals oriented toward camera, not assigned synthetic normals."""
    assert normal.shape[:-1]==candidate.shape and normal.shape[-1]==3
    return candidate & np.isfinite(normal).all(axis=-1) & (-normal[...,2]>=NORMAL_DOT)
