"""Body-only ground support on the registered Dog and Rat hierarchies."""
import json
from pathlib import Path
import sys
import numpy as np
from animal_motion import REST
from native_reactions import Body
from city_study import save_views

# 104/7. Forepaws first, pelvis last. Separate from 104/8's side roll.
# drop (metres), back, neck, fore placement, hind tuck, tail
BRACE=[(.344,-6,-6,.36,.19,-38),(.351,-4,1,.34,.18,-36),
       (.322,0,5,.30,.16,-34),(.278,5,6,.24,.15,-31),
       (.231,7,3,.18,.12,-27),(.177,6,0,.12,.10,-22),
       (.108,4,-1,.064,.05,-14),(0,0,0,0,0,0),(0,0,0,0,0,0)]


def brace(r,i):
    drop,back,neck,reach,tuck,tail=BRACE[i]
    if not drop:
        return
    r.m[:,2,3]-=drop
    r.turn('thorax',[back,0,0])
    r.turn('neck',[neck,0,0])
    r.turn('tail0',[tail,0,0])
    r.turn('tail1',[tail*.13,0,0])
    for side,s in [('R',1),('L',-1)]:
        r.plant('fore'+side+'0','fore'+side+'1','fore'+side+'2',
                np.array([s*.63,-1.,0]),[s*reach*.14,reach,0])
        r.plant('hind'+side+'0','hind'+side+'1','hind'+side+'2',
                np.array([s*1.25,1.,0]),[s*tuck*.5,tuck,0])


# 104/8. First key is the registered 104/10 rest, with the same root offset.
def roll(r,i):
    angle=[90,90,88,79,57,29,8,0,0,0][i]
    if i>=5:
        brace(r,[2,4,6,7,8][i-5])
        if i<7:r.turn("pelvis",[0,14 if i==5 else 5,0])
        return
    u=[1,1,.98,.88,.69,.43,.19][i]
    for name,turn in REST:
        if name!='pelvis':
            r.turn(name,np.array(turn)*u)
    r.turn('thorax',[[0,1,5,9,12,11,6][i],0,0])
    r.turn('pelvis',[0,angle,-3*u])
    r.m[:,0,3]+=.128*u


def rodent(r,i):
    # Both 120/13 and 120/14 contain the same five poses. The nose
    # rises as the spine lengthens. Tail remains along the floor.
    drop,pitch,look,tuck=[(.052,-2,-2,.082),(.045,0,4,.06),
        (.028,3,0,.04),(.013,1,0,.017),(0,0,0,0)][i]
    if not drop:
        return
    r.m[:,2,3]-=drop
    r.turn('chest',[pitch,0,0])
    r.turn('neck',[look,0,-4*tuck/.082])
    r.turn('tail0',[-drop*153,0,3])
    r.turn('tail4',[drop*136,0,0])
    for side,s in [('R',1),('L',-1)]:
        r.plant('fore'+side+'0','fore'+side+'1','fore'+side+'2',
                np.array([s*.34,-1.,0]),[s*tuck*.1,tuck,0])
        r.plant('hind'+side+'0','hind'+side+'1','hind'+side+'2',
                np.array([s*.44,1.,0]))


def produce(root,out,name,pilot):
    r=Body(root/'masters',name)
    q=r.native
    cam=q.camera()
    out.mkdir(exist_ok=True,parents=True)
    clips={'RiseChest':(brace,9),'RiseBack':(roll,10)} if name=='Dog' else {'Rise':(rodent,5)}
    for clip,(control,count) in clips.items():
        matrices={}
        report={}
        for i in range(count):
            if pilot and i not in (0,2,count//2,count-2):
                continue
            r.reset()
            control(r,i)
            v,_=q.pose(r.m[r.restore])
            lift=-v[:,2].min()
            r.m[:,2,3]+=lift
            full,row=r.sample(r.m)
            print(clip,i,round(lift,3),round(row['height'],3),
                  {j:n for j,n in row['crossings'].items() if n},flush=True)
            row['views']=save_views(cam,out,clip,i,full,None,22.5)
            matrices[str(i)]=r.m.copy()
            report[i]=row
        np.savez_compressed(out/(clip+'.npz'),**matrices)
        (out/(clip+'.json')).write_text(json.dumps(report))
    q.assert_intact()
    (out/'bind.json').write_text(json.dumps(q.manifest()))


if __name__=='__main__':
    produce(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],'--pilot' in sys.argv)
