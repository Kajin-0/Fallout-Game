"""Reconcile actual Rig 05 / 06 plates, signed motion and frozen-body controls.
Every number in a 'triangle' field is independent of native Cycles alpha.
"""
from boards import *
from motion_data import test,viewmat,target,spec
import csv
from collections import defaultdict
M=out/'measurements'
OLD=control/'measurements'
GEN=('art','05','06')
def load(f):return [read(z/f) for z in [OLD,M]]
def rnd(x):return round(float(x),5)
def mean(x):return rnd(np.mean(list(x)))
def pair(a,b):return {'05':rnd(a),'06':rnd(b),'delta':rnd(b-a)}
def trip(a):return dict(zip(GEN,a))
def check_control():
    a,b=load('reopened.json')
    match=['camera','lights','profiles','bones','constraints','bonesMap','collections','world','engine',
           'absoluteExternal','autoexec','materials','cyclesSamples','blender','files']
    assert all(a[k]==b[k] for k in match)
    assert a['geometry']['body']==b['geometry']['body']
    assert a['source']==digest(control/'Last_Draw_Rig05.blend') and b['source']==digest(out/'Last_Draw_Rig06.blend')
    assert read(T/'base/bind.json')==read(T/'verified/bind.json')
    checked={}
    for k in ('body','human','suit'):
        name=k+'.npz'
        base,final=(np.load(T/root/name) for root in ('base','verified'))
        vb,vf=base['verts'],final['verts']
        assert vb.shape==vf.shape
        assert len(base['faces'])==len(final['faces'])
        length=np.linalg.norm(vb[:,:3]-vf[:,:3],axis=1)
        checked[k]=dict(vertices=len(vb),verticesMovedOverOneMillionth=int((length>1e-6).sum()),
            meanDistance=rnd(length.mean()),maxDistance=rnd(length.max()),
            changedBindingRows=int((np.abs(vb[:,3:]-vf[:,3:])>1e-6).any(1).sum()))
        if k!='body':assert read(T/'S3'/(k+'.json'))==read(T/'verified'/(k+'.json'))
        archive=T/'S3/saved'/name
        if archive.exists():
            saved=np.load(archive)
            assert all(np.array_equal(saved[f],final[f]) for f in final.files)
    return dict(rig05=a['source'],rig06=b['source'],same=match,innerAnatomyIdentical=True,
        sameBind=True,vertexChange=checked)
def triangles(look):
    # Identical vertices, *actual* old matrices before new joints. Rendered
    # alpha values remain separate because sample coverage differs.
    human=look=='human'
    scenes=[Look(T/r,look,spec(human)) for r in ['base','verified']]
    action=[np.load(T/r/look/'B.npz')['M'][::32] for r in ['control','verified']]
    results={}
    for name,g,m in [('05',0,0),('newShapeOn05',1,0),('06',1,1)]:
        a=scenes[g];poses=action[m]
        assert len(poses)==9 and np.max(abs(poses[0]-poses[-1]))<1e-5
        row={}
        for k,d,i in test.allposes():
            vv=camera_x(viewmat(human,d),poses[i])
            hit,w,z=a.F(a.v,a.f,vv)
            row[k]=rnd(test.iou(hit>=0,target(human,k))*100)
        results[name]=dict(mean=mean(row.values()),cells=row)
    print(look,'triangle controls',[v['mean'] for v in results.values()],flush=True)
    return results
def neutral(look):
    a,b=(x[look] for x in load('standing.json'))
    old,new=read(OLD/'archived/Rig05.json'),read(M/'archived/Rig06.json')
    rois=read(R/'data/gaps.json')[look]
    results={}
    for d in dirs:
        u,v=a['views'][d],b['views'][d]
        assert u['target']==v['target']
        art=mask(d,look)[0]
        images=[art]+[np.asarray(Image.open(root/f'native/{look}/{d}.png').getchannel('A'))>=128 for root in [OLD,M]]
        t=np.where(art)[0].min()
        def span(row):
            active=np.where(row)[0]
            return int(np.ptp(active)+1) if active.size else 0
        widths={}
        for pc in range(5,100,5):
            i=t+round((v['target']['height']-1)*pc/100)
            widths[str(pc)]=dict(y=int(i),width=trip([span(g[i]) for g in images]),
                                 foreground=trip([int(g[i].sum()) for g in images]))
        gaps=[]
        for poly in rois.get(d,[]):
            roi=Image.new('L',(320,368))
            ImageDraw.Draw(roi).polygon(list(map(tuple,poly)),fill=255)
            check=np.asarray(roi)>0
            gaps.append(trip([int((~a0&check).sum()) for a0 in images]))
        dims={k:pair(u['segmentErrorPercentHeight'][k],v['segmentErrorPercentHeight'][k]) for k in v['segmentErrorPercentHeight']}
        pts={}
        for k,q in v['points'].items():
            p=u['points'][k]
            assert p['source']==q['source'] and p['reliable']==q['reliable']
            pts[k]=dict(reliable=q['reliable'],source=q['source'],distance=pair(p['distance'],q['distance']),
                        signed05=p['signed'],signed06=q['signed'])
        reg={k:pair(u['regions'][k]['iou'],r['iou']) for k,r in v['regions'].items() if 'iou' in r}
        main=pair(*(x['views'][d]['score']['iouPct'] for x in [old,new])) if look=='suit' else reg['all']
        results[d]=dict(iou=main,reliableMedian=pair(u['medianReliablePercent'],v['medianReliablePercent']),
            dimensions=dims,marks=pts,gapSensitive=reg,airInPolygons=gaps,rows=widths)
    areas={k:pair(*(np.mean([s['gapSensitive'][k][g] for s in results.values()]) for g in ['05','06'])) for k in results['E']['gapSensitive']}
    return dict(views=results,areas=areas)
def trajectory(c):
    # Use exact previous local offsets, no estimated coordinates for hidden
    # points. A first difference exists only on two adjacent marked cells.
    p,q=c
    tracks=defaultdict(list);names=defaultdict(list);jointSwitch=defaultdict(list)
    bob={};observations=[]
    for d in dirs:
        seq=[d+str(i+1) for i in range(8)]
        row={}
        for g,tab,field in [('art',q,'sourceTop'),('05',p,'renderTop'),('06',q,'renderTop')]:
            y=[tab[k][field] for k in seq]
            row[g]=dict(y=y,range=max(y)-min(y),highest=[i+1 for i,v in enumerate(y) if v==min(y)],
                        rise6to7=y[5]-y[6])
        bob[d]=row
        for i,k in enumerate(seq):
            k2=seq[(i+1)%8]
            assert p[k]['source']==q[k]['source'] and p[k]['strict04'].keys()==q[k]['strict04'].keys()
            for label in sorted(q[k]['strict04']):
                for store in [names[label.rstrip('RL')],names['all']]:
                    store.append([x[k]['strict04'][label]['distance'] for x in c])
                if label not in q[k2]['strict04']:continue
                art=np.subtract(q[k2]['source'][label][:2],q[k]['source'][label][:2])
                r=np.array([np.subtract(x[k2]['strict04'][label]['delta'],x[k]['strict04'][label]['delta']) for x in c])
                err=np.linalg.norm(r,axis=1)
                for store in [tracks[label.rstrip('RL')],tracks['all']]:store.append(err)
                observations.append(dict(key=k,to=k2,point=label,shift=trip(np.vstack((art,art+r)).round(5).tolist()),difference=pair(*err)))
            for tag in q[k]['limbOrder']:
                current=[x[k]['limbOrder'][tag] for x in c]
                art=current[0]['sourceRightMinusLeft']
                sign=[s['projectedRightMinusLeft'][0] for s in current]
                if art is not None:
                    jointSwitch[tag].append(dict(key=k,separationX=trip([art[0],*sign]),
                        near05=current[0]['near'],near06=current[1]['near'],
                        reversed=[g for g,x in zip(GEN[1:],sign) if x*art[0]<0]))
    def dist(dat):
        return {k:dict(count=len(z),mean=pair(*np.mean(z,axis=0)),rms=pair(*np.sqrt(np.mean(np.square(z),axis=0)))) for k,z in dat.items()}
    return dict(top=bob,offsetsPx=dist(names),differencePx=dist(tracks),links=observations,screenOrder=jointSwitch)
def compare_walk(look,writer):
    a,b=load('walk/'+look+'-cells.json')
    p,q=load('walk/'+look+'-scores.json')
    def measure(k):return pair(a[k]['iou']*100,b[k]['iou']*100)
    def average(keys):
        return pair(*(np.mean([r[k]['iou']*100 for k in keys]) for r in [a,b]))
    cells={k:measure(k) for k in b}
    for k,d,i in test.allposes():
        v=cells[k]
        writer.writerow([look,d,i+1,i*80,v['05'],v['06'],v['delta'],*[rnd(100*(b[k]['regions'][x]['iou']-a[k]['regions'][x]['iou'])) for x in b[k]['regions']]])
    byRegion={x:pair(*(100*np.mean([v['regions'][x]['iou'] for v in rows.values()]) for rows in (a,b))) for x in b['E1']['regions']}
    return dict(mean=average(list(b)),minimum=pair(*(100*r['all48']['minimum'] for r in [p,q])),
        worst=[r['all48']['worst'] for r in [p,q]],wins=sum(v['delta']>0 for v in cells.values()),
        byView={d:average([k for k in b if k[:-1]==d]) for d in dirs},
        byKey={str(i):average([k for k in b if int(k[-1])==i]) for i in range(1,9)},
        cells=cells,regions=byRegion,paths=trajectory([a,b]),triangle=triangles(look))
if __name__=='__main__':
    summary=dict(units='Percent, differences in percentage points. Signed X right and Y down in native pixels. All shots seen. Triangle controls use the saved matrices and hard 1x coverage, distinct from the primary alpha test. Widths are outer and filled pixel counts at percentages of the fixed drawing height. Air is in gap polygons. Screen order uses signed right minus left pivot separation only where both sides were read. Near labels come from depth, not an inference from 2D. Adjacent marked shifts include 8 to 1.',
        control=check_control())
    with (M/'cells.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow('appearance direction column timeMs Rig05Pct Rig06Pct deltaPP headPP chestPP middlePP kneesPP feetPP'.split())
        for look in ('suit','human'):
            summary[look]=dict(standing=neutral(look),walk=compare_walk(look,w))
    save(M/'comparison.json',summary)
