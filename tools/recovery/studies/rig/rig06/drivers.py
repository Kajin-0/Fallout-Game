"""Normalized degrees of freedom and priors for the paired motion fit.
Seed timing and reach read from the Vault belt-relative survey. Transfer by
limb phase, changing plate mounts, tracks, shoulder clearance and weight.
There are no per-view controls.
"""
from gait import *
def variable_list(human,i):
    def c(name,h,a,s,lo,hi):
        v=h if human else a
        return name,(v if np.ndim(v)==0 else v[i]),s,lo,hi
    yield c('side',[-.006,0,.012,.022,.006,0,-.012,-.022],[.022,.004,-.01,.005,-.004,-.012,.005,-.012],.014,-.047,.047)
    yield c('advance',0,[-.065,.008,-.007,-.025,-.062,.005,-.008,-.023],.018 if human else .028,-.092,.077)
    yield c('height',[.969,.942,.914,.963,.969,.942,.914,.963],[.989,.974,.966,.992,.989,.974,.966,.992],.017,.875,1.016)
    yield c('hips',[2,10,17,12,-2,-10,-17,-12],[9,14,16,8,-5,-10,-15,-6],6.5,-24,24)
    yield c('bank',[-2,-1,1,2,2,1,-1,-2],[1,-1,1,1,-1,1,-1,-1],2.7,-6.5,6.5)
    yield c('twist',[-3,-9,-19,-14,0,10,20,12],[-4,-13,-18,-11,0,13,20,12],5.7,-26,26)
    yield c('tilt',0,[1,1,1,0,-1,-1,-1,0],1.8,-6,6)
    yield c('lean',[1.9,1.5,2,2,3,3,3.5,3.2],[4,3,3,3,5,5,4,4],2.7,-4,10)
    yield c('gaze',0,[0,1,1,1,2,3,3,1],4.,-12,12)
    yield c('nod',1,[4,1,1,4,7,6,3,3],3.4,-6,13);yield c('ear',0,0,2.,-5,5)
    for s,j in SIDES:
        k=phase(i,s);m=(k+2)%8
        def b(name,h,a,sd,lo,hi):
            z=h if human else a
            return name+s,(z if np.ndim(z)==0 else z[m]),sd,lo,hi
        yield b('reach',-1.,-.5,2.5,-7.6,7.6)
        yield b('shrug',[-1,-.6,0,-1,-2,-2,-1,-1],[2,3,3,2,1,1,2,2],2.65,-6,8)
        if not human:
            yield b('shell',0,-1.3,3.1,-8,9);yield b('mount',0,0.,3.0,-8,8);yield b('travel',0,.005,.006,-.012,.022)
        yield b('arm',[-6,-18,-27,-21,-16,-9,1,0],[2,-11,-22,-17,-12,-9,-3,-1],7.,-40,14)
        yield b('bend',[26,20,17,19,20,21,25,26],[22,18,18,20,22,26,27,26],6.5,6.,45.)
        yield b('out',[16,15,13,15,16,14,14,15],[20,20,21,22,23,22,19,20],3.7,5 if human else 9,24 if human else 34)
        yield b('in',13.,15.,4.4,3.,26.)
        yield b('turn',-4.,[-2,6,10,8,1,0,-5,-4],6.1,-19,16)
        yield b('adduct',4.,6.,4.,-8.,14.)
        yield b('palm',-4.,-3.,5.,-15.,14.)
        yield b('pronate',5.,8.,7.,-13,26)
        yield b('knee',[5,3,4,5,4,3,7,9],[15,9,8,12,15,15,16,17],6.,-8 if human else -4,19 if human else 28)
        if k in (0,3,4):
            v,lo,hi={0:(18.,8.,25.),3:(-10.,-21.,-1.),4:(-46.,-56.,-33.)}[k]
            yield b('pitch',v,v,5.8,lo,hi)
            if k==4:yield b('flex',11.,15.,5.3,3.,25.)
        if k>=5:
            yield b('stance',[.091,.087,0,0,0,0,0,.113],[.163,.155,0,0,0,0,0,.178],.019,.062 if human else .112,.181 if human else .24)
            yield b('stride',[-.36,.57,0,0,0,0,0,-.98],[-.422,.49,0,0,0,0,0,-1.055],.111,[-1.56,-.87,.18][k-5],[-.5,.062,.93][k-5])
            yield b('toe',-j*4.,-j*5.,4.,-15,15)
            yield b('lift',[.058,.012,0,0,0,0,0,.025],[.035,.019,0,0,0,0,0,.026],.019,[.006,.018,.005][k-5],[.094,.12,.064][k-5])
            yield b('pitch',[-39,-5,0,0,0,0,0,-35],[-42,-5,0,0,0,0,0,-36],8.,[-57,-54,-19][k-5],[-22,-19,12][k-5])
            yield b('flex',[5,2,0,0,0,0,0,11],[9,1,0,0,0,0,0,15],5.2,0.,[24,20,10][k-5])
def tracks(h):
    for s,j in SIDES:
        yield 'rail'+s,.099 if h else .154,.013,.074 if h else .124,.140 if h else .209
        yield 'lead'+s,.414 if h else .405,.017,.359,.468
        yield 'flair'+s,3.,3.,-5.,11.
class Variables:
    def __init__(self):
        self.flow=(0.,-.021,0.,.020,0.,-.015,0.,.054);self.bracket=2.15
        self.by={};self.free={};self.index={};self.label=[];sc=[]
        def store(human,i,items):
            for n,v,s,lo,hi in items:
                self.index[human,i,n]=len(self.label)
                self.label.append((human,i,n));sc.append((v,s,lo,hi))
        for human in [True,False]:
            store(human,-1,tracks(human))
            for i in range(8):store(human,i,variable_list(human,i))
        self.origin,self.sigma,lo,hi=np.array(sc).T
        self.limits=(np.column_stack([lo,hi])-self.origin[:,None])/self.sigma[:,None]
        assert (self.limits[:,0]<=0).all() and (self.limits[:,1]>=0).all()
        for h in [True,False]:
            for i in range(8):
                self.by[h,i]=np.array([k for k,(g,t,n) in enumerate(self.label) if h==g and (t==i or t==-1)])
                self.free[h,i]=[self.label[k][2] for k in self.by[h,i]]
    def row(self,h,i,x):
        ind=self.by[h,i];v=self.origin[ind]+x*self.sigma[ind]
        result=dict(zip(self.free[h,i],v.tolist()))
        result['transfer']=self.flow[i] if h else 0.
        if not h:result['bracket']=self.bracket
        return result
    def pack(self,x):
        return encode([[self.row(h,i,x[self.by[h,i]]) for i in range(8)] for h in [True,False]])
    def unpack(self,gait):
        u={h:decode(gait,h) for h in (True,False)}
        return (np.array([u[h][max(0,i)][n] for h,i,n in self.label])-self.origin)/self.sigma
