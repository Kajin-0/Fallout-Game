"""Bound memory and repeated solve costs on the high-resolution models.
Use the symmetric factor only for positive definite garment systems. Verify
a vector field against the original sparse equations before posing."""
from cloth22 import real,ref,splu,lib,C,np,O
cpp=C.CDLL(str(O/'panel22.so'))
cpp.sweep.restype=None
class Solver:
    def __init__(self,matrix):
        lu=splu(matrix,permc_spec='MMD_AT_PLUS_A',diag_pivot_thresh=0.,
                options={'SymmetricMode':True,'Equil':False})
        assert np.array_equal(lu.perm_r,lu.perm_c)
        r=lu.L
        r.sort_indices()
        index=r.indptr[:-1]
        n=matrix.shape[0]
        assert np.all(lu.U.diagonal()>0) and np.all(r.data[index]==1.)
        assert np.all(r.indices[index]==np.arange(n))
        self.inputs=(lu.perm_c.copy(),r.indptr,r.indices,r.data,real(1./lu.U.diagonal()))
        assert all(x.dtype=='i' for x in self.inputs[:3])
        self.args=[n,*[ref(x)for x in self.inputs]]
        test=np.random.default_rng(22).uniform(-.2,.2,(n,3))
        solution=self(test)
        assert np.max(abs(matrix@solution-test))<2.e-7
        assert np.max(abs(solution-lu.solve(test)))<2.e-7
    def __call__(self,b):
        assert b.shape==(self.args[0],3)
        out=np.empty_like(b,order='C')
        rhs=real(b)
        y=np.empty_like(out)
        cpp.sweep(*self.args,ref(rhs),ref(y),ref(out))
        return out
