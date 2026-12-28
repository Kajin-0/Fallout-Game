"""Depth-lit preview of the shared pose projected with matched magnification."""
from motion import *
from motion_data import *
from scipy.ndimage import gaussian_filter
def shade(tri,z,ppm):
    keep=tri>=0
    def diff(axis):
        a=z-np.roll(z,1,axis);b=np.roll(z,-1,axis)-z
        return np.where(abs(a)<abs(b),a,b)*ppm
    n=np.stack([-diff(1),-diff(0),np.ones_like(z)],axis=2)
    n/=np.linalg.norm(n,axis=2)[:,:,None]
    c=n@np.array([-.5,-.63,.63])
    color=.35+.51*np.maximum(c,0)-.17*n[:,:,1]+.09*(1-n[:,:,2])
    for span in [3,9,22]:
        for axis in [0,1]:
            for sign in [-1,1]:
                dz=np.roll(z,sign*span,axis=axis)-z
                color-=.035*np.clip(dz*ppm/span-.4,0,1)*np.exp(-abs(dz)*6.)
    a=np.full((*tri.shape,3),39,'u1');a[keep]=np.clip(color[keep,None]*[243,241,233],0,255).astype('u1')
    return Image.fromarray(a)
def preview(root,folder,vs):
 root=Path(root);folder=Path(folder)
 view='diagnose'
 stage=dict(width=352,height=352,ppm=148,floor=[176,296])
 for h in (True,False):
    g=Movement(h,folder/'controls.json')
    a=Look(root,who(h),stage,2)
    for d in vs:
        board=Image.new('RGB',(8*246,700))
        for i in range(16):
            m=a.bones.solve(g.walk(i*.5))[0]
            t,w,z=a.snap(d,m)
            panel=shade(t,z,296).resize((352,352)).crop((53,1,299,351))
            board.paste(panel,(i%8*246,i//8*350))
        board.save(folder/(who(h)+'-'+str(d)+'.png'))
if __name__=='__main__':preview(sys.argv[1],sys.argv[2],sys.argv[3:] or ['E','SE','NE'])
