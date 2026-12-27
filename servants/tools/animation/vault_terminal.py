"""Detached waist study and floor pool at the existing supine registration.

The source is immutable. A single closed seam divides a copy of the posed
suit for rendering only. Upper body, head and hands travel together with
one rigid transform after the cut. No historical identity replacement code
or destructive terminal take is evaluated.
"""
import argparse
from copy import deepcopy
from pathlib import Path
import json
import sys
from time import monotonic

import numpy as np
from scipy.spatial.transform import Rotation

from action_bake import pack,receipt
from body_motion import rigid_matrix,Take
from camera5 import basis
from gestures import expose,collect,finish
from kinetics import PARENT
from melee import loose,PROFILES
from rig import hands,rot,align
from rigid_source import check_rigid,transform
from tracks import LockedRig,load_takes,create,save_master,encode,file_hash,revision,digest
from banks_io import HEADINGS

DEATH=Path(__file__).resolve().parent.parent/'male/deaths'
sys.path.append(str(DEATH))
from fracture import Part,Ballistic,shell,rings,assemble,pool,smooth
from plates_death import Plates

CUT='body/Chopped'
STILL='body/PoolBack'


def script():
    return dict(
        source='Original Vault 142 blocks 19 and 124. Chopped heading NW inferred. One observed view.',
        pelvis=[[.008,.007,.018,2,6,4,-3,1],
                [.035,-.028,.050,-21,-7,8,3,1],
                [.052,-.052,.073,-31,-18,12,8,-3]],
        right=[[.363,-.089,1.052],[.565,-.138,1.453],[.681,-.252,1.484]],
        left=[[-.393,.043,.938],[-.503,-.209,.976],[-.529,-.264,1.003]],
        waist_m=1.112,
        fall_arms=[[.482,-.062,.228,.34,-.031,-.175],[-.438,-.075,-.321,-.325,-.04,-.048]],
        relax=[0,0,0,.07,.18,.35,.55,.82,1,1,1,1],
        # Linear and angular velocities at separation, SI. Fixed 95 ms
        # exposures here inherit the project convention, not GIF timing.
        launch=[.218,-.675,.61],spin=[1.91,-.461,.684],bounce=.11,
        fall=[0,0,0,.08,.33,.82,1.49,2.,3.28,5.05,7.,9.],
        twist=[0,0,0,1,5,13,21,30,37,41,43,43],
        settle=[[0,0]]*3+[[0,.012],[-.014,.043],[-.032,.081],[-.062,.119],
                [-.085,.136],[-.086,.137],[-.086,.138],[-.086,.138],[-.086,.138]],
        floor=[[-.037,-.356,.381,273],[.115,-.048,.259,411],[-.094,-.099,.242,140]])


def body(q,cues):
    out=[]
    for i,c in enumerate(cues['pelvis']):
        q.rest()
        q.tag=CUT+str(i)
        q.override=22.5
        q.body(*c)
        q.foot(12,.285,-.062,yaw=-13)
        q.foot(16,-.253,.083,yaw=12)
        for j,k in [(5,'right'),(9,'left')]:
            loose(q,j,np.array(cues[k][i]),PROFILES['Vault'],'open')
        q.settle()
        out.append(expose(q,95,['contact','recoil','separate'][i],ground=True))
    return collect(out,'A01 split lead-in')


def partition(q,z):
    if not 1.075<z<1.19:raise ValueError('Waist boundary outside authored range')
    s=q.source
    inside=np.ones(len(s.v),dtype=bool)
    inside[s.body]=(q.v[:,2]>=z)|(q.w[:,4:12].sum(1)>.35)
    upper=inside[q.faces].sum(1)>=2
    if s.keep[q.faces[~upper]].any():raise ValueError('Head crossing')
    flags=np.zeros(len(q.faces),dtype='i')
    flags[s.keep[q.faces].any(axis=1)]=1
    for mask in [upper,~upper]:
        borders=list(rings(q.faces[mask]))
        if len(borders)!=1:raise ValueError('Expected one waist rim')
        rim=np.unique(borders[0])
        if s.keep[rim].any() or np.abs(s.v[rim,2]-z).max()>.022:
            raise ValueError('Unexpected cut')
    return upper,flags,rim


def supplied_pose(q,old,i):
    q.restore('body/Back',i,*old[i])
    return q.p.copy(),q.d.copy()


def fall(q,old,lead,cues,i,lowids):
    # The lower part keeps its own pelvis and bone lengths. Reuse the
    # established collapse, compressing the position of only the last bounce.
    t=cues['fall'][i]
    a=min(len(old)-2,int(t))
    b=a+1
    w=t-a
    p0,r0=supplied_pose(q,old,a)
    p1,r1=supplied_pose(q,old,b)
    delta=Rotation.from_matrix(r1@r0.transpose(0,2,1)).as_rotvec()
    turns=Rotation.from_rotvec(w*delta).as_matrix()@r0
    q.restore(CUT,2,*lead[2])
    q.stored=None
    basis=rot(z=cues['twist'][i])
    q.d=basis@turns
    q.p[0]=(1-w)*p0[0]+w*p1[0]
    q.p[0,:2]+=cues['settle'][i]
    for j in range(1,20):q.chain(PARENT[j],j)
    q.tag=CUT+str(i)
    q.override=round(22.5+5.5*smooth((i-2)/6),5)
    # A body-only solve. It never queries the unused intact head for contact.
    local=np.full(len(q.source.v),-1,'i')
    local[q.source.body]=np.arange(len(q.v))
    assert (local[lowids]>=0).all()
    depth=float(q.skin()[local[lowids],2].min())
    q.p[:,2]-=depth
    q.frames={j:q.d[j+2]@rot(-90-np.degrees(hands.spec('Vault',1 if j==5 else -1,q.shapes[j])[2])) for j in (5,9)}
    return expose(q,760 if i==11 else 95,{8:'impact',11:'hold'}.get(i))


def whole(q,v,flags):
    hand,faces,colors=hands.combine(q)
    return Part(np.vstack([v,hand]),np.vstack([q.faces,faces+len(v)]).astype('i'),
                q.uv,colors,np.r_[flags,np.zeros(len(faces),'i')])


def with_hands(q,surface):
    h,f,c=hands.combine(q)
    return Part(np.vstack([surface.v,h]),np.vstack([surface.f,f+len(surface.v)]).astype('i'),
                surface.uv,np.vstack([surface.c,c]),np.r_[surface.flags,np.zeros(len(c),'i')])


def placement(rotation,translation):
    m=np.eye(4)
    m[:3,:3]=rotation
    m[:3,3]=translation
    return check_rigid(m)


def released(q,base,cues,i):
    """Free the arms as support changes. The head, neck and torso are locked."""
    q.restore(CUT,2,*base)
    q.stored=None
    mix=cues['relax'][i]
    for j,a in zip((5,9),cues['fall_arms']):
        shoulder=q.p[j].copy()
        fore=q.p[j+2]-q.p[j+1]
        wrist=(1-mix)*q.p[j+2]+mix*(shoulder+q.d[1]@a[:3])
        pole=(1-mix)*q.p[j+1]+mix*(shoulder+q.d[1]@a[3:])
        q.limb(j,wrist,pole,np.eye(3))
        frame=align(fore,q.p[j+2]-q.p[j+1])@q.frames[j]
        q.mount(j,frame,q.shapes[j])
    finish(q,[5,9])
    pose=q.matrices().copy()
    assert np.max(abs(pose[:5]-base[0][:5]))<1.e-6
    return pose


def score(q,db,cues):
    lead=body(q,cues)
    upper,flags,rim=partition(q,cues['waist_m'])
    lower=~upper
    upids=np.unique(q.faces[upper])
    lowids=np.unique(q.faces[lower])
    # Integrate against the support envelope at first contact. Check the
    # actual flexing meshes at each exposure before allowing the bake.
    flex=[released(q,lead[2],cues,i) for i in range(12)]
    q.restore(CUT,2,flex[8],lead[2][1])
    v=q.deform()
    top=with_hands(q,shell(q,v,upper,flags))
    motion=Ballistic(top,2,cues['launch'],cues['spin'],12,
                     center=.31*q.p[1]+.69*q.p[2],bounce=cues['bounce'])
    samples=list(lead)
    for i in range(3,12):
        p,row=fall(q,db['body/Back'],lead,cues,i,lowids)
        r,pos=motion.states[i]
        upper_placement=placement(r,pos-r@motion.origin)
        row['top']=upper_placement.tolist()
        row['support_phase']=cues['fall'][i]
        row['upper_source']=2
        row['upper_pose']=flex[i].tolist()
        samples.append((p,row))
    poses=collect(samples,'A01 waist separation. Lower-body transforms plus a rigid upper carrier from 2')
    supine=db['body/Supine']
    clean=Take(supine.pose.copy(),deepcopy(supine.meta),'A01 floor layer. Approved supine retained')
    clean.meta[0].update(ms=1050,event='hold')
    return {CUT:poses,STILL:clean},dict(first_hit=motion.hit,rim=len(rim),top=len(upids),bottom=len(lowids))


def floor(cues,i=None):
    if i is None:
        return assemble([p for x,y,r,seed in cues['floor'] for p in pool(x,y,r,1.45,seed)])
    if i<6:return None
    return assemble(pool(.012,.121,.285,(i-5)*.264,923)+pool(.204,-.582,.292,(i-5)*.237,511))


def scenes(q,key,t,cues):
    upper,flags,rim=partition(q,cues['waist_m'])
    upids=np.unique(q.faces[upper])
    # The compact shell keeps the original order of its referenced vertices.
    hidx=np.searchsorted(upids,q.source.head)
    assert np.array_equal(upids[hidx],q.source.head)
    upper_head=flags[upper].astype(bool)
    for i,(pose,row) in enumerate(t):
        q.restore(key,i,pose,row)
        v=q.deform()
        hm=rigid_matrix(pose,q.neutral)[3]
        record=dict(i=i)
        if key==CUT and i==2:
            top=with_hands(q,shell(q,v,upper,flags))
            launch=hm
            assert np.array_equal(top.uv,q.uv[upper])
            assert np.array_equal(upids[top.f[:len(top.uv)][upper_head]],q.faces[upper][upper_head])
        if 'top' in row:
            q.restore(CUT,i,np.asarray(row['upper_pose']),t.meta[2])
            top=with_hands(q,shell(q,q.deform(),upper,flags))
            m=check_rigid(np.array(row['top']))
            moved=top.moved(transform(top.v,m))
            bottom=shell(q,v,~upper,flags)
            hm=m@rigid_matrix(q.matrices(),q.neutral)[3]
            if np.max(abs(hm-m@launch))>1.e-6:raise ValueError('Unlocked torso')
            mask=hidx
            part=moved
            fragments=[moved,bottom]
            record.update(top_min=float(moved.v[:,2].min()),lower_min=float(bottom.v[:,2].min()),
                          top_pivot=transform(np.array(t.pose[2,2,:3,3]),m).tolist())
        else:
            part=whole(q,v,flags)
            fragments=[part]
            mask=q.source.head
        rec=v.copy()
        rec[q.source.head]=part.v[mask]
        local=q.source.audit(rec,hm)
        actor=assemble(fragments)
        rec[q.source.head]=actor.v[mask]
        raster=q.source.audit(rec,hm,raster=True)
        assert actor.flags[:len(part.uv)].sum()==flags.sum()
        record.update(local=local,raster=raster,low=float(actor.v[:,2].min()),
                      high=float(actor.v[:,2].max()),head=hm.tolist())
        yield actor,floor(cues,None if key==STILL else i),record,fragments


def draw(q,cam,key,take,cues,export=None):
    """Register real mesh poses and leave the separate floor layer stationary."""
    from surface import crossings
    meta=[]
    atlas=[]
    frames=[]
    for actor,puddle,row,parts in scenes(q,key,take,cues):
        i=row['i']
        elev=take.meta[i]['elevation']
        if export:export(key,i,parts,puddle,row)
        row['crossings']=0
        if len(parts)>1:
            a,b=parts
            row['crossings']=int(np.count_nonzero(crossings(a.v[a.f],b.v[b.f])>=0))
            if row['crossings']:raise ValueError(('Crossing',i,row['crossings']))
            if i>=9 and abs(row['top_min'])>.005:raise ValueError('Upper surface not settled')
        if row['low']<-.005:raise ValueError('Ground penetration')
        views=cam.render(actor,elev)
        shade=cam.shadows(actor,elev)
        under=cam.render(puddle,elev) if puddle else [None]*6
        if puddle is not None:
            row['floor_bounds_m']=[float(puddle.v[:,2].min()),float(puddle.v[:,2].max())]
        cells=[]
        for d,((im,x,y),(sh,u,v),ground) in enumerate(zip(views,shade,under,strict=True)):
            plate=dict(origin=[x,y],ppm=cam.ppm,joints={},view=HEADINGS[d])
            plate['shadow']=dict(origin=[u,v],ppm=127.5*.58)
            atlas.extend([(plate,im),(plate['shadow'],sh)])
            if ground:
                stain,gx,gy=ground
                plate['floor']=dict(origin=[gx,gy],ppm=cam.ppm)
                atlas.append((plate['floor'],stain))
            cells.append(plate)
        frames.append(cells)
        meta.append(row)
    return dict(frames=frames,samples=meta,head_local=max(r['local'] for r in meta),
                head_raster=max(r['raster'] for r in meta),minimum=min(r['low'] for r in meta)),atlas


def build(root,stage):
    start=monotonic()
    m=root/'masters'
    folder=m/stage/'Vault'
    dest=root/'bakes'/stage/'Vault'
    folder.mkdir(parents=True,exist_ok=True)
    dest.mkdir(parents=True,exist_ok=True)
    controls=create(m/('edits-'+stage)/'terminal.json',script())
    q=LockedRig(m,'Vault')
    base=load_takes(m/'actions-v9/Vault')
    tracks,notes=score(q,base,controls)
    save_master(q,folder,{},tracks,dict(cues=controls,physics=notes),tracks,{},start)
    db=load_takes(folder)
    entries=json.loads((folder/'manifest.json').read_text())['entries']
    cam=Plates(q)
    sig=receipt(q,cam.b)
    sig['terminal']={p.name:file_hash(p) for p in
        [Path(__file__),DEATH/'fracture.py',DEATH/'plates_death.py',DEATH/'performance.py']}
    for k,t in db.items():
        name=k.replace('/','-')
        r=revision(t)
        assert r==entries[k]['revision']
        token=digest([sig,controls,k,r])
        data,atlas=draw(q,cam,k,t,controls)
        page=pack(dest/(name+'-'+token[:12]+'.webp'),atlas)
        data.update(signature=token,actor=q.name,key=k,revision=r,atlas=page,
                    clock=entries[k]['clock'],verification=sig)
        (dest/(name+'.json')).write_text(encode(data)+'\n')
        print(k,len(t)*6,round(data['minimum'],7),data['head_local'],data['head_raster'],
              round(monotonic()-start,2),flush=True)
    q.audit()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('stage')
    a=p.parse_args()
    build(a.root,a.stage)
