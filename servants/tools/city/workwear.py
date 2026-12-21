"""Material for the caravan hand. Bind once in rest space for all actions."""
import numpy as np
from scipy.ndimage import binary_dilation

def canvas(actor,renderer,ptr):
    tex=actor.tex
    n=len(tex)
    assert n==tex.shape[1]
    coords=np.zeros((n,n,3),'f')
    vertices=np.ascontiguousarray(actor.v,dtype='f')
    renderer.unwrap(ptr(vertices),ptr(actor.f),ptr(actor.uv),len(actor.f),n,ptr(coords))
    x,y,z=coords.transpose(2,0,1)
    # The source faces -Y before the rig turns it. Use a plain rear yoke
    # between collar and belt. Extend past UV boundaries for filtered edges.
    panel=(z>1.309)&(z<1.584)&(y>.068)&(np.abs(x)<.153)
    panel=binary_dilation(panel,iterations=3)
    # Preserve the albedo's weave and folds outside the printed back.
    r,g,b=tex[:,:,:3].transpose(2,0,1)
    cloth=(b>g)&(g>r)
    trim=(r>g)&(g>b)&(g.astype('f')>1.48*b)&(z>1.19)&(z<1.67)
    value=.68*g[cloth]+.32*b[cloth]
    tex[cloth,:3]=np.clip(value[:,None]*[1.02,1.075,.815],0,255)
    tex[trim,:3]=np.clip(g[trim,None]*[.62,.468,.319],0,255)
    # Matte twill on the replacement panel. The normal and body occlusion
    # still come from the same geometry, even at the shoulder seams.
    u,v=x[panel],z[panel]
    light=74+20*(v-1.31)+2.4*np.sin(1590*u+940*v)+1.6*np.sin(493*u-722*v)
    tex[panel,:3]=light[:,None]*[1.02,1.075,.815]
