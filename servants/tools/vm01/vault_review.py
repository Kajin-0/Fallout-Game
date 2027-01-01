"""Offline review track utilities. Units are metres in a right-handed Z-up rig."""
import numpy as np
from scipy.spatial.transform import Rotation
from track import unit, between, bend


def orient(p, a, start, end, rot):
    p[start:end] = (p[start:end] - p[start]) @ rot.T + p[start]
    a[start:end] = rot @ a[start:end]


def basis(direction, palm):
    z = -unit(np.asarray(direction))
    y = unit(np.cross(z, palm))
    return np.array([np.cross(y,z), y, z]).T


def neck(p,a,angles):
    for j,w in enumerate((.16,.24,.32,.28),8):
        orient(p,a,j,12,Rotation.from_euler('xyz',w*np.array(angles),degrees=True).as_matrix())


def reach(p,a,wrist,pole,hand):
    """Independent left wrist frame after shoulder and elbow solve."""
    initial=a[52].copy()
    bend(p,a,46,49,52,69,np.asarray(pole),np.asarray(wrist),1)
    orient(p,a,52,69,hand @ initial @ a[52].T)


def matched_lengths(p,a,ref):
    # Remove shortening from a resampled chord before setting the pole.
    for off in (0,32):
        for j,k,end in [(14,17,37),(17,20,37),(37,40,44),(40,42,44)]:
            j+=off
            k+=off
            delta=p[k]-p[j]
            p[k:end+off]+=unit(delta)*np.linalg.norm(ref[k]-ref[j])-delta


def bent_bar():
    """One rigid swept octagonal iron and a forked, flattened nail claw."""
    from props import Geometry
    g=Geometry()
    rust=(126,58,43,47)
    iron=(73,66,60,61)
    steel=(156,156,145,80)
    dark=(52,39,34,40)
    ring=np.arange(8)*np.pi/4+.392699
    # centre, width and depth, then local tangent direction
    stations=[(-.071,0,.017,.005,0),(-.051,0,.017,.014,0),
              (.37,0,.016,.016,0),(.435,0,.016,.016,0)]
    for angle in np.arange(12,145,12):
        t=np.deg2rad(angle)
        stations.append((.435+.062*np.sin(t),-.062*(1-np.cos(t)),
                         .016+.006*(angle/144)**2,.016-.003*angle/144,t))
    last=None
    for i,(y,z,w,h,t) in enumerate(stations):
        tangent=np.array([0,np.cos(t),-np.sin(t)])
        normal=np.array([0,np.sin(t),np.cos(t)])
        center=np.array([0,y,z])
        row=center+w*np.cos(ring)[:,None]*[1,0,0]+h*np.sin(ring)[:,None]*normal
        if last is None:
            g.face(row,steel)
        else:
            for j in range(8):
                color=(steel if i==1 else rust if i<7 else iron if i<12 else steel)
                g.face([last[j-1],row[j-1],row[j],last[j]],color)
        last=row
    g.face(last[::-1],iron)
    for sign in [-1,1]:
        last=None
        for dist,gap,h in [(-.005,0,.011),(.038,.002,.008),(.078,.007,.002)]:
            c=center+tangent*dist
            row=[c+[sign*x,0,0]+normal*k for x,k in
                 [(gap,h),(.023,h),(.023,-h),(gap,-h)]]
            if last is not None:
                for j in range(4):
                    face=[last[j-1],row[j-1],row[j],last[j]]
                    g.face(face if sign>0 else face[::-1],dark if j==0 else steel)
            last=row
        g.face(last,iron)
    return g.mesh()
