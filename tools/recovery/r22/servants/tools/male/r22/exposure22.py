"""Material ownership in the registered rest space. The posed screen
colour alone cannot distinguish a knee, a leather strap and an elbow.
"""
from motion22 import *
from PIL import Image
def samples(q):
    tex=np.asarray(Image.open(O/(q.name+'.image')).convert('RGB'))
    u,v=q.uv.mean(1).T
    return tex[((1-v)*(len(tex)-1)).astype(int),(u*(tex.shape[1]-1)).astype(int)].astype('i').T
def continuous(q,keep):
    """A warm edge at a seam must not tint with the neck that it surrounds."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    f=q.faces[keep]
    ix,v=np.unique(f.ravel(),return_inverse=True)
    w=np.roll(v.reshape(-1,3),1,1).ravel()
    _,groups=connected_components(coo_matrix((np.ones(len(v)),(v,w)),shape=(len(ix),len(ix))),directed=False)
    labels=groups[v[::3]]
    long=np.bincount(labels).argmax()
    out=keep.copy()
    out[keep]=labels==long
    return out
def surround(q,flags):
    """Close only islands completely enclosed by the throat or donor
    head. A shaded texel under the jaw can be darker than the rest
    of the neck. No propagation onto a seam touching costume material.
    """
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    x,_,z=q.v[q.faces].mean(1).T
    part=(abs(x)<.113)&(flags==0)&(z>1.524)
    if not part.any():return flags
    vertex,index=np.unique(q.faces[part].ravel(),return_inverse=True)
    other=np.roll(index.reshape(-1,3),1,1).ravel()
    n=len(vertex)
    count,label=connected_components(coo_matrix((np.ones(len(index)),(index,other)),(n,n)),directed=False)
    bits=np.zeros(len(q.v),'u1')
    e=~part
    np.bitwise_or.at(bits,q.faces[e].ravel(),np.repeat(np.where(flags[e]==1,1,np.where(flags[e]==2,2,4)),3).astype('u1'))
    regions=np.zeros(count,'u1')
    np.bitwise_or.at(regions,label,bits[vertex])
    ring=regions[label[index[::3]]]
    flags[part]=np.where(ring==1,1,np.where((ring==2)|(ring==3),2,0))
    return flags
def refine(q,flags):
    x,y,z=q.v[q.faces].mean(1).T
    side=abs(x)
    if q.name=='Jacket':
        # A short dark right sleeve, exposed lower arm, and an open
        # collar. All of the left sleeve and both gloves are leather.
        r,g,b=samples(q)
        flags[flags!=1]=0
        skin=(r-b>39)&(r-g>15)&(g-b>8)&(r>76)
        throat=(z>1.441)&(z<1.59)&(side<.108)&(y>-.113)
        flags[(flags!=1)&throat&skin]=2
        flags[(y>.06)&(z>1.577-.28*np.clip(y-.063,0,.057))&(side<.088)]=1
        # The tall leather lapel rises above the lower jaw. It must
        # remain part of the jacket when the donor head is cut away.
        lapel=(side<.115)&(y<-.036)&(z>1.55)&(z<1.609)
        flags[lapel&~skin]=0
        end=1.609-.46*np.clip(y+.001,0.,.071)
        upper=(side<.095)&(y>-.104)&(z>1.536)&(z<end)
        flags[upper&skin]=2
        flags[(z>.948)&(z<1.356)&(x>.159)&skin]=3
        part=sum(q.w[i]for i in q.faces.T).argmax(1)
        flags[(part>=12)|(part==0)]=8
        assert not np.any((flags==3)&~np.isin(part,[4,5,6]))
    if q.name=='Leather':
        # Leather gauntlets and camo share the projection of a bare arm
        # during the wipe. Use the source elbow, armband and cuff bounds
        # together with the unlit pigment on the *original* triangle.
        r,g,b=samples(q)
        skin=(r-g>29)&(g-b>19)&(r-b>53)&(r>103)
        flags[flags!=1]=0
        throat=(side<.100)&(y>-.103)&(y<.081)&(z>1.477)&(z<1.59)
        warm=(r>88)&(r-g>23)&(g-b>13)&(r-b>45)
        flags[continuous(q,(flags!=1)&throat&warm)]=2
        flags[(side<.093)&(y>.066)&(z>1.567-.21*np.clip(y-.062,0.,.072))]=1
        # Only extend the donor cut. The raised seam at the back of the
        # collar can have the same warm colour as the model’s neck.
        end=1.612-.55*np.clip(y-.001,0.,.074)
        upper=(side<.10)&(y>-.099)&(z>1.542)&(z<end)
        flags[upper&warm&(flags==1)]=2
        bare=(side>.187)&(z>.969)&(z<1.455)&skin
        part=sum(q.w[i]for i in q.faces.T).argmax(1)
        flags[bare&np.isin(part,[4,5,6,8,9,10])]=3
        flags[(part>=12)|(part==0)]=8
        assert not np.any((flags==3)&(z<.969))
    if q.name=='Metal':
        # The open throat of the breastplate runs below the neck joint.
        # Follow the unlit albedo through that crescent on the sternum.
        r,g,b=samples(q)
        bare=(r-b>=51)&(r-g>23)&(g-b>13)&(r>96)
        neck=(z>1.477)&(z<1.585)&(side<.112)&(y>-.108)&(y<.102)
        flags[(flags!=1)&neck&bare]=2
        # The old jaw projects forward of the neck at its lowest point,
        # especially visible from below on the backward reaction.
        jaw=(side<.10)&(y>.052)&(z>1.570-.214*np.clip(y-.054,0,.074))
        flags[jaw]=1
        # Keep the original neck up to the back of the jaw. The local
        # colour separates the rough, dark suit lining from the throat.
        end=1.614-.61*np.clip(y-.006,0.,.069)
        upper=(side<.090)&(y>-.099)&(z>1.555)&(z<end)
        flags[upper&bare]=2
        # Check that the moved bracer and the trouser stripes are protected.
        part=sum(q.w[i]for i in q.faces.T).argmax(1)
        leg=(part>=12)|(part==0)
        flags[leg]=8
        assert not np.any((flags==2)&(z<1.47))
        assert not np.any((flags==3)&(z<.88))
    if q.name in ('Metal','Jacket','Leather'):
        # Carry just the underside of the original throat into the
        # socket. The chin and cheeks come from the shared head.
        neck=(side<.080)&(y>.012)&(z>1.534)&(z<1.629)
        flags[neck&(flags==1)&(z<1.606-.24*y)]=2
        flags[neck&(y>.085)&(z>1.542)]=1
    if q.name=='Leather':
        # Retain all of the shaded nape inside the original head cut.
        flags[(flags==1)&(y<.0)&(y>-.087)&(side<.064)&(z<1.618)]=2
    return flags
