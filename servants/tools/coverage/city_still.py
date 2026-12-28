"""Six stationary outcomes on the registered full-density long-haired resident.

107-39..44 are endpoint rows only. All extra surfaces are temporary floor
or body geometry. The outer hair, face and collar remain one rigid part.
"""
import argparse
import json
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from scipy.spatial.transform import Rotation
from city_profiles import Resident,LABELS,verify_pose
from theatre import Stage,patch,land,move,publish
from native_transfer import digest_bytes
from fracture import transform,shell,bead,pool,INNER,SCAR
from rigid_source import transform as apply


STATES={'Chunk':39,'Ripped':40,'Chest':41,'Chopped':42,'Explode':43,'Meltdown':44}
PAD=[(-.49,.43,.8),(.36,-.55,-.87),(.53,.09,-.33),(-.38,-.42,.86),(.18,.58,.72)]


class CityEnd(Stage):
    def __init__(self,root,prior,actor='LongHair',*,model=None):
        self.r=r=Resident(root.parent,actor,model=model)
        self.prior=prior/r.label if prior else None
        model=r.actor
        self.q=SimpleNamespace(source=model,name=r.label,faces=model.faces,uv=model.uv,
                metrics={},names=LABELS,neutral=r.bind,zero=np.repeat(np.eye(4)[None],len(r.bind),0))
        self.q.audit=self.verify
        self.textured(self.q)
        self.b=r.cam
        self.native=dict(geometry=model.manifest(),albedo=digest_bytes(self.b.tex),actor=r.label,
                         rig=r.reg,ppm=self.b.ppm)
        self.ppm=self.b.ppm
        self.shadow_ppm=self.ppm/2
        self.side=1224
        self.buf=np.empty((6,self.side,self.side,4),'uint8')
        self.style=0
        self.gain=1.
        self.errors=[]
        ids=self.q.faces[self.free]
        self.centers=apply(model.v[ids].mean(axis=1).astype('d'),r.base)
        dominant=np.argmax(r.w,axis=1)
        self.arms=np.isin(dominant[r.f],(6,7,11,12)).sum(axis=1)>=2
        assert self.arms.shape==self.free[self.free].shape
        self.flags=np.zeros(len(self.free),'i')

    def verify(self):
        self.r.actor.assert_intact()
        assert self.native['albedo']==digest_bytes(self.b.tex)
        return dict(max_local=max(self.errors),source=self.native)


class After:
    count=1
    software=[Path(__file__),Path(__file__).with_name('city_profiles.py')]

    def __init__(self,s,k,ref):
        self.s=s
        self.k=k
        self.source='body-'+('Supine' if k in ('Chest','Chopped') else 'Prone')
        self.ref=ref
        self.parent=json.loads((s.prior/(self.source+'.json')).read_bytes())
        assert self.parent['costume']==s.r.reg and not self.parent['partial']
        self.key='body/Rest'+k
        self.clock=dict(ms=[950],source='One still in each column. Gallery hold only.',events={})

    def controls(self):
        return dict(sheet=107,block=STATES[self.k],source=self.ref['sha256'],parent=self.parent['revision'],
                    base=self.source,positions=PAD,el=28,clock=self.clock)

    def prepare(self):
        with np.load(self.s.prior/(self.source+'.npz')) as d:
            assert np.array_equal(d['bind'],self.s.r.bind)
            self.matrix=d['pose'][0]
        self.v=self.s.r.evaluate(self.matrix)
        self.m=self.matrix[2] @ self.s.r.base
        proof=verify_pose(self.s.r.actor,self.v,self.m,self.s.r.seam)
        self.s.errors.append(proof['local'])

    def frame(self,i):
        s=self.s
        m=self.m.copy()
        h,ids=patch(s.q,self.v,s.mask,8)
        assert np.array_equal(ids,s.head_ids)
        x,y,z=s.centers.T
        k=self.k
        def select(mask):
            a=np.zeros(len(s.free),bool)
            a[s.free]=mask
            assert a.any() and not (a&s.mask).any()
            return shell(s.q,self.v,a,s.flags,True)
        def pile(at,r,n):
            return land([bead(at,r,INNER if n%3==0 else SCAR,None,88,n,.21)])[0][0]
        def on_floor(part,b,angle):
            spin=Rotation.from_rotvec([0,0,angle]).as_matrix()
            return land([transform(part,spin,np.asarray(b),part.v.mean(0))])[0][0]
        parts=[];effects=[]
        wave=.011*np.cos(y*73)*np.sin(x*51)
        if k in ('Chunk','Ripped'):
            sign=1 if k=='Chunk' else -1
            missing=(x*sign>.038+wave)&(z>1.025+wave)&(z<1.52)
            missing|=(x*sign>.225)&(z>.78)
            parts.append(select(~missing))
            parts.append(pile([sign*.092,.239,0],[.118,.248,.108],46))
            effects.extend(pool(.11*sign,.36,.371,1,5))
        elif k=='Chest':
            missing=(x*x+(z-1.337)**2<(.147+wave)**2)&(y>.008)
            parts.append(select(~missing))
            parts.append(bead([-.026,-.242,.344],[.124,.148,.069],INNER,None,88,24,.15))
            effects.extend(pool(-.264,-.294,.26,1,61))
        elif k=='Chopped':
            # Separate at the waist without taking either hand with it.
            keep=(z>1.055+wave)|s.arms
            parts.append(select(keep))
            parts.append(on_floor(select(~keep),[-.37,.362,0],1.36))
            parts.append(pile([-.094,-.086,0],[.237,.12,.054],2))
            effects.extend(pool(-.104,-.09,.32,1,53))
        else:
            target=np.array([.533,.59,0]) if k=='Explode' else np.array([-.23,.108,0])
            delta=target-[*h.v.mean(0)[:2],h.v[:,2].min()]
            h=move(h,delta);m[:3,3]+=delta
            if k=='Explode':
                masks=[(z<.388)&(x<0),(z<.31)&(x>0),(z<1.115)&(z>.921)&(x>.31),
                       (z<1.172)&(z>.987)&(x<-.27),(z>.72)&(z<.94)&(x>.03)&(x<.205)]
                for v,(a,b,angle) in zip(masks,PAD,strict=True):
                    parts.append(on_floor(select(v),[a,b,0],angle))
                for j,(a,b) in enumerate([(-.29,-.73),(-.41,.025),(.18,.184)]):
                    parts.append(pile([a,b,0],[.071,.11,.056],j))
            else:
                for j in range(16):
                    a=j*2.4;d=.08+.017*j
                    parts.append(pile([np.sin(a)*d,np.cos(a)*d,0],[.151,.129,.131-.005*j],j))
                effects.extend(pool(.195,.116,.427,1,33))
            effects.extend(pool(0,-.045,.34,1,13))
        return s.compose(h,m,parts,effects,28.,['rest'])


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('root','dest','out','prior','refs'):parser.add_argument(name,type=Path)
    a=parser.parse_args()
    refs=json.loads(a.refs.read_bytes())['blocks']
    stage=CityEnd(a.root,a.prior)
    for key,block in STATES.items():
        r=refs['107-'+str(block)]
        assert r['kind']=='facing' and (r['rows'],r['cols'])==(1,6)
        publish(stage,After(stage,key,r),a.dest,a.out)
