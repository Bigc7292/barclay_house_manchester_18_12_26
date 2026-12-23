"""Synthetic unit tests only. No camera datasets, no renderer or raw file reads."""
import unittest
import numpy as np
from g13_adjacent_face import face_candidates,face_normals,FACE_Z

class AdjacentFaceGate(unittest.TestCase):
    def test_only_bounded_valid_observed_face(self):
        points=np.array([[-5.2,.8,FACE_Z],[-5.2,.8,FACE_Z+.009],[-5.2,.8,FACE_Z+.011],[-6.251,.8,FACE_Z],[-4.25,.8,FACE_Z],[-5.2,2.45,FACE_Z],[-5.2,.8,2.35+.066],[-5.2,.8,FACE_Z],[-5.2,.8,np.nan],[-5.2,.8,4.5]])
        valid=np.array([1,1,1,1,1,1,1,0,1,1],bool)
        np.testing.assert_array_equal(face_candidates(points,valid,[-7,1,0]),[True,True,False,False,False,False,False,False,False,False])
    def test_reject_wrong_camera_side(self):
        np.testing.assert_array_equal(face_candidates(np.array([[-5.2,.8,FACE_Z]]),np.array([True]),[-5,1,2.5]),[False])
    def test_require_inward_observed_normal(self):
        n=np.array([[0.,0.,-1.],[0.,0.,1.],[1.,0.,0.],[0.,1.,0.],[0.,0.,-1.]])
        np.testing.assert_array_equal(face_normals(np.array([1,1,1,1,0],bool),n),[True,False,False,False,False])
    def test_existing_room_mask_not_mutated(self):
        old=np.array([True,False]);before=old.copy();new=face_candidates(np.array([[-5.,.8,1.8],[-5.,.8,FACE_Z]]),np.array([True,True]),[-6,1,0]);np.testing.assert_array_equal(old,before);np.testing.assert_array_equal(new,[False,True])
if __name__=='__main__':unittest.main()
