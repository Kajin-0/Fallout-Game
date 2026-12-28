"""All 96 archive cells, matched to both generations of native Cycles output."""
import walkpair
from boards import *
from motion_data import points,target,exclude
walkpair.source_walk=lru_cache(1)(walkpair.source_walk)
native=out/'measurements/walk'
@lru_cache(4)
def atlas(look,old=False):
    root=control/'measurements/walk' if old else native
    return Image.open(root/(look+'-native.png')).convert('RGBA')
@lru_cache(96)
def triple(look,key):
    human=look=='human';d=key[:-1];i=int(key[-1])-1
    src=walkpair.source(human,d,i)
    n=src.height;x=320*i;y=n*dirs.index(d)
    assert np.array_equal(np.asarray(src.getchannel('A'))>=128,target(human,key))
    return (src,)+tuple(atlas(look,old).crop((x,y,x+320,y+n)) for old in [True,False])
def compare(look,key):
    a,old,b=triple(look,key)
    return a,b,colors(np.asarray(a.getchannel('A'))>=128,np.asarray(b.getchannel('A'))>=128)
def framing(look):
    return (30,8,290,368) if look=='human' else (60,32,260,272)
def sheet(look):
    h=look=='human'
    dest=out/'stills'/('06-vault-walk.png' if h else '05-armor-walk.png')
    f=framing(look);u,v=f[2]-f[0],f[3]-f[1]
    scale=1.1 if h else 1.4
    w=round(u*scale);height=round(v*scale)
    pitch=w+9;step=height*3+62
    data=read(native/(look+'-scores.json'))['all48']
    old=read(control/'measurements/walk'/(look+'-scores.json'))['all48']
    mean=100*data['mean']
    g=printed(dest,pitch*8+160,6*step+209,named(look)+'     /     Walk     ·     %.2f%%  mean'%mean,
        'Drawing, Rig 05, Rig 06     ·     Overlap and change in percentage points')
    for i in range(8):
        label(g,120+i*pitch+w//2,126,'%02d    /    %d ms'%(i+1,i*80),23,soft,'Bold','mm')
    for j,d in enumerate(dirs):
        y=150+j*step
        label(g,59,y+height*3+28,d,26,warm,'Heavy','mm')
        for num,k in enumerate(('ART','05','06')):
            label(g,60,y+(height+3)*num+height//2,k,22,warm if num==2 else paper,'Black','mm')
        for i in range(8):
            key=d+str(i+1);x=120+i*pitch
            for m,t in enumerate(triple(look,key)):
                z=y+m*(height+3)
                slab(g,(x,z,x+w-1,z+height-1))
                tile(g,x,z,cropped(t,f,scale))
            pct=data['values'][key]*100;delta=pct-old['values'][key]*100
            label(g,x+4,y+height*3+29,key,21,paper,'Heavy')
            label(g,x+w//2,y+height*3+29,'%.2f%%'%pct,21,paper,'Bold','mm')
            label(g,x+w-4,y+height*3+29,'%+.2f'%delta,21,cool if delta>0 else warm,'Bold','rm')
    label(g,45,g.height-32,
        'NW1 and NW2 touch the edge of the supplied sheet.' if h else 'The original walk-detail sheet defines the armor poses.',
        21,soft,'Regular')
    label(g,g.width-44,g.height-32,'One pose per column     /     640 ms',21,soft,'Regular','rm')
    g.save(dest)
def details():
    dest=out/'stills/07-walk-details.png'
    g=printed(dest,2870,2760,'Difficult drawings','Drawing     ·     Rig 05     ·     Rig 06     ·     Orange missing, blue excess')
    for j,(n,key) in enumerate([('suit','NE1'),('suit','W1'),('suit','E3'),('suit','SE3'),
        ('suit','SE6'),('suit','SE7'),('suit','SE8'),('suit','SW4'),
        ('human','NW6'),('human','NE2'),('human','NW8'),('human','W8')]):
        x=47+(j%2)*1408;y=131+(j//2)*439
        h=n=='human';scale=1. if h else 1.5
        m=read(native/(n+'-scores.json'))['all48']['values'][key]
        p=read(control/'measurements/walk'/(n+'-scores.json'))['all48']['values'][key]
        label(g,x+2,y,named(n)+'     /     '+key,23,paper,'Heavy')
        label(g,x+1354,y,'%.2f%%    →    %.2f%%'%(100*p,100*m),22,cool if m>=p else warm,'Bold','rm')
        f=framing(n)
        for k,img in enumerate([*triple(n,key),compare(n,key)[2]]):
            tile(g,x+344*k,y+28,composite(cropped(img,f,scale)))
    g.save(dest)
if __name__=='__main__':
    for n in ['suit','human']:sheet(n)
    details()
