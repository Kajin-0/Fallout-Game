"""Isolate whole-sheet connected identities. Area integrate unassociated RGBA
via premultiplied sRGB. One physical scale. Translations precede sampling.
"""
from base03 import *
from scipy.sparse import csr_matrix
from scipy.signal import fftconvolve
def inputs(out):
    assert sha(SRC)=='54c4cb931bb48c8e9e3193ee4cf2bad627c99e41e74128e38949a28cd17a9716'
    assert sha(REF)=='3d263587d2c3e03520c4b3fd68d6bfbb9631865bfb7540b7702f597e747aeac9'
    assert SRC.stat().st_size==4163577
    sheet=Image.open(SRC)
    assert sheet.mode=='RGBA' and sheet.size==(2048,2048)
    x=np.asarray(sheet);a=x[...,3]
    core,n=nd.label(a>=128,ST);assert n==48
    soft,count=nd.label(a>0,ST)
    assert count==740
    boxes=nd.find_objects(soft)
    subjects=[]
    for j,sl in enumerate(nd.find_objects(core)):
        ids=np.unique(soft[sl][core[sl]==j+1])
        assert len(ids)==1
        lab=int(ids[0]);y,z=boxes[lab-1]
        subjects.append((lab,[z.start,y.start,z.stop,y.stop]))
    assert len(set(j for j,_ in subjects))==48
    subjects.sort(key=lambda t:sum(t[1][1::2]))
    subjects=[s for i in range(6) for s in sorted(subjects[8*i:8*i+8],key=lambda t:t[1][0])]
    missing=(a>0)&~np.isin(soft,[j for j,_ in subjects])
    assert missing.sum()==1124 and a[missing].max()==13
    data=dict(file='rig/rig03/input/'+SRC.name,sha256=sha(SRC),bytes=SRC.stat().st_size,mode=sheet.mode,size=sheet.size,
       components128=n,componentsPositive=count,rejectedIslands=count-n,rejectedPixels=int(missing.sum()),rejectedMax=int(a[missing].max()),
       equivalentRejectedOpaqueArea=float(a[missing].sum()/255),connectedPixels=int(np.count_nonzero(a)-missing.sum()),retainedUnder128=int(((a>0)&(a<128)&~missing).sum()),
       edgeMethod='8-connect all nonzero alpha. Keep the unique full identity containing each solid figure. No color tests on PNG. Outside is transparent.')
    xy=read(INPUT/'offsets.json');assert HEAD==xy['headings'] and xy['scale']==S
    manifest=read(ROOT/'rig/manifest-v9.json')
    files={}
    for name,r in manifest['sources'].items():
        f=ROOT/'references/actors'/r['edition']/r['file']
        assert sha(f)==r['sha256'];files[str(f.relative_to(ROOT))]=r['sha256']
    for d,r in manifest['directions'].items():
        f=ROOT/'dist/art'/('courier-'+d+'.webp')
        assert sha(f)==r['sha256'] and len(r['cells'])==58
        files[str(f.relative_to(ROOT))]=r['sha256']
    data['verifiedV9Routes']=files
    jobs={};cuts=0
    for ix,(k,d,i) in enumerate(PF):
        lab,box=subjects[ix]
        l,t,r,b=box;z=soft[t:b,l:r]==lab
        rgba=x[t:b,l:r].copy();rgba[~z]=0
        c=manifest['directions'][d.lower()]['cells'][i+1]
        assert c['name']=='Walk' and c['col']==i
        L,T,R,B=c['source']
        dx0=c['left']+c['wide']/2-(L+R+1)*S/2
        dy0=c['top']+c['tall']/2-(T+B+1)*S/2
        u=xy['frames'][ix];assert u['x']==dx0 and u['y']==dy0
        xx,yy=np.nonzero(z.T)
        cut=int(((xx+l<i*256)|(xx+l>=(i+1)*256)).sum())
        cuts+=cut
        props=dict(component=lab,sourceBox=box,sourcePixels=int(z.sum()),alphaSum=int(rgba[...,3].sum()),
          touchesSheet=int(rgba[0,:,3].astype(bool).sum()) if t==0 else int(rgba[-1,:,3].astype(bool).sum()) if b==2048 else 0,
          wrong256=cut,origin=[dx0,dy0],fit=[u['dx'],u['dy']],saturated=max(abs(u['dx']),abs(u['dy']))==8)
        jobs[k]=(rgba,props)
    assert sum(p['sourcePixels'] for _,p in jobs.values())==data['connectedPixels']
    assert sum(p['saturated'] for _,p in jobs.values())==12
    data['crossing256']=cuts;data['posesCrossing256']=[k for k,(_,p) in jobs.items() if p['wrong256']]
    data['components']={k:v[1] for k,v in jobs.items()}
    save(out/'checks/source.json',data)
    return jobs
def area(dest,source,x):
    u=x+np.arange(source)*S
    lo=np.floor(u).astype(int);delta=np.minimum(1-(u-lo),S)
    assert min(lo)>=0 and max(lo)+1<dest
    return csr_matrix((np.r_[delta,S-delta],(np.r_[lo,lo+1],np.tile(np.arange(source),2))),shape=(dest,source))
def sample(rgba,p,delta):
    h,w=rgba.shape[:2];l,t,r,b=p['sourceBox']
    x,y=np.add(p['origin'],delta)+np.array([l,t])*S
    mx=area(320,w,x);my=area(272,h,y)
    z=rgba.astype(float);z[...,:3]*=z[...,3:]
    z=(my@z.reshape(h,-1)).reshape(272,w,4)
    z=(mx@z.transpose(1,0,2).reshape(w,-1)).reshape(320,272,4).transpose(1,0,2)
    assert abs(z[...,3].sum()-p['alphaSum']*S*S)<1e-5
    z[...,:3]/=np.maximum(z[...,3:],1e-8)
    a=np.rint(z).clip(0,255).astype(np.uint8)
    # Nearest RGB only in *fully transparent* texels for straight-alpha importers.
    flat=a[...,3]==0
    idx=nd.distance_transform_edt(flat,return_distances=False,return_indices=True)
    a[flat,:3]=a[idx[0][flat],idx[1][flat],:3]
    return Image.fromarray(a)
def clean_original(d,i,diagnostic=False):
    # This applies ONLY to the user's opaque, purple-background *reference crop*.
    # Separate secondary diagnostic, registered before measuring any candidate.
    im=source_crop(d,i)
    r,g,b=np.asarray(im,dtype=int)[...,:3].transpose(2,0,1)
    y=np.arange(148)[:,None]
    pale=(g>47)&(r-g<50)
    dark=(g>17)&(g-r>=6)&(g-b>=9)
    # Avoid interpreting the compressed gray crosshatch as tread.
    field=(g>=17)&(r-g<50)&(y<100)
    low=(nd.median_filter(g,3)>46)&(g>22)
    core=(y>=100)&(low|dark)
    a=nd.binary_closing(field|core,iterations=1)
    z,n=nd.label(a,ST);sizes=np.bincount(z.ravel());sizes[0]=0
    a=sizes[z]>=42
    gaps,n=nd.label(~a)
    sizes=np.bincount(gaps.ravel())
    a|=(sizes[gaps]<=16)
    im.putalpha(Image.fromarray(255*a.astype('uint8')))
    return locked.register(im,[52,134],202/137)
def anchors(im):
    # Descriptive anchors independent of correspondence annotations.
    m=mask(im);y,x=np.where(m);top=y.min()
    cy=y.min()
    # Midline through the thick central casting excludes hanging gauntlets.
    center=[]
    for y0 in range(144,162):
        z,n=nd.label(m[y0])
        bins=np.bincount(z);bins[0]=0
        if n:center.append(np.where(z==bins.argmax())[0].mean())
    return np.array([np.median(x[y<cy+5]),float(top),np.median(center),float(y.max())])
def analysis(out,jobs,raw,fit,alt):
    measured={}
    for k,(rgba,p) in jobs.items():
        target=mask(ref(k)[0]);a=mask(raw[k])
        ov=fftconvolve(target.astype(float),a[::-1,::-1].astype(float))
        ov=np.rint(ov[271-16:272+16,319-16:320+16])
        score=ov/(a.sum()+target.sum()-ov)
        y,x=np.where(a)
        yy,xx=np.indices(score.shape)-16
        edge=(x.min()+xx<0)|(x.max()+xx>=320)|(y.min()+yy<0)|(y.max()+yy>=272)
        score[edge]=-1
        dx,dy=p['fit']
        # Independent displacement diagnostic only. No new per-pose rescale.
        u,v=np.unravel_index(np.argmax(score),score.shape)
        measured[k]=dict(raw=anchors(raw[k]).tolist(),reference=anchors(ref(k)[0]).tolist(),secondary=anchors(alt[k]).tolist(),
          rawIoU=iou(target,a),fitIoU=iou(target,mask(fit[k])),fit=list(p['fit']),**{'fitAnchors':anchors(fit[k]).tolist()},
          saturated=p['saturated'],peak=[int(v-16),int(u-16)],peakIoU=float(score[u,v]))
    save(out/'checks'/'packing.json',measured)
    for k,f in measured.items():
        if f['saturated'] or k in ('SE5','SE6','SE7','SE8'):
            print(k,f['fit'],f['peak'],round(f['fitIoU'],3),round(f['peakIoU'],3),'fit−ref',np.round(np.subtract(f['fitAnchors'],f['reference']),1))
def atlas(out,kind):return Image.open(out/'atlases'/(kind+'.png')).convert('RGBA')
def boards(out,orig,alt,fit):
    for name,lst in [('mask', ['E3','NE3','SE3','SW3','W7','NW7']),('drift',['SE5','SE6','SE7','SE8','NE7','NE8'])]:
        g=Image.new('RGB',(6*182+14,4*244+40),'#152022')
        for j,k in enumerate(lst):
            label(g,10+j*182,9,k)
            for u,im in enumerate([orig[k],alt[k],locked.blend(orig[k],alt[k]),fit[k]]):
                paste(g,im.crop((70,32,250,272)),j*182+7,34+244*u)
        g.save(out/'evidence'/(name+'.png'))
def main(out):
    db(out);jobs=inputs(out)
    orig={k:ref(k)[0] for k in keys}
    alt={k:clean_original(d,i) for k,d,i in PF}
    raw={k:sample(r,p,[0,0]) for k,(r,p) in jobs.items()}
    fit={k:sample(r,p,p['fit']) for k,(r,p) in jobs.items()}
    analysis(out,jobs,raw,fit,alt)
    boards(out,orig,alt,fit)
    for label,images in [('source',alt),('locked',orig),('raw',raw),('fit',fit)]:
        print(label,save_atlas(out,label,images))
if __name__=='__main__':main(Path(sys.argv[1]))
