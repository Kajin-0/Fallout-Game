"""Fixed registration scoring. No candidate/mask centroids are used as alignments."""
import sys,re,json,math
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
from project import HEAD,ROOT,HERE,ART
read=lambda p:json.loads(p.read_text())
static=read(HERE/'static.json');annotations=read(HERE/'walk-annotations.json')
def save(p,data):p.write_text(json.dumps(data,indent=1))
def coords(x,y,origin,k):
    return [round(160+(x-origin[0])*k,4),round(245+(y-origin[1])*k,4)]
def register(im,origin,k):
    return im.transform((320,272),Image.Transform.AFFINE,(1/k,0,origin[0]-160/k,0,1/k,origin[1]-245/k),Image.Resampling.BICUBIC)
def armor_mask():
    # Rasterize the supplied Path2D geometry from stand(img,0) without a JS canvas.
    src=(ROOT/'dist/field.js').read_text()
    leg=re.search(r"const leg='([^']+)'",src)[1]
    head=re.search(r"const masks=\[\s*'([^']+)'",src)[1]
    hole=re.search(r"masks\[i\]\+' ([^']+)'",src)[1]
    im=Image.new('L',(2048,2048));draw=ImageDraw.Draw(im)
    for path,fill in [(head+leg,255),(hole,0)]:
        it=iter(re.findall(r'[A-Z]|\d+',path));points=[]
        for v in it:
            if v=='Z':break
            if v in ('M','L','Q'):action=v;v=next(it)
            a=(int(v),int(next(it)))
            if action=='Q':
                b=(int(next(it)),int(next(it)));start=points[-1]
                for t in np.linspace(0,1,20):
                    points.append(tuple((1-t)**2*u+2*(1-t)*t*v+t*t*w for u,v,w in zip(start,a,b)))
            else:points.append(a)
        draw.polygon(points,fill=fill)
    return im
def neutral(key):
    src=static[key];im=Image.open(ROOT/src['image']).convert('RGBA')
    if 'crop' in src:im=im.crop(src['crop'])
    else:im.putalpha(armor_mask())
    k=src['referencePx']/src['height'];o=src['sourcePivot']
    return register(im,o,k),{n:[*coords(x,y,o,k),w] for n,(x,y,w) in src['points'].items()}
def old(d,i):
    im=Image.open(ROOT/'dist/art'/('courier-'+d.lower()+'.webp'))
    x,y=i%8*320,i//8*272
    return im.crop((x,y,x+320,y+272))
def walk(d,i):
    x=round(52.875+105.4*i)-52;y=round(147.5*HEAD.index(d))
    im=Image.open(ART/'walk-detail.webp').convert('RGBA').crop((x,y,x+104,y+148))
    v=np.array(im).astype(int)
    mask=(v[:,:,1]>46)&(v[:,:,0]-v[:,:,1]<50)
    cc,n=nd.label(nd.binary_closing(mask,iterations=1))
    size=np.bincount(cc.ravel());size[0]=0
    mask=np.isin(cc,np.where(size>31)[0]);mask=nd.binary_fill_holes(mask)
    im.putalpha(Image.fromarray(np.uint8(mask)*255))
    yg,xg=np.where(mask);crown=yg.min();cx=np.median(xg[yg<crown+4])
    o=[52,134];k=202/137
    detail=annotations[d][i];assert len(detail)==len(annotations['keys']),(d,i)
    pts={'crown':[*coords(cx,crown,o,k),.86]}
    for key,val,w in zip(annotations['keys'],detail,annotations['weights']):
        if not val:continue
        if d in ('E','W') and key.startswith('shoulder'):w*=.48
        if key.startswith(('toe','heel')) and d in ('NW','NE'):w*=.7
        pts[key]=[*coords(*val,o,k),round(w,3)]
    return register(im,o,k),pts
def mask(im):return np.array(im)[:,:,3]>=128
def iou(im,other):
    a=mask(im);b=mask(other)
    return round(float((a&b).sum()/(a|b).sum()),5)
def dimensions(im):
    a=mask(im);y,x=np.where(a)
    leg=np.where(a[215:235,:])[1]
    lo=leg[leg<160];hi=leg[leg>=160]
    widths=np.where(a[72:109,:])[1]
    return dict(height=int(y.max()-y.min()+1),shoulderBand=int(widths.max()-widths.min()+1),
                stance=float(hi.mean()-lo.mean()),legGap=int(hi.min()-lo.max()-1))
def score(ref,cand,targets,features):
    residuals={}
    for k,(x,y,w) in targets.items():
        xy=features[k];dx=xy[0]-x;dy=xy[1]-y
        residuals[k]=dict(target=[x,y],candidate=xy,delta=[round(dx,3),round(dy,3)],weight=w,px=round(math.hypot(dx,dy),4))
    return dict(iou=iou(ref,cand),landmarks=residuals,**summary([dict(landmarks=residuals)]))
def summary(items):
    err=[r for el in items for r in el['landmarks'].values()]
    visible=[v for v in err if v['weight']>=.5]
    return {'count':len(err),'weightedMean':sum(e['weight']*e['px'] for e in err)/sum(e['weight'] for e in err),
            'visibleMean':np.mean([e['px'] for e in visible]),'visibleMax':max(e['px'] for e in visible),
            'visibleWithin3':sum(v['px']<=3 for v in visible),'visibleCount':len(visible)}
def blend(im,other):
    a=mask(im);b=mask(other)
    arr=np.zeros((272,320,3),dtype='uint8');arr[:]=[32,37,37]
    arr[a]=[246,171,81];arr[b]=[89,186,211];arr[a&b]=[211,222,204]
    return Image.fromarray(arr)
def full(out,folder,passid,mode):
    pts=read(folder/'points.json');allwalk={};stands={};splits={};features={}
    uncropped=[]
    def load(suit,d,i):
        path=folder/mode/(suit+'-'+d+'-'+str(i)+'.png')
        im=Image.open(path).convert('RGBA')
        if im.size!=(320,272):im=im.resize((320,272),Image.Resampling.LANCZOS)
        b=im.getbbox()
        uncropped.append(min(b[0],320-b[2],b[1],272-b[3]))
        return im
    proof=Image.new('RGB',(970,866),'#141b1a');draw=ImageDraw.Draw(proof)
    for j,k in enumerate(['armor-SE','blue-SW','blue-NE']):
        ref,land=neutral(k);s,d=k.split('-');p=pts[s][d][0]
        im=load(s,d,0);ff=p['features']
        if k=='blue-NE' and 'backBelt' not in ff:
            # Back face on the belt, directly opposite front, rest rotation is zero.
            x,y=ff['belt'];ff['backBelt']=[320-x,y-2*.126*math.cos(math.radians(150))*104*math.sin(math.radians(22.5))]
        res=score(ref,im,land,ff);features[k]=land
        res['reference']=dimensions(ref);res['projected']=dimensions(im)
        for field in ('shoulderBand','stance'):
            res[field+'ErrorPercent']=(res['projected'][field]/res['reference'][field]-1)*100
        if s=='armor':res['v9NeutralIoU']=iou(ref,old('SE',0))
        stands[k]=res
        for m,item in enumerate([ref,im,blend(ref,im)]):
            box=item.crop((80,40,240,272)).resize((180,261))
            proof.paste(box,(10+m*191,j*280+26),box if box.mode=='RGBA' else None)
        draw.text((10,4+j*280),k+'     /     SUPPLIED                RIG                       INTERSECTION',font_size=14)
        draw.text((601,54+j*280),f"IoU   {res['iou']:.1%}\nVisible mean   {res['visibleMean']:.2f} px\nStance   {res['stanceErrorPercent']:+.1f}%\nShoulder band   {res['shoulderBandErrorPercent']:+.1f}%\n\nAmber    reference only\nCyan      candidate only",font_size=19,spacing=7,fill='#d7e4cf')
    proof.save(out/'neutral.png')
    for d in ['E','SE','NW','W','NE','SW']:
        group=[]
        for i in range(8):
            ref,targets=walk(d,i)
            im=load('armor',d,i+1);features[d+str(i+1)]=targets
            result=score(ref,im,targets,pts['armor'][d][i+1]['features'])
            result.update(pose=i+1,v9IoU=iou(ref,old(d,i+1)))
            group.append(result)
        allwalk[d]=group
    for name,dirs in [('fit',['E','SE','NW','W']),('heldOut',['NE','SW']),('all',HEAD)]:
        items=[item for d in dirs for item in allwalk[d]]
        splits[name]=dict(summary(items),directions=dirs,meanIoU=np.mean([i['iou'] for i in items]),v9MeanIoU=np.mean([i['v9IoU'] for i in items]))
    targets=stands['armor-SE']
    scores=dict(passNumber=passid,mode=mode,neutral=stands,splits=splits,walk=allwalk)
    save(out/'scores.json',scores);save(out/'reference-points.json',features)
    # The first three bearings match in every review. Include all remaining poses too.
    for suit in ('armor','blue'):
        grid=Image.new('RGB',(9*163,6*240),'#252a2b')
        for j,d in enumerate(HEAD):
            for i in range(9):
                im=load(suit,d,i).crop((80,40,240,272))
                grid.paste(im,(i*163,j*240+6),im)
                ImageDraw.Draw(grid).text((i*163+3,j*240+6),d+' '+str(i),fill='#a7baad',font_size=12)
        grid.save(out/(suit+'-all.png'))
    save(out/'framing.json',{'smallestMarginPx':min(uncropped)})
    print('T-51b',targets['iou'],targets['visibleMean'],targets['reference'],targets['projected'])
    print('splits',splits)
    for name,items in stands.items():
        print(name,'ref→rig',[(k,*[round(v) for v in data['delta']]) for k,data in items['landmarks'].items()])
    for d,items in allwalk.items():
        print(d,[round(el['iou'],2) for el in items],round(np.mean([e['weightedMean'] for e in items]),2))
if __name__=='__main__':
    target=Path(sys.argv[1]);folder=Path(sys.argv[2]);n=int(sys.argv[3]);dest=target/'fit'/str(n)
    dest.mkdir(exist_ok=True,parents=True)
    full(dest,folder,n,sys.argv[4] if len(sys.argv)>4 else 'mask')
