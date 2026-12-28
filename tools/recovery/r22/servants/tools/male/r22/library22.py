"""Deterministic pose library and per-actor restart points.
The independent motion track, local surfaces and recipes contain no camera pixels.
"""
from motion22 import *
from cloth22 import install
from controls22 import correct
from dataclasses import fields

def stamp(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for s in iter(lambda:f.read(1024**2),b''):h.update(s)
    return h.hexdigest()
def stage(n):
    p=Q/'checkpoints'/n
    p.mkdir(parents=True,exist_ok=True)
    return p
def origin(q):
    return unique(original(q))
def prepare(n):
    q=actor(n)
    b=origin(q)
    install(q)
    return q,correct(q,b)
def packed(q,b):
    xs=ordered(b)
    props=np.zeros((len(xs),12),'d')
    for i,x in enumerate(xs):
        if x.prop is not None:props[i]=x.prop
    entries=[dict(k=x.k,i=x.i,h=x.kinds,v=float(x.elev),has=x.prop is not None,notes={k:np.asarray(v).tolist()for k,v in x.points.items()})for x in xs]
    # Preserve row order. JSON stores labels only and no binary pickles.
    return dict(info=np.array(json.dumps(entries,separators=(',',':'))),P=np.stack([x.p for x in xs]),D=np.stack([x.d for x in xs]),attachments=props,rest=q.zero,bind=q.bind,names=np.array(NAMES),parents=PARENT,weights=q.w,input=q.input_weights)
def track(path):
    data=np.load(path,allow_pickle=False)
    tmp={}
    for row,p,d,prop in zip(json.loads(str(data['info'])),data['P'],data['D'],data['attachments']):
        k=row['k']
        x=Key(k,row['i'],p,d,list(row['h']),prop if row['has']else None,row['v'],{a:np.array(m) for a,m in row['notes'].items()})
        assert x.i==len(tmp.setdefault(k,[]))
        tmp[k].append(x)
    return tmp
def articulation(q,b):
    # A correct centre-to-centre span can still be offset from the
    # end of the rotated parent after an independent clavicle edit.
    J=np.arange(1,20)
    bone=q.home[J]-q.home[PARENT[J]]
    worst=0.
    for x in ordered(b):
        errors=mag(np.einsum('ijk,ik->ij',x.d[PARENT[J]],bone)-(x.p[J]-x.p[PARENT[J]]))
        worst=max(worst,float(errors.max()))
        assert errors.max()<.00005,(q.name,x.label,NAMES[errors.argmax()+1],errors.max())
    return worst
def record(q,b,file=None):
    name=q.name;folder=stage(name)
    print('peak joint chain error mm',round(articulation(q,b)*1000,6),flush=True)
    if file is None:file=folder/'library.npz'
    # A concurrent validator may open the previous restart point while
    # this archive is being written. Replace only after full read-back.
    file=Path(file)
    pending=file.with_name(f'.{file.stem}.{os.getpid()}.npz')
    np.savez_compressed(pending,**packed(q,b))
    test=track(pending)
    for x,y in zip(ordered(b),ordered(test)):
        assert x.label==y.label and np.array_equal(x.matrix(q),y.matrix(q))
        assert x.kinds==y.kinds and np.array_equal(x.prop,y.prop)
    pending.replace(file)
    print('reopened',name,len(b),len(ordered(test)),stamp(file)[:14],flush=True)
    return file
def load(n):
    q=actor(n);install(q)
    path=stage(n)/'library.npz'
    d=np.load(path,allow_pickle=False)
    for k,y in [('rest',q.zero),('bind',q.bind),('weights',q.w),('input',q.input_weights)]:
        assert np.array_equal(y,d[k]),(n,k)
    return q,track(path)
if __name__=='__main__':
    from feet22 import coordinates
    from bank22 import build
    for n in sys.argv[1:]:
        q,b=prepare(n);record(q,b)
        if n=='Vault':
            from ground22 import prepare_master
            prepare_master()
        save(stage(n)/'cadence.json',coordinates(q,b))
        if n not in ['Combat','T51b']:build(q,b,int(os.environ.get('WORKERS','4')))
