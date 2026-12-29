"""Only emission at the stored muzzle or exhaust. No projectile or event dispatch."""
from types import SimpleNamespace
import numpy as np


def discharge(views,v,f,prop,z,spec,ppm):
    import volumes as fx
    from plume import volumes
    kind,origin,axis,j=spec
    xyz,tris,_=prop
    tip=origin-[0,0,z]
    plume=fx.Cloud(10900+j)
    if kind=='Rocket':
        smoke=volumes(min(j-1,5))
        smoke[:,:3]=smoke[:,:3]@axis.T+tip
        plume.items=smoke
    elif kind=='Flame':
        for u in np.linspace(0,1,64):
            pt=tip+axis[:,1]*(u*2.7)+[0,0,u*u*.42]
            r=.035+.21*u
            plume.dot(pt,r*1.33,fx.RUST,.16)
            plume.dot(pt,r,fx.AMBER,.42*(1-u))
            plume.dot(pt,r*.72,fx.CORE,max(0,.8-1.7*u))
        for _ in range(95):
            u=plume.random.random()
            pt=tip+axis[:,1]*(u*2.8)+plume.random.normal([0,0,u*.35],.088*u,3)
            plume.dot(pt,.018,fx.AMBER,.64)
    else:
        for u in np.linspace(0,1,16):
            pt=tip+axis[:,1]*u*.255
            r=.014+.042*np.sin(u*np.pi)
            plume.dot(pt,r*1.32,fx.AMBER,.45)
            plume.dot(pt,r,fx.IVORY,.87)
    shape=SimpleNamespace(v=np.vstack((v,xyz)).astype('f'),f=np.vstack((f,tris+len(v))).astype('i'))
    bodies,shadows=zip(*views)
    return list(zip(fx.merge(bodies,fx.medium(shape,plume.items,ppm,22.5,10 if kind=='Flame' else 5.8)),shadows))
