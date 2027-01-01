import unittest
import numpy as np
from gate_motion import chain, steer, sample_source


class MotionTest(unittest.TestCase):
    def test_hinge(self):
        rest = np.array([[0.,0.,0.],[0.,-1.,0.],[1.,-1.,0.]])
        e,w = chain(rest[0],np.array([1.,1.,1.]),np.array([1.,0.,1.]),1.,1.,4.,142.)
        r,t = steer(rest,rest[0],e,w,[.4,.7,1.])
        for m in r:
            np.testing.assert_allclose(m@rest[1],e,atol=1.e-10)
        np.testing.assert_allclose(t@(rest[2]-rest[1]),w-e,atol=1.e-10)

    def test_sample(self):
        x = np.tile(np.eye(4),(2,2,1,1))
        x[1,:,0,3] = 1.
        x[:,1,1,3] = 3.
        parents = np.array([-1,0])
        np.testing.assert_array_equal(sample_source(x,1,parents),x[1])
        np.testing.assert_allclose(sample_source(x,1.5,parents,True)[:,:3,3],[[.5,0,0],[.5,3,0]])
