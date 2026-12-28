"""Small head articulation at the registered neck joint in a brow wipe.
The wearing rig, neck axis and arm animation stay common to the cast.
Individuals with a higher hairline tip slightly farther into the cloth.
"""
import numpy as np
from scipy.spatial.transform import Rotation

# Bind origin at the head joint in metres. All six standard bodies share
# this axis. The same socket offset as the fitted skull applies to it.
JOINT=np.array([-.00306,-.01862,1.54684])
# Stroke ordinals in the source and the supplementary exposure track.
PHASE={'pistol/Idle':(0,4,7,9,11,13,15,17,20,22,24),
       'pistol/Sweep':(1,2,3,5,6,8,10,12,14,16,18,19,21,23)}
ANGLE={'Vault':(0.,0.,3.75,7.15),'Metal':(0.,0.,0.,2.),
       'Jacket':(0.,0.,1.6,3.7),'Leather':(0.,0.,2.,5.3)}
def sample(n,x,a,b,t):
    x.nod=reach(n,a)*(1-t)+reach(n,b)*t
def reach(n,x):
    if hasattr(x,'nod'):return x.nod
    if x.k not in PHASE or n not in ANGLE:return np.zeros(4)
    t=PHASE[x.k][x.i]
    amount=np.interp(t,[3,4,5,6,7,8,9,10,11,12,13,14,15],[0,.08,.26,.53,.79,.93,1,1,.97,.81,.53,.2,0])
    return amount*np.array(ANGLE[n])
def pitch(deg):
    return Rotation.from_rotvec([-np.deg2rad(deg),0.,0.]).as_matrix()
def relative(points,deg,offset):
    if not deg:return points
    p=JOINT+offset
    return (points-p)@pitch(deg)+p
