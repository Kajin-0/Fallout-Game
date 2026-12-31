"""Render the corrected Combat performance and export actions for the full rig."""
import combat as c, registry
from render import *
import render as src
from PIL import ImageDraw

def measurements(q,b,m):
    gap=0.
    for j,tag in ((5,'grip'),(9,'mount')):
        if j in q.sockets and tag in q.notes:
            at=q.p[j+2]+q.frames[j]@hands.spec(q.name,1 if j==5 else -1,q.shapes[j])[1]
            gap=max(gap,float(np.linalg.norm(q.notes[tag]-at)))
    err=max(abs(np.linalg.norm(q.p[j+1]-q.p[j])-q.L[j]) for j in [5,6,9,10,12,13,16,17])
    return [gap,err]

def task(k,i):
    q,b=src.q,src.b
    q.w=raw_weights
    q,b=c.evaluate(k,i)
    q.w=fitted
    rec=legacy.get((k,i))
    b.ppm=rec[2] if rec else 127.5
    if k=='shift':b.ppm=170.
    if '/' not in k or k.split('/')[1] in ('High','Low','Idle','Fire','FireHigh','Raise','RaiseHigh','Equip') and not k.startswith('spear'):
        b.lock=q.skin()[:,2].min()
    cells,marks,drop=render_at(b)
    m,meta,gap=src.capture(q,b)
    stats=measurements(q,b,m)
    meta['markers']={name:(v-[0,0,b.lock]).tolist() for name,v in marks.items()}
    meta['floor']=float(b.lock)
    out=[]
    for d,(im,x,y,p) in enumerate(cells):
        if not k.endswith('/Run'):im=im.filter(ImageFilter.GaussianBlur(.39))
        uv=p.get('muzzle',p.get('tip',[]))
        if 'tip' in p:uv+=p['butt']
        if k.endswith('/Run'):
            expected=runsets['Combat'][k.split('/')[0]][i][d][7:]
            if expected:
                assert abs(A(expected[:2])-uv[:2]).max()<.02,(k,i,d,expected,uv)
            uv=expected
        if rec:
            _,_,_,w,h,ox,oy=rec[3][d]
            a=align(im,x,y,w,h,round(ox),round(oy))
            assert int(A(im)[:,:,3].sum())-int(A(a)[:,:,3].sum())<900,(k,i,d,x,y,im.size)
            im,x,y=a,ox,oy
        alpha=A(im)[:,:,3]
        assert max(alpha[[0,-1]].max(),alpha[:,[0,-1]].max())<90,(k,i,d)
        out.append((im,x,y,uv))
    return m,meta,float(b.ppm),out,*stats

def init():
    global raw_weights,fitted,legacy
    src.load_actor('Combat')
    raw_weights=src.q.w;c.plates(src.q);fitted=src.q.w
    legacy={}
    for key,m,meta,ppm,rows in registry.frames('Combat'):
        if not key.isdigit():continue
        k=rows[0][0].split('-')[0]
        if k=='interact' or key=='204':continue
        i=int(key)-dict(shift=0,kick=119,react=200,punch=110)[k]
        legacy[k,i]=(key,m,ppm,rows)

def preview():
    rows=[('pistol/Idle',range(11)),('pistol/High',range(9)),('huntingRifle/FireHigh',range(4)),('punch',range(8)),('kick',range(0,16,2)),('free/Run',range(0,20,3))]
    a=Image.new('RGB',(2420,len(rows)*510),'#49443d')
    for j,(k,rg) in enumerate(rows):
        for f,i in enumerate(rg):
            cells=task(k,i)[3]
            for r,d in enumerate([1,2]):
                im,x,y,_=cells[d];a.paste(im,(round(219*f+85-x),round(j*510+r*255+224-y)),im)
    a.resize((1331,round(a.height*.55))).save(O/'preview.jpg',quality=96)

def make(w):
    records={}
    if w=='classic':tasks=legacy
    else:tasks=[(k,i) for k,take in human['Combat'].items() if k.startswith(w+'/') for i in range(len(take))]
    if w=='free':tasks=[('free/Run',i) for i in range(len(runsets['Combat']['free']))]
    for k,i in tasks:
        records[k,i]=task(k,i)
    print(w,len(records),'socket and length maxima',np.max([v[-2:] for v in records.values()],axis=0),flush=True)
    pickle.dump(records,open(O/f'Combat-{w}.pkl','wb'),protocol=5)

if __name__=='__main__':
    init()
    for w in sys.argv[1:]:
        if w=='preview':preview()
        else:make(w)
