"""Tailor a lined mechanical glove from each fitted hand. Only the hand is
sampled. An open returned wrist lets the cuff pass through. No silhouette data."""
from packing import *
from anatomy import nets,adj,relax
import kinematics as K
def generate(root,dest):
 h=Look(root)
 for s,j in SIDES:
    I=[t for t in h.tags if t[0].startswith('Hand.'+s+' | ')]
    lo=I[0][1];hi=I[-1][2]
    origin=h.bones.rest['hand.'+s]
    v=h.v[:,:3]-origin;v[:,0]*=j
    f=h.f[(h.f[:,0]>=lo)&(h.f[:,0]<hi)]
    step=.00245
    X,Y,Z=[step*np.arange(a,b,dtype='f4') for a,b in [(-44,29),(-32,42),(-95,23)]]
    points=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),axis=3)
    p=points.reshape(-1,3)
    idx,_=inside(v,f,I,p)
    w=(idx>=0).reshape(points.shape[:3])
    x,y,z=points.transpose(3,0,1,2)
    w|=(np.hypot(x/.037,y/.046)<1)&(z>-.016)
    w=nd.binary_fill_holes(w)
    d=(nd.distance_transform_edt(~w)-nd.distance_transform_edt(w))*step
    d=nd.gaussian_filter(d,.66)
    # Closely lined with a thicker pad over the back of the hand and fingers.
    cut=np.maximum(np.maximum(d-.00925-.0028*ease1((x-.012)/.022),.0035-d),z-.009)
    # Eliminate diagonal voxel saddles before building the medial quads.
    for _ in range(12):
        count=0
        for axis in range(3):
            m=np.moveaxis(cut,axis,-1)
            a,b,c,d0=[m[x:x+m.shape[0]-1,y:y+m.shape[1]-1] for x,y in ((0,0),(1,0),(0,1),(1,1))]
            pos=np.where(((a<0)==(d0<0))&((b<0)==(c<0))&((a<0)!=(b<0)))
            count+=len(pos[0])
            for ijk in zip(*pos):
                patch=min([t for t in (a,b,c,d0) if t[ijk]>=0],key=lambda v:v[ijk])
                patch[ijk]=-.00045
        if count==0:break
    assert not count
    a,faces=nets(X,Y,Z,cut)
    a=relax(a,adj(faces,len(a)),5)
    np.savez(Path(dest)/('glove'+s+'.npz'),v=a.astype('f4'),q=faces.astype('i4'))
    print(s,len(a),len(faces))
def ease1(t):return np.clip(t,0,1)
if __name__=='__main__':generate(Path(sys.argv[1]),Path(sys.argv[2]))
