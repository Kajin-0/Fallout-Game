"""Broad phase in head-local coordinates, followed by triangle queries
on the fitted head and the real front sleeve, hand and weapon surfaces.
Throat intentionally overlaps the collar. Keep hair separate from the skin.
"""
from probe22 import *
import bank22,nod22
from composite22 import OFFSET,PINNED,pivot
from library22 import load,stage

class Crown:
    def __init__(self,q,i,full=True):
        v,_,f,uv,*_=bank22.head(i)
        # Retain hair silhouette for true foreground checks. The labels
        # separate styled fibres from the temple and rigid facial surface.
        v=v+np.array(pivot)+OFFSET.get(q.name,0.)
        self.q=q;self.index=i;self.name='ABCDO'[i]
        label=(np.arange(len(f))>=len(uv)).astype('i')
        keep=v[f,2].min(1)>1.56
        if not full:keep&=label==0
        keep&=(v[f,2].mean(1)>1.577)
        f=f[keep];label=label[keep]
        self.mesh=Surface(v,f,np.zeros(len(v),'i'),label)
        a=v[np.unique(f)]
        self.lo,self.hi=a.min(0),a.max(0)
        self.ready=bool(label.any())
    def near(self,v,f,margin=.046):
        keep=(((v>self.lo-margin)&(v<self.hi+margin)).all(1))
        mask=keep[f].any(1)
        if not mask.any():return None
        piece=f[mask]
        ids,inv=np.unique(piece,return_inverse=True)
        cloud=Surface(v[ids],inv.reshape(-1,3))
        result=[]
        for j in range(1+int(self.ready)):
            count=self.mesh.hits(cloud,[j])
            m=self.mesh.near(cloud.v,[j],.13)
            n=np.argmin(abs(m[:,0]))
            r=[count,round(float(1000*abs(m[n,0])),3),np.round(cloud.v[n]*1000,1).tolist()]
            result.append(r)
        return result
    def restore(self,x,v):
        if self.index==4:return v
        degrees=nod22.reach(self.q.name,x)[self.index]
        return nod22.relative(v,degrees,OFFSET.get(self.q.name,0.))
    def step(self,x,label,v,f,margin=.046):
        D=x.matrix(self.q)[3]@self.q.bind[3]
        return self.near(self.restore(x,(v-D[:3,3])@D[:3,:3]),f,margin)
def parts_near_head(x):
    q,cuffs,crowns=reference
    # All fingertips are within 0.26 m of their wrist. Include a further
    # 0.27 m about the head joint. A prop has its own expanded AABB.
    x.apply(q);parts={}
    head=x.p[3]
    body=None
    for i,j in enumerate([5,9]):
        if mag(x.p[j+2]-head)<.58:parts['Hand'+'RL'[i]]=hands.posed(q,j)[:2]
        if mag(x.p[j+2]-head)<.78:
            if body is None:body=q.deform()
            parts['Sleeve'+'RL'[i]]=body[cuffs[i][0]],cuffs[i][1]
    if q.prop is not None:parts['Item']=weapons22.place(*q.prop)[:2]
    rows={}
    for label,(v,f) in parts.items():
        results={}
        for h in crowns:
            a=h.step(x,label,v,f)
            if a:results[h.name]=a
        if results:rows[label]=results
    return rows

def check(q,b,focus=False,full=True):
    if q.name in PINNED:return
    crowns=[Crown(q,i,full) for i in [4,0,1,2,3]]
    ids=np.array([6,10])
    labels=(q.w[q.faces[:,0]]+q.w[q.faces[:,1]]+q.w[q.faces[:,2]]).argmax(1)
    global reference
    cuffs=[]
    for j in ids:
        at,idx=np.unique(q.faces[labels==j],return_inverse=True)
        cuffs.append((at,idx.reshape(-1,3)))
    reference=q,cuffs,crowns
    table={}
    t=time.time()
    use=[x for x in ordered(b) if not focus or x.k in ['pistol/Idle','pistol/Sweep']]
    with get_context('fork').Pool(int(os.environ.get('WORKERS',3))) as pool:
        values=pool.map(parts_near_head,use,chunksize=3)
    for x,rows in zip(use,values):
        if rows:
            table[x.label]=rows
            counts=0
            for name,v in rows.items():
                counts+=sum(r[0]for lens in v.values()for r in lens)
            if counts or focus:
                info=' '.join(name+' '+' '.join(k+'/'+'/'.join(str(r[0])+'x' if r[0] else str(round(r[1],1)) for r in rec)for k,rec in value.items())for name,value in rows.items())
                print(x.label,counts,info,flush=True)
    save(stage(q.name)/('brow.json' if focus else 'head.json'),table)
    print('examined',q.name,len(table),round(time.time()-t,1),flush=True)
if __name__=='__main__':
    n=sys.argv[1]
    check(*load(n),'focus'in sys.argv,'skin'not in sys.argv)
