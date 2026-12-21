"""Rebuild only the four affected CPU banks. Keep authored world origins,
unchanged crops, reach, firing sockets and every clock from the parent."""
from atlas import *
from shape import apply
import banks,transfer,subprocess,copy
from multiprocessing import get_context
from functools import lru_cache
Q=Path(os.environ['Q'])
log=Q/'logs'
def compact(a):return json.dumps(a,separators=(',',':'))
def read(text,name):
    return json.JSONDecoder().raw_decode(text.split('const '+name+'=')[1])[0]
def setup(n):
    global q,b,raw
    q=Rig(n);b=Baker(q)
    raw=q.v
    b.fit=apply(raw,np.load(Path(os.environ['R20'])/'review'/f'{n}-cpu.npz'))
    for k,z in [('v',raw),('faces',q.faces),('uv',q.uv),('weights',q.w)]:
        assert np.array_equal(z,np.load(O/f'{n}-cpu.npz')[k])
def render(arg):
    k,i=arg;w,act=k.split('/')
    transfer.apply(q,w,act,i)
    b.lock=motion[k][i]['ground']
    m=q.matrices();m[:,2,3]-=b.lock
    diff=abs(m-bones[k][i])
    changed=transfer.changed(w,act,i)
    assert (diff.max()>1e-5)==changed,(k,i,diff.max())
    prop=None
    if q.prop:
        _,p,T=q.prop
        assert abs(np.linalg.det(T)-1)<1e-5
        prop=np.r_[p-[0,0,b.lock],T.ravel()]
        if not changed:assert abs(prop-motion[k][i]['prop']).max()<1e-5
    if changed and act=='Idle':
        g=guide[i];err=abs(g[3,:3,:3]-m[3,:3,:3]).max()
        assert err<1e-5,(k,i,err)
    elif changed:assert diff[3,:3,:3].max()<1e-5
    # Explicit residuals from the palm to the prop landmark.
    errors=[0.]
    for j,t in [(5,'grip'),(9,'mount')]:
        if j in q.sockets and t in q.notes:
            errors.append(float(np.linalg.norm(q.sockets[j]-q.notes[t])))
    if changed:
        assert max(errors)<.0001,(k,i,errors)
        assert diff[[14,15,18,19]].max()<1e-5
    q.v=b.fit
    views,marks,z=banks.render_at(b);q.v=raw
    meta=dict(hands=[q.shapes[5],q.shapes[9]],ground=z,prop=None if prop is None else prop.tolist(),elevation=elevation(q),
              points={t:np.round(u-[0,0,z],6).tolist() for t,u in marks.items()})
    cells=[]
    for d,(im,x,y,a) in enumerate(views):
        im=im.filter(ImageFilter.GaussianBlur(.39))
        row=prior[k][i][d]
        uv=a.get('muzzle',[])
        if not changed:
            _,l,t,width,height,ox,oy,*expected=row
            src=im
            im=banks.align(im,x,y,width,height,ox,oy)
            assert np.asarray(src)[:,:,3].sum()==np.asarray(im)[:,:,3].sum(),(k,i,d)
            assert not expected or np.max(abs(A(expected)-uv))<.021,(k,i,d,expected,uv)
            x,y,uv=ox,oy,expected
        edge=max(np.asarray(im)[[0,-1],:,3].max(),np.asarray(im)[:,[0,-1],3].max())
        assert edge<96,(k,i,d,edge)
        cells.append((im,x,y,uv,int(edge)))
    return k,i,changed,m,meta,cells,[float(diff.max()),max(errors),float(b.drop)]
def arrange(records,n,w,path):
    # Near-full rifle pages need first-fit decreasing shelves instead of next-fit.
    for margin in [4,3,2]:
        shelves=[];high=0;output=[]
        for rect,im,x,y,uv in sorted(records,key=lambda r:(-r[1].height,-r[1].width)):
            width,height=im.width+2*margin,im.height+2*margin
            shelf=next((z for z in shelves if z[0]+width<=4096),None)
            if shelf is None:
                shelf=[0,high];shelves.append(shelf);high+=height
            u,v=shelf[0]+margin,shelf[1]+margin;shelf[0]+=width
            output.append((u,v,im))
            rect[:]=[path,u,v,*im.size,x,y]+uv
        if high<=4096:break
    assert high<=4096
    page=Image.new('RGBA',(4096,high))
    for u,v,im in output:page.paste(im,(u,v))
    page.save(dest/path,quality=87,method=3,alpha_quality=96)
    print(n,w,len(records),margin,high,flush=True)
    return [len(records),margin,high]
def main(n):
    global bones,motion,guide,prior
    text=subprocess.check_output(['git','show',os.environ['PIN']+':servants/engine/frames.js'],text=True)
    prior=read(text,'humanFrames')[n];files=read(text,'humanSheets')
    bones=dict(np.load(O/'prev'/(n+'-keys.npz')))
    motion=json.load(open(O/'prev'/(n+'-motion.json')))
    guide=np.load(O/'guide.npz')['pistol/Idle']
    table=copy.deepcopy(prior)
    audit={};pages={};fixed={'classic/shift':np.load(O/(n+'-final.npy'))}
    for w in transfer.pistols+['huntingRifle']:
        banks.capacity(n,w)
        path=n+'-'+w+'-0.webp';idx=files.index('art/human/'+path)
        tasks=[(k,i) for k,t in prior.items() if k.startswith(w+'/') for i in range(len(t))]
        assert {r[0] for k,i in tasks for r in prior[k][i]}=={idx}
        records=[];dups={}
        with get_context('fork').Pool(4,initializer=setup,initargs=(n,)) as pool:
            for k,i,change,m,meta,cells,stats in pool.imap(render,tasks):
                if change:
                    bones[k][i]=m;motion[k][i]=meta;fixed[k]=bones[k]
                audit[k+':'+str(i)]=[change,*stats,max(r[4] for r in cells)]
                for d,(im,x,y,uv,_) in enumerate(cells):
                    key=(x,y,tuple(uv),hashlib.sha256(im.tobytes()).digest())
                    if key not in dups:
                        rect=dups[key]=[]
                        records.append((rect,im,x,y,uv))
                    table[k][i][d]=dups[key]
        pages[w]=arrange(records,n,w,path)
    out='engine/frames.js';txt=Path(out).read_text()
    for k,t in table.items():
        for j,row in enumerate(t):
            if isinstance(row[0][0],int):
                table[k][j]=[[files[r[0]].split('/')[-1],*r[1:]] for r in row]
    final={k:[[[files.index('art/human/'+r[0]),*r[1:]] for r in row] for row in t] for k,t in table.items()}
    h=txt.index('const humanFrames=');tag='"'+n+'":'
    start=txt.index(tag,h)+len(tag)
    old,end=json.JSONDecoder().raw_decode(txt[start:])
    assert old==read(txt,'humanFrames')[n]
    Path(out).write_text(txt[:start]+compact(final)+txt[start+end:])
    np.savez(O/(n+'-keys.npz'),**bones)
    np.savez_compressed(O/(n+'-fixed.npz'),**fixed)
    (O/(n+'-motion.json')).write_text(compact(motion))
    (O/(n+'-table.json')).write_text(compact(table))
    (log/(n+'-banks.json')).write_text(json.dumps(dict(pages=pages,keys=audit),indent=1))
    print('takes',len(audit),sum(r[0] for r in audit.values()),'grip, ground, edge',np.max([r[2:] for r in audit.values()],0))
if __name__=='__main__':main(sys.argv[1])
