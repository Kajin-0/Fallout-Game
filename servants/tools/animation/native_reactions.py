"""Separate score sheets for the female, dog and rat body rigs.

Angles are world XYZ degrees, distances in metres. Foot anchors are taken
from the native neutral pose. The upper body carries the unedited head
rigidly. Only the body and support chains can receive edits.
"""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
import json

import numpy as np
from scipy.spatial.transform import Rotation
from native_body import Native,PPM
from native_export import save
from surface import crossings
from rigid_source import transform
from gecko_motion import toward as align,unit


def rotate(angles):
    return Rotation.from_euler('xyz',angles,degrees=True).as_matrix()


def placement(pivot,turn):
    m=np.eye(4)
    m[:3,:3]=turn
    m[:3,3]=pivot-turn@pivot
    return m


def scores(actor):
    def arc(sheet,block,times,envelope,events):
        return dict(sheet=sheet,block=block,ms=times,phase=envelope,events=events)
    if actor=='VaultFemale':
        # Sheet 133. Body withdraws before both arms rise. First impact spreads
        # the stance. The second sends one foot back with a banked recovery.
        return {
          'Dodge':arc(133,5,[70,54,72,60,71,79,85,122],
                    [.38,.97,1,.85,.55,.31,.08,0],{'1':'guard','5':'recover'}),
          'Hit':arc(133,6,[53,84,75,81,132],[.31,1,.84,.49,0],
                    {'1':'recoil','4':'catch'}),
          'Hit2':arc(133,7,[51,73,74,83,94,132],[.38,1,.89,.71,.32,0],
                     {'1':'recoil','5':'seat'})}
    if actor=='Dog':
        # Sheet 104 strip 5 is labelled Punch on the original. Treat it as a
        # forward lunge. The source does not establish a bite or jaw cue.
        return {
          'Dodge':arc(104,2,[67,61,74,79,98,122],[.53,1,.82,.39,.14,0],{'1':'duck'}),
          'Hit':arc(104,3,[58,53,70,93,105,143],[1,.93,.75,.36,.08,0],{'0':'recoil'}),
          'Hit2':arc(104,4,[51,71,78,99,105,154],[1,.93,.67,.34,.12,0],{'0':'back step'}),
          'Lunge':arc(104,5,[55,47,46,50,48,44,49,53,69,90,140],
                    [-.48,-.66,.24,.64,.98,1,.8,.54,.21,.06,0],{'1':'load','4':'reach','8':'land'})}
    if actor=='Rat':
        return {'Dodge':arc(120,2,[62,65,74,122],[.41,1,.79,0],{'1':'duck'})}
    raise ValueError('Actor-specific score required')


class Body:
    def __init__(self,m,actor):
        self.native=q=Native(m,actor)
        self.actor=actor
        self.parent={n:q.controls['parent'][n] for n in q.names if n!='jaw'}
        self.names=list(self.parent)
        self.axes=np.stack([q.profile['rest'][k] for k in self.names])
        self.anchors=self.axes[:,:3,3]
        self.restore=[self.names.index(k if k!='jaw' else 'head') for k in q.names]
        state=q.clips['Punch'][-1] if actor=='VaultFemale' else q.clips['Idle'][0]
        self.neutral=np.stack([state[q.names.index(k)] for k in self.names])
        self.rest=(self.neutral@self.axes)[:,:3,3]
        self.checks=self.partitions()
        self.home=q.pose(self.neutral[self.restore])[1]
        self.reset()

    def reset(self):
        self.m=self.neutral.copy()
        self.locked=[]

    def at(self,n):
        j=self.names.index(n)
        return transform(self.anchors[j],self.m[j])

    def descendants(self,n):
        result=[n]
        for k in result:result.extend(c for c in self.names if self.parent[c]==k)
        return [self.names.index(k) for k in result]

    def turn(self,n,angles):
        if n in ('head','jaw'):raise ValueError('Protected')
        ids=self.descendants(n)
        self.m[ids]=placement(self.at(n),rotate(angles))@self.m[ids]

    def plant(self,a,b,c,pole,offset=None):
        # Solve a continuous 2-link chain. For hind limbs, the hock and
        # planted paw form a separate terminal link retained at rest.
        i,j,k=map(self.names.index,[a,b,c])
        base=self.at(a)
        mid=self.at(b)
        old=self.at(c)
        upper=mid-base
        lower=old-mid
        end=self.rest[k]+(np.zeros(3) if offset is None else offset)
        span=end-base
        L,M,d=map(np.linalg.norm,(upper,lower,span))
        if d>L+M+1.e-7 or d<abs(L-M):
            raise ValueError((a,'unreachable mm',1000*(d-L-M)))
        n=unit(span)
        w=unit(upper-n*(upper@n))
        aim=unit(pole-n*(n@pole))
        if w@aim<0:w=-w
        direction=unit(.69*aim+.31*w)
        x=(L*L+d*d-M*M)/(2*d)
        joint=base+x*n+np.sqrt(max(0.,L*L-x*x))*direction
        self.m[i]=placement(base,align(upper,joint-base))@self.m[i]
        self.m[j]=placement(joint,align(lower,end-joint))@self.m[j]
        self.m[j,:3,3]=joint-self.m[j,:3,:3]@self.anchors[j]
        followers=self.descendants(c)
        self.m[followers]=self.neutral[followers]
        if offset is None:self.locked.append(self.names[followers[-1]])
        else:self.m[followers,:3,3]+=offset
        assert np.linalg.norm(self.at(b)-joint)<1.e-9

    def woman(self,k,u,i):
        evade=k=='Dodge'
        rear=k=='Hit2'
        # Right and left vary independently. The paired sleeve controller
        # follows its upper arm around the same registered shoulder.
        if evade:
            drift=[.033,-.117,-.104]
            angles=[21,-6,-17]
            arms={'L':[(63,17,-6),(55,-8,16)],'R':[(54,-12,-5),(68,3,-11)]}
            foot='L'
            lift=[-.02,.214,.128]
        else:
            drift=[-.046 if rear else .046,-.093,-.065]
            angles=[32 if rear else 28,-14 if rear else 16,17 if rear else -22]
            arms={'L':[(86,27,-3),(14,8,3)],'R':[(-23,-15,2),(5,5,12)]}
            foot='R' if rear else 'L'
            lift=[.062,-.354,.162] if rear else [-.093,.229,.038]
        self.m[:,:3,3]+=np.array(drift)*u
        self.turn('chest',np.array(angles)*u)
        for side,turns in arms.items():
            upper='upper.'+side
            self.turn(upper,np.array(turns[0])*u)
            self.turn('forearm.'+side,np.array(turns[1])*u)
            sleeve=self.names.index('sleeve.'+side)
            self.m[sleeve]=placement(self.at(upper),rotate(np.array(turns[0])*u))@self.m[sleeve]
            shift=np.array(lift)*u if side==foot and u else None
            self.plant('thigh.'+side,'shin.'+side,'boot.'+side,
                       np.array([.19 if side=='R' else -.19,1.,0.]),shift)

    def canine(self,k,u,i):
        # Handled on the dog skeleton only. The load starts behind the
        # forefeet. The lunge moves the sternum before the neck extends.
        a=max(u,0.)
        b=max(-u,0.)
        if k=='Lunge':
            drift=[.014*u,.156*a-.092*b,-.085*a-.152*b]
            pitch=13*a-14*b
            neck=3*a-8*b
            yaw=-6*a
            lead=.202*a
            reach=.17*a
        elif k=='Hit2':
            drift=[-.05*u,-.099*u,-.218*u]
            pitch=17*u;neck=4*u;yaw=-16*u;lead=.087*u;reach=-.063*u
        else:
            hit=k=='Hit'
            drift=[(-.035 if hit else .038)*u,(-.027 if hit else -.075)*u,-.104*u]
            pitch=(-14 if hit else -9)*u
            neck=(-13 if hit else -8)*u
            yaw=(15 if hit else -10)*u
            lead=reach=0.
        self.m[:,:3,3]+=drift
        self.turn('thorax',[pitch,-yaw*.35,yaw*.37])
        self.turn('neck',[neck,0,yaw])
        pitch={'Hit2':-4.7,'Dodge':-3.2}.get(k,-2.)
        for link in range(7):
            side=-4.2 if k=='Dodge' else 2.8+link*.25
            self.turn('tail'+str(link),[pitch*a,0.,side*u])
        for side in 'RL':
            s=1 if side=='R' else -1
            shift=[s*.027*a,reach*(1+s*.24),lead*(1-s*.16)] if lead else None
            self.plant('fore'+side+'0','fore'+side+'1','fore'+side+'2',
                       np.array([s*.12,-1.,0]),shift)
            self.plant('hind'+side+'0','hind'+side+'1','hind'+side+'2',
                       np.array([s*.13,1.,0]))

    def rodent(self,k,u,i):
        self.m[:,:3,3]+=np.array([-.012,-.012,-.028])*u
        self.turn('chest',[-5*u,4*u,5*u])
        self.turn('neck',[-4*u,0,-8*u])
        for l in range(10):self.turn('tail'+str(l),[-.93*u,0.,1.8*u])
        for side in 'RL':
            s=1 if side=='R' else -1
            for label,axis in [('fore',-1),('hind',1)]:
                names=[label+side+str(j) for j in range(3)]
                self.plant(*names,np.array([s*.26,axis,0.]))

    def key(self,k,u,i):
        self.reset()
        if u:
            {'VaultFemale':self.woman,'Dog':self.canine,'Rat':self.rodent}[self.actor](k,u,i)
        else:self.locked=list(self.native.feet)
        return self.m

    def partitions(self):
        q=self.native
        faces=q.faces
        # Only complete triangles above the weight threshold. The head is
        # an immutable query surface and receives no skinning or fitting.
        mask={'head':faces[q.keep[faces].all(1)]}
        def region(zone,prefix):
            idx=[j for j,k in enumerate(q.names) if k.startswith(prefix)]
            keep=(~q.keep)&(q.weights[:,idx].sum(1)>.74)
            mask[zone]=faces[keep[faces].all(1)]
            if not len(mask[zone]):raise ValueError(zone)
        if self.actor=='VaultFemale':
            region('center',('chest','pelvis','thigh.'))
            for side in 'LR':
                region(side,tuple(k+'.'+side for k in
                            ('forearm','palm','fingers','tips','thumb','thumb_tip')))
            pairs=[('L','R'),('L','center'),('R','center'),('L','head'),('R','head')]
        else:
            for side in 'LR':
                region('F'+side,'fore'+side)
                region('H'+side,'hind'+side)
            region('tail','tail')
            pairs=[('FL','FR'),('HL','HR'),('FL','head'),('FR','head'),
                   ('HL','tail'),('HR','tail'),('FL','HL'),('FR','HR')]
        return [(a+'/'+b,mask[a],mask[b]) for a,b in pairs]

    def sample(self,m):
        pos=(m@self.axes)[:,:3,3]
        err=[]
        for j,n in enumerate(self.names):
            if self.parent[n]:
                z=self.names.index(self.parent[n])
                err.append(abs(np.linalg.norm(pos[j]-pos[z])-np.linalg.norm(self.rest[j]-self.rest[z])))
        if max(err)>.00001:raise ValueError('Link drift '+str(max(err)))
        full,r=self.native.pose(m[self.restore])
        r.update(links_mm=1000*float(max(err)),planted=self.locked)
        r['drift_mm']={k:float(np.linalg.norm(np.array(r['feet'][k]['sole'])-
                         self.home['feet'][k]['sole'])*1000) for k in self.locked}
        r['crossings']={k:int((crossings(full[a],full[b])>=0).sum()) for k,a,b in self.checks}
        return full,r


def build(root,actor,stage,render=False):
    from tracks import create,encode
    start=monotonic()
    m=root/'masters'
    rig=Body(m,actor)
    profile=create(m/('edits-'+stage)/(actor+'.json'),dict(
        actor=actor,archive=rig.native.controls['origin'],actions=scores(actor)))
    if profile['archive']!=rig.native.controls['origin'] or actor!=profile['actor']:
        raise ValueError('Different source')
    clips={}
    cues={}
    folder=root/'bakes'/stage/actor
    folder.mkdir(exist_ok=True,parents=True)
    records={}
    camera=rig.native.camera() if render else None
    for k,spec in profile['actions'].items():
        if len(spec['ms'])!=len(spec['phase']):raise ValueError('Inconsistent exposure count')
        rows=records[k]=[]
        samples=[]
        for i,u in enumerate(spec['phase']):
            try:
                pose=rig.key(k,u,i)
                full,r=rig.sample(pose)
            except ValueError as e:
                raise ValueError((actor,k,i,str(e))) from e
            if render and (r['floor']<-.005 or max(r['drift_mm'].values())>.1
                           or sum(r['crossings'].values())):
                raise ValueError((actor,k,i,r['floor'],r['drift_mm'],r['crossings']))
            samples.append(pose)
            if camera:
                tilt=22.5
                r['tilt']=tilt
                r['views']=[]
                for d,pair in enumerate(camera.render(full,tilt)):
                    views=[]
                    for layer,(im,x,y) in enumerate(pair):
                        path=k+'-%02d-%d-%d.png'%(i,d,layer)
                        im.save(folder/path,compress_level=2)
                        views.append([path,*im.size,x,y])
                    r['views'].append(views)
            rows.append(r)
            print(actor,k,i,'floor mm',round(r['floor']*1000,3),'elapsed',round(monotonic()-start,1),flush=True)
        clips[k]=np.stack(samples)
        cues[k]=(spec['ms'],spec['events'],'Authored review. Sheet '+str(spec['sheet'])+' strip '+str(spec['block']))
    rig.native.assert_intact()
    report=dict(actor=actor,ppm=PPM[actor],clips=records,render=render,
                standing=rig.home['height'],source=rig.native.controls['origin'],score=profile)
    save(m/stage/actor,actor,rig.parent,rig.axes,clips,cues,profile['archive'],
         'Independent reaction studies. Rigid inherited head. No live binding.')
    (folder/('report.json' if render else 'audit.json')).write_text(encode(report)+'\n')


if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('actor')
    p.add_argument('stage')
    p.add_argument('--render',action='store_true')
    build(**vars(p.parse_args()))
