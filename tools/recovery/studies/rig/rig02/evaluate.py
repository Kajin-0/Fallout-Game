"""Run the immutable Rig 01 scorer without moving a frame, origin or threshold."""
from common import *
sys.path.append(str(ONE))
import score as E
import numpy as np
from PIL import Image,ImageDraw
from functools import lru_cache
from plan import clip
STATIC=['armor-SE','blue-SW','blue-NE']
FIT=['E','SE','NW','W']
@lru_cache(None)
def ref(d,i):
    return E.neutral(d) if i is None else E.walk(d,i)
@lru_cache(None)
def prior(path,suit,d):
    return Image.open(path/'atlases'/f'{suit}-{d}.webp').convert('RGBA')
def get(folder,suit,d,i=None):
    if (folder/'atlases/points.json').is_file():
        return prior(folder,suit,d).crop((320*(i or 0),0,320*((i or 0)+1),272)),points(folder)[suit][d][i or 0]
    s=HEAD.index(d)
    t,k=(((i-1)%4)*80,(i-1)//4) if i else (0,0)
    key=clip('walk' if i else 'idle',s,s,k)['key']
    if (folder/'atlases/manifest.json').is_file():
        import pack
        im,points02=pack.get(folder,suit,key,t)
        return im.crop((0,0,320,272)),points02
    path=folder/'images'/suit/key
    data=records(path)
    return Image.open(path/f'{t:03}.png').convert('RGBA').crop((0,0,320,272)),next(o['markers'] for o in data['frames'] if o['time']==t)
@lru_cache(None)
def points(folder):return read(folder/'atlases/points.json')
@lru_cache(None)
def records(path):return read(path/'done.json')
def brightness(im):
    m=E.mask(im)
    l=np.asarray(im.convert('L'))
    return dict(quantiles=np.percentile(l[m],[5,50,99]).tolist(),byBand=[np.percentile(l[a:b][m[a:b]],[5,50,99]).tolist() for a,b in ((0,94),(94,156),(156,215),(215,272))],
      under8=round(float((l[m]<8).mean()),5),over244=round(float((l[m]>244).mean()),5))
def group(items):
    x=np.array([e['iou'] for e in items])
    return dict(E.summary(items),meanIoU=float(x.mean()),v9MeanIoU=float(np.mean([e['v9IoU'] for e in items])),
        worst=min([(e['iou'],e['label']) for e in items]))
def run(folder,dest,check=False,boards=True,contrast=None):
    folder=Path(folder);dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
    if check:old=read(folder/'evidence/scores.json')
    neutral={};walk={};splits={}
    im1=Image.new('RGB',(1070,830),'#141a1c');d1=ImageDraw.Draw(im1)
    im2=Image.new('RGB',(8*156+24,6*242+60),'#141a1c');d2=ImageDraw.Draw(im2)
    for draw in (d1,d2):
        draw.text((14,13),'LOCKED REGISTRATION       /       AMBER    reference only          CYAN    render only          LIGHT    shared silhouette',fill='#f0d5a4',font_size=16)
    def paste(grid,im,x,y,box=(83,38,237,261)):
        a=im.crop(box)
        if a.mode=='RGBA':grid.paste(a,(x,y),a)
        else:grid.paste(a,(x,y))
    for j,k in enumerate(STATIC):
        suit,d=k.split('-');target,land=ref(k,None);im,pt=get(folder,suit,d)
        x=E.score(target,im,land,pt['features'])
        if check:assert x['iou']==old['neutral'][k]['iou'],(k,x['iou'],old['neutral'][k]['iou'])
        x.update(reference=E.dimensions(target),projected=E.dimensions(im),
                 luma=dict(source=brightness(target),render=brightness(im)))
        for field in ('stance','shoulderBand'):
            x[field+'ErrorPercent']=(x['projected'][field]/x['reference'][field]-1)*100
        foot=[v['delta'] for n,v in x['landmarks'].items() if n.startswith(('ankle','heel','toe'))]
        x['meanFootDelta']=np.mean(foot,axis=0).tolist()
        neutral[k]=x
        if boards:
            y=50+j*257
            d1.text((12,y),k+'    SOURCE                      '+('RIG 01                       ' if contrast else '')+'EVALUATED                    MASK',font_size=15)
            seq=[target]+([get(Path(contrast),suit,d)[0]] if contrast else [])+[im,E.blend(target,im)]
            for ii,v in enumerate(seq):paste(im1,v,10+ii*174,y+22,(76,36,244,266))
            d1.text((731,y+40),f"Overlap      {x['iou']:.2%}\nMean (visible)   {x['visibleMean']:.2f} px\nShoulder band   {x['shoulderBandErrorPercent']:+.1f}%\nStance      {x['stanceErrorPercent']:+.1f}%\nFoot y bias     {x['meanFootDelta'][1]:+.2f} px",font_size=19,spacing=9,fill='#d3dfc7')
    for di,d in enumerate(FIT+['NE','SW']):
        walk[d]=[]
        for i in range(8):
            target,land=ref(d,i);im,pt=get(folder,'armor',d,i+1)
            x=E.score(target,im,land,pt['features']);x.update(label=d+str(i+1),pose=i+1,v9IoU=E.iou(target,E.old(d,i+1)))
            if check:assert x['iou']==old['walk'][d][i]['iou'],(d,i,x['iou'],old['walk'][d][i]['iou'])
            walk[d].append(x)
            if boards:
                y=49+di*242;xx=12+156*i;paste(im2,E.blend(target,im),xx,y+16)
                d2.text((xx,y),f"{d}{i+1}    {x['iou']:.1%}",font_size=14,fill='#dfceae' if d in FIT else '#8cd7cd')
        splits[d]=group(walk[d])
    for name,dirs in [('fit',FIT),('seenDiagnostic',['NE','SW']),('all',HEAD)]:
        splits[name]=dict(group([x for d in dirs for x in walk[d]]),directions=dirs)
    report=dict(neutral=neutral,splits=splits,walk=walk,registration='rig01/score.py, fixed α ≥ 128, 202 px body, floor (160,245), 80 ms samples 0..560',sha256=sha(ONE/'score.py'))
    save(dest/'scores.json',report)
    if boards:
        im1.save(dest/'neutral.png');im2.save(dest/'overlap.png')
    return report
def summarize(report):
    for k,v in report['neutral'].items():
        print(k,*(round(x,3) for x in [v['iou'],v['visibleMean'],v['shoulderBandErrorPercent'],v['stanceErrorPercent']]),v['meanFootDelta'],[a['quantiles'] for a in v['luma'].values()])
    print('mean, visible, worst',*(report['splits']['all'][x] for x in ('meanIoU','visibleMean','worst')))
    for d,row in report['walk'].items():print(d,round(report['splits'][d]['meanIoU']*100,1),' '.join(str(round(i['iou']*100,1)) for i in row))
if __name__=='__main__':
    src,dest=sys.argv[1:3]
    summarize(run(src,dest,'--check' in sys.argv,contrast=sys.argv[3] if len(sys.argv)>3 and not sys.argv[3].startswith('-') else None))
