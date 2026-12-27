"""Independent gecko skeleton and body weights for the archived unrigged mesh.

The body is in metres with +Y forward. Tail segments have their own rest
axes. The arms and the crouched, splayed hindlimbs have separate chains.
The source face includes the throat, jaw and frills, with no jaw channel.
"""
from pathlib import Path
import ctypes as C
import os
import numpy as np
from scipy.sparse import coo_matrix,csr_matrix
from scipy.spatial.transform import Rotation

from city_study import source,connect,verify_pose
from native_body import Native
from rigid_source import check_rigid,fingerprint,transform


def basis():
    rest={}
    parents={}
    def add(j,parent,*p):
        rest[j]=np.array(p,dtype='d')
        parents[j]=parent
    add('pelvis',None,0,.165,.344)
    add('abdomen','pelvis',0,.220,.446)
    add('thorax','abdomen',0,.252,.597)
    add('neck','thorax',0,.278,.753)
    add('head','neck',0,.402,.882)
    for i,(y,z) in enumerate(zip([.078,-.040,-.164,-.297,-.427,-.563,-.696,-.823],
                                 [.299,.308,.316,.305,.283,.264,.235,.205])):
        add('tail'+str(i),'tail'+str(i-1) if i else 'pelvis',0,y,z)
    for side,s in [('.L',-1),('.R',1)]:
        add('thigh'+side,'pelvis',s*.122,.159,.322)
        add('shin'+side,'thigh'+side,s*.255,.399,.25)
        add('hock'+side,'shin'+side,s*.184,.13,.124)
        add('pad'+side,'hock'+side,s*.214,.195,.041)
        add('upper'+side,'thorax',s*.148,.277,.733)
        add('fore'+side,'upper'+side,s*.232,.392,.597)
        add('claw'+side,'fore'+side,s*.211,.61,.596)
    return rest,parents


def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


def bind(v,faces,rest):
    """This function receives only the body points and induced triangles."""
    x,y,z=v.T
    a=np.abs(x)
    w={}
    arm=np.maximum(smooth(a,.102,.168)*smooth(y,.168,.264)*smooth(z,.425,.498),
                   smooth(y,.48,.57)*smooth(z,.36,.415))
    hind=smooth(a,.076,.174)*smooth(y,.024,.105)*smooth(z,.466,.325)
    hind=np.maximum(hind,smooth(z,.205,.123)*smooth(y,-.008,.08))
    hind*=1-arm
    remainder=(1-arm-hind).clip(0,1)
    neck=smooth(z,.67,.80)
    chest=smooth(z,.478,.60)
    spine=np.maximum(chest,smooth(z,.337,.472)*smooth(y,.00,.12))
    tail=smooth(y,.128,-.005)
    w['neck']=neck*remainder
    w['thorax']=(chest-neck)*remainder
    w['abdomen']=(spine-chest)*remainder
    root=remainder*(1-spine)
    w['pelvis']=root*(1-tail)
    w['head']=np.zeros(len(v))
    for i in range(8):
        start=smooth(y,rest['tail'+str(i)][1]+.09,rest['tail'+str(i)][1]-.073) if i else 1.
        stop=smooth(y,rest['tail'+str(i+1)][1]+.09,rest['tail'+str(i+1)][1]-.073) if i<7 else 0.
        w['tail'+str(i)]=root*tail*(start-stop)
    for side,s in [('.L',-1),('.R',1)]:
        # The elbow folds downward. The knee doubles back toward the
        # pelvis so a horizontal split would attach toes to the thigh.
        region=(x*s>0)
        lower=smooth(y-.62*(z-.595),.328,.454)
        hand=smooth(y,.553,.655)
        w['upper'+side]=arm*region*(1-lower)
        w['fore'+side]=arm*region*lower*(1-hand)
        w['claw'+side]=arm*region*lower*hand
        shank=smooth(z-.085*(y-.399),.30,.191)
        heel=smooth(z-.06*(y-.13),.16,.083)
        pad=smooth(y-1.16*(z-.041),.142,.223)*smooth(z,.111,.051)
        w['thigh'+side]=hind*region*(1-shank)
        w['shin'+side]=hind*region*shank*(1-heel)
        w['hock'+side]=hind*region*shank*heel*(1-pad)
        w['pad'+side]=hind*region*shank*heel*pad
    weights=np.stack([w[j] for j in rest],axis=1).astype('f')
    if weights.min()<-.0001 or abs(weights.sum(1)-1).max()>1e-4:
        raise ValueError('Incomplete body rig')
    # A short topological diffusion cannot cross to an adjacent digit,
    # the other leg or the protected partition.
    edges=faces[:,[0,1,1,2,2,0]].reshape(-1,2)
    g=coo_matrix((np.ones(len(edges),'f'),edges.T),shape=(len(v),len(v))).tocsr()
    g+=g.T
    degree=np.asarray(g.sum(1)).clip(1)
    for _ in range(5):
        weights=.37*weights+.63*(g@weights)/degree
    weights[weights<1e-6]=0.
    return weights/weights.sum(1)[:,None]


class Gecko:
    def __init__(self,root):
        s=self.src=source(root,'Gecko')
        self.base=np.diag([-1.,-1.,1.,1.])
        self.base[2,3]=-float(s.v[:,2].min())
        self.points=np.ascontiguousarray(transform(s.v[s.body],self.base))
        self.rest,self.parents=basis()
        self.names=list(self.rest)
        ids=np.full(len(s.v),-1,'i')
        ids[s.body]=np.arange(len(s.body))
        faces=ids[s.faces[~s.keep[s.faces].any(1)]]
        if faces.min()<0:raise ValueError('Body faces only')
        weights=bind(self.points,faces,self.rest)
        self.sha=fingerprint(weights)
        self.w=csr_matrix(weights)
        if self.w[:,self.names.index('head')].nnz:raise ValueError('No head influence field')
        self.dq=True
        self.lib=C.CDLL(str(Path(os.environ['O'])/'body_skin.so'))
        self.lib.skin_body.argtypes=[C.c_int]+[C.c_void_p]*6
        self.lib.skin_body.restype=C.c_int
        self.neck,self.mix,self.seam=connect(s,.051)
        x,y,z=self.points.T
        self.foot={side:np.flatnonzero((x*sign>0)&(z<.015)) for side,sign in [('.L',-1),('.R',1)]}

    def rest_data(self):
        return dict(**self.src.manifest(),names=self.names,parent=self.parents,
                    weights_sha256=self.sha,weights_vertices=len(self.points),
                    bind={j:v.tolist() for j,v in self.rest.items()},base=self.base.tolist())

    def matrix(self,joints):
        m=np.tile(np.eye(4),(len(self.names),1,1))
        for i,j in enumerate(self.names):
            r,p=joints[j]
            m[i,:3,:3]=r
            m[i,:3,3]=p-r@self.rest[j]
            check_rigid(m[i])
        return m

    def deform(self,mat):
        head=mat[self.names.index('head')]
        body=Native.skin(self,mat)
        j=self.neck
        body[j]+=self.mix*(transform(self.points[j],head)-body[j])
        return self.src.assemble(body,head@self.base)

    def inspect(self,full,mat):
        m=mat[self.names.index('head')]@self.base
        row=verify_pose(self.src,full,m,self.seam)
        row['feet']={}
        for side,idx in self.foot.items():
            sole=full[self.src.body[idx]]
            row['feet'][side]=dict(sole=sole.mean(0).tolist(),floor=float(sole[:,2].min()))
        return row

    def neutral(self):
        motion=self.matrix({j:(np.eye(3),v) for j,v in self.rest.items()})
        points=self.deform(motion)
        if abs(points-transform(self.src.v,self.base)).max()>1e-11:
            raise ValueError('Neutral geometry changed')
        return self.inspect(points,motion)
