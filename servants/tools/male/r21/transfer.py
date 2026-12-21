"""Rest-relative Vault guide constraints for standard male suits.
Offset in character metres. Preserve the target rig, sockets and weapon models.
"""
import numpy as np
from rig import A,rot,unit,align,hands
from arms import weapon,pistols,attach,bore,length,back,between
import wipe9
from r16.handoff import handoff,carry

# Brow clearance, lateral gun clearance, swing around thigh, cuff lift
CLEAR={
 'Metal': (.031,.029,.055,.016),
 'Jacket':(.008,.005,.022,.003),
 'Leather':(.019,.014,.033,.010),
 'Combat':(.026,.022,.038,.014),
}

def wipe(q,w,i):
    gap,side,_,lift=CLEAR[q.name]
    # Same marker constraints, not the Vault sleeve weights or posed geometry.
    # Preserve the target weapon's entry pose on the two loop keys.
    wipe9.pose(q,i)
    reach=[0,.62,1,1,1,1,1,.78,.3,.1][i]
    p=q.p.copy()
    # Use the marker bend plane, open it a little for the gauntlet.
    goal=p[11]+A([-.012,gap,lift])*reach
    pole=p[10]+A([-.013,gap+.006,-lift*2])*reach
    q.limb(9,goal,pole,np.eye(3))
    roll=align(p[11]-p[10],q.p[11]-q.p[10])
    q.mount(9,roll@q.frames[9],q.shapes[9])
    # The old arm locked the grip to a point in the air. Follow the
    # weight shift with the loaded shoulder and guide pitch excursion.
    strength=[0,.31,.70,.90,1,1,.85,.45,.20,.05][i]
    aim=A([.36,-.053,.843])+strength*A([side,.059,.017])
    q.d[4]=q.d[4]@rot(z=3.4*strength);q.chain(4,5)
    attach(q,w,aim,-59+13.6*strength,0,side=q.p[5]+[.49,-.63,-.77],bank=-3.1*strength)
    # Lock the digit wrap throughout the wipe. The contact search can
    # switch thumb posture midway through this otherwise continuous hold.
    _,handle,F=q.prop
    rake=-12 if q.name in ("Leather","Combat") else -16
    frame=F@rot(-17)@rot(z=rake+5*strength)
    grip=q.grasp(5,handle,frame,"trigger",q.p[5]+[.34+.12*strength,-.56,-.68])
    assert np.linalg.norm(grip-handle)<1e-6
    q.settle()
    wipe9.roll_arm(q,i)

def sling(q,i):
    # Guide gait and medial rail reference. Resolve the grip against the
    # target palm size and its own receiver (a different prop from Vault).
    _,_,space,lift=CLEAR[q.name]
    carry(q,i)
    w,_,F=q.prop
    hand=q.notes['grip']+[space,0,lift]
    grip=q.grasp(5,hand,F@rot(-90)@rot(z=-9),'catch',q.p[5]+[.30,-.50,-.78])
    pivot=grip-F@A([0,.052,bore[w]-.018])
    q.prop=(w,pivot,F)
    q.notes.update(grip=grip,muzzle=pivot+F@A([0,length[w],bore[w]]),butt=pivot+F@A([0,-back[w],bore[w]]))

def stop(q,w,k,i):
    phase=int(k[4:])
    weapon(q,w,'Walk',phase)
    sling(q,phase)
    q.settle()
    a,ad,(_,pos,F)=q.p.copy(),q.d.copy(),q.prop
    weapon(q,w,'Idle',0);q.settle()
    b,bd,(_,dst,G)=q.p.copy(),q.d.copy(),q.prop
    weapon(q,w,k,i)
    q.notes={};q.sockets={};q.frames={};q.stock=None
    handoff(q,i,phase,a,ad,b,bd,pos,F,dst,G)
    _,p,T=q.prop
    # Sweep outboard and forward before bringing the off hand in.
    _,_,room,_=CLEAR[q.name]
    reach=max(0.,-pos[1]-.06)
    motion=A([room*.14,room+reach*.64,.012])*[.44,1.,.65,.25][i]
    if i==1:
        q.d[8]=rot(z=-14.)@q.d[8];q.chain(8,9)
    before=p.copy();p+=motion
    for _ in range(10):
        for j,rel in [(9,[0,.403,bore[w]-.031]),(5,[0,.052,bore[w]-.018] if i<2 else [0,0,0])]:
            if (j==9 and i==0) or (j==5 and i==2):continue
            off=q.frames[j]@hands.spec(q.name,1 if j==5 else -1,q.shapes[j])[1]
            ray=p+T@rel-off-q.p[j]
            p-=unit(ray)*max(0,np.linalg.norm(ray)-sum(q.L[j:j+2])+.016)
    motion=p-before
    q.notes["muzzle"]+=motion;q.notes["butt"]+=motion
    if i==2:q.limb(5,q.p[7]+motion,q.p[6],q.d[7])
    # During the accelerated catch, roll the palm around the rail and
    # let the bent elbow lead. Avoid loading a hyperflexed wrist.
    if i==1:
        q.frames[5]=T@rot(-90)@rot(z=16)
        q.p[6]+=A([.016,0,.182 if phase in (1,2,3,4) else .113])
    if i==0:
        goal=q.p[11]*.965+q.p[9]*.035
        q.limb(9,goal,q.p[10]+[-.09,-.03,.01],q.d[11])
    # Registered distance from bore to each contact, target hand dimensions.
    for j,pt in [(5,[0,.052,bore[w]-.018] if i<2 else [0,0,0]),(9,[0,.403,bore[w]-.031])]:
        if (j==9 and not i) or (j==5 and i==2):
            q.sockets.pop(j,None)
            if j==5:q.notes.pop('grip',None)
            continue
        goal=p+T@pt
        actual=q.grasp(j,goal,q.frames[j],q.shapes[j],q.p[j+1]+(A([-.16,.055,0]) if j==9 and i==1 else [0,0,0]))
        if j==5:q.notes.update(grip=actual)
        else:q.notes.update(mount=goal,support=actual)

def changed(w,k,i):
    return (w in pistols and k=='Idle' and 0<i<10 or
            w=='huntingRifle' and (k=='Walk' or k.startswith('Stop') or k=='Equip' and i>=3))

def apply(q,w,k,i):
    weapon(q,w,k,i)
    if changed(w,k,i):
        if w in pistols:
            q.rest();q.tag=w+'/Idle'+str(i);q.take='Idle'+str(i)
            wipe(q,w,i)
        elif k=='Walk':sling(q,i)
        elif k.startswith('Stop'):stop(q,w,k,i)
        elif k=='Equip':
            t=(i-2)/3
            palm=between(q.d[11]@rot(-90),rot(-3,0,71)@rot(-90)@rot(z=-70),t)
            wrist=(1-t)*q.p[11]+t*A([-.144,.239,1.077])+[0,.041,-.044]
            q.limb(9,wrist,q.p[9]+[-.41,-.13,-.72],np.eye(3))
            q.mount(9,palm,'scoop')
    q.settle()
