"""Orthographic flame and smoke volumes for the four-column strip 94.

Same camera, emitter transform and posed-depth test as the shoulder burst.
The game clips the outgoing layer at the existing target, including walls.
"""
import numpy as np
from PIL import Image
from bake import ptr
from plume import raster


def volumes(i,length=None):
    rng=np.random.default_rng(1094+i)
    parts=[]
    def tuft(x,y,z,r,a,c):
        parts.append([x,y,z,r,a,*c])
    # The plume opens from a narrow, nearly white stem into separate
    # tongues and a ragged, dark smoke cap. Key three is fully released.
    size=length or [4.72,5.02,4.81][i]
    width=min(1.,(size/4.72)**.51)

    for t in np.linspace(0,1.,120):
        y=t*size
        r=.032+.37*width*t**1.18
        x=r*(.18*np.sin(12*t+i)+rng.normal(0,.137))
        z=r*(.29*np.sin(8*t+1.7*i)+rng.normal(0,.144))+.1*t*t
        if t>.45:
            for _ in range(3):
                dx,dy,dz=rng.normal(0,r*.56,3)
                shade=int(rng.uniform(67,112))
                tuft(x+dx,y+dy,z+dz+t*t*.15*width,r*rng.uniform(.32,1.07),
                     .21+.47*t,(shade+8,shade,shade-12))
        if t>.87:continue
        tuft(x,y,z,r*1.31,.39*(1-t),(245,85,25))
        heat=1-t
        tuft(x,y,z,r*.87,.86*heat,(255,83+143*heat,45+97*heat))
        if t<.63:
            tuft(x,y,z,r*.70,.95*heat,(255,160+97*heat,53+193*heat))
    for _ in range(78):
        t=rng.uniform(.29,1.14)
        x,z=rng.normal(0,t**1.4*.283*width,2)
        tuft(x,size*t,z+.189*t,rng.uniform(.01,.042),.42,(242,159,65))
    return np.array(parts,'f')


def render(baker,key,take,result,atlas):
    q=baker.r
    ppm=76.
    phases=['light','sustain','tail']
    def layer(q,v,faces,_,cameras,shift):
        # Field extends beyond the longest strip. The density of a smoke
        # particle is independent of the density of the character body.
        n=2432 if length is None else 1984
        buf=np.zeros((6,n,n,4),'uint8')
        cloud=volumes(0 if phase==2 else phase,length)
        cloud[:,:3]=cloud[:,:3] @ q.prop[2].T+q.notes['muzzle']+shift
        assert v.dtype==np.float32 and faces.dtype==np.int32 and cameras.dtype==np.float32
        raster()(ptr(v),len(v),ptr(faces),len(faces),ptr(cameras),2*ppm,n,ptr(buf),ptr(cloud),len(cloud))
        views=[]
        for pixels in buf:
            image=Image.fromarray(pixels)
            rect=image.getchannel('A').getbbox()
            if rect is None:raise ValueError('Missing plume')
            x,y,r,b=rect
            if min(x,y,n-r,n-b)<10:raise ValueError('Clipped emission')
            x,y,r,b=x//2*2-6,y//2*2-6,r//2*2+8,b//2*2+8
            crop=image.crop((x,y,r,b)).resize(((r-x)//2,(b-y)//2),Image.Resampling.LANCZOS)
            views.append((dict(origin=[(n//2-x)//2,(n//2-y)//2],ppm=ppm),crop))
        return views
    for i,(pose,row) in enumerate(take):
        if row['event']=='clear':continue
        phase=phases.index(row['event'])
        q.restore(key,i,pose,row)
        # Same emissions, poses and exposure order at short distances.
        # Recompute each volume in metres with the original depth buffer
        # so a close target gets the smoke edge rather than a cut plane.
        for length in (None,.81,1.92,3.08):
            for d,(cell,image) in enumerate(baker.render(layer)):
                record=result['frames'][i][d]
                if length is None:record['light']=cell
                else:record.setdefault('near',[]).append(cell)
                atlas.append((cell,image))
