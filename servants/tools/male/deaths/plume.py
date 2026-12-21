"""One expanding field of short-lived hot gas and smoke in metres.
Integrate each spherical Gaussian only between the nearest surface and eye.
"""
import numpy as np
from scipy.special import ndtr
from PIL import Image
from masks import views,surface

def gases(center,i):
    rng=np.random.default_rng(19054)
    t=i-2
    # The two shoulders and the opening at belt height vent at different rates.
    for source in ((-.17,-.13,.244),(.16,-.113,.106),(0.,-.052,-.115),
                   (.025,.138,.157),(-.13,.061,-.021)):
        axis=np.asarray(source)
        axis=axis/np.linalg.norm(axis)
        origin=center+source
        if t<=1:
            hot=origin+axis*(.043+.024*t)
            yield hot,.068,.74,(250,130,46)
            yield hot,.033,3.15,(255,248,207)
        for j in range(9):
            a=axis+rng.normal(0,.62,3)
            a/=np.linalg.norm(a)
            pt=origin+a*(rng.uniform(.026,.079)+t*.069)+[0,0,.028*t]
            if t<=1:yield pt,.013,.85,(254,202,118)
            yield pt,.032+t*.018,(.07,.16,.074,.018)[t],(160,140,125)

def vent(scene,i,mesh,elev,cells,ppm):
    if scene.k!='Explode' or i not in range(2,6):return cells
    particles=list(gases(scene.blast,i))
    result=[]
    for cam,(im,x,y) in zip(views(dict(elevation=elev)),cells):
        pad=round(.53*ppm)
        w,h=im.width+2*pad,im.height+2*pad
        image=np.zeros((h,w,4),'f')
        image[pad:-pad,pad:-pad]=np.array(im)/255.
        image[:,:,:3]*=image[:,:,3:]
        x+=pad;y+=pad
        p=mesh.v@cam.T
        p[:,:2]=p[:,:2]*ppm+[x-.5,y-.5]
        z,idx,_=surface(p,mesh.f,w,h)
        z[idx<0]=-100
        for point,rho,density,color in sorted(particles,key=lambda obj:cam[2]@obj[0]):
            u,v,d=cam@point
            u=u*ppm+x-.5;v=v*ppm+y-.5
            radius=rho*ppm
            l=max(0,int(u-3*radius));r=min(w,int(u+3*radius+1))
            t=max(0,int(v-3*radius));b=min(h,int(v+3*radius+1))
            yy,xx=np.ogrid[t:b,l:r]
            optical=density*np.exp(-.5*((yy-v)**2+(xx-u)**2)/radius**2)*ndtr((d-z[t:b,l:r])/rho)
            alpha=(1-np.exp(-optical))[:,:,None]
            image[t:b,l:r]*=1-alpha
            image[t:b,l:r]+=alpha*np.array((*color,255))/255
        image[:,:,:3]/=np.maximum(image[:,:,3:],1e-6)
        im=Image.fromarray(np.rint(image.clip(0,1)*255).astype('uint8'))
        l,t,r,b=im.getchannel('A').getbbox()
        assert min(l,t,w-r,h-b)>=4
        result.append((im.crop((l-4,t-4,r+4,b+4)),x-l+4,y-t+4))
    return result
