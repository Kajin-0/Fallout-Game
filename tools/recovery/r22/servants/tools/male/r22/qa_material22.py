"""Independent visibility test using the source mesh and the renderer's
triangle IDs at four samples per pixel. A change to the exposed-skin
classifier must leave the protected regions alone. Never consult its
material flags to decide which samples to protect.
"""
import numpy as np
from composite22 import PINNED
from exposure22 import samples

REGIONS=('lower','glove','weapon','armor','wound')
class Audit:
    def __init__(self,actor):
        self.player=actor
        q=actor.q
        self.n=n=q.name
        source=q.input_weights
        f=q.faces
        joints=sum(source[i] for i in f.T).argmax(1)
        mask=np.zeros(len(f),'u1')
        x,y,z=q.v[f].mean(1).T
        hard=np.zeros(len(f),bool)
        # Calibrated in rest space. Metal exposes the underside of its
        # forearms. Only use the plate's low-chroma core on those guards.
        if n=='Metal':
            r,g,b=samples(q)
            hard=(q.fixed[f].all(1)&(r-b<34))|((abs(x)<.15)&(z<1.414)&(z>1.105))
        if n=='Jacket':hard=(x<-.194)&(z>1.009)&(z<1.408)
        if n=='Leather':
            hard=(abs(x)<.152)&(z>1.)&(z<1.467)
            # The warm sewn binding at the rear can resemble suntanned
            # skin. Gauge the outer band from the original collar centre.
            edge=(abs(x)<.14)&(z>1.528)&(z<1.579)&(y<.0)&(np.hypot(x,y-.010)>.101)
            assert edge.sum()>2000 and not np.any(actor.flags[edge]==2)
            hard|=edge
        if n=='Vault':hard=(abs(x)<.187)&(z>1.)&(z<1.404)
        if n=='Combat':hard=(z<1.415)|(z>1.68)
        if n=='T51b':hard[:]=True
        mask[hard]=4
        mask[(joints==0)|(joints>=12)]=1
        self.base=mask
        self.amended={}
    def table(self):
        r=self.player;q=r.q
        b=self.base
        if q.blood:
            k,i=q.blood
            m='Entry' if k=='Chest' and i<4 else k
            if m not in self.amended:
                piece,_,idx=r.pieces[m]
                original={tuple(face):v for face,v in zip(q.faces,b)}
                keep=idx[piece['f'][:len(piece['uv'])]]
                self.amended[m]=np.array([original[tuple(face)]for face in keep],'u1')
            b=self.amended[m]
        a=np.zeros(len(r.f)+1,'u1')
        a[:len(b)]=b
        a[len(b):len(r.bodyfaces)]=5
        if q.name in ('Combat','Leather','Jacket','T51b'):a[len(r.bodyfaces):r.preprop]=2
        a[r.preprop:-1]=3 if q.prop is not None else 5
        return a
    def verify(self,x,cells,collect=False):
        table=self.table()
        totals=np.zeros(len(REGIONS)+2,'i8')
        visible=[]
        for d,c in enumerate(cells):
            pad=0 if self.n in PINNED else max(3,int(np.ceil(c.ppm*.035)))
            w,h=np.array(c.img.size)-2*pad
            keep=np.zeros((h+2*pad,w+2*pad),bool)
            for x0,y0,k in c.exposed:keep[y0,x0:x0+k]=True
            bare=keep[pad:pad+h,pad:pad+w]
            assert bare.sum()==keep.sum()
            parts=table[self.player.indices[d,:w*h*4]].reshape(h,2,w,2)
            totals+=np.r_[np.bincount(parts.ravel(),minlength=len(REGIONS)+1),bare.sum()]
            if bare.any():
                a=parts.transpose(0,2,1,3)[bare]
                if a.any():
                    j=np.argwhere(a)[0]
                    y0,x0=np.column_stack(np.where(bare))[j[0]]
                    raise AssertionError((self.n,x.label,d,int(x0),int(y0),REGIONS[a[tuple(j)]-1]))
            if collect:
                # Keep interiors only. A face may genuinely cover an
                # otherwise protected sample in a different identity.
                p=parts[:,0,:,0]
                layer=p*np.all(parts==p[:,None,:,None],axis=(1,3))
                yy,xx=np.ogrid[:h,:w]
                if self.n not in PINNED:
                    cx,cy=c.center
                    layer[(yy+pad-cy)**2+(xx+pad-cx)**2<(.209*c.ppm)**2]=0
                visible.append(np.pad(layer,pad))
        return totals,visible
def report(t):
    return dict(zip(('otherSamples',)+REGIONS+('tintPixels',),map(int,t)))
