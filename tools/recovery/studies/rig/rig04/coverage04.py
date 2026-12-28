"""Group cache invalidated on any change in the influencing matrices.
Integration test checks all 48 unions against the prior depth rasterizer."""
from fit import *
import ctypes as ct
class Fast:
    def __init__(self,model):
        self.engine=ct.CDLL(str(model.path/'coverage.so'))
        self.engine.setup.restype=ct.c_void_p
        self.engine.setup.argtypes=[ct.c_int]*2+[ct.c_void_p]*3
        self.engine.compare.argtypes=[ct.c_void_p]*4;self.engine.compare.restype=None
        objects=read(model.path/'objects.json');groups=[]
        first=model.tris[:,0];ptr=0
        for name,i,j,bones,tag in objects:
            z=int(np.searchsorted(first,j))
            # Object blocks are sorted. Within a block triangle indices need not be.
            assert np.min(model.tris[ptr:z])>=i and np.max(model.tris[ptr:z])<j
            lo,hi=[model.bones.index[bones[n]] for n in (0,-1)]
            if groups and groups[-1][4:]==[lo,hi]:groups[-1][1]=j;groups[-1][3]=z
            else:groups.append([i,j,ptr,z,lo,hi])
            ptr=z
        assert ptr==len(model.tris)
        g=np.array(groups,'i4')
        self.handle=self.engine.setup(len(model.v),len(g),*[a.ctypes.data for a in [g,model.v,model.tris]])
        self.targets=np.ascontiguousarray(np.packbits(np.array([[[src[d+str(i+1)] for d in BEARINGS] for src in (model.fixed,model.art)] for i in range(8)]),bitorder='little',axis=-1))
        self.model=model
    def score(self,i,m):
        M=CAMS[:,None,:2,:3]@m
        M[:,:,:,3]+=CAMS[:,None,:2,3]
        a=np.ascontiguousarray(M.transpose(1,0,2,3),'f4');ret=np.empty((2,6))
        self.engine.compare(self.handle,a.ctypes.data,self.targets[i].ctypes.data,ret.ctypes.data)
        return ret
    def verify(self,poses):
        for i,c in enumerate(poses.values()):
            m=self.model.bones.solve(c)[0]
            pred=self.model.partials(i,m,False)[0]
            score=self.score(i,m)
            ref=np.array([[iou(x,src[k]) for k,x in pred.items()] for src in (self.model.fixed,self.model.art)])
            assert abs(score-ref).max()<1e-8,(score,ref)
if __name__=='__main__':
    import time
    model=Surface(Path(sys.argv[1]));poses=read(Path(sys.argv[2])/'poses.json')
    fast=Fast(model);fast.verify(poses)
    print('PASS full silhouettes')
    a=time.time()
    c=poses['3'].copy()
    for i in range(80):
        c['armL']+=.1;c['advance']+=.001 if i%5==0 else 0
        fast.score(2,model.bones.solve(c)[0])
    print('seconds per test',(time.time()-a)/80)
