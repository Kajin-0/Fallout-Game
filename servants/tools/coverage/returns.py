"""Registered rifle draw and separate firearm lowering exposures.

The source establishes a different elbow and stock arc on the way down.
Each actor keeps its own knees, hip, chest and head from the registered
return, and its exact carry. The ordinary shot clock remains in male.js.
"""
from pathlib import Path
import argparse
import numpy as np

from arms import attach
from gestures import expose,collect,finish
from melee import loose,raise_girdle,distribute_twist
from control_audit import contacts
from tracks import LockedRig,load_takes,revision,write_takes,encode
from armed import FITTED
from weapon_draw import keyframe,sample

# Sheet, SMG return, rifle return, SMG columns. 143 is an analogy.
MARKS={'Vault':(142,73,82,4),'Combat':(134,67,76,3),'Metal':(138,68,77,2),
       'Leather':(135,68,77,2),'Jacket':(137,67,76,3),'T51b':(143,66,75,3)}
# Keep a loaded leading leg before bringing the heel back under the belt.
# Columns define body source, trigger, muzzle pitch, yaw and off-hand socket.
LONG=[
 (4,.311,.113,.984,-6,9,.39),
 (3,.302,.171,.996,-13,20,.385),
 (2,.279,.208,1.044,-12,36,.376),
 (1,.255,.224,1.065,-7,57,.377)]
PLATE=[
 (4,.366,.449,1.186,-7,12,.348),
 (3,.355,.446,1.149,-15,23,.344),
 (2,.332,.432,1.135,-10,36,.366),
 (1,.317,.393,1.149,-4,46,.371)]
SHORT=[
 (2,.438,.574,1.175,-18,10,(-.367,-.303,1.014)),
 (1,.417,.215,.978,-45,4,(-.339,-.092,.938)),
 (0,.371,-.108,.856,-66,-14,(-.325,.037,.914))]


def unsling(q,db):
    # The left glove receives the fore-end after the stock clears the
    # right pauldron. The final key is the actual two-handed ready pose.
    name='huntingRifle'
    row=dict(stow=[7,6,5,4,None,2,1,0,None,None],ms=[48]*10,
             hold={'4':[.412,-.178,1.907,216,6,0],'8':[.385,.242,1.155,23,51,0]},
             off={'4':[-.37,.252,1.138],'8':[-.185,.512,1.226]},
             torso={'4':[2.,-6.],'8':[-5.,-21.]},
             events={'1':'reach','4':'grip','6':'clear','9':'seat'})
    frames=[]
    for i,j in enumerate(row['stow']):
        event=row['events'].get(str(i))
        if j is not None:
            cell=sample(q,db,name+'/Unequip',j,48,event)
        elif i==9:cell=sample(q,db,name+'/Idle',0,48,event)
        else:
            cell=keyframe(q,db,name,'free/Idle',0,row,i,FITTED['T51b'])
        frames.append(cell)
    t=collect(frames,'T51b shoulder draw from 143-71')
    distribute_twist(q,t)
    t.pose[-1]=db[name+'/Idle'].pose[0]
    assert all((i>=4)==bool(m['prop']) for i,m in enumerate(t.meta))
    return t,row


def lower(q,db,family,*,reference=None,custom=None):
    sheet,sm,rifle,n=reference or MARKS[q.name]
    long=family=='huntingRifle'
    plated=q.name=='T51b'
    block=rifle if long else sm
    plan=(PLATE if plated else LONG) if long else SHORT[:n-1]
    if custom is not None:plan=custom
    count=(6 if sheet in (142,139) else 5) if long else n
    ms=(340 if long else 272)/count
    rows=[]
    def original(k):
        return family+'/'+k
    for i,frame in enumerate(plan):
        index,x,y,z,pitch,yaw,contact=frame
        k=original('Raise')
        base,info=db[k][index]
        q.restore(k,index,base,info)
        q.stored=None;q.toss=0;q.previous_elbow=None;q.elbow_marks={}
        q.tag=family+'Lower'+str(i)
        q.notes={};q.prop=None;q.stock=None
        if long:
            # Undo only the raise-specific shoulder protraction. Solve both
            # constraints against the same rigid receiver and support rail.
            for j in (4,8):
                q.d[j]=q.d[1].copy()
                q.chain(j,j+1)
            attach(q,family,np.array([x,y,z]),pitch,yaw,True,contact)
        else:
            delta=np.array([.074,.024,.107]) if plated else np.zeros(3)
            if n==2:
                x,y,z,pitch=.408,.398,1.101,-31
            grip=np.array([x,y,z])+delta
            raise_girdle(q,5,grip)
            attach(q,family,grip,pitch,yaw,side=q.p[5]+[.58,-.52,-.69])
            off=np.array(contact)+delta*[-1,1,1]
            loose(q,9,off,FITTED.get(q.name,dict(elbow=.47,roll=0.)))
        finish(q,[5,9])
        pose,parameters=expose(q,ms,'lower' if not i else None)
        pose[:4]=base[:4];pose[12:]=base[12:]
        rows.append((pose,parameters))
    for i in range(len(plan),count):
        rows.append(sample(q,db,original('Idle'),0,ms,'carry' if i==len(plan) else None))
    t=collect(rows,'Lower '+family+' '+str(sheet)+'-'+str(block))
    distribute_twist(q,t)
    for i in range(len(plan),count):
        t.pose[i]=db[original('Idle')].pose[0]
    return t,dict(cues=plan,events={'0':'lower',str(len(plan)):'carry'},ms=[ms]*count)


def build(root,prior,out,name):
    q=LockedRig(root,name)
    db=load_takes(root/('heavy-v5' if name=='T51b' else 'collection-5')/name)
    sheet,sm,rifle,n=MARKS[name]
    actions={};entries={}
    def store(key,b,t,row):
        logs=[]
        for i,(m,info) in enumerate(t):
            q.restore(key,i,m,info)
            logs.append(contacts(q,info))
        peak=max((max(r.values(),default=0.) for r in logs))
        print(name,key,len(t),'grip mm',peak,flush=True)
        if peak>10:raise ValueError((key,logs))
        actions[key]=t
        entries[key]=dict(mode='fitted return',revision=revision(t),original=[sheet,b],
          clock=dict(ms=row['ms'],events=row['events'],reference_ms=None),score=row,contacts=logs)
    if name=='T51b':
        db.update(load_takes(prior/name))
        store('huntingRifle/Draw',71,*unsling(q,db))
    for family,block in [('smg10',sm),('huntingRifle',rifle)]:
        store(family+'/Lower',block,*lower(q,db,family))
    dest=out/name
    if dest.exists():raise FileExistsError(dest)
    write_takes(dest,actions)
    (dest/'manifest.json').write_text(encode(dict(actor=name,entries=entries))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for arg in ('root','prior','out'):p.add_argument(arg,type=Path)
    p.add_argument('actors',choices=list(MARKS),nargs='+')
    args=p.parse_args()
    for name in args.actors:build(args.root,args.prior,args.out,name)
