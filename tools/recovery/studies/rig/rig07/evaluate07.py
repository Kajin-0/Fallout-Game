"""Same cold alpha threshold, masks, proxies, pivots and wrap on every take."""
from stage07 import *
import csv,motion
metrics=C/'metrics'
def walkgrid(d):return {k:Image.open(d/(k+'.png')) for k in keys}
def summarize(w):
 print(' '.join(str(s) if isinstance(s,str) else '%.4f'%s for s in [w[k] for k in ('mean','minimum','worst','error','motion')]))
 for k in ['SW4','NW6','NE4','NW8','NE2','NW3','W8']:
    q=w['cells'][k];print(k,round(q['iou'],2),max((round(np.linalg.norm(v),2),n) for n,v in q['offsets'].items()))
def survey(tag):
 root=T/tag;w=read(root/'walk-fit.json');motion.DATA=root
 seq=Movement(True,w)
 obj=Look(T/'S3/saved',spec=vaultWalk)
 plates={k:obj.snap(k[:-1],b.solve(seq.key[int(k[-1])-1])[0])[0]>=0 for k in keys}
 summary=score(plates,seq.key)
 save(root/'screen.json',summary);summarize(summary)
def finish():
 metrics.mkdir(exist_ok=True,parents=True)
 ctrl=read(data/'control.json')
 d=T/'S3';motion.DATA=data
 w0=score(walkgrid(d/'walk'),Movement(True,A/'data/walk-fit.json').key,np.load(base/'10.npy'))
 save(metrics/'shape-old-motion.json',w0)
 w=score(walkgrid(C/'frames/walk'),Movement(True,data/'walk-fit.json').key,np.load(T/'verified/human/held.npy'))
 save(metrics/'walk.json',w)
 z=standing({a:Image.open(C/'clay'/(a+'.png')) for a in dirs},read(data/'standing07.json'))
 save(metrics/'standing.json',z)
 print('Standing',z['mean'],z['median'],z['outside'])
 for q in (ctrl['walk'],w0,w):summarize(q)
 vals=[q['cells'] for q in [ctrl['walk'],w0,w]]
 with (metrics/'cells.csv').open('w') as f:
    wr=csv.writer(f,lineterminator="\n");wr.writerow(['view','drawing','ms','06','07_shape_on_06','07','delta_pp','n','mark_mean_px','movement_to_next_px','largest','largest_px'])
    for k in keys:
        p=w['cells'][k];err={j:np.linalg.norm(v) for j,v in p['offsets'].items()}
        n=max(err,key=err.get)
        wr.writerow([k[:-1],k[-1],p['ms'],*[round(q[k]['iou'],5) for q in vals],round(p['iou']-vals[0][k]['iou'],5),len(err),round(np.mean(list(err.values())),4),round(np.mean([np.linalg.norm(v) for v in p['next'].values()]),4),n,round(err[n],4)])
 with (metrics/'directions.csv').open('w') as f:
    wr=csv.writer(f,lineterminator="\n");wr.writerow(['view','standing06','standing07','walk06','walk07_on_06','walk07','wins','losses','ties','crown_to_belt_pct','source_pct'])
    for a in dirs:
        K=[k for k in keys if a==k[:-1]]
        wins=np.sign([w['cells'][k]['iou']-ctrl['walk']['cells'][k]['iou'] for k in K])
        view=z['views'][a]
        wr.writerow([a,*[round(s['views'][a]['iou'],4) for s in [ctrl['standing'],z]],*[round(np.mean([q[k]['iou'] for k in K]),4) for q in vals],sum(wins>0),sum(wins<0),sum(wins==0),*[round(view[k]['beltFromCrown']*100/view[k]['height'],3) for k in ['model','art']]])
 for name,q in [('shape',w0),('motion',w)]:
    print(name,'wins',sum(q['cells'][k]['iou']>vals[0][k]['iou'] for k in keys))
 print('Worst',sorted([(round(np.linalg.norm(v),2),k,n,v) for k,q in w['cells'].items() for n,v in q['offsets'].items()],reverse=True)[:6])
if __name__=='__main__':
 if len(sys.argv)==1:finish()
 else:
    for arg in sys.argv[1:]:survey(arg)
