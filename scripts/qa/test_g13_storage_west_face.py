import unittest,numpy as np
from g13_storage_west_face import face_candidates,face_normals,FACE_X
class StorageGate(unittest.TestCase):
    def test_bounded_valid_face(self):
        p=np.array([[FACE_X,1,1.8],[FACE_X+.009,1,1.8],[FACE_X+.011,1,1.8],[FACE_X,1,2.525],[FACE_X,1,1.35],[FACE_X,2.45,1.8],[FACE_X,1,1.8],[FACE_X,1,4.2],[FACE_X,np.nan,1.8]])
        np.testing.assert_array_equal(face_candidates(p,np.array([1,1,1,1,1,1,0,1,1],bool),[-6,1,-1]),[1,1,0,0,0,0,0,0,0])
    def test_camera_side_and_normal(self):
        self.assertFalse(face_candidates(np.array([[FACE_X,1,2]]),np.array([1],bool),[-2,1,2])[0]);np.testing.assert_array_equal(face_normals(np.ones(3,bool),np.array([[-1.,0,0],[1.,0,0],[0,0,-1.]])),[1,0,0])
if __name__=='__main__':unittest.main()
