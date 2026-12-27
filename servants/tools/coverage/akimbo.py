"""18-key unarmed idle on the accepted female rig, actor strip 133-0.

One hand settles first. Shoulders look to each side over the planted
hips. All wrist targets are relative to the pelvis. Lock the two boots.
"""
import argparse
from pathlib import Path
import numpy as np
from native_reactions import Body,placement
from native_transfer import digest_bytes
from workwear_motion import camera
from rig import align,unit
from action_bake import pack,valid
from banks_io import HEADINGS
from tracks import encode,digest,file_hash
from native_export import save

# Left reach, right reach, chest yaw, rib roll, and vertical settle in cm.
# These are discrete poses. No inbetween keys or direction changes.
KEYS=[
 (0,0,0,0,0),(.08,.42,-1,1,.18),(.44,.83,0,2,.52),(.83,1,1,1,.8),
 (1,1,3,1,.8),(1,1,5,0,.8),(1,1,8,-1,.8),(1,1,10,-2,.8),
 (1,1,10,-2,.8),(1,1,5,-1,.8),(1,1,0,0,.8),(1,1,-7,1,.8),
 (1,1,-10,2,.8),(1,1,-9,2,.8),(.92,1,-4,1,.7),(.59,.83,-2,1,.55),
 (.16,.39,-1,0,.25),(0,0,0,0,0)]
CLOCK={'ms':[115]*18,'source':'A02 survey exposure inferred. No time in original strip.',
       'events':{'3':'first hand','4':'both contacts','15':'release'}}


def pose(r,i):
    r.reset()
    left,right,yaw,roll,dz=KEYS[i]
    if i in (0,17):
        r.locked=list(r.native.feet)
        return r.m
    r.m[:,2,3]-=dz*.01
    r.turn('chest',(-.36*yaw,roll,yaw*1.35))
    for s,w,sign in [('.L',left,-1),('.R',right,1)]:
        r.plant('thigh'+s,'shin'+s,'boot'+s,np.array([sign*.19,.92,-.32]))
        a='upper'+s;b='forearm'+s;c='palm'+s
        start=r.rest[r.names.index(c)]
        contact=r.at('pelvis')+np.array([.207*sign,.056,.237])
        target=start*(1-w)+contact*w+np.array([.064*sign,.098,.007])*np.sin(np.pi*w)
        pole=np.array([sign,-.08,.49])
        r.plant(a,b,c,pole,target-start)
        # Carry the attached sleeve with its native shoulder pivot.
        ij,ia=map(r.names.index,('sleeve'+s,a))
        r.m[ij]=r.m[ia]
        tip='fingers'+s
        original=r.at(tip)-r.at(c)
        direction=unit(original)*(1-w)+np.array([-.51*sign,.771,-.415])*w
        ids=r.descendants(c)
        r.m[ids]=placement(r.at(c),align(unit(original),unit(direction))) @ r.m[ids]
        r.turn(tip,(0,-sign*19*w,0));r.turn('tips'+s,(0,-sign*21*w,0))
    return r.m


def produce(args,actor):
    r=Body(args.root,'VaultFemale')
    q=r.native
    cam=camera(q) if actor=='Workwear' else q.camera()
    cam.ppm=153
    tex=digest_bytes(cam.tex)
    out=args.folder/actor;src=args.masters/actor
    for d in (out,src):d.mkdir(parents=True,exist_ok=True)
    order=args.pick or list(range(len(KEYS)))
    idx=out/'free-Survey.json'
    sig=digest([file_hash(Path(__file__)),actor,tex,q.manifest(),order])
    if valid(idx,sig,out):return
    cells=[];rows=[];stats=[];mats=[]
    for i in order:
        m=pose(r,i)
        full,trace=r.sample(m)
        stats.append(dict(trace,key=i,head=(m[q.h] @ q.base).tolist()))
        mats.append(m.copy())
        row=[]
        for d,((im,x,y),(sha,u,v)) in enumerate(cam.render(full,22.5)):
            shadow=dict(origin=[u,v],ppm=76.5)
            cell=dict(origin=[x,y],ppm=153,view=HEADINGS[d],shadow=shadow)
            cells.extend([(cell,im),(shadow,sha)]);row.append(cell)
        rows.append(row)
        print(actor,i,sum(trace['crossings'].values()),round(max(trace['drift_mm'].values()),3),flush=True)
    q.assert_intact()
    assert digest_bytes(cam.tex)==tex
    page=pack(out/('free-Survey-'+sig[:12]+'.webp'),cells)
    info=dict(actor=actor,key='free/Survey',frames=rows,reference='133-0',partial=bool(args.pick),sampled=order,
              head_local=max(s['local'] for s in stats),head_raster=max(s['raster'] for s in stats),
              samples=stats,clock=CLOCK,guard=q.manifest(),albedo=tex,minimum=min(s['floor'] for s in stats),
              revision=digest([KEYS,tex,order]),signature=sig,atlas=page)
    save(src,actor,r.parent,r.axes,dict(Survey=np.array(mats)),
         dict(Survey=([CLOCK['ms'][i] for i in order],CLOCK['events'],CLOCK['source'])),
         q.manifest(),'Independent female control rig. Rest coordinates belong to this actor alone.')
    (src/'Survey.json').write_text(encode(dict(scores=KEYS,clock=CLOCK,keys=order,checks=stats)))
    idx.write_text(encode(info)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ['root','folder','masters']:p.add_argument(k,type=Path)
    p.add_argument('actors',nargs='+',choices=['VaultFemale','Workwear'])
    p.add_argument('--pick',type=int,nargs='+')
    a=p.parse_args()
    for actor in a.actors:produce(a,actor)
