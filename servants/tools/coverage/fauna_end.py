"""Independent terminal performances for the registered rodent and gecko.

A loose limb is a temporary, capped piece of the *body* partition. The
protected region and the one-ring guard remain intact on the native parent.
Only whole rigid motion is used for a launched collar. Each studied action
is a single track with six cameras, including the three aliased rat bursts.
"""
from pathlib import Path
from types import SimpleNamespace
import argparse,json
import numpy as np
from theatre import Stage,patch,land,publish
from fracture import Ballistic,assemble,bead,pool,sprays,stream,shell,SCAR,INNER,RED
from elemental import charred,ASH,WET
from volumes import Cloud,CODE,medium,merge,VIOLET,BONE
from native_transfer import digest_bytes
from native_export import axes
from native_reactions import Body as Rodent
from gecko import Gecko
from lizard import Sequence,rot
from city_study import camera
from rigid_source import transform

RAT={
 'Chunk':(6,6,{0:'burst',1:'drop',4:'settle'}),
 'Crispyfall':(7,6,{0:'flare',2:'fall',4:'floor'}),
 'ElectricFall':(9,7,{0:'arc',2:'flinch',5:'floor'}),
 'ElectricAsh':(10,6,{0:'arc',2:'collapse',4:'residue'})}
GECKO={
 'Chunk':(12,18,{0:'hit',1:'right side',3:'tail lift',11:'pitch',13:'ground'}),
 'Crispyfall':(13,4,{0:'drop',2:'ground'}),
 'Ripped':(14,18,{0:'arm',2:'chest',5:'release',12:'pitch',14:'land'}),
 'Chest':(15,14,{0:'rear spray',3:'second impulse',8:'land'}),
 'Chopped':(16,15,{0:'hit',2:'split',6:'landing',11:'rest'}),
 'Explode':(17,15,{0:'burst',3:'highest fragments',8:'landing',14:'rest'}),
 'Meltdown':(18,11,{0:'contact',3:'collapse',6:'ground',9:'residue'})}

# Single discrete samples of the spine, neck and tail, in degrees.
# The very long tail curls up separately, then falls behind the pelvis.
PITCH={'Chunk':[18,33,36,29,17,3,-13,-16,-10,-7,-14,-34,-66],
       'Ripped':[-3,10,21,35,32,27,19,11,4,-3,-15,-36,-62,-79],
       'Chest':[12,31,26,10,20,36,55,83],
       'Chopped':[7,14,32,49,74,97],
       'Meltdown':[0,-5,-11,-18,-29,-46,-68,-81]}
TAIL={'Chunk':[9,31,44,41,35,32,38,45,39,45,32,19,8],
      'Ripped':[17,31,48,51,45,48,42,36,22,19,13,9,4,2],
      'Chest':[10,24,21,9,13,21,24,27],
      'Chopped':[3,24,38,61,64,55],
      'Meltdown':[6,4,2,1,1,0,0,0]}


class AnimalStage(Stage):
    def __init__(self,root,actor):
        self.small=actor in ('Rat','Dog')
        if self.small:
            self.r=Rodent(root,actor)
            self.rig=s=self.r.native
            self.b=s.camera()
            self.axes=np.stack([s.profile['rest'][n] for n in s.names])
            self.native=s.manifest()
        else:
            self.rig=g=Gecko(root.parent)
            self.r=Sequence(g)
            g.neutral()
            s=g.src
            self.b=camera(s,186)
            self.axes=axes(g.rest,g.parents)
            self.native=g.rest_data()
        self.q=q=SimpleNamespace(name=actor,source=s,faces=s.faces,uv=s.uv,metrics={},
                names=self.rig.names,neutral=self.axes,zero=np.tile(np.eye(4),(len(self.axes),1,1)))
        self.textured(q)
        self.texture=digest_bytes(self.b.tex)
        self.ppm=self.b.ppm
        self.native=dict(source=self.native,texture=self.texture,ppm=self.ppm)
        self.side=1536
        self.shadow_ppm=self.ppm/2
        self.buf=np.empty((6,self.side,self.side,4),np.uint8)
        self.style=0
        self.gain=1.
        self.errors=[]
        q.audit=self.verify
        pos=transform(s.v,self.rig.base)
        self.centers=pos[q.faces[self.free]].mean(1)

    def verify(self):
        self.q.source.assert_intact()
        assert self.texture==digest_bytes(self.b.tex)
        return dict(max_local=max(self.errors),albedo=self.texture,guard=self.q.source.manifest())

    def pose(self,m):
        if self.small:v,a=self.rig.pose(m)
        else:
            v=self.rig.deform(m)
            a=self.rig.inspect(v,m)
        assert a['local']<2e-11 and a['border']<2e-10
        self.errors.append(a['local'])
        z=v[:,2].min()
        v[:,2]-=z
        m[:,2,3]-=z
        mat=m[self.q.names.index('head')] @ self.rig.base
        h,ids=patch(self.q,v,self.mask,8)
        assert np.array_equal(ids,self.head_ids)
        return v,h,mat


def rat_motion(r,k,i):
    r.reset()
    q=r.native
    if k=='Chunk':
        key=[0,2,4,5,5,5][i]
    elif k=='Crispyfall':
        key=[None,1,2,4,5,5][i]
    elif k=='ElectricFall':
        key=[None,None,None,1,3,5,5][i]
    else:key=[None,None,2,4,5,5][i]
    if key is not None:return q.clips['Fall'][key].copy()
    if k=='Crispyfall':pitch,roll=46,-5
    else:
        pitch=[8,26,-14][i]
        roll=[-16,14,-9][i]
    r.turn('chest',[pitch,roll,4])
    r.turn('neck',[pitch*.38,-roll*.42,-6])
    for sign,side in [(-1,'L'),(1,'R')]:
        r.turn('fore'+side+'0',[pitch*1.4,sign*29,-9*sign])
        r.turn('hind'+side+'0',[-14,sign*17,7*sign])
    for j in range(10):r.turn('tail'+str(j),[-2+j*.47,0,roll*.52])
    return r.m[r.restore].copy()


def gecko_motion(r,k,i):
    back=k in ('Chopped','Chest')
    if k=='Explode':
        r.reaction('Hit',0)
    elif k=='Crispyfall':
        r.rest_on_ground('Back',min(i,2))
    elif i>=len(PITCH[k]):
        r.rest_on_ground('Pool' if back else 'Prone',0)
    else:
        pitch=PITCH[k][i]
        tip=TAIL[k][i]
        u=abs(pitch)/90
        lean=3 if back else -6 if k=='Ripped' else 5
        root=pitch*(.97 if back else .38)
        r.joints={'pelvis':(rot(root,lean*.28,0),r.rest['pelvis']+[0,-.048*u,0])}
        for n,p in [('abdomen',pitch*.84),('thorax',pitch),('neck',pitch*.78),
                    ('head',pitch*(1.19 if back else .33))]:
            r.add(n,rot(p,lean,lean*.66))
        for j in range(8):
            # In the neutral animal the tail extends behind (-Y).
            # A negative X rotation lifts it.
            curl=-tip*(1.32-.063*j)
            yaw=-j*2.6
            if back and pitch>30:
                curl+=(pitch-30)*max(0,1.28-j*.36)
                yaw=-[0,35,64,82,100,110,126,137][j]*u
            r.add('tail'+str(j),rot(curl,lean*.25,yaw))
        for s,side in [(-1,'.L'),(1,'.R')]:
            for j,(bone,z) in enumerate(zip(['thigh','shin','hock','pad','upper','fore','claw'],
                         [78,130,98,76,102,88,88] if back else [-145,-18,-121,-162,-52,11,14])):
                a=u if back or pitch<0 else 0.
                p=z*a
                if j>3:p+=(1-a)*(pitch*.68+s*14)
                r.add(bone+side,rot(p,-s*(9 if j<=3 else 23)*a,
                                         s*(23 if j<=3 else -25)*a-s*(1-a)*(4 if j<=3 else 21)))
    m=r.rig.matrix(r.joints)
    m[:,1,3]-=.215
    return m


class End:
    software=[Path(__file__),Path(__file__).with_name('elemental.py'),
              Path(__file__).with_name('lizard.py'),*CODE]

    def __init__(self,s,k):
        self.s=s
        self.q=s.q
        self.k=k
        self.key='body/'+k
        self.block,self.count,self.events=(RAT if s.small else GECKO)[k]
        self.sheet=120 if s.small else 115
        self.clock=dict(ms=[95]*self.count,events=self.events,source='Project preview interval. Sheet unclocked.')
        self.flags=np.zeros(len(self.q.faces),'i')
        self.seed=1164+self.block

    def controls(self):
        return dict(sheet=self.sheet,block=self.block,seed=self.seed,clock=self.clock,
                    aliases=[8,11] if self.s.small and self.k=='Chunk' else [],
                    pitch=[] if self.s.small else PITCH.get(self.k,[]),
                    tail=[] if self.s.small else TAIL.get(self.k,[]))

    def sample(self,i):
        fn=rat_motion if self.s.small else gecko_motion
        m=self.matrix=fn(self.s.r,self.k,i)
        v,h,mat=self.s.pose(m)
        self.joints=dict(zip(self.q.names,(m @ self.s.axes)[:,:3,3]))
        return v,h,mat

    def prepare(self):
        self.air=[]
        self.drops=[]
        self.gone=self.s.free.copy()
        self.start=0
        self.launch=None
        small=self.s.small
        k=self.k
        if k not in ('Chunk','Ripped','Chest','Chopped','Explode'):return
        self.start=2 if k=='Chopped' else 1 if k=='Ripped' else 0
        v,h,mat=self.sample(self.start)
        self.launch=mat
        mid=self.joints['chest' if small else 'thorax']
        x,y,z=self.s.centers.T

        def cut(mask,speed,spin):
            field=np.zeros_like(self.gone)
            field[self.s.free]=mask
            field&=self.gone
            assert field.any() and not np.any(field&self.s.mask)
            self.gone[field]=False
            piece=shell(self.q,v,field,self.flags,True)
            release=self.start-(.67 if small else .32 if k=='Explode' else 0)
            self.air.append(Ballistic(piece,release,speed,spin,self.count,bounce=.14))

        if small:
            cut((x>.027)&(y>-.197)&(y<.112)&(z>.28),[1.33,.48,1.41],[3,7,8])
            cut((x<-.08)&(y<-.12)&(y>-.312)&(z>.142),[-1.03,-.47,1.09],[-4,-7,3])
        elif k in ('Chunk','Ripped'):
            side=1 if k=='Chunk' else -1
            cut((x*side>.135)&(z>.46)&(y>.148),[side*1.45,-.43,1.75],[6,side*9,-6])
            cut((x*side>.03)&(z>.46)&(z<.63)&(y<.412),[side*.92,-.42,1.42],[-5,side*7,-2])
        elif k=='Chest':
            cut((np.abs(x)<.098)&(z>.454)&(z<.606)&(y<.29),[.1,-1.29,1.48],[7,1,3])
        elif k=='Chopped':
            # Separate the midsection, never the face. Attached neck
            # triangles follow the rigid upper piece for the whole flight.
            cut(z>.479,[-.54,-1.49,1.05],[4.3,.7,-2.1])
        else:
            for sign in (-1,1):
                cut((x*sign>.105)&(z>.47),[1.31*sign,-.10,2.67],[6,5*sign,-8])
                cut((x*sign>.071)&(z<.46)&(y>.04),[.89*sign,.55,1.92],[-7,-2,4])
            cut(y<-.019,[-.25,-1.17,1.58],[-3,3,6])
            cut(z>.547,[.23,-.48,2.28],[4,-2,6])
            cut(np.ones_like(x,dtype=bool),[.08,.33,2.03],[5,7,-2])
        if k in ('Chopped','Explode'):
            j=0 if k=='Chopped' else -2
            obj=self.air[j]
            # Compute the physical support hull including the entire head.
            # No seam vertex ever enters a body edit, even at cut time.
            origin=obj.origin
            bundle=assemble_locked(obj.part,h)
            self.head_part=Ballistic(bundle,obj.release,
                [-.54,-1.49,1.05] if k=='Chopped' else [.23,-.48,2.28],
                [4.3,.7,-2.1] if k=='Chopped' else [4,-2,6],self.count,center=origin,bounce=.14)
            self.guard=h
            self.neck=self.air.pop(j).part
        for burst,stage in enumerate([0,3] if k in ('Chest','Ripped') else [self.start]):
            self.drops.extend(stream(mid,[.45 if k=='Chunk' else -.35,-1.68 if k=='Chest' else -.26,
                           1.21 if small else 2.17],stage-(.63 if small else .25),self.seed+99*burst,83 if small else 129,
                           1.5,self.count,False))

    def residue(self,i):
        small=self.s.small
        ash=self.k=='ElectricAsh'
        t=max(0,i-(1 if small else 3))
        rng=np.random.default_rng(self.seed)
        parts=pool(-.018,.06,.32 if small else .54,min(1.45,.23*t),self.seed) if not ash else []
        for j in range(80):
            scale=rng.uniform(.015,.044) if not small else rng.uniform(.008,.031)
            p=rng.normal([0,-.038,0],[.103,.239,.08])
            height=0 if self.absent else max(0.,(.38 if small else .81)-.062*t-t*t*.022)
            z=scale+height*rng.random()
            parts.append(bead([p[0],p[1],z],[scale*1.3,scale,scale*.69],
                        (ASH if ash else WET)[j%4],None,10,j,.16))
        return parts

    def frame(self,i):
        k=self.k
        self.absent=(k=='ElectricAsh' and i>=4) or (k=='Meltdown' and i>=9)
        v,h,mat=self.sample(i)
        small=self.s.small
        el=22.5+5.5*min(1,i/max(1,self.count-3))
        main=[];extra=[];marks=[self.events[i]] if i in self.events else []
        if k in ('Chunk','Explode','Ripped','Chest','Chopped') and i>=self.start:
            if k in ('Chopped','Explode'):
                u=self.head_part.matrix(i)
                mat=u @ self.launch
                h=self.guard.moved(transform(self.guard.v,u))
                main.append(self.neck.moved(transform(self.neck.v,u)))
            if self.gone.any():
                body=shell(self.q,v,self.gone,self.flags,True)
                if k=='Chopped':
                    if i>=6:
                        body=land([body])[0][0]
                main.append(body)
            for part in self.air:main.append(part.at(i))
            extra.extend(sprays(self.drops,i))
            if k!='Explode' and i>=self.count-4:
                y=-.16 if k in ('Chest','Chopped') else .26
                extra.extend(pool(.02,y,.268 if small else .416,(i+5-self.count)*.36,self.seed))
            if k=='Explode':extra.extend(pool(0,0,.491,min(1.56,(i+.5)*.32),319))
        else:
            body,_=patch(self.q,v,self.s.free)
            if k in ('Crispyfall','ElectricFall','ElectricAsh'):
                body=charred(body,431,0 if i>2 else .072)
            main.append(body)
            if (k=='Meltdown' and i>=3) or (k=='ElectricAsh' and i>=2):
                extra.extend(self.residue(i))
        extra=[land([a])[0][0] if a.v[:,2].min()<0 else a for a in extra]
        if self.absent:
            local=self.s.audit(h,mat)
            quant=self.s.audit(h.moved(h.v.astype('f')),mat,True)
            dust=assemble(extra)
            return dust,dust,dict(local=local,raster=quant,head=mat.tolist(),lowest=float(dust.v[:,2].min()),
                elevation=28.,highest=float(dust.v[:,2].max()),vertices=len(dust.v),events=marks,only_debris=True)
        return self.s.compose(h,mat,main,extra,el,marks)

    def effects(self,i,full,views,el):
        if self.absent:return views
        c=Cloud(1025+i)
        p=self.joints
        if self.k=='Crispyfall' and self.s.small and i<3:
            for j,key in enumerate(('neck','chest','hips','foreL0','foreR0','hindL0','hindR0')):
                height=(.35-i*.095)*(1 if j<3 else .62)
                c.flame(p[key],np.array([.02,-.06,.01]),height,.069-i*.015,j*1.3+i*.84,False)
        if self.k in ('ElectricAsh','ElectricFall') and i<4:
            for j,end in enumerate(('foreL2','foreR2','hindL2','hindR2','tail2')):
                start=p['neck'] if j<2 else p['hips']
                offset=[(-1)**j*.08,.02,.091]
                c.arc(start+offset,p[end],VIOLET if i%2 else BONE,.009,102+i*6+j)
        if not c.items:return views
        return merge(views,medium(full,c.items,self.s.ppm,el,4.82))


def assemble_locked(part,h):
    # Convex support union only. Rasterization below always uses original
    # double-precision head vertices in the checked protected partition.
    return part.moved(np.vstack([part.v,h.v]))


def build(a):
    blocks=json.loads(a.refs.read_bytes())['blocks']
    for name in a.actors:
        stage=AnimalStage(a.root,name)
        for k,(b,count,_) in (RAT if stage.small else GECKO).items():
            if a.select and k not in a.select:continue
            rec=blocks[str(120 if stage.small else 115)+'-'+str(b)]
            assert rec['cols']==count
            picks=sorted({0,count//2,count-1}) if a.pilot else None
            publish(stage,End(stage,k),a.out,a.masters,picks)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out','masters','refs'):p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=['Gecko','Rat'])
    p.add_argument('--select',nargs='+')
    p.add_argument('--pilot',action='store_true')
    build(p.parse_args())
