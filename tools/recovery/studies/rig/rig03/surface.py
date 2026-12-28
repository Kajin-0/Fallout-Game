"""Native visibility for the geometric fit and evaluated mesh verification."""
import ctypes as C
import numpy as np
class Front:
    def __init__(self,lib,w=320,h=272):
        fn=C.CDLL(str(lib)).project
        fn.restype=None;fn.argtypes=[C.c_int]*4+[C.c_void_p]*6
        self.call=fn;self.w=w;self.h=h
        self.tri=np.empty((h,w),'i4');self.uv=np.empty((h,w,2),'f4');self.depth=np.empty((h,w),'f4')
    def __call__(self,verts,faces,mat):
        assert verts.dtype==np.float32 and faces.dtype==np.int32
        arr=[verts,faces,np.ascontiguousarray(mat,'f4'),self.tri,self.uv,self.depth]
        assert all(t.flags.c_contiguous for t in arr)
        self.call(len(verts),len(faces),self.w,self.h,*[a.ctypes.data for a in arr])
        return self.tri,self.uv,self.depth
