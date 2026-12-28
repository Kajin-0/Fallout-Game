"""Test the shared-phase hypothesis against all six simultaneous views."""
from fit03 import *
def main(folder,out):
    model=Pose(folder,out);seed=read(folder/'poses.json')
    mark_names=['crown','shoulderR','shoulderL','elbowR','elbowL','wristR','wristL','kneeR','kneeL','heelR','heelL','toeR','toeL','pelvis']
    # Project the acquired same-column observations back to a single
    # unrestricted 3D point per landmark. This is a lower bound before any
    # fixed-length constraints or joint limits. Ignore hidden points.
    check={};residuals={}
    for i in range(8):
        row=check[str(i+1)]={}
        for name in mark_names:
            obs=[];mat=[];head=[]
            for d,v in zip(HEAD,VIEWS):
                k=d+str(i+1);p=ref(k)[1].get(name)
                if not p or p[-1]<.5 or (k,name) in model.drop:continue
                obs.extend(np.subtract(p[:2],v[:2,3]));mat.extend(v[:2,:3]);head.append(d)
            if len(head)<2:continue
            mat=np.array(mat);pt=np.linalg.lstsq(mat,obs,rcond=None)[0]
            error=(mat@pt-obs).reshape(-1,2)
            row[name]=dict(world=pt.tolist(),rms=float(np.sqrt((error**2).sum(axis=1).mean())),projectedMinusTarget=dict(zip(head,error.tolist())))
        mats,f=model.predict(i,seed[str(i+1)]);pred,_=model.contour(i,mats,False)
        p3=model.bones.solve(seed[str(i+1)])[2]
        for j,(k,m) in enumerate(pred.items()):
            r=ref(k)[0]
            def extent(a):
                y,x=np.where(a)
                return np.array([x.min(),y.min(),x.max(),y.max()])
            def cent(a):
                y,x=np.where(a)
                return np.array([x.mean(),y.mean()])
            def center(a,l,t):
                return cent(a[l:t])
            q=mask(r);a=model.frames[k]
            err=(extent(m)-extent(q)).tolist()
            bands=[list(np.round(center(m,lo,hi)-center(q,lo,hi),2)) for lo,hi in [(40,112),(114,170),(172,227),(226,265)]]
            z={name:(VIEWS[j,:2,:3]@p3[name]+VIEWS[j,:2,3]-target[:2]).tolist() for name,target in ref(k)[1].items() if target[2]>=.5 and (k,name) not in model.drop}
            residuals[k]=dict(bounds=err,centroid=(cent(m)-cent(q)).tolist(),bands=bands,markers=z)
    summ={}
    for d in HEAD:
        group=[residuals[d+str(i+1)] for i in range(8)]
        fields=[np.median([g[name] for g in group],axis=0).round(2).tolist() for name in ['bounds','centroid']]
        m=np.array([v for g in group for v in g['markers'].values()])
        l=np.array([item['projectedMinusTarget'][d] for row in check.values() for item in row.values() if d in item['projectedMinusTarget']])
        summ[d]=dict(bounds=fields[0],centroid=fields[1],markerMedian=np.median(m,axis=0).round(2).tolist(),unconstrainedMedian=np.median(l,axis=0).round(2).tolist(),unconstrainedMean=l.mean(axis=0).round(2).tolist())
        print(d,summ[d])
    print('crown',[(i,round(q['crown']['rms'],2),q['crown']['projectedMinusTarget']['E'][1]) for i,q in check.items()])
    save(out/'checks/correspondence.json',dict(points=check,residuals=residuals,summary=summ))
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
