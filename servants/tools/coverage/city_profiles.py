"""Read-only city registrations. Transfer the acting, keep each native bind.

The display proxies have not been recovered. This is a full-density review
path only. Leave the approved city pages untouched until registration can
be proven against each deployed wardrobe.
"""
from pathlib import Path
import argparse
import ctypes as C
import os,json,time
import numpy as np
from scipy.sparse import csr_matrix
from native_transfer import project_records,indices,prop_model,shift,aligned
from tracks import digest,encode,revision,file_hash
from action_bake import pack,valid
from banks_io import HEADINGS
from body_motion import rigid_matrix
from city_study import City,verify_pose,camera
from native_body import dual
from rigid_source import transform,fingerprint,check_rigid
from rig import unit

SHEETS={'Primitive':141,'PrimitiveFemale':130,'LongHair':107}
GROUND={'body/Back':12,'body/Forward':13,'body/RiseChest':16,'body/RiseBack':17}
PRIMITIVE={**GROUND,'body/Climb':2,'free/Use':3,'free/Pickup':4,'free/Dodge':5,
           'free/Hit1':6,'free/Hit2':7,'free/Punch':8,'free/Kick':9,'free/Throw':10,'free/Run':11,
           'spear/Idle':18,'spear/Walk':19,'spear/Equip':20,'spear/Unequip':21,'spear/Dodge':22,
           'spear/Thrust':23,'spear/Throw':24}
LONG={'free/Pickup':2,'free/Use':3,'free/Dodge':4,'free/Hit1':5,'free/Hit2':6,'free/Punch':7,
      'free/Kick':8,'free/Run':9,'body/RiseChest':10,'body/RiseBack':11,
      'body/Supine':37,'body/Prone':38}
for family,start,acts in [('knife',12,'Idle Walk Equip Unequip Dodge Thrust Slash Throw'),
                           ('pistol',20,'Idle Walk Equip Unequip Dodge High Low Fire'),
                           ('smg10',28,'Idle Walk Equip Unequip Dodge Raise Lower Single Fire')]:
    for i,k in enumerate(acts.split()):LONG[family+'/'+k]=start+i

PROFILE={'LongHair':LONG,'Primitive':PRIMITIVE,'PrimitiveFemale':dict(PRIMITIVE,**{'free/Use':4,'free/Pickup':3})}
LABELS=['base','chest','head']+[n+s for s in ['.L','.R'] for n in ['hip','knee','ankle','shoulder','elbow']]
MIRROR=[0,1,3,16,17,18,9,10,12,13,14,5,6]
MALE=MIRROR+[11,7]
FEMALE=['pelvis','chest','head']+[n+s for s in ['.L','.R'] for n in
       ['thigh','shin','boot','upper','forearm']]+['palm.L','palm.R']


class Resident(City):
    def __init__(self,old,actor,*,model=None):
        super().__init__(old,actor,model=model)
        self.label=actor
        self.cam=camera(self.actor,153)
        self.hand=np.array([limb[-1] for limb in self.limbs])
        self.params=np.vstack([self.bind,self.hand])
        self.reg=digest([fingerprint(t) for t in [self.bind,self.rest,self.hand,self.w,self.actor.faces]])
        self.weights=csr_matrix(self.w.astype('f'))
        self.points=np.ascontiguousarray(self.rest,'d')
        self.engine=C.CDLL(str(Path(os.environ['O'])/'body_skin.so')).skin_body
        self.engine.argtypes=[C.c_int]+[C.c_void_p]*6
        self.engine.restype=C.c_int

    def evaluate(self,t):
        s=self.actor
        assert all(check_rigid(m).shape==(4,4) for m in t)
        w=self.weights
        out=np.empty_like(self.points)
        inputs=(self.points,w.indptr,w.indices,w.data,dual(t),out)
        assert [a.dtype.char for a in inputs]==list('diifdd') and all(a.flags.c_contiguous for a in inputs)
        assert self.engine(len(out),*(a.ctypes.data for a in inputs))==0
        j=self.collar
        out[j]+=self.mix*(transform(self.points[j],t[2])-out[j])
        return s.assemble(out,t[2] @ self.base)

    def grip(self,p,r,row):
        hand=p[14]+unit(p[14]-p[12])*.062
        support=row.get('points',{}).get('support')
        measured=None
        if support is not None:
            goal=hand+np.array(support)-np.array(row['prop'])[:3]
            measured=float(np.linalg.norm(goal-p[13]-unit(p[13]-p[7])*.062))
        return hand,measured

    def fit(self,key,points,axes,oldroot,row):
        u=self.params
        p=np.empty_like(u)
        r=axes[:13].copy()
        ratio=(u[0,2]-u[10,2])/(oldroot[0,2]-oldroot[10,2])
        p[0]=u[0]+ratio*(points[0]-oldroot[0])
        links=[]
        def child(parent,j):
            p[j]=p[parent]+r[parent] @ (u[j]-u[parent])
            links.append(abs(np.linalg.norm(p[j]-p[parent])-np.linalg.norm(u[j]-u[parent])))
        def chain(j,k):
            r[j]=aligned(axes[j],u[k]-u[j],points[k]-points[j])
            child(j,k)
        child(0,1);child(1,2)
        for side,j in enumerate((3,8)):
            child(0,j);chain(j,j+1);chain(j+1,j+2)
            child(1,j+3);chain(j+3,j+4);chain(j+4,13+side)
        prop=None;measured=None
        if row.get('prop') is not None:
            packed=np.array(row['prop'])
            R=packed[3:].reshape(3,3)
            mesh,faces,color=prop_model(key.split('/')[0])
            hand,measured=self.grip(p,r,row)
            prop=(mesh @ R.T+hand,faces,color)
        m=np.stack([shift(pos,turn,pivot)for pos,turn,pivot in zip(p,r,u)])
        full=self.evaluate(m)
        delta=0. if key in ('body/Climb','free/Run') else -float(full[:,2].min())
        delta=max(delta,-float(full[:,2].min()))
        full[:,2]+=delta;m[:,2,3]+=delta
        if prop is not None:prop[0][:,2]+=delta
        report=verify_pose(self.actor,full,m[2] @ self.base,self.seam)
        report.update(links_m=float(max(links)),support_proxy_m=measured,offset=delta)
        return full,prop,m,report


def inputs(a,profile,key,records,grid):
    clip=records[key]
    if profile.label=='PrimitiveFemale':
        path=a.female/'VaultFemale'/key.replace('/','-')
        with np.load(path.with_suffix('.npz')) as data:
            ix=[data['names'].tolist().index(n) for n in FEMALE]
            rest=data['anchors'][ix]
            transforms=data['pose'][:,ix]
        source=json.loads(path.with_suffix('.json').read_bytes())
        assert source['revision']==revision(clip)
        order=indices(key,len(transforms),grid)
        for i in order:
            t=transforms[i];j=source['sampled'][i]
            yield j,rest,np.einsum('ijk,ik->ij',t[:,:3,:3],rest)+t[:,:3,3],t[:,:3,:3],clip[j][1]
    else:
        with np.load(a.root/'registered/Vault.npz') as d:base=d['zero'].astype('d')
        for i in indices(key,len(clip),grid):
            m,row=clip[i]
            axes=rigid_matrix(m,base)
            yield i,base[MALE,:3,3],m[MALE,:3,3],axes[MALE,:3,:3],row


def build(a,c,k,info,refs,*,reference=None,provider=inputs):
    start=time.monotonic()
    records,clocks,sources=info
    label=c.label;stem=k.replace('/','-');ref=reference or f'{SHEETS[label]}-{PROFILE[label][k]}'
    grid=refs[ref]
    requests=list(provider(a,c,k,records,grid))
    if a.pilot:requests=[requests[i] for i in sorted({0,len(requests)//2,len(requests)-1})]
    out=a.folder/label;ctrl=a.masters/label
    for dest in (out,ctrl):dest.mkdir(exist_ok=True,parents=True)
    idx=out/(stem+'.json')
    sig=digest([file_hash(Path(__file__)),c.reg,revision(records[k]),[fingerprint(v[2]) for v in requests],ref,a.pilot])
    if k.startswith(('huntingRifle/','smg10/','pistol/')):
        family=k.split('/')[0]
        sig=digest([sig,*[fingerprint(v) for v in prop_model(family)]])
    if valid(idx,sig,out):return
    samples=[];tiles=[];frames=[];poses=[]
    for i,rest,p,r,row in requests:
        full,prop,mat,proof=c.fit(k,p,r,rest,row)
        poses.append(mat)
        el=row.get('elevation',22.5)
        samples.append(dict(proof,source_key=i,tilt=el))
        assert proof['links_m']<1e-8
        cells=[]
        for j,((actor,x,y),(ground,u,v)) in enumerate(c.cam.render(full,el,prop)):
            shadow=dict(origin=[u,v],ppm=c.cam.ppm/2)
            cell=dict(origin=[x,y],ppm=c.cam.ppm,view=HEADINGS[j],shadow=shadow)
            cells.append(cell);tiles.extend([(cell,actor),(shadow,ground)])
        frames.append(cells)
    order=[v[0] for v in requests]
    clock=clocks[k];ms=clock.get('ms',[])
    trace=dict(actor=label,key=k,reference=ref,source=sources[k],parent=revision(records[k]),
               costume=c.reg,guide='native 133' if label=='PrimitiveFemale' else 'Vault 142',signature=sig,
               reference_cells=grid['cols'],sampled=order,revision=digest([sig,order]),guard=c.actor.manifest(),
               clock=dict(ms=[ms[j] if j<len(ms) else 95 for j in order],source='Project cadence on discrete transfer keys'),
               samples=samples,head_local=max(v['local'] for v in samples),
               head_raster=max(v['raster'] for v in samples),minimum=min(v['floor'] for v in samples),partial=a.pilot,
               availability='Full-density study. Gameplay proxy not established.')
    if reference:
        trace['availability']='Reproduced city display copy. Requires route and visual checks.'
        trace['clock']['events']={str(order.index(int(i))):mark for i,mark in clock.get('events',{}).items()
                                  if int(i) in order}
    page=pack(out/(stem+'-'+sig[:12]+'.webp'),tiles,4096)
    np.savez_compressed(ctrl/(stem+'.npz'),pose=np.stack(poses),names=LABELS,bind=c.bind,base=c.base,
                        head=np.stack([s['matrix'] for s in samples]))
    (ctrl/(stem+'.json')).write_text(encode(trace)+'\n')
    idx.write_text(encode(dict(trace,frames=frames,atlas=page))+'\n')
    print(label,k,len(poses),'keys',round(trace['head_raster']*1e6,4),'microns',round(time.monotonic()-start,2),'s',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for tag in ['root','folder','masters']:p.add_argument(tag,type=Path)
    p.add_argument('actors',nargs='+',choices=list(PROFILE))
    p.add_argument('--pilot',action='store_true')
    p.add_argument('--keys',nargs='+')
    for tag in ['prior','reference','female']:p.add_argument('--'+tag,type=Path,required=True)
    a=p.parse_args()
    refs=json.loads(a.reference.read_bytes())['blocks']
    bank=project_records(a.root,a.prior)
    for name in a.actors:
        city=Resident(a.root.parent,name)
        for k in a.keys or PROFILE[name]:
            if k in PROFILE[name]:build(a,city,k,bank,refs)
        city.actor.assert_intact()
