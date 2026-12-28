"""Camera and ruler calibration in source pixels, recorded before fitting."""
from grid import *
from PIL import ImageFilter
config=read(R/'data/stage.json')
obs=read(R/'data/vault.json')
arm=read(F/'data/standing/observations.json')
def mat(d,ppm):
 a=np.deg2rad(config['yaw'][d]);c,s=np.cos(a),np.sin(a)
 e=np.deg2rad(22.5)
 return np.array([[-c,s,0],[np.sin(e)*s,np.sin(e)*c,-np.cos(e)]])*ppm
def point(d,s,ppm):
 q=mat(d,ppm)
 q[:,0]*=s*(1 if d in dirs[:3] else -1)
 return q
def triangulate(reg):
 out={}
 for name in obs['paired']['E']:
    S,X=[],[]
    for d in dirs:
        v=np.array(obs['paired'][d][name]).reshape(-1,2)
        for i,pos in enumerate(v):
            S.extend(point(d,(-1)**i,reg['ppm']))
            X.extend(pos-reg['origins'][d])
    x=np.linalg.lstsq(S,X,rcond=None)[0];err=(S@x-X).reshape(-1,2)
    out[name]=dict(xyz=x.round(5).tolist(),rmsPx=round(float(np.mean((err**2).sum(1))**.5),2),residualPx=err.round(1).tolist())
 return out
def clean(m,holes=4):
 l,n=nd.label(m,np.ones((3,3)));m=l==(np.argmax(np.bincount(l.ravel())[1:])+1)
 l,n=nd.label(nd.binary_fill_holes(m)&~m)
 return m|(np.bincount(l.ravel())[l]<=holes)
def mask(d,look):
 if look=='suit':
    v=Image.open(steel); g=config['turnaround']; ann=arm
    x1,t,x2,b=read(steel.with_name('views.json'))['views'][d]['bodyBox']
 else:
    v=Image.open(vault);g=config['human'];ann=obs
    x1,t,x2,b=stand[d][0]
 p=np.array(v.convert('RGB'),float)[t:b]
 m=np.max(abs(p-p[:,:20].mean(1)[:,None,:]),2)>(9 if look=='suit' else 11)
 gate=Image.new('1',(256,b-t));draw=ImageDraw.Draw(gate)
 stop,polys=ann['shadowBands'][d]
 draw.rectangle((0,0,255,stop-t-1),fill=1)
 for poly in polys:draw.polygon([(x,y-t) for x,y in poly],fill=1)
 # Remove compression pinholes. Restore thin visible openings explicitly below.
 m=clean(nd.binary_closing(np.pad(m&np.array(gate),2))[2:-2,2:-2],68)
 x,y=np.subtract(g['floor'],g['origins'][d])
 pic=Image.new("1",(320,368));pic.paste(Image.fromarray(m),(x,y+t))
 if look=='suit':
    # Start from exactly the published 04 segmentation for the new gap diagnostic.
    pic=Image.open(F/'data/standing'/(d+'-reference.png')).convert('1')
 dd=ImageDraw.Draw(pic)
 for polygon in read(R/'data/gaps.json')[look].get(d,[]):
    dd.polygon(list(map(tuple,polygon)),fill=0)
 art=Image.new("RGB",pic.size,tuple(map(int,p[:,0].mean(0)))); art.paste(v.crop((0,t-4,256,b+3)),(x,y+t-4))
 return np.asarray(pic),art
def signed(a):return (nd.distance_transform_edt(a)-nd.distance_transform_edt(~a))-np.where(a,.5,-.5)
def traces():
 dest=R/'data'/'registered';dest.mkdir(exist_ok=True,parents=True)
 tab={}
 hold=read(R/'data/checks.json')
 board=Image.new('RGB',(1920,368*4))
 for i,d in enumerate(dirs):
    tile=Image.open(F/'data/standing/new'/(d+'.png'))
    prev=np.array(tile.getchannel('A'))>=128
    ref=np.array(Image.open(F/'data/standing'/(d+'-reference.png'))).astype(bool)
    tab[d]={}
    for yoff,k,ob in [(0,'human',obs),(736,'suit',arm)]:
        g=config['turnaround' if k=='suit' else k]
        a,src=mask(d,k)
        Image.fromarray(a).save(dest/(k+'-'+d+'.png'))
        if k=='suit':
            Image.fromarray(ref).save(dest/('legacy-'+d+'.png'))
        dist=signed(a)
        marks=ob['art'][d]
        xoff=np.subtract(g['floor'],g['origins'][d])
        x,y=np.where(a.T);top=y.min();h=int(np.ptp(y)+1);p=np.array(src)
        spans=[]
        for row in a[top+int(.2*h):top+round(.28*h)]:
            u=np.where(row)[0]
            if len(u): spans.append(int(np.ptp(u)+1))
        b=p.astype(float);red,green,blue=b.transpose(2,0,1)
        gold=(red>blue*1.35)&(green>63)&a
        gy,gx=np.where(gold)
        mid=(abs(gx-160)<30)&(abs(gy-top-124)<=10)
        picked={n:[int(v) for v in xy+xoff] for n,xy in marks.items() if n not in ['helmetEnd','waist','shoulder']}
        low=ob['secondaryAll']+ob['secondaryByView'][d]
        tab[d][k]=dict(height=h,upperBand=max(spans),marks=picked,secondary=low,
            **(dict(beltY=float(np.median(gy[mid])-top),ratio=round(100*float(np.median(gy[mid])-top)/h,2)) if k=='human' else
             dict(legacy_iou=round(100.0*int((ref&prev).sum())/int((ref|prev).sum()),3),gap_sensitive_iou=round(100.0*int((a&prev).sum())/int((a|prev).sum()),3))))
        p[a^nd.binary_erosion(a)]=[234,197,84]
        so=Image.fromarray(p);dd=ImageDraw.Draw(so)
        for n,(u,v) in picked.items():
            f='#ff7f56' if n in hold[k]['marks'] else '#7e95ab' if n in low else '#91ebeb'
            dd.ellipse([u-2,v-2,u+2,v+2],fill=f,outline='#19191f')
        board.paste(so,(320*i,yoff))
        q=np.zeros_like(p)+np.array([29,31,36],dtype='u1')
        if k=='human':
            v=np.maximum(0,1-abs(dist)/10)
            q[:,:,0]+=np.uint8(154*v*(dist<0));q[:,:,1]+=np.uint8(118*v*(dist>0));q[:,:,2]+=np.uint8(158*v*(dist>0))
        else:
            q[prev]=[104,115,122]
            q[prev&~a]=[87,187,232];q[~prev&a]=[238,144,78]
        q[a^nd.binary_erosion(a)]=[227,222,195]
        so=Image.fromarray(q);dd=ImageDraw.Draw(so)
        for box in hold[k]['boxes'].get(d,[]):dd.rectangle(box,outline='#93bd77',width=1)
        board.paste(so,(320*i,yoff+368))
 board.save(dest/'before.png')
 save(dest/'observed.json',tab)
 print([(d,q['human']['height'],q['human']['upperBand'],q['human']['beltY'],q['suit']['legacy_iou']) for d,q in tab.items()])
def fixed():
 config['human']=dict(ppm=170,width=320,height=368,floor=[160,326],origins=dict(NE=[125,315],E=[127,646],SE=[132,990],SW=[125,1331],W=[129,1669],NW=[126,2015]),
 method='Origins on the ground below pelvis. Paired waist and shoulder midpoint and bilateral heel bases with correction for foot depth and toe-out. Uncertainty about ±2–4 px. One camera scale per sheet. At 22.5 degrees, ≈286/0.924=310 projected upright pixels. Reserve ≈0.09 scene units for liner, dome and extra sole height below a ≈1.91-unit shell, giving ≈170 px per unit (±3). No absolute stature inferred.')
 save(R/'data/stage.json',config)
 estimate=triangulate(config['human'])
 save(R/'data/triangulated.json',estimate)
 print({k:(v['xyz'],v['rmsPx']) for k,v in estimate.items()})
 traces()
if __name__=='__main__':fixed()
