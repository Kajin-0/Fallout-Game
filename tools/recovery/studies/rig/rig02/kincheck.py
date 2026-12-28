from common import *
import gait as G, itertools, numpy as np
def trial(config,style,h,mode='walk',incStep=10):
    env=[];knees=[];poses=[];clear=[];body=[];miss=[]
    for i,j,b in itertools.product(range(6),range(6),range(2)):
        if mode=='start' and b:continue
        if mode=='stop' and i!=j:continue
        leg=1 if b else -1;last=None;prev=None
        for index,q in enumerate(G.track(config,i,j,b,h,mode,style,incStep)):
            t=index*incStep
            sample=f'{HEAD[i]}-{HEAD[j]}-{"R" if b else "L"}@{t}'
            env.append((q['reach']*1000,sample));poses.append((1000*(config['body']['hip']-q['pelvis'][2]),sample))
            clear.append((1000*math.dist(q['feet'][1][:3],q['feet'][-1][:3]),sample))
            hip=G.project(config,(*G.rotate(*q['pelvis'][:2],q['yaw']),q['pelvis'][2]),h)
            if last:
                body.append((math.dist(last,hip),sample))
                change=G.sub(hip,last)
                if prev:miss.append((math.dist(prev,change),sample))
                prev=change
            last=hip
    return dict(poses=len(env),reachExcessMM=max(env),unreachable=sum(1 for v,_ in env if v>1),dropMM=max(poses),
        ankleDistanceMM=min(clear),hipMotion=max(body),hip2ndDifference=max(miss))
if __name__=='__main__':
    config=read('config.json')
    for h in [148,214,96]:
        for mode in ['walk','start','stop']:
            print(h,mode,trial(config,'bridge',h,mode))
