import numpy as np

def soft(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)

def weights(v,w):
    x,y,z=v.T
    def rigid(index,f):
        f=soft(f)
        w[:]*=1-f[:,None]
        w[:,index]+=f
    # The pack, hard breastplate and helmet should not flex with elbow roll.
    rigid(1, np.minimum.reduce([(-y-.14)/.06,(z-1.04)/.11,(.25-abs(x))/.055]))
    rigid(1, np.minimum.reduce([(y-.032)/.04,(z-1.05)/.095,(1.57-z)/.075,(.23-abs(x))/.08]))
    rigid(3,(z-1.553)/.065)
    # Feather the edge of the shoulder shell into the sleeve.
    for j,s in [(4,1),(8,-1)]:
        rigid(j,.94*np.minimum.reduce([(s*x-.172)/.056,(z-1.331)/.105,(y+.246)/.061]))
    return w
