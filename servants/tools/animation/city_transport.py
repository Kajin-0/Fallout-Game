"""Screen study of city pose clocks without editing game state or art."""
import argparse
import json
import math
from pathlib import Path
import numpy as np

DIRECTIONS=[150,90,30,-30,-90,-150]
SCALES={'Primitive':.9,'PrimitiveFemale':.88*.94,'LongHair':.91}


def tracks(rows,scale,size,direction,hz,mode):
    # Four consecutive steps. Omit edges from slip scoring only. Score
    # start and end displacement and image jumps on the complete track.
    angle=math.radians(DIRECTIONS[direction])
    axis=np.array([math.sin(angle),32*math.cos(angle)/math.sin(math.pi/3)/84])
    sin,cos=np.sin,np.cos
    e=math.radians(rows[0]['tilt'])
    camera=np.array([[-cos(angle),sin(angle),0.],
                    [sin(e)*sin(angle),sin(e)*cos(angle),-cos(e)]])
    ppm=size*scale*153/284
    t=np.minimum(4,np.arange(0,math.ceil(1.2*hz)+1)/hz/.3)
    # The actor still has eight poses per step. Never apply this clock
    # to the Vault female, which has a different moving stride.
    key=np.floor(t*8+1e-9).astype(int)
    start=key//4*.5
    p=key%4
    harmonic=start+(1-cos(p*np.pi/4))*.25
    if mode=='game':q=t
    elif mode=='steady':q=key/8+1/16
    elif mode=='cosine':q=harmonic+1/16
    elif mode=='ease':q=.45*t+.55*(harmonic+1/16)
    elif mode=='centered':
        key=np.rint(t*8).astype(int)
        q=(key//4)*.5+(1-cos(key%4*np.pi/4))*.25
    else:raise KeyError(mode)
    q=np.clip(q,0,4)
    player=t[:,None]*axis*84
    origin=q[:,None]*axis*84
    stride=origin-player
    diff=np.linalg.norm(np.diff(origin,axis=0),axis=1)
    jerk=np.linalg.norm(np.diff(origin,n=2,axis=0),axis=1)
    spans=[]
    for start in range(4,25,4):
        side=1-start//4%2
        index=(key>=start)&(key<=start+4)
        foot=np.array([rows[k%8]['feet'][side]['sole'] for k in key[index]])
        xy=origin[index]+foot@camera.T*ppm
        spans.append(float(np.linalg.norm(xy[None,:]-xy[:,None],axis=-1).max()))
    return dict(max_correction=float(np.linalg.norm(stride,axis=1).max()),
                max_jump=float(diff.max()),rms_jerk=float(np.sqrt(np.mean(jerk**2))),
                max_drift=max(spans),mean_drift=float(np.mean(spans)))


def evaluate(root,dest):
    result=[]
    for actor,scale in SCALES.items():
        for stage in ['city-v1','step-v2']:
            rows=json.loads((root/'bakes'/stage/actor/'report.json').read_text())['clips']['Walk']
            for size in [148,214]:
                for d in range(6):
                    for hz in [25,60,120]:
                        for mode in ['game','steady','cosine','ease','centered']:
                            result.append(dict(actor=actor,size=size,d=d,hz=hz,stage=stage,mode=mode,
                                               **tracks(rows,scale,size,d,hz,mode)))
    for stage in ['city-v1','step-v2']:
        for mode in ['game','steady','cosine','ease','centered']:
            subset=[r for r in result if r['stage']==stage and r['mode']==mode and r['size']==148]
            print(stage,mode,'drift(mean/worst), jump, jerk, correction',
                  round(np.mean([x['mean_drift'] for x in subset]),2),
                  [round(max(x[k] for x in subset),2) for k in ['max_drift','max_jump','rms_jerk','max_correction']])
    dest.write_text(json.dumps(result,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('dest',type=Path)
    evaluate(**vars(p.parse_args()))
