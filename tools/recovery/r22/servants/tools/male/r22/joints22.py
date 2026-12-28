"""Radian-free reports of displayed keys. Distinguish intentional cuts from continuous takes."""
from motion22 import *
from math import pi
def clips(b):
    for k,v in b.items():
        w,a=k.split('/')
        if k=='classic/shift':
            yield k,v[:1]
            yield k+'/loop',v[1:]+v[1:2]
        elif k=='classic/react':
            s=[0,6,12,20,21] if len(v)==21 else [0,2,4,5,13]
            for i,j in zip(s,s[1:]):yield k+str(i),v[i:j]
        elif k=='classic/interact':
            yield k+'/pickup',v[:9]
            yield k+'/use',v[9:]
        elif a=='Run':
            yield k,v[:20]+v[:1]
            if w=='free':
                yield k+'R',[v[0],v[20],v[21],b['classic/shift'][0]]
                yield k+'L',[v[10],v[22],v[23],b['classic/shift'][0]]
        elif a=='Walk':yield k,v+v[:1]
        elif a.startswith('Stop'):
            yield k,b[w+'/Walk'][int(a[4]):int(a[4])+1]+v+[b[w+('/Ready' if w=='spear' else '/Idle')][0]]
        else:yield k,v
def stats(values,labels):
    x=np.asarray(values)
    assert x.ndim==1 and np.isfinite(x).all()
    return {**dict(zip(('min','p50','p95','p99','max'),np.percentile(x,[0,50,95,99,100]).round(4).tolist())),
            'at':labels[np.argmax(x)],'low':labels[np.argmin(x)]}
def evaluate(q,b):
    allrows=[];lifts=[];details={}
    from live22 import displayed
    for k,seq in displayed(b):
        p,d=np.stack([x.p for x in seq]),np.stack([x.d for x in seq])
        R=T(d[:,PARENT])@d; R[:,0]=d[:,0]
        for j in [5,9,12,16]:
            U,V=norm(p[:,j+1]-p[:,j]),norm(p[:,j+2]-p[:,j+1])
            plane=norm(np.cross(U,V))
            flex=angle(U,V)
            reach=mag(p[:,j+2]-p[:,j])
            end=d[:,j+2]
            # Wrist long axis continues from the forearm. Hinge and twist are separate.
            bend=angle(-end[:,:,2],V) if j<12 else angle(np.einsum('tij,j->ti',end,norm(q.home[j+2]-q.home[j+1])),V)
            # Smoothly transport radial normals between successive forearm axes.
            basis=d[:,j+1,:,0]
            roll=np.zeros(len(p))
            pole=np.zeros(len(p))
            for i in range(1,len(seq)):
                roll[i]=angle(basis[i],align(V[i-1],V[i])@basis[i-1])
                if min(flex[i-1],flex[i])>12:
                    axis=norm(p[:,j+2]-p[:,j])
                    pole[i]=angle(plane[i],align(axis[i-1],axis[i])@plane[i-1])
            diff=lambda x:np.r_[0.,degrees(x[1:]@T(x[:-1]))]
            step=lambda g:np.r_[0.,1000*mag(np.diff(p[:,g],axis=0))]
            dd=lambda g:np.r_[np.zeros(min(len(p),2)),1000*mag(np.diff(p[:,g],2,axis=0))]
            m=np.column_stack([flex,bend,roll,pole,1000*reach,diff(d[:,j]),diff(d[:,j+1]),diff(end),diff(R[:,j+2]),step(j+1),step(j+2),dd(j+2)])
            for i,x in enumerate(seq):
                at=(seq[i-1].label+' → ' if i else '')+x.label+' '+NAMES[j]
                allrows.append((j,k,i,at,m[i]))
    cols=['flex','bend','rollStep','poleStep','reach','upperStep','lowerStep','distalStep','localStep','jointTravel','endTravel','secondDifference']
    for label,filter in [('arms',lambda j,k:j<12),('legs',lambda j,k:j>11),('rifleCatch',lambda j,k:j==5 and k.startswith('huntingRifle/Stop')),('everyday',lambda j,k:j<12 and not k.startswith(('body/','spear/','classic/')))]:
        rows=[r for r in allrows if filter(r[0],r[1])]
        values=np.stack([r[-1]for r in rows])
        names=[r[-2]for r in rows]
        details[label]={t:stats(col,names)for t,col in zip(cols,values.T)}
    return details,allrows,cols
def quick(q,b,name='parent',verbose=False):
    data,rows,cols=evaluate(q,unique(b))
    save(Q/'logs'/('joint-'+q.name+'-'+name+'.json'),data)
    import gzip,csv
    with gzip.open(Q/'logs'/('joint-'+q.name+'-'+name+'.csv.gz'),'wt') as out:
        c=csv.writer(out);c.writerow(['bone','clip','index','transition',*cols])
        for j,k,i,x,m in rows:c.writerow([NAMES[j],k,i,x,*np.round(m,4)])
    print(q.name,'catch',data['rifleCatch']['distalStep']['max'],data['rifleCatch']['distalStep']['at'],flush=True)
    if verbose:
        for group in ['arms','everyday','legs']:
            for k,r in data[group].items():
                print(group,k,round(r['p99'],1),round(r['max'],1),r['at'])
    return data
if __name__=='__main__':
    for n in sys.argv[1:]:
        from library22 import load
        q=actor(n)
        quick(q,original(q),verbose=(n=='Vault'))
        q,b=load(n)
        quick(q,b,'final')
