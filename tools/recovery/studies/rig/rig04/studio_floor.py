"""Separate studio floor for unaltered straight-alpha plates.

The ground projection uses triangles of the posed mesh. The shadow is never
merged into the supplied texture, character PNGs or comparison masks.
"""
from evidence import *
from PIL import ImageFilter,ImageChops
from functools import lru_cache
SLANT=math.sin(math.radians(22.5))
LANCZOS=Image.Resampling.LANCZOS
def neutral(size,textured=False):
    # Static charcoal cyclorama with a soft pool of light.
    w,h=size;y,x=np.mgrid[0:h,0:w].astype('f4')
    u=(x+.5)/w-.5;v=(y+.5)/h
    g=27.+42*np.exp(-2.5*(2.4*u*u+(v-.45)**2)) +9*np.exp(-38*(v-.87)**2)
    rng=np.random.default_rng(9704)
    if textured:
        g=32.+27*np.exp(-2.9*(1.55*u*u+(v-.52)**2))+14*np.exp(-32*(v-.71)**2)
        def grain(k):
            a=rng.standard_normal((round(h/(k*SLANT)),round(w/k)),dtype='f4')
            return np.asarray(Image.fromarray(a).resize(size,Image.Resampling.BICUBIC))
        # Parallel joints of slabs at the same 22.5 degree projection.
        m=180.;n=m*SLANT
        s=np.minimum(abs((x+44.)%m-.5*m),abs((y+19.)%n-.5*n)/SLANT)
        seam=-21*np.exp(-(s/1.42)**2)+5*np.exp(-((s-2.2)/.98)**2)
        mix=np.clip((v-.31)*3,0.,1.)
        mix=mix*mix*(3.-2.*mix)
        g+=mix*(grain(105)*1.7+grain(26)*1.5+grain(6)*1.8+grain(3)*2.6+seam+3.5*rng.standard_normal(size=(h,w),dtype='f4'))
    g+=rng.uniform(-.6,.6,(h,w)).astype('f4')
    return Image.fromarray(np.clip(np.stack([g*.974,g+1.4,g+3.8],2),0,255).astype('u1'))
def resize(src,w,h):
    return src if (w,h)==src.size else src.resize((w,h),LANCZOS)
def scale(im,x):
    return resize(im,round(x*im.width),round(x*im.height))

class Floor:
    def __init__(self,stage,ppm=200):
        self.ppm=ppm;self.width=round(ppm*3.6);self.height=round(ppm*1.8)
        self.origin=np.array([self.width//2,round(ppm*1.08)])
        a=np.load(stage/'armor.npz')
        self.verts=a['verts'];self.faces=a['faces']
        self.front=Front(stage/'surface.so',self.width,self.height)
    def distance(self,M,yaw,dx,dy):
        # Broad area source above the left front of the body. Depth
        # increases toward the floor, so the lowest cover wins.
        a=rz(yaw)
        S=np.stack((-a[0]+[0.,0.,dx],SLANT*(a[1]-[0.,0.,dy]),[0.,0.,-1.]))*np.array([[self.ppm],[self.ppm],[1.]])
        X=S@M;X[:,:2,3]+=self.origin
        tri,_,d=self.front(self.verts,self.faces,X)
        assert np.all(tri[[0,-1],:]<0) and np.all(tri[:,[0,-1]]<0)
        return np.maximum(-d,0.)
    def shadow(self,M,yaw):
        cast=self.distance(M,yaw,.312,.422)
        foot=self.distance(M,yaw,0.,0.)
        def blur(u,r):
            im=Image.fromarray(np.clip(u*255.+.5,0,255).astype('u1'))
            return np.asarray(im.filter(ImageFilter.GaussianBlur(self.ppm*r)),np.float32)/255.
        # Penumbra increases with distance from the tread.
        field=np.zeros_like(cast)
        for a,b,radius,value in [(0,.15,.013,.41),(.15,.55,.047,.32),(.55,1.1,.091,.254),(1.1,3.,.137,.21)]:
            field+=blur((cast>=a)&(cast<b),radius)*value
        cover=1.-np.minimum(.62,field)
        cover*=1.-.63*blur(np.exp(-foot/.038),.009)
        cover*=1.-.38*blur(np.exp(-foot/.215),.077)
        return Image.fromarray(np.uint8(np.clip(255.*(1.-cover)+.5,0.,255.)))
    def apply(self,image,at,ppm,shade,opacity=1.0):
        factor=ppm/self.ppm
        pos=np.rint(at-factor*self.origin).astype(int)
        mask=scale(shade,factor)
        if opacity!=1.:mask=mask.point(lambda v:round(v*opacity))
        image.paste((7,8,10),(*pos,*(pos+mask.size)),mask)
def imprint(back,plate,spot,anchor,ratio,guard=True):
    # The same integer translation and isotropic scale apply to the entire
    # render, including its empty border. No contour or key-based recentering.
    pos=np.rint(np.asarray(spot)-ratio*np.asarray(anchor)).astype(int)
    q=scale(plate,ratio);l,t,r,b=q.getbbox()
    box=(int(pos[0]+l),int(pos[1]+t),int(pos[0]+r),int(pos[1]+b))
    if guard:assert box[0]>0 and box[1]>0 and box[2]<back.width and box[3]<back.height,box
    back.paste(q,tuple(pos),q)
    return box
def stills(stage,out):
    out.mkdir(exist_ok=True,parents=True)
    info=read(stage/'turn/index.json')
    M=np.array(info['mats']);floor=Floor(stage/'fixed',360)
    backdrop=neutral((1840,2240))
    for d,n in [('SE','Front'),('NW','Rear')]:
        plate=Image.open(stage/'hero'/(d+'.png')).convert('RGBA')
        at=np.array([899.,1870.])
        art=backdrop.copy()
        shade=floor.shadow(M,cfg['yaw'][d])
        floor.apply(art,at,960.,shade)
        bounds=imprint(art,plate,at,[960.,1956.],1.)
        print(n,bounds)
        art.save(out/(n+'.png'))
        scale(art,.415).save(stage/(n+'-proof.png'))
if __name__=='__main__':stills(Path(sys.argv[1]),Path(sys.argv[2]))
