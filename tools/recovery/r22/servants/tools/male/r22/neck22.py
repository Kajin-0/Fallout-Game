"""Registration of the open collar, lining and retained base of the neck.

The material seam follows the rest mesh. Give the soft edge clearance
against a rotating jaw, protecting the rigid shoulder and throat plates.
Use the underside up to the common jaw, never the old face.
"""
import numpy as np
from cloth22 import ramp

def fields(q,v):
    x,y,z=v.T
    side=abs(x)
    jacket=q.name=='Jacket'
    metal=q.name=='Metal'
    cloth=q.edge_falloff if metal else ~q.fixed
    if jacket:
        rim=ramp(z,1.467,1.555)*ramp(z,1.620,1.588)*ramp(y,.091,.039)*ramp(side,.180,.096)*cloth
    else:
        rim=ramp(z,1.490,1.556)*ramp(z,1.608,1.570)*ramp(y,.129,.077)*ramp(side,.133,.082)
        rim*=ramp(y,-.162,-.093)*cloth
    tongue=ramp(z,1.505,1.565)*ramp(z,1.681,1.604)*ramp(y,.008,.075)*ramp(side,.092,.053)
    tongue[q.fixed]=0.
    nape=np.zeros_like(tongue)
    if metal:
        nape=ramp(z,1.531,1.605)*ramp(z,1.689,1.614)*ramp(y,.021,-.041)*ramp(side,.094,.052)*ramp(y,-.090,-.073)*cloth
    if q.name=='Leather':
        nape=ramp(z,1.576,1.604)*ramp(z,1.689,1.614)*ramp(y,.021,-.041)*ramp(side,.090,.045)*ramp(y,-.091,-.072)*cloth
    sel=np.flatnonzero((rim>0)|(tongue>0)|(nape>0))
    assert not q.fixed[sel].any()
    bias={'Metal':[-.010,.019],'Leather':[-.009,.014],'Jacket':[-.007,.008]}[q.name]
    return sel,rim[sel],tongue[sel],nape[sel],np.array([0.,*bias])

def seat(q,v,t,body):
    if not hasattr(q,'neck_fields'):q.neck_fields=fields(q,v)
    ids,rim,tongue,nape,bias=q.neck_fields
    goal=body[ids]
    p=t[3,:3,3];R=t[3,:3,:3]
    u=(goal-p)@R
    if q.name=='Jacket':
        lift=ramp(u[:,2],1.518,1.573)
        contact=ramp(u[:,1],-.046,-.002)*ramp(abs(u[:,0]),.027,.058)
        local=np.column_stack([.008*np.clip(u[:,0]/.065,-1,1),-.010*ramp(u[:,1],.009,-.079),
                               -.005*contact-.0007-.002*ramp(u[:,1],-.01,.055)])
    else:
        lift=ramp(u[:,2],1.528,1.572)
        x,y,z=v[ids].T
        throat=ramp(z,1.545,1.590)*ramp(y,-.088,-.061)
        inward=(u[:,:2]-[.006,-.006])*(.052*throat)[:,None]
        amount=-.008+.014*throat if q.name=='Metal' else -.003+.009*throat
        local=np.column_stack([-inward,amount])
    goal+=(rim*lift)[:,None]*(local@R.T)
    # Fold the original underside into the socket before rasterization.
    goal+=tongue[:,None]*(R@bias)
    if q.name!='Jacket':
        u=(goal-p)@R
        dy,h=(-.050,.019) if q.name=='Metal' else (-.130,.022)
        local=np.column_stack([-.095*u[:,0],dy*u[:,1],np.full(len(u),h)])
        goal+=nape[:,None]*(local@R.T)
    body[ids]=goal
