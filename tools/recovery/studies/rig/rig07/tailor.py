"""Symmetric drape and posture. All coefficients shared by six views."""
from person import *
from sculpt import edges,dmats,linear,derivatives
from contours import pressure,heights,sections,inside_arm
from morphology import membership
from shape import marker
def modes(o,d,L):
 v=o.v;x,y,z=v[:,:3].T;s=np.sign(x);u=abs(x)
 tags=[[n,l,r,[],''] for n,l,r in read(d/'groups.json')]
 def inc(*names):
    q=np.zeros(len(v))
    for n,l,r,*_ in tags:
        if n.startswith(names):q[l:r]=1
    return q
 head=inc('Portrait','Swept','Brow','sclera','iris')*ease((z-1.572)/.08)
 hand=inc('Anatomical')*ease((.945-z)/.058)
 cloth=inc('Jumpsuit','Sleeve')
 arm=membership(v,b,lambda n:n.startswith(('arm','forearm')))*cloth
 torso=(cloth-arm+inc('Waist'))*ease((z-.878)/.16)
 def gen():
    yield 'length',0,0,.011*head
    yield 'width',x*.063*head,0,0
    yield 'profile',0,(y-.023)*.08*head,0
    yield 'occipital',0,.011*head*g(z,1.724,.083)*ease(-y/.056),0
    yield 'crown',0,0,.009*head*ease((z-1.767)/.10)
    yield 'hands',.111*hand*(x-s*.224),.09*hand*(y+.024),0
    yield 'fingers',0,0,(z-.925)*.072*hand
    yield 'cap',s*.009*g(u,.253,.063)*g(z,1.49,.081)*cloth,0,0
    yield 'slope',0,0,.013*g(z,1.56,.077)*g(u,.222,.072)*cloth
    for name,h,r in [('chest',1.391,.122),('waist',1.141,.116)]:
        t=torso*g(z,h,r)
        yield name,x*.045*t,y*.046*t,0
        yield name+'Depth',0,.009*t*ease(-y/.082),0
    yield 'seat',0,g(z,.955,.094)*cloth*ease(-y/.072)*.011,0
    for n,a,c,e in sections('human',v,tags,b):
        # Never touch the sole profile used in the contact equations.
        w=ease((z-.034)/.05) if n.startswith('last') else 1
        yield n,a*w,c*w,e*w
 for n,a,c,h in gen():
    field=np.zeros_like(v[:,:3]);field[:,0]=a;field[:,1]=c;field[:,2]=h
    yield n,field
def points06(o,d,m,sc):
 r=read(data/'control.json')['standing']['views'][d]['points']
 tt,uv,_=o.snap(d,m);y,x=np.where(tt>=0);tree=cKDTree(np.c_[x+.5,y+.5]/sc)
 tags=[];ids=[];st=[];go=[];w=[]
 for name,p in r.items():
    if not p['reliable']:continue
    val,ix=tree.query(p['model'],9)
    if val[0]>5:continue
    a,c=uv[y[ix],x[ix]].T
    tags.append(name);ids.extend(o.f[tt[y[ix],x[ix]]]);st.extend(np.c_[1-a-c,a,c])
    go.append(-np.asarray(p['delta']));w.append(22 if name!='knee' else 37)
 return tags,np.array(ids),np.array(st),np.array(go),np.array(w)
def run(d,fixed=None):
 L=int(d.name[-1]);sc=2;o=Look(d,factor=sc);v=o.v.copy();p0=read(base/'human.json');oldM=b.solve(p0)[0]
 fields=dict(modes(o,d,L));F=np.stack(list(fields.values()),2)
 if fixed:fit=read(fixed)
 else:
    scales=dict(side=.006,advance=.009,height=.006,hips=1.5,bank=.67,tilt=.72,lean=1.2,twist=1.45,gaze=1.58,nod=2.1)
    for key,h in dict(arm=2.,bend=3.,out=2.,turn=5.,reach=2.,shrug=1.9,adduct=4.,palm=5.,pronate=9.,knee=3.,stance=.012,stride=.014,toe=4.).items():
        for s in 'RL':scales[key+s]=h
    def ctrl(x):return dict(p0,**{k:p0[k]+q*val for (k,q),val in zip(scales.items(),x)})
    k=len(scales);size=k+len(fields);x=np.zeros(size)
    bounds=np.tile([-.96,.96],(size,1));bounds[:k]*=1.75
    prior=np.r_[np.full(k,14.),np.full(size-k,23.)]
    for i,n in enumerate(scales):
        if n.startswith('knee'):bounds[i,0]=-p0[n]/scales[n]
    for i,n in enumerate(fields,k):
        if n.startswith('arc'):prior[i]=11.
        if n in ['length','width','profile','crown']:bounds[i]=[-.56,.75]
    if L:
        bounds[k+list(fields).index('length')]=(.15,1.12)
        bounds[k+list(fields).index('fingers')]=(-.7,.35)
        bounds[k+list(fields).index('hands')]=(-.55,.72)
        bounds[list(scales).index('pronateL')]=(-1.75,.18)
        for i,n in enumerate(fields,k):
            if n.startswith('last'):bounds[i]=(-.48,.55)
    if L>=2:
        # Preserve a readable sleeve gap. Allow a little more vertical reach.
        bounds[k+list(fields).index('length')]=(.74,1.12)
        bounds[k+list(fields).index('crown')]=(-.33,.32)
        for n in ['outR','outL']:bounds[list(scales).index(n)]=(-1.4,-.17)
        for n in ['adductL','adductR']:bounds[list(scales).index(n)]=(-1.,.32)
        for i,n in enumerate(fields,k):
            if n.startswith('arc'):bounds[i]=(-1.,1.);prior[i]=7.
            if n=='slope':bounds[i]=(-.9,-.26)
    if L==3:
        for n in ['outR','outL']:bounds[list(scales).index(n)]=(-1.15,.45)
        bounds[k+list(fields).index('crown')]=(-.11,.51)
        bounds[k+list(fields).index('width')]=(-.42,.22)
        for i,n in enumerate(fields,k):
            if n.startswith('arc'):prior[i]=6.5
    refs={};anchors={};masks={}
    for a in dirs:
        z=masks[a]=np.repeat(np.repeat(o.targets[a],sc,0),sc,1)
        refs[a]=edges(z,None,sc*.68)[:2]+(nd.gaussian_filter(signed(z).astype('f4')/sc,sc*.52),)
        anchors[a]=points06(o,a,oldM,sc)
    hist=[]
    for i in range(12):
        M,dm,r,dr=dmats(x[:k],ctrl,b);o.v[:,:3]=v[:,:3]+F@x[k:]
        jac=[];res=[];wt=[];io=[];lengths=[]
        def add(J,e,w):jac.append(J);res.append(e);wt.append(w)
        for a in dirs:
            ids,st,ng,err,w,z=pressure(o,refs[a],None,a,M,sc)
            io.append(iou(z,masks[a])*100)
            add(derivatives(o.v,ids,st,ng,M,dm,F),err,w*(1+.46*((o.v[ids,2]*st).sum(1)<.34)))
            J,q,h=marker(o,o.v,v,M,dm,F,anchors[a],a,oldM);lengths.extend(np.linalg.norm(q.reshape(-1,2),axis=1))
            add(J,q,h*(1.08 if L==3 else 1.7))
            J,q,h=heights(o,a,M,dm,F);add(J,q,h*((3.35 if L else 1.65) if a in ('SW','SE') else .72))
            if a=='NE':
                J,q,h=inside_arm(o,M,dm,F);add(J,q,h*.48)
        if max(r)>1.e-8:add(np.c_[dr,np.zeros((len(r),size-k))],-r,np.ones(len(r))*1.e9)
        print('step',i,'%.4f %.3f %.7f'%(np.mean(io),np.median(lengths),max(r)),flush=True)
        hist.append(dict(pose=ctrl(x[:k]),sculpt=dict(zip(fields,x[k:].tolist())),step=i,reach=max(r),mean=np.mean(io),tracker=np.median(lengths),views=io))
        x+=.83*linear(np.vstack(jac),np.concatenate(res),np.concatenate(wt),prior,.043,x,bounds,dt=.83)
    fit=max([r for r in hist if r['reach']<8e-7],key=lambda q:q['mean']-.20*q['tracker'])
    save(d/'history.json',[{k:v for k,v in r.items() if k not in ['pose','sculpt']} for r in hist])
 fit['pose']['pronateL']=min(fit['pose']['pronateL'],30.)
 save(d/'human-fit.json',fit)
 v[:,:3]+=F@np.array([fit['sculpt'][key] for key in fields])
 np.savez(d/'human.npz',verts=v,faces=o.f)
 o.v[:]=v;o.board(fit['pose'],d/'neutral.png')
 # Underlying form follows the garment at the shoulders and joints.
 l,r=next((l,r) for n,l,r in read(d/'groups.json') if n.startswith('Jumpsuit'))
 q=np.load(d/'Support.npz');P=q['verts'].astype(float)
 cloth=v[l:r];N=normals(cloth[:,:3],o.f[(o.f[:,0]>=l)&(o.f[:,0]<r)]-l)
 dist,j=cKDTree(cloth[:,:3]).query(P);t=cloth[j]
 dot=((P-t[:,:3])*N[j]).sum(1)
 P-=N[j]*np.maximum(dot+.009,0)[:,None]
 P=smooth(P,q['faces'],3)
 part(d,'Core',np.c_[P,t[:,3:]],q['faces'],q['quads'])
 g=read(A/'data/walk-fit.json')
 save(d/'walk-fit.json',dict(driver=g['driver'],load=[{} for _ in range(8)],milliseconds=80))
if __name__=='__main__':run(Path(sys.argv[1]),sys.argv[2] if len(sys.argv)>2 else None)
