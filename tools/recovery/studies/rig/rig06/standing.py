"""Registered turnaround measurements. Never use this segmentation to change a render."""
import sys,json,math,hashlib
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parent
DATA=ROOT/'data'/'standing'
def read(p):return json.loads(Path(p).read_text())
def save(p,x):
    p=Path(p);p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(x,indent=1,allow_nan=False)+'\n')
spec=read(ROOT/'data/stage.json')
directions=list(spec['yaw']);reg=spec['turnaround']
sheet=ROOT.parents[1]/spec['art']
assert hashlib.sha256(sheet.read_bytes()).hexdigest()==spec['artSha256']
OBS=read(DATA/'observations.json')
STUDY=read(sheet.with_name('views.json'))['views']
def off(k):return np.subtract(reg['floor'],reg['origins'][k])
def art(k):
    x,y=off(k);l,t,r,b=STUDY[k]['bodyBox']
    pic=Image.open(sheet).convert('RGB').crop((-x,-y,320-x,368-y))
    rgb=np.asarray(pic).astype(int)
    bg=np.median(np.concatenate([rgb[:,36:56],rgb[:,260:280]],1),axis=1)
    mask=(np.abs(rgb-bg[:,None,:]).max(-1)>9)
    mask[:t+y]=False;mask[b+y:]=False;mask[:,:l+x-2]=False;mask[:,r+x+2:]=False
    stop,borders=OBS['shadowBands'][k]
    allow=Image.new('1',pic.size);d=ImageDraw.Draw(allow)
    d.rectangle((0,0,319,stop+y-1),fill=1)
    for poly in borders:d.polygon([tuple(q+off(k)) for q in poly],fill=1)
    mask&=np.asarray(allow)
    mask=nd.binary_closing(mask,iterations=2)
    labels,n=nd.label(mask,np.ones((3,3)))
    mask=labels==(1+np.argmax(np.bincount(labels.ravel())[1:]))
    holes=nd.binary_fill_holes(mask)^mask
    labels,n=nd.label(holes)
    mask|=np.bincount(labels.ravel())[labels]<200
    # Never hide the source shadow in the visual comparison.
    a=Image.new('RGB',pic.size,tuple(map(int,bg[len(bg)//2])))
    a.paste(pic.crop((x,t+y-10,x+256,b+y+4)),(x,t+y-10))
    return a,mask
def fmt(x):return round(float(x),3)
def metrics(k,m,marks):
    ox,oy=off(k)
    y,x=np.where(m)
    t=int(y.min()-oy);b=int(y.max()+1-oy)
    topx=fmt(np.mean(x[y==y.min()])-ox+.5)
    h=b-t
    p={a:q for a,q in marks.items() if a not in ['shoulder','waist','helmetEnd']}
    p.update(crown=[topx,t])
    def span(n):return marks[n][1]-marks[n][0]
    meas=dict(height=h,shoulder=span('shoulder'),helmet=marks['helmetEnd']-t,waist=span('waist'),knee=p['knee'][1]-t,
       kneeToSole=b-p['knee'][1],beltToKnee=p['knee'][1]-p['belt'][1],elbowToWrist=p['wrist'][1]-p['elbow'][1],
       wristToTip=p['tip'][1]-p['wrist'][1],kneeToAnkle=p['ankle'][1]-p['knee'][1])
    return dict(visible=p,edges={a:marks[a] for a in ('shoulder','waist','helmetEnd')},crownRow=t,contactRow=b,
      contactRelativeToFloor=int(b+oy-326),pixels=meas,percent={a:fmt(v*100/h) for a,v in meas.items() if a!='height'})
def score(k,r,t,refmask,m):
    low=OBS['secondaryAll']+OBS['secondaryByView'][k]
    err={n:fmt(np.linalg.norm(np.subtract(q,t['visible'][n]))) for n,q in r['visible'].items()}
    reliable={n:v for n,v in err.items() if n not in low}
    shifts={n:fmt(t['percent'][n]-p) for n,p in r['percent'].items()}
    return dict(errorPx=err,reliablePx=reliable,spanDeltaPP=shifts,deltaHeight=t['pixels']['height']-r['pixels']['height'],
      deltaContact=t['contactRow']-r['contactRow'],medianReliable=fmt(np.median(list(reliable.values()))),
      iouPct=fmt(100*np.sum(refmask&m)/np.sum(refmask|m)),areaPct=fmt(100*(m.sum()/refmask.sum()-1)))
def compare(name,folder,obs,out):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    res={};allpoints={};summary=Image.new('RGB',(320*6,368*2),'#2b2c30')
    for i,k in enumerate(directions):
        im,m=art(k);Image.fromarray(m).save(out/(k+'-reference.png'))
        model=Image.open(Path(folder)/(k+'.png')).convert('RGBA')
        a=np.asarray(model)[:,:,3]>=128
        rf=metrics(k,m,OBS['art'][k]);rend=metrics(k,a,obs[k])
        stats=score(k,rf,rend,m,a);res[k]=dict(art=rf,render=rend,score=stats)
        allpoints.update({k+'.'+n:v for n,v in stats['reliablePx'].items()})
        print(k,'art',rf['pixels'],'render',rend['pixels'],'mask',stats['iouPct'],'med',stats['medianReliable'])
        pix=np.zeros((368,320,3),dtype=np.uint8);pix[:]=(31,33,36)
        pix[m]=(249,151,86);pix[a]=(78,168,223);pix[m&a]=(127,134,133)
        pic=Image.fromarray(pix);d=ImageDraw.Draw(pic)
        for n,q in rf['visible'].items():
            u,v=q+off(k);x,y=rend['visible'][n]+off(k)
            high=n in stats['reliablePx']
            d.line((u,v,x,y),'#131615',width=2 if high else 1)
            d.ellipse((u-2,v-2,u+2,v+2),'#ffe0a8' if high else '#c19472')
            d.ellipse((x-1,y-1,x+1,y+1),'#66ddff' if high else '#6a93ca')
        summary.paste(pic,(320*i,368))
        outline=np.array(im);outline[m^nd.binary_erosion(m)]=[232,174,80]
        summary.paste(Image.fromarray(outline),(320*i,0))
    summary.save(out/(name+'-overlay.png'))
    h=[res[k]['art']['pixels']['height'] for k in directions]
    meta=dict(name=name,description='Reference only uses manually delimited shadows, per-row background difference >9, two-pixel closing, main connected body, fill enclosed holes under 200 px. Raw render alpha ≥128. Horizontal registration and scale locked in stage.json. Rows are half-open. See observations.json for confidence and visibility.',
      views=res,medianReliablePx=fmt(np.median(list(allpoints.values()))),
      medianReliablePct=fmt(np.median([v*100/res[key.split('.')[0]]['art']['pixels']['height'] for key,v in allpoints.items()])),
      overTwoPercent={n:v for n,v in sorted(allpoints.items(),key=lambda t:-t[1]) if v>.02*res[n.split('.')[0]]['art']['pixels']['height']},
      meanMaskIoU=fmt(np.mean([r['score']['iouPct'] for r in res.values()])))
    save(out/(name+'.json'),meta)
    print('med',meta['medianReliablePct'],'IoU',meta['meanMaskIoU'],'outliers',meta['overTwoPercent'])
if __name__=='__main__':
    if len(sys.argv)==1:compare('old',DATA/'old',OBS['old'],DATA)
    else:compare(sys.argv[1],sys.argv[2],read(sys.argv[3]),sys.argv[4])
