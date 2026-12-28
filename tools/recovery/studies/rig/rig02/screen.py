"""Browser optical registration, using the shipped PNG readback of the WebP.
The mesh depth mask identifies which shoe is visible. Never shift an image by
the projected answer before estimating translation.
"""
from common import *
from PIL import Image,ImageDraw
import numpy as np,base64,io,shutil
from scipy import ndimage as ndi,optimize
def recipe(q,period='flat',scale=1):
    kind,inc,dst,foot,look,h,hz=q['id'].split('/')
    return dict(kind=kind,a=HEAD.index(inc),b=HEAD.index(dst),side=1 if foot=='R' else 0,look=look,h=int(h),scale=scale,
      window=period,peak=q['at'],expected=q.get('px'),metric=q.get('key'),id=q['id'])
def cases(dest,pilot=False):
    old=recipe(dict(id='turn/E/SE/R/armor/148/120',at=[-1,0]))
    route=recipe(dict(id='turn/NE/E/R/blue/214/120',at=[-1,0]))
    out={'old':old,'keeper':dict(route,n=5),'zoom':dict(old,scale=2)}
    if not pilot:
        m=read(dest/'checks/matrix.json')['boundaries']
        out['worst148']=recipe(m['148']['turn']['flat']['max'])
        out['worst']=recipe(m['all']['flat']['max'])
        out['worst96']=recipe(m['96']['turn']['flat']['max'])
        out['worst214']=recipe(m['214']['turn']['flat']['max'])
        out['rollIn']=recipe(m['all']['heel']['max'],'heel')
        out['rollOut']=recipe(m['all']['toe']['max'],'toe')
        out['worstZoom']=dict(out['worst148'],scale=2)
    return out
def collect(dest,work,pilot=False):
    jobs=cases(dest,pilot)
    work.mkdir(exist_ok=True,parents=True)
    plate={};index=read(dest/'atlases/manifest.json')['strips']
    js=(HERE/'raster_browser.js').read_text()
    def record(label,spec,result):
        folder=work/label;folder.mkdir(exist_ok=True)
        for j,row in enumerate(result['picks']):
            p=folder/f'{j:03}.png';p.write_bytes(base64.b64decode(row.pop('png')))
            row['png']=p.name
            assert row['id'].startswith(spec['look']+'/')
            key=row['id'].replace('/','_')+'_'+str(row['plate'])
            row['key']=key
            plate[key]=dict(suit=spec['look'],clip=index[row['id']]['clip'],t=row['plate'])
        save(folder/'trace.json',dict(spec=spec,**result))
    with chromium() as b,page(b,dest/'comparison.html',ready='window.walkLab?.available()',timeout=80000) as pg:
        pg.evaluate("walkLab.seek(0)")
        for label,spec in jobs.items():
            result=pg.evaluate(js,spec)
            record(label,spec,result)
            print(label,len(result['picks']),result['loaded'],flush=True)
    # The largest flat including starts at 148 is a different heading
    # from the largest moving turn. The yard embeds all the start strips.
    # Read the same pixels through its decoder, including that extra case.
    parity=dict(comparisonSha256=sha(dest/'comparison.html'),identical={},yardOnly=[])
    if not pilot:
        m=read(dest/'checks/matrix.json')['boundaries']
        jobs['overall148']=recipe(m['148']['all']['flat']['max'])
        parity['playableSha256']=sha(dest/'playable.html')
        driver="async item=>{"+(HERE/'route.js').read_text()+"\nreturn ("+js.replace("{lib}=walkLab","{lib}=PumpRig")+"\n)(item)}"
        with chromium() as b,page(b,dest/'playable.html',timeout=90000) as pg:
            for label,spec in jobs.items():
                result=pg.evaluate(driver,spec)
                folder=work/label
                if label=='overall148':
                    record(label,spec,result)
                    parity['yardOnly'].append(dict(case=label,frames=len(result['picks'])))
                else:
                    records=read(folder/'trace.json')['picks']
                    assert len(records)==len(result['picks'])
                    for a,player in zip(records,result['picks']):
                        assert all(a[k]==player[k] for k in ('id','plate','heel','toe','t','p','o')),label
                        assert (folder/a['png']).read_bytes()==base64.b64decode(player['png']),(label,a['t'])
                    parity['identical'][label]=len(records)
        print('Yard and viewer agree',parity,flush=True)
    save(work/'pages.json',parity)
    save(work/'plates.json',plate)
    save(work/'cases.json',jobs)
def mesh(dest,work,full=False):
    subprocess.run(['g++','-std=c++17','-O3','-fPIC','-shared',str(HERE/'depth.cpp'),'-o',str(work/'depth.so')],check=True)
    blender=os.environ.get('BLENDER','blender')
    cmd=[blender,'-b','--factory-startup','-noaudio','--disable-autoexec','-t','1',str(dest/'character.blend'),
         '--python-exit-code','2','-P',str(HERE/'visibility.py'),'--',str(work)]
    if full:cmd.append('--full')
    subprocess.run(cmd,timeout=300 if full else 180,check=True)
def image(frame,folder):
    return Image.open(folder/frame['png']).convert('RGBA')
def field(work,folder,spec,row):
    im=image(row,folder);arr=np.array(im,dtype=np.float32)/255
    scale=spec['scale'];h=spec['h'];z=h/202
    # Hard labels are read in Blender tile coordinates. This data is only
    # used for occlusion and choosing the pixels to track.
    depth=np.load(work/'masks'/(row['key']+'.npz'))['mask']
    k=spec['side']+1
    where=[4*k+1,4*k+2,4*k+3]
    if spec['window']=='heel':where=where[:1]
    if spec['window']=='toe':where=where[-1:]
    visible=np.isin(depth[0],where)
    shoe=np.isin(depth[k],where)
    count=int(shoe.sum());fraction=visible.sum()/max(1,count)
    y,x=np.indices((im.height,im.width))
    u=np.floor(((x+.5)/scale-row['o'][0])/z*2+320).astype(int)
    v=np.floor(((y+.5)/scale-row['o'][1]-h*.055)/z*2+522).astype(int)
    mask=visible[np.clip(v,0,639),np.clip(u,0,639)]&(u>=0)&(v>=0)&(u<640)&(v<640)
    alpha=arr[:,:,3]
    lum=arr[:,:,:3]@np.array([.299,.587,.114],dtype=np.float32)
    layers=np.stack([alpha,alpha*(lum-.32)*2.3],axis=0)
    return dict(layers=layers,visible=mask,cover=float(fraction),count=count,im=im)
def locate(a,b,scale):
    # Search the visible outsole border, including a narrow ring of background
    # and dark tread. Do not use current markers, motion or the other mask.
    y,x=np.nonzero(ndi.binary_dilation(a['visible'],iterations=2*scale))
    if len(x)<12 or a['cover']<.12:return None
    y0,x0=int(y.min())-8*scale,int(x.min())-8*scale
    y0=max(0,y0);x0=max(0,x0)
    test=b['layers'][:,y0:y.max()+8*scale+1,x0:x.max()+8*scale+1]
    src=a['layers'][:,y,x].astype(float)
    if np.sum(np.var(src,axis=1))<.0005:return None
    yy,xx=(y-y0).astype(float),(x-x0).astype(float)
    values=[ndi.spline_filter(mat,order=3,mode='nearest') for mat in test]
    def error(r):
        uv=[yy+r[1],xx+r[0]]
        sample=np.array([ndi.map_coordinates(m,uv,order=3,prefilter=False,mode='nearest') for m in values])
        return (sample-src).ravel()
    # A low-resolution search prevents matching a repeated tread line.
    starts=[(dx*scale,dy*scale) for dx in [-3,-2,-1,0,1,2,3] for dy in [-3,-2,-1,0,1,2,3]]
    trials=[np.log1p((error(p)/.085)**2).mean() for p in starts]
    fit=optimize.least_squares(error,starts[int(np.argmin(trials))],loss='soft_l1',f_scale=.075,
       max_nfev=15,ftol=1e-6,xtol=1e-6,gtol=1e-6,bounds=(-4.5*scale,4.5*scale))
    return fit.x/scale
def track(a,b,scale):
    u=locate(a,b,scale);v=locate(b,a,scale)
    if u is None or v is None:return None
    return dict(vector=((u-v)/2).tolist(),magnitude=math.dist(u,v)/2,closure=np.linalg.norm(u+v))
def inspect(label,work):
    f=work/label;raw=read(f/'trace.json');s=raw['spec'];rows=raw['picks']
    scale=s['scale'];images=[field(work,f,s,r) for r in rows]
    def closest(t):return min(range(len(rows)),key=lambda i:abs(rows[i]['t']-t))
    origin=closest(0)
    metric=s['metric'] or s['window']
    if metric=='mid':metric='flat'
    index=list(map(closest,s['peak']))
    def pair(i,j):
        a,b=rows[i],rows[j]
        return dict(t=[a['t'],b['t']],total=[a['total'],b['total']],projected=math.dist(a[metric],b[metric]),
             reads=[a['id']+'@'+str(a['plate']),b['id']+'@'+str(b['plate'])],
             visible=[images[i]['cover'],images[j]['cover']],optical=track(images[i],images[j],scale) if s['window']=='flat' else None)
    samples=[];visible=[]
    for i,(r,data) in enumerate(zip(rows,images)):
        measure=track(images[origin],data,scale) if s['window']=='flat' else None
        a=dict(t=r['t'],at=r['total'],id=r['id'],plate=r['plate'],visible=data['cover'],
           sourceAreaPx=data['count']/4,screenMaskPx=int(data['visible'].sum()),
           markerDelta=(np.array(r[metric])-np.array(rows[origin][metric])).tolist(),read=measure)
        if measure:
            a['residual']=math.dist(a['markerDelta'],measure['vector'])
            if min(images[origin]['cover'],data['cover'])>=.55 and measure['closure']<.5 and a['screenMaskPx']>=10:visible.append(i)
        samples.append(a)
    result=dict(spec=s,origin=rows[origin]['total'],pair=pair(*index),measurements=samples,readable=len(visible),count=len(rows),
              coverRange=[min(i['cover'] for i in images),max(i['cover'] for i in images)],root=raw['edge'])
    if len(visible)>1:
        peak=max((math.dist(samples[i]['read']['vector'],samples[j]['read']['vector']),i,j) for i in visible for j in visible if j>i)
        r=pair(peak[1],peak[2])
        result['maximumVisible']={'viaReference':peak[0],**r}
        result['maxDifference']=max(samples[i]['residual'] for i in visible)
    print(label,s['id'],len(visible),len(rows),'cover',np.round(result['coverRange'],2),'pair',round(result['pair']['projected'],3),
      np.round((result['pair']['optical'] or {}).get('magnitude',-1),3),'visible',round((result.get('maximumVisible') or {}).get('viaReference',-1),3),
      'error',round(result.get('maxDifference',-1),3),flush=True)
    return result
def board(work,dest,results):
    # The top row in each case is unmarked. The duplicate below shows the
    # depth-resolved band, a fixed guide and the two measured landmarks.
    groups=list(dict.fromkeys(x for x in ['old','keeper','worst148','overall148','worst','worst96','worst214','rollIn','rollOut'] if x in results))
    groups=[tag for i,tag in enumerate(groups) if not any(results[j]['spec']['id']==results[tag]['spec']['id'] and results[j]['spec']['window']==results[tag]['spec']['window'] for j in groups[:i])]
    im=Image.new('RGB',(1432,122+258*len(groups)),'#131a18');d=ImageDraw.Draw(im)
    d.text((16,16),'PUMP 07     /     BOOT CONTACT      +      BROWSER READBACK',font_size=24,fill='#ffce8c')
    d.text((16,58),'Above    actual pixels on gray at 2x.   Below    visible tread in mint, fixed white guide, amber heel and toe.   Times use the route clock.',font_size=17,fill='#d7e4db')
    d.text((16,86),'The optical estimate is in scene pixels. Only flat contacts use rigid translation. Heel and toe rolls change shape.',font_size=16,fill='#bacaba')
    for row,label in enumerate(groups):
        entry=results[label];spec=entry['spec'];path=work/label;trace=read(path/'trace.json')
        base=122+row*258;d.line((16,base,1416,base),fill='#69756a')
        k=spec['window']
        d.text((16,base+15),{'old':'E4 to SE5 · Rig 02','keeper':'Keeper pivot','worst148':'Largest turn at 148','overall148':'Largest flat at 148','worst':'Largest flat','worst96':'Turn at 96','worst214':'Turn at 214','rollIn':'Heel strike','rollOut':'Toe roll'}[label],font_size=20,fill='#f2be72')
        m=entry['pair']
        opt=m.get('optical')
        observed='Occluded' if k=='flat' and not entry['readable'] else ('No reliable read' if opt is None or opt['closure']>=.5 or min(m['visible'])<.55 else f"{opt['magnitude']:.2f} px")
        lines=[('T-51b' if spec['look']=='armor' else 'Blue 13')+'   /   '+str(spec['h'])+' px',
               HEAD[spec['a']]+' to '+HEAD[spec['b']]+'   /   '+('right' if spec['side'] else 'left')+' '+k,
               'Seam in center' if label in ('old','keeper') else 'Peak pair in center',
               'Projected    %.2f px'%m['projected'],('Optical    '+observed if k=='flat' else 'Pivoting contact'),
               'Visible    %.0f to %.0f%%'%tuple(x*100 for x in entry['coverRange'])]
        for y,line in enumerate(lines):d.text((16,base+53+29*y),line,font_size=16,fill='#e0e6d1')
        rows=trace['picks'];fixed=min(rows,key=lambda r:abs(r['t']))
        for col,t in enumerate([rows[0]['t'],*m['t'],rows[-1]['t']]):
            r=min(rows,key=lambda a:abs(a['t']-t));v=field(work,path,spec,r);x=260+292*col
            text=f"{r['total']:.3f}".rstrip('0').rstrip('.')
            if abs(r['total']-round(r['total']))>1e-8 and abs(r['total']-round(r['total']))<1e-4:
                text+=(' - eps' if r['total']<round(r['total']) else ' + eps')
            d.text((x,base+9),('Rest    ' if r['total']<0 else text+' ms    ')+r['id'].split('/')[1]+' @ '+str(r['plate']),font_size=15,fill='#e1dfcf')
            patch=Image.new('RGB',v['im'].size,'#71665d');patch.paste(v['im'],(0,0),v['im'])
            r0=base+33
            def zoom(p):return p.crop((19,39,161,93)).resize((284,108),Image.Resampling.NEAREST)
            im.paste(zoom(patch),(x,r0))
            rgb=np.array(patch);mask=v['visible'];rgb[mask]=(rgb[mask]*.45+np.array([58,245,201])*.55).astype('uint8')
            view=zoom(Image.fromarray(rgb));p=ImageDraw.Draw(view)
            def point(a):return (2*a[0]-38,2*a[1]-78)
            p.line((point(fixed['heel']),point(fixed['toe'])),fill='#fcffee',width=2)
            for key in ('heel','toe'):
                u,w=point(r[key]);p.ellipse((u-3,w-3,u+3,w+3),fill='#ffbf40',outline='#392025',width=1)
            im.paste(view,(x,r0+109))
    im.save(dest/'evidence/contact.png')
def run(dest,work,pilot=False,refresh=True):
    if refresh:collect(dest,work,pilot);mesh(dest,work)
    results={k:inspect(k,work) for k in read(work/'cases.json')}
    data=dict(method='Unmodified file playback sampler and decoded WebPs at DPR 1, hero without shadow on transparent canvas. Original 1672 x 941 scene coordinates. Alternate 2x samples scale both projection and field, divided by zoom for comparison. A 2x depth pass on the actual Blender meshes identifies the lower 65 mm band and compares its visible extent to the isolated shoe. Search uses alpha and premultiplied luma, an independent +/-3 px search, robust subpixel fit bounded to 4.5 px and the mean of forward and reversed reads. The joint and sole data are used only to compare the result. The maximum visible span requires both frames at least 55% visible, ten tread pixels and forward/reverse closure below 0.5 px. Visibility counts are given including failures. Rolls use geometry and visual checks only.',
              pages=read(work/'pages.json'),version='02',blender=sha(dest/'character.blend'),cases=results)
    save(dest/'checks'/('raster-pilot.json' if pilot else 'raster.json'),data)
    board(work,dest,results)
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]),'--pilot' in sys.argv,'--reuse' not in sys.argv)
