"""One pair of rows per bearing. True source and native registered render.
The detail board shows identical crops of the two, and signed disagreement.
"""
import walkpair
from boards import *
from motion_data import points,target,exclude
walkpair.source_walk=lru_cache(1)(walkpair.source_walk)
native=out/'measurements/walk'
@lru_cache(4)
def atlas(look):
    return Image.open(native/(look+'-native.png')).convert('RGBA')
def pair(look,key):
    human=look=='human';d=key[:-1];i=int(key[-1])-1
    src=walkpair.source(human,d,i)
    t=atlas(look);n=src.height;x=320*i;y=n*dirs.index(d)
    rend=t.crop((x,y,x+320,y+n))
    assert np.array_equal(np.asarray(src.getchannel('A'))>=128,target(human,key))
    return src,rend
def framing(look):
    return (30,8,290,368) if look=='human' else (60,32,260,272)
def compare(look,key):
    a,b=pair(look,key)
    x=np.asarray(a.getchannel('A'))>=128;y=np.asarray(b.getchannel('A'))>=128
    c=np.empty((*x.shape,3),'u1');c[:]=(35,39,44)
    c[x]=(243,163,73);c[y]=(81,185,227);c[x&y]=(118,126,132)
    return a,b,Image.fromarray(c)
def sheet(look):
    h=look=='human'
    dest=out/'stills'/('06-vault-walk.png' if h else '05-armor-walk.png')
    f=framing(look);u,v=f[2]-f[0],f[3]-f[1];w=312 if h else 320
    height=v*w//u
    pitch=w+8;step=height*2+58
    data=read(native/(look+'-scores.json'))['all48']
    mean=100*data['mean']
    panel=printed(dest,pitch*8+160,6*step+203,named(look)+'    /    walk     ·     %.2f%%  mean'%mean,
        'Art over native render      •      80 ms per column      •      Amber cells held out')
    for i in range(8):
        label(panel,120+i*pitch+w//2,126,'%d     /     %d ms'%(i+1,i*80),22,soft,'Bold','mm')
    for j,d in enumerate(dirs):
        y=150+j*step
        label(panel,64,y+height-1,d,28,warm,'Heavy','mm')
        for k,x in [('ART',height//2),('05',height+height//2)]:
            label(panel,64,y+x,k,23,soft,'Black','mm')
        for i in range(8):
            key=d+str(i+1);flag=key in exclude[look]
            x=120+i*pitch
            for m,t in enumerate(pair(look,key)):
                z=y+m*(height+3)
                a,b,X,Y=t.getbbox()
                assert f[0]<=a<X<=f[2] and f[1]<=b<Y<=f[3],(key,t.getbbox())
                slab(panel,(x,z,x+w-1,z+height-1))
                tile(panel,x,z,t.crop(f),(w,height))
            color=warm if flag else paper
            if flag:hairline(panel,x,y+height*2+4,x+w-1,y+height*2+4,warm,3)
            label(panel,x+w//2,y+height*2+25,'%s     %.2f%%'%(key,data['values'][key]*100),21,color,'Bold','mm')
    label(panel,45,panel.height-32,
        'NW1 and NW2 touch the edge of the supplied sheet.' if h else 'The separate legibility sheet was excluded from the score.',
        20,soft,'Regular')
    label(panel,panel.width-44,panel.height-32,'One pose per column     /     640 ms',20,soft,'Regular','rm')
    panel.save(dest)
def details():
    dest=out/'stills/07-walk-details.png'
    g=printed(dest,3036,3200,'Reading the miss','Art     /     Rig 05     /     Orange missing, blue excess')
    rows=[('suit',['NE1','W1','SE3','E3','NE7','SE6','SE7']),('human',['W8','E8','NW6','NW8','NE2','NE7','SE3'])]
    for j,(look,keys) in enumerate(rows):
        k0=150+1470*j;f=framing(look);u,v=f[2]-f[0],f[3]-f[1]
        height=456;w=round(height*u/v)
        values=read(native/(look+'-scores.json'))['all48']['values']
        for i,k in enumerate(keys):
            x=158+i*406
            label(g,x+193,k0-21,k,26,warm,'Heavy','mm')
            for t,pic in enumerate(compare(look,k)):
                y=k0+t*460
                slab(g,(x,y,x+389,y+height-1))
                tile(g,x+(390-w)//2,y,pic.crop(f),(w,height))
                if i==0:label(g,83,y+height//2,('ART','05','Δ')[t],23,soft,'Heavy','mm')
            label(g,x+193,k0+1400,'%.2f%%'%(100*values[k]),23,paper,'Heavy','mm')
    label(g,48,g.height-53,'T-51b     /     Helmet rise from SE6 to SE7 measures 12 px in the drawing and 4 px in render.',21,soft,'Regular')
    label(g,g.width-48,g.height-53,'Vault 13     /     Watch the lead foot at W8.',21,soft,'Regular','rm')
    g.save(dest)
if __name__=='__main__':
    for tag in ['suit','human']:sheet(tag)
    details()
