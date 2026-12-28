"""Full-body evidence at one atlas pixel per display pixel.
All coordinates share the old fixed gate. Extra film below it remains visible.
"""
from common import *
from PIL import Image
from evidence import title,GOLD,MINT,CREAM
from evaluate import E,ref,get as historical
from pack import get
from plan import clip

GATE=(78,34,242,280)
INK='#333a37'
SAND='#c19e79'
def frame(dest,suit,d,k):
    q=HEAD.index(d)
    spec=clip('walk' if k else 'idle',q,q,(k-1)//4 if k else 0)
    im,pt=get(dest,suit,spec['key'],((k-1)%4)*80 if k else 0)
    box=im.getbbox()
    assert box[0]>=GATE[0] and box[1]>=GATE[1] and box[2]<=GATE[2] and box[3]<=GATE[3],(d,k,box)
    return im

def place(page,draw,x,y,im,fill):
    a=Image.new('RGBA',(320,320),fill)
    a.alpha_composite(im)
    page.paste(a.crop(GATE),(x,y))
    # Short lateral marks at the registered floor. No image registration per cell.
    v=y+245-GATE[1]
    for k in [x,x+157]:draw.line((k,v,k+6,v),fill='#e6d19c' if fill==INK else '#674632')

def lineup(dest,suit):
    name='T-51b' if suit=='armor' else 'Blue 13'
    page,g=title(1664,1700,'PUMP 07     /     '+name+'     +     SIX BEARINGS',
        'One atlas pixel per pixel. Short ticks at the common floor. Fixed 148 px stride model. Full alpha on charcoal and sunlit sand.')
    w=168
    for i in range(9):
        x=119+w*i
        g.text((x+82,110),'Neutral' if not i else f'{i}    /    {(i-1)*80} ms',anchor='mt',font_size=16,fill=GOLD if i in (0,3,7) else CREAM)
    for j,d in enumerate(HEAD):
        y=146+255*j
        g.text((26,y+109),d,fill=MINT,font_size=25)
        for k in range(9):
            im=frame(dest,suit,d,k)
            place(page,g,119+w*k,y,im,SAND if j%2 else INK)
    page.save(dest/'evidence'/('bearings-'+suit+'.png'))

def matchup(dest,old):
    a,b=[read(x/'evidence/scores.json') for x in (dest,old)]
    page,g=title(1664,1055,'PUMP 07     /     WHAT CHANGED IN THE WALK',
        'T-51b. Same frame and origin. West pose 1 and the weakest current pose in each other bearing. Percentages give silhouette overlap with the source.')
    for i,name in enumerate(['Source','v9','Rig 01','Rig 02']):
        x=38+195*i
        g.text((x+82,109),name,anchor='mt',font_size=20,fill=MINT if i==3 else CREAM)
        g.text((x+892,109),name,anchor='mt',font_size=20,fill=MINT if i==3 else CREAM)
    # Two three-row groups make a full-size comparison easy to scan.
    for j,d in enumerate(['W','SE','NE','E','SW','NW']):
        x0=0 if j<3 else 810
        y=142+299*(j%3)
        k=1 if d=='W' else min(range(1,9),key=lambda i:a['walk'][d][i-1]['iou'])
        src=ref(d,k-1)[0]
        ims=(src,E.old(d,k),historical(old,'armor',d,k)[0],frame(dest,'armor',d,k))
        # The two neighboring groups use their own caption band below each row.
        for i,im in enumerate(ims):
            x=38+195*i+x0
            place(page,g,x,y,im,INK)
            if i:
                score=E.iou(src,im.crop((0,0,320,272)))
                assert score==[a['walk'][d][k-1]['v9IoU'],b['walk'][d][k-1]['iou'],a['walk'][d][k-1]['iou']][i-1]
                g.text((x+82,y+257),f'{score:.2%}',anchor='mt',font_size=17,fill=MINT if i==3 else CREAM)
            else:
                g.text((x+82,y+257),f'{d}{k}    /    {(k-1)*80} ms',anchor='mt',font_size=17,fill=GOLD)
    page.save(dest/'evidence/walk-match.png')
if __name__=='__main__':
    dest,old=map(Path,sys.argv[1:])
    for suit in ['armor','blue']:lineup(dest,suit)
    matchup(dest,old)
