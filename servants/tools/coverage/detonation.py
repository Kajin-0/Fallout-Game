"""Short, orthographic endpoint plate using the existing project gas pass.

The launcher's rear discharge remains in the old bank. This separate
effect is drawn at the resolved end of a packet, once per displayed key.
Its clock is inferred inside the existing recovery window.
"""
from pathlib import Path
from types import SimpleNamespace
import argparse,json
import numpy as np
from tracks import digest,file_hash,encode
from action_bake import pack
from volumes import medium,CODE,Cloud

TICK=48
PPM=137
SCRIPT=[
# radius, central light, lobes, soot, lift, grit
 (.17,1.,1.,.00,.00,.07),
 (.35,1.,1.,.16,.03,.17),
 (.47,.79,.94,.28,.105,.29),
 (.54,.48,.76,.37,.176,.42),
 (.56,.21,.53,.40,.268,.52),
 (.55,.07,.35,.33,.331,.55),
 (.48,.00,.11,.21,.421,.66),
 (.41,.00,.02,.095,.507,.77)]
PALETTE=[(255,246,202),(255,192,74),(218,87,30),(128,47,18),(79,68,57),(139,122,95)]


def air(i):
    rng=np.random.default_rng(7721)
    cloud=Cloud(482)
    radius,light,heat,smoke,lift,travel=SCRIPT[i]
    center=np.array([0,0,lift*.69])
    cloud.dot(center,radius*.88,PALETTE[0],light)
    for k in range(16):
        a=k*2.4
        offset=np.array([np.cos(a),np.sin(a),rng.uniform(-.48,.81)])
        r=radius*rng.uniform(.38,.71)
        p=center+offset*(.4+.36*(k%3==0))*radius
        cloud.dot(p,r,PALETTE[2],.8*heat)
        cloud.dot(p,r*.95,PALETTE[1],.89*heat)
        cloud.dot(p,r*.7,PALETTE[0],light)
        for j in range(6):
            direction=rng.normal(0,.39,3)+offset
            origin=p+direction*(.08+.042*i)
            origin[2]+=lift*.66
            cloud.dot(origin,rng.uniform(.095,.237),PALETTE[4+(j%2)],smoke*.71)
            point=p+direction*rng.uniform(.072,.19)
            cloud.dot(point,rng.uniform(.051,.118),PALETTE[2+j%2],heat*.86)
            cloud.dot(point,.066,PALETTE[1],heat*.73)
    # Discrete amber flecks, without a secondary flash or screen shake.
    for j in range(57):
        p=rng.normal(0,.6,3)
        p/=np.linalg.norm(p)
        d=p*(travel*rng.uniform(.84,1.58)+radius*.33)
        d[2]=abs(d[2])*.84+.055*i-.5*8.9*(i*TICK*.001)**2
        cloud.dot(d,rng.uniform(.012,.035),PALETTE[j%2],min(1,heat*2.8))
    return cloud.items


def build(folder):
    folder.mkdir(exist_ok=True,parents=True)
    notarget=SimpleNamespace(v=np.empty((0,3),'f'),f=np.empty((0,3),'i'))
    frames=[];tiles=[]
    for i in range(len(SCRIPT)):
        # One fixed camera. The blast is a world effect, independent of
        # who fired it and of their subsequent facing.
        im,x,y=next(medium(notarget,air(i),PPM,22.5,3.6))
        c=dict(origin=[x,y],ppm=PPM)
        tiles.append((c,im));frames.append(c)
    impl={p.name:file_hash(p) for p in [*CODE,Path(__file__)]}
    sig=digest([impl,SCRIPT,PALETTE,PPM,TICK])
    result=pack(folder/('Impact-'+sig[:12]+'.webp'),tiles,2048)
    b=dict(actor='Effects',key='Impact',revision=sig,frames=frames,
           clock=dict(ms=[TICK]*len(frames),source='inferred after flight'),
           elevation=22.5,software=impl,atlas=result)
    (folder/'Impact.json').write_text(encode(b)+'\n')
    print(result['bytes'],result['sha256'])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    build(p.parse_args().folder)
