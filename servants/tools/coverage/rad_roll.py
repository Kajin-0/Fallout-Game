"""Bind the approved adult's appendages to the registered eight-key fall.

All inputs come from the Shift14 Rest extraction and the Build 33 reference
constants. No historical code, modifier or shape animation is evaluated.
The cephalothorax owns a single rigid placement. Limb controls, spline
weights and contact offsets never see its protected vertices.
"""
import argparse,json,sys,hashlib
from pathlib import Path
import numpy as np
from rigid_source import fingerprint,transform,check_rigid
from rad_guides import profiles,pose_spline,smooth,collect
from tracks import file_hash,encode

SOURCE='f2cea9020e6ae796863dc31977f4c7601753d72c885db1d75863a56e8554ea2c'
HISTORY='1ac3ab37275c5f2394b9bac46ed93409433021d1d44c907e4485d0d67fc2a7a8'
# Registered historical shoulder, tail and pad socket motion. Rear-up
# and roll are separate phases. The rig has no facial or jaw channels.
def controls(i):
    if not 0<=i<8:raise IndexError(i)
    if i<4:
        u=(i+1)/4
        return dict(pitch=-.92*float(smooth(u)),roll=0.,claw=[.28*u,0,.18*u],
                    pad=.16*u,shift=0.,stretch=.5*u,fold=0.,strength=.7*u,
                    tail=[0,0],pivot=[0,.45,.06])
    u=float(smooth((i-3)*.25))
    return dict(pitch=-.8*(1-u),roll=(np.pi+.14)*u,
                claw=[.22*(1-u)-.18*u,.18*u,-.14*u],
                pad=.14*u,shift=-.24*u,stretch=0.,fold=.65*u,strength=.9*u,
                tail=[.18*u,-.24*u],pivot=[0,.4,.14])


def anchor(c):
    def swivel(a,b,x,y,t):
        m=np.eye(4)
        m[a,a]=m[b,b]=np.cos(t)
        m[b,a]=np.sin(t);m[a,b]=-np.sin(t)
        m[[a,b],3]=[x,y]-m[np.ix_([a,b],[a,b])] @ [x,y]
        return m
    swap=np.diag([-1.,-1.,1.,1.])
    return check_rigid(swap @ swivel(0,2,0,.24,c['roll']) @ swivel(1,2,*c['pivot'][1:],c['pitch']) @ swap)


def feature(v,faces):
    x,y,z=v.T
    # Enclose the entire central facial plate, mouthparts and ocelli.
    # Extend into the rigid shell behind the pedipalps.
    # The registered anterior claws overlap the central x band beyond
    # +.60 m. Both jaws terminate at +.580 m inside x = ±.17 m.
    guard=(np.abs(x)<.198)&(y>-.042)&(y<.597)&(z<.60)
    for _ in range(3):guard[faces[guard[faces].any(1)]]=True
    assert guard.sum()>8000 and y[guard].max()>.2
    guard.flags.writeable=False
    return guard


def appendages(world,j,config,ctl,base):
    rest=world*np.array([-1.,-1.,1.])
    x,y,z=rest.T
    # The accepted rearing keys raise the entire carapace first.
    # The extended tail then flexes about its rear attachment.
    roll=ctl['roll']!=0
    out=rest.copy() if roll else transform(world,base)*[-1.,-1.,1.]
    w=np.abs(x);sign=np.sign(x)
    if j:
        leg=smooth((w-.175)/.17)
    else:
        leg=smooth((w-.165)/.147)*((y>-.019)&(z<.41))
        leg*=np.where(y>.30,smooth((w-.115)/.205),1.)
        claw=np.maximum(smooth((w-.208)/.12),smooth((-y-.59)/.041))*smooth((-y-.09)/.15)
        tail=smooth((y-.43)/.32+(z-.35)*1.65)*smooth((z-.27)/.24+smooth((y-.5)/.33))
        ext,fold=ctl['stretch'],ctl['fold']
        target=((1-ext-fold)*config['theta']+ext*config['STRETCH_BACK']+
                fold*config['CROUCH_TUCK'])
        shape,weight=pose_spline(rest,config,target,ctl['strength'])
        # A chain of local tail cross sections, then the lateral tuck.
        out[:,1:]+=(shape[:,1:]-out[:,1:])*weight[:,None]
        out[:,0]+=tail*ctl['tail'][0]
        out[:,2]+=tail*ctl['tail'][1]
        out+=claw[:,None]*np.c_[sign,np.ones((len(sign),2))]*ctl['claw']
    feet=leg*smooth((.285-z)/.24)
    out[:,0]+=leg*sign*ctl['shift']
    if j or ctl['roll']:out[:,2]+=feet*ctl['pad']
    posed=transform(out*[-1.,-1.,1.],base) if roll else out*[-1.,-1.,1.]
    # Registered plane for folded tail and extremities. The rigid shell
    # is elevated as a unit if it would cross this plane.
    if ctl['roll']:
        posed[:,2]=np.where(posed[:,2]<.02,.02+(posed[:,2]-.02)*.22,posed[:,2])
    posed[:,2]=np.maximum(.015,posed[:,2])
    return posed


def export(folder,dest,select):
    dest.mkdir(parents=True,exist_ok=False)
    path=folder/'render_rad3d.py'
    info=json.loads((folder/'rest.json').read_bytes())
    assert file_hash(path)==HISTORY and info['sha256']==SOURCE
    cfg=profiles(path)
    cfg['theta']=np.arctan2(np.gradient(cfg['ZC']),np.gradient(cfg['YC']))
    rest,parents,*_=collect(folder,cfg)
    assert len(rest)==31
    models=[];guard=None
    for j,it in enumerate(info['parts'].values()):
        with np.load(folder/('rest%d.npz'%j)) as a:
            for k,h in it['buffers'].items():assert fingerprint(a[k])==h
            v=a['v'].astype('d')
            if not j:guard=feature(v,a['faces'])
            models.append(v)
    assert np.array_equal(models[0][guard],models[0].astype('f')[guard])
    protected=models[0][guard].copy()
    protected.flags.writeable=False
    np.save(dest/'guard.npy',guard)
    states={}
    for i in select:
        ctl=controls(i)
        mat=anchor(ctl)
        head=transform(protected,mat)
        shared=max(0.,.015-head[:,2].min())
        mat[2,3]+=shared
        head[:,2]+=shared
        rows=[]
        for j,v in enumerate(models):
            if j:posed=appendages(v,j,cfg,ctl,mat)
            else:
                posed=np.empty_like(v)
                posed[guard]=head
                posed[~guard]=appendages(v[~guard],j,cfg,ctl,mat)
            rows.append(posed)
        dz=.014-min(row[:,2].min() for row in rows)
        mat[2,3]+=dz
        vertices={}
        for j,posed in enumerate(rows):
            posed[:,2]+=dz
            vertices[str(j)]=posed.astype('f')
        def diff(v):
            actual=(v[guard]-mat[:3,3]) @ mat[:3,:3]
            return float(np.linalg.norm(actual-protected,axis=1).max())
        local,raster=diff(rows[0]),diff(vertices['0'])
        assert local<1e-10 and raster<5e-7
        file=dest/f'{i}.npz'
        np.savez(file,**vertices)
        states[i]=dict(sha256=file_hash(file),joints=ctl,matrix=mat.tolist(),head_local=local,
                       head_raster=raster,base_shift=shared,ground=dz)
        print(i,round(shared,5),round(dz,5),raster,flush=True)
    record=dict(source=info,vertices=[len(v) for v in models],guard=fingerprint(guard),
                region=int(guard.sum()),rest=fingerprint(protected),heading='NW, others inferred',
                clocks=dict(prone=40,terminal=50),script=file_hash(Path(__file__)),history=HISTORY,
                controls={k:dict(origin=list(v),parent=parents[k]) for k,v in rest.items()},states=states)
    (dest/'fall.json').write_text(encode(record)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('select',nargs='*',type=int)
    a=p.parse_args()
    export(a.folder,a.dest,a.select or range(8))
