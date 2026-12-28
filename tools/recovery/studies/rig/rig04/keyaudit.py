from fit import *
def diagnostic(model,poses):
    freq={};errors={};reg={};z=[];maskset={};actual={}
    for i,v in enumerate(poses.values()):
        m,p,f,j,diag=model.bones.solve(v)
        z.append((np.array([v[n] for n in model.names])-model.start[i])/model.scale)
        errors[str(i+1)]=dict(reach=diag,clear=body(p,f,diag,v))
        maskset.update(model.partials(i,m,False)[0])
        for d,proj in zip(BEARINGS,CAMS):
            k=d+str(i+1);e={}
            for n in old['common'][k]:
                t=ref(k)[1][n][:2]
                r=proj[:2,:3]@f[n]+proj[:2,3]
                h=old['points'][k][n][:2]
                e[n]=[round(float(q),2) for q in [*np.subtract(r,t),np.linalg.norm(r-t),np.linalg.norm(np.subtract(h,t))]]
                freq.setdefault(n,[]).append(e[n][2:])
            reg[k]=e
    for n,a in freq.items():print(n,len(a),np.mean(a,axis=0).round(3))
    print('all',np.mean([e for a in freq.values() for e in a],axis=0))
    print('reach', {k:round(max(q['reach'].values()),7) for k,q in errors.items()})
    print('clear', {k:round(max(q['clear']),1) for k,q in errors.items()})
    print('IoU',np.mean([iou(maskset[k],model.fixed[k]) for k in keys]))
    for k in ['W1','NE1','E3','W3','SE3','NE7','SE7']:
        print(k,*[n+str(ee[:2]) for n,ee in reg[k].items()])
    return dict(points=reg,dynamics=errors)
if __name__=='__main__':
    work=Path(sys.argv[2]);mod=Cycle(Path(sys.argv[1]))
    save(work/'keyaudit.json',diagnostic(mod,read(work/'poses.json')))
