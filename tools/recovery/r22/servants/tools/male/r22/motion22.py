"""Read the registered production space. Metres, +x actor right, +y forward, +z up.
All poses are world-space rigid matrices. Keep resting orientation and bind distinct.
Classic integer poses, action strings and in-between run samples use one pose interface.
"""
import json, os, hashlib, copy, sys
from pathlib import Path
from functools import lru_cache
from dataclasses import dataclass,field
import numpy as np
from scipy.spatial.transform import Rotation as Rot
from rig import Rig, hands, rot, unit, align, O
from arms import length, bore, back, pistols
from weapons22 import FAMILY
from camera5 import basis

def folder(k):return Path(os.environ[k])
Q,F,W=map(folder,['Q','F','W'])
art=W/'servants/art'
def read(p):return json.loads(p.read_text())
def save(p,a):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(a,separators=(',',':'),allow_nan=False)+'\n')
def sha(a):return hashlib.sha256(np.ascontiguousarray(a).tobytes()).hexdigest()
ARMORS='Metal Jacket Leather Combat'.split()
SKINS=['Vault',*ARMORS,'Peasant','T51b']
PARENT=np.array([-1,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18])
NAMES='pelvis torso neck head clavicle.R arm.R forearm.R hand.R clavicle.L arm.L forearm.L hand.L thigh.R shin.R foot.R toe.R thigh.L shin.L foot.L toe.L'.split()
SLOTS=dict(shift=0,punch=109,kick=119,react=200,interact=400)
# Numeric compatibility bank queries the very same pose, including all eleven wipe frames.
GUN=[('pistol/'+k,i) for k,frames in (('Equip',range(6)),('Idle',range(11)),('Walk',range(8)),('High',range(5)),('Low',[2,3,5])) for i in frames]
def runtime(n,k,i):
    if k.startswith('classic/'):
        return SLOTS[k[8:]]+i+int(k=='classic/punch' and n!='Vault')
    return k+':'+str(i)
def canonical(k):
    w,a=k.split('/')
    return FAMILY.get(w,w)+'/'+a
def camera(n,k,i):
    if not k.startswith('classic/'):return 191.25 if n=='Vault' else (123 if n=='T51b' else 127.5)
    kind=k[8:]
    if kind=='shift':return (179 if i and n!='Peasant' else 170)
    return 127.5 if kind=='interact' else 106.25
def orth(A):
    return Rot.from_matrix(A.reshape(-1,3,3)).as_matrix().reshape(A.shape)
def mag(a):return np.linalg.norm(a,axis=-1)
def norm(a):return a/np.maximum(1.e-12,mag(a))[...,None]
def T(a):return a.swapaxes(-1,-2)
def degrees(R):
    return np.rad2deg(Rot.from_matrix(R.reshape(-1,3,3)).magnitude()).reshape(R.shape[:-2])
def angle(a,b):return np.rad2deg(np.arccos(np.clip((norm(a)*norm(b)).sum(-1),-1,1)))
def mix(a,b,u):return a+u*(b-a)
def turn(a,b,u):
    return Rot.from_rotvec(Rot.from_matrix(b@a.T).as_rotvec()*u).as_matrix()@a

@dataclass
class Key:
    k:str
    i:int
    p:np.ndarray
    d:np.ndarray
    kinds:list
    prop:object=None
    elev:float=22.5
    points:dict=field(default_factory=dict)
    def copy(self):return copy.deepcopy(self)
    @property
    def label(self):return getattr(self,'sample_name',self.k+':'+str(self.i))
    @property
    def weapon(self):return self.k.split('/')[0]
    @property
    def clip(self):return self.k.split('/')[1]
    def palm(self,n,j):
        kind=self.kinds[int(j==9)]
        a=hands.spec(n,1 if j==5 else -1,kind)[2]
        return self.d[j+2]@rot(-90-np.degrees(a))
    def socket(self,n,j):
        return self.p[j+2]+self.palm(n,j)@hands.spec(n,1 if j==5 else -1,self.kinds[int(j==9)])[1]
    def mount(self,n,j,mat,kind=None):
        if kind:self.kinds[int(j==9)]=kind
        a=hands.spec(n,1 if j==5 else -1,self.kinds[int(j==9)])[2]
        self.d[j+2]=mat@rot(90+np.degrees(a))
    def offset(self,x):
        self.p+=x
        if self.prop is not None:self.prop[:3]+=x
        self.points={t:u+x for t,u in self.points.items()}
    def matrix(self,q):
        out=q.zero.copy()
        out[:,:3,:3]=self.d@out[:,:3,:3]
        out[:,:3,3]=self.p
        return out
    def apply(self,q):
        q.rest();q.done=True
        q.tag=self.k+str(self.i);q.take=self.clip+str(self.i)
        q.p=self.p.copy();q.d=self.d.copy();q.override=self.elev
        q.climbing=True # ground offset already included
        if self.weapon=='body':
            from live22 import origin
            clip,i=origin(self)
            if clip in ('Chest','Chunk'):
                start=1 if clip=='Chunk' else 3
                if i>=start:q.blood=(clip,i-start)
        for j in (5,9):
            q.frames[j]=self.palm(q.name,j)
            q.shapes[j]=self.kinds[int(j==9)]
            q.sockets[j]=self.socket(q.name,j)
        if self.prop is not None:
            p,D=self.prop[:3],self.prop[3:].reshape(3,3)
            q.prop=(self.weapon,p,D)
            w=self.weapon
            q.notes['grip']=q.sockets[5]
            q.notes['muzzle' if w!='spear' else 'tip']=p+D@np.array([0,length[w],bore[w]])
            q.notes['butt']=p+D@np.array([0,-back[w],bore[w]])
        q.sample=self
        return q

def actor(n):
    q=Rig(n)
    if n in ARMORS:
        from shape import apply
        q.v=apply(q.v,np.load(folder('R20')/'review'/f'{n}-cpu.npz'))
    assert np.isfinite(q.v).all() and np.isfinite(q.w).all()
    assert np.max(abs(q.w.sum(1)-1))<1e-4
    assert (np.load(O/(n+'.npz'))['names']==NAMES).all()
    return q

def classics(n):
    legacy=dict(np.load(O/(n+'-classic.npz')))
    if n=='Peasant':return {'classic/shift':np.concatenate([legacy['01'],legacy['19']])}
    clips={'classic/'+k:np.concatenate([legacy[t] for t in ids.split()]) for k,ids in
           [('shift','01 11'),('punch','20'),('react','33 34 32'),('interact','51 52')]}
    ground=read(folder('A')/'lastdraw-20/proof'/('ground-'+n+'.json'))
    for name,start in [('Pickup',0),('Use',9)]:
        for i,_,z in ground[name]:clips['classic/interact'][i+start,:,2,3]+=z
    if n=='T51b':
        clips['classic/shift']=clips['classic/shift'][[0,*range(1,17,2)]]
        clips['classic/kick']=legacy['31']
    else:
        take=read(folder('A')/'lastdraw-17/unarmed/proof/solution.json')['Kick']
        m=np.repeat(legacy['01'],16,axis=0)
        m[:,:,:3,:3]=take['R']@m[:,:,:3,:3];m[:,:,:3,3]=take['p']
        clips['classic/kick']=m
    return clips

def original(q):
    """Use stored matrices from the source of each active bank. Recompute missing
    R21 prop metadata with its own authoring controls and assert the paired poses."""
    n=q.name;vault=n=='Vault';prev=O if vault else O/'prev'
    meta=read(prev/(n+'-motion.json'))
    if vault:
        t=dict(np.load(O/'guide.npz'))
        assert t.pop('names').tolist()==NAMES
        assert np.max(abs(t.pop('bind')-np.linalg.inv(q.bind)))<3e-6
        source=folder('R16')/'review'
    else:
        t=classics(n)
        t.update({k:x for k,x in np.load(prev/(n+'-keys.npz')).items() if '/' in k})
        source=folder('R10')/'proof'
    if n in ARMORS:
        import transfer
        for k,m in np.load(folder('R21')/'review'/(n+'-poses.npz')).items():
            t[k]=m
            if k.startswith('classic/'):continue
            w,a=k.split('/')
            for i,frame in enumerate(m):
                if not transfer.changed(w,a,i):continue
                transfer.apply(q,w,a,i)
                rec=meta[k][i]
                z=rec['ground']
                current=q.matrices();current[:,2,3]-=z
                assert np.max(abs(current-frame))<.00002,(n,k,i,np.max(abs(current-frame)))
                rec['hands']=[q.shapes[j] for j in (5,9)]
                if q.prop:
                    _,p,D=q.prop
                    rec['prop']=np.r_[p-[0,0,z],D.ravel()].tolist()
                rec['points']={t:(x-[0,0,z]).tolist() for t,x in q.notes.items()}
    run=np.load(source/(n+'-run.npz'))
    for w,frames in read(source/(n+'-run.json')).items():
        k=w+'/Run';meta[k]=frames
        t[k]=run[w+'_mat']
        for i,r in enumerate(frames):r['prop']=run[w+'_props'][i] if w!='free' else None
    bank={}
    zero=orth(q.zero[:,:3,:3])
    for k,track in t.items():
        entries=bank[k]=[]
        for i,m in enumerate(track):
            if k in meta:r=meta[k][i]
            else:
                kind=('wrap' if k=='classic/punch' and (not vault or 1<=i<=8) else
                      'open' if k=='classic/interact' and 1<(i%9 if i<18 else i-9)<8 else 'rest')
                r=dict(hands=[kind]*2)
            prop=None if r.get('prop') is None else np.array(r['prop'],float)
            if prop is not None:prop[3:]=orth(prop[3:]).ravel()
            x=Key(k,i,m[:,:3,3].copy(),orth(m[:,:3,:3])@T(zero),list(r['hands']),prop,r.get('elevation',22.5),
                  {t:np.asarray(a,float) for t,a in r.get('points',{}).items()})
            assert np.max(abs(x.matrix(q)-m))<.00002,(n,k,i)
            entries.append(x)
    return bank

def unique(b):
    return {k:v for k,v in b.items() if k==canonical(k)}
def ordered(b):
    return [x for k,frames in b.items() for x in frames]
def expand(b):
    for k,v in list(b.items()):
        if not k.startswith('pistol/'):continue
        for w in pistols[1:]:b[w+'/'+k[7:]]=v
    return b
def key(b,s):
    k,i=s.split(':')
    return b[k][int(i)]
def registration(q,b):
    bind=np.linalg.inv(q.bind)
    guide=np.load(O/'guide.npz')
    ref=np.load(O/'Vault.npz')
    spans=mag(q.home[1:]-q.home[PARENT[1:]])
    ks=ordered(b)
    diff=np.stack([mag(x.p[1:]-x.p[PARENT[1:]])-spans for x in ks])
    bindError=float(abs(bind-guide['bind']).max())
    if not q.power:assert bindError<4e-6
    return dict(actor=q.name,samples=len(ks),unique=len(ordered(unique(b))),views=6*len(ks),
                original=np.load(O/(q.name+'.npz'))['v'].shape[0],registration=len(q.v),triangles=len(q.faces),
                topology=sha(q.faces),uv=sha(q.uv),bind=sha(bind),maxBindVsMaster=bindError,
                maxZeroVsMaster=float(abs(q.zero-ref['zero']).max()),
                local=[dict(name=NAMES[j],parent=NAMES[PARENT[j]] if j else None,
                            bind=bind[j].round(8).tolist(),zero=q.zero[j].round(8).tolist(),
                            lengthMm=round(1000*spans[j-1],4) if j else 0,
                            maxAbsDriftMm=round(1000*abs(diff[:,j-1]).max(),4) if j else 0,
                            key=ks[np.argmax(abs(diff[:,j-1]))].label if j else None) for j in range(20)])
if __name__=='__main__':
    for n in sys.argv[1:]:
        q=actor(n);bank=original(q);reg=registration(q,bank)
        save(Q/'logs'/('registration-'+n+'.json'),reg)
        print(n,reg['samples'],reg['unique'],reg['maxBindVsMaster'],[(r['name'],r['maxAbsDriftMm'],r['key']) for r in reg['local'] if r['maxAbsDriftMm']>.2],flush=True)
