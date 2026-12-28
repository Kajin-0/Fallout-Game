"""Track the inside edge of the sleeve even while the air gap is occluded."""
from sculpt import *
from morphology import membership
def inside_arm(obj,M,dm,F):
    v=obj.v;b=obj.bones
    arm=membership(v,b,lambda n:n in ['arm.R','forearm.R','hand.R'])>.7
    pts=np.where(arm)[0];P=matrix('NE',obj.spec)
    loc=skin(v[pts],M)@P[:,:3].T+P[:,3]
    rows=[];ids=[]
    for h,x in [(147,188.6),(151,190),(156,190.5),(160,191),(165,190.5),(170,190)]:
        i=np.argmin(loc[:,0]+.55*(loc[:,1]-h)**2)
        ids.append(pts[i]);rows.append(x-loc[i,0])
    idx=np.repeat(np.array(ids)[:,None],3,axis=1)
    J=derivatives(v,idx,np.ones(idx.shape)/3.,np.tile(P[0,:3],(len(rows),1)),M,dm,F)
    return J,np.array(rows),np.full(len(rows),57.)
def heights(obj,d,M,dm,F):
    goal=obj.targets[d];pts=skin(obj.v,M)
    P=matrix(d,obj.spec);Y=pts@P[1,:3]+P[1,3]
    a,b=np.where(goal)[0][[0,-1]]
    # Slightly below the crown and the rim, to avoid pulling one corner.
    n=10;order=np.argsort(Y);ids=np.r_[order[:n],order[-n:]]
    idx=np.tile(ids[:,None],(1,3));t=np.ones(idx.shape)/3
    J=derivatives(obj.v,idx,t,np.tile(P[1,:3],(2*n,1)),M,dm,F)
    E=np.r_[a+.25-Y[ids[:n]],b+.75-Y[ids[-n:]]]
    return J,E,np.full(2*n,2.8)

def sections(n,v,tags,b):
 from morphology import bell as g, ease,split
 x,y,z=v[:,:3].T
 h=n=='human';u=abs(x)
 attached=lambda ids: membership(v,b,lambda t:t.startswith(ids))
 def side(prefix):
    return split(v,tags,lambda t:t.startswith(tuple(s+'.R' for s in prefix)))-split(v,tags,lambda t:t.startswith(tuple(s+'.L' for s in prefix)))
 def bellows(s,u,v,k,r,levels,step,alpha):
    # Low-frequency paired section harmonics, not independent vertices.
    # Squared lobe weights fade as the section approaches its center.
    mod=np.sqrt(u*u+v*v+.00021)
    for i,H in enumerate(levels):
        base=g(z,H,step)*np.abs(s)
        for j in range(k):
            a,b=np.cos(2*np.pi*j/k),np.sin(2*np.pi*j/k)
            w=base*ease((u*a+v*b)/mod)**3*alpha
            yield 'arc_%s%d_%d'%(r,i,j),w*a*np.sign(s),w*b,0.
 if h:
    leg=attached(('thigh.','shin.'))*np.sign(x)*ease((u-.005)/.074)
    arm=attached(('arm.','forearm.'))*np.sign(x)
    yield from bellows(leg,u-HIP,y,8,'seam',[.23,.355,.485,.611,.765,.879],.084,.009)
    yield from bellows(arm,u-SHOULDER,y+.024,6,'arm',[1.018,1.18,1.33,1.46],.099,.0075)
    shoe=side(['Boot'])
 else:
    low=side(['Greave'])
    yield from bellows(low,low*x-HIP,y,8,'greave',[.151,.243,.342,.455,.527],.084,.010)
    plate=side(['Pauldron'])
    for i,k in enumerate([.21,.315,.426]):
        for j,a in enumerate([.177,-.177]):
            q=g(u,k,.073)*abs(plate)*g(y,a,.082)
            yield 'cap%d_%d'%(i,j),plate*q*.006,q*.008,q*(-1)**j*.008
    shoe=side(['Hindfoot','Toe'])
 # Width changes along the welt, pairwise, retaining all 05 contact edges.
 for i,k in enumerate(([-.049,.015,.089,.159,.198] if h else [-.122,-.008,.089,.198,.266])):
    row=shoe*g(y,k,.057 if h else .079)
    yield 'last%dwidth'%i,row*np.tanh((shoe*x-HIP)/.049)*.009,0.,0.
    yield 'last%dbow'%i,row*.007,0.,0.
    yield 'last%dthroat'%i,0,abs(row)*.009*ease((z-.048)/.053),0

def pressure(obj,ref,allow,d,m,scale):
 t,uv,z=obj.snap(d,m);a=t>=0
 p,n,y,x=edges(a,allow,.72*scale);Q,N,sd=ref
 idx,_,err,w=correspond(p,n,Q,N,scale)
 sw=np.bincount(idx,w,minlength=len(p));se=np.bincount(idx,w*err,minlength=len(p))
 field=nd.map_coordinates(sd,(p[:,::-1]-.5).T,order=1)
 portion=.71
 pw=portion/scale
 weight=(1-portion)*sw+pw
 delta=((1-portion)*se+pw*2.2*np.tanh(field/2.2))/weight
 r,s=uv[y,x].T
 return obj.f[t[y,x]],np.stack([1-r-s,r,s],axis=1),n@matrix(d,obj.spec)[:2,:3],delta,weight,a
