"""Scores always use the decoded matching cell. No alignment variables here."""
from base03 import *
from plates_marks import marks
from direct import anchors
from fit03 import Pose
from statistics import mean
KINDS=['v9','rig01','rig02','raw','fit','played','rigBare','rig']
def summarize(vals):
    vals=list(map(float,vals))
    return dict(n=len(vals),mean=mean(vals),median=float(np.median(vals)),p95=float(np.percentile(vals,95)),max=max(vals))
def compare(t,p):
    return {n:round(math.dist(t[n][:2],p[n][:2]),4) for n in t if n in p}
def overview(row):
    low=sorted(row,key=row.get)
    return dict(average=mean(row.values()),SE3=row['SE3'],directions={d:mean(row[d+str(i+1)] for i in range(8)) for d in HEAD},
      worst=[dict(key=k,overlap=row[k]) for k in low[:5]],lowestByDirection={d:next(k for k in low if k[:-1]==d) for d in HEAD})
def describe(cand,src,secondary,f,k,common):
    t=ref(k)[1]
    errors=compare(t,f)
    visible={n:r for n,r in errors.items() if t[n][2]>=.5}
    return dict(locked=iou(mask(src),mask(cand)),separateMask=iou(mask(secondary),mask(cand)),
       error=errors,annotated=visible,common={n:visible[n] for n in common},box=cand.getbbox(),anchors=anchors(cand).tolist())
def move(m,by):return {n:np.add(v[:2],by).tolist() for n,v in m.items()}
def find_v9(f,r,cell):
    xy=np.add(r['origin'],r['fit']);a,b,c,d=cell['source']
    origin=np.array([a,b]);size=np.array([c+1-a,d+1-b])
    scale=np.array([cell['wide'],cell['tall']])/size
    offset=np.array([cell['left'],cell['top']])
    return {n:(((np.array(v)-xy)/S-origin)*scale+offset).tolist() for n,v in f.items()}
def annotate(im,pts,k):
    m=im.copy();draw=ImageDraw.Draw(m)
    for tag,(x,y,*_) in pts.items():
        color='#fcb562' if tag.endswith('R') else '#56e5e3' if tag.endswith('L') else '#ffe464'
        draw.ellipse((x-1.8,y-1.8,x+1.8,y+1.8),fill=color,outline='#292427')
    label(m,78,41,k)
    return m
def marker_print(out,marks0):
    frames=('original','played','rig')
    sheet=Image.new('RGB',(8*175,6*229),'#394343')
    for variant in frames:
        im=Image.open(out/'atlases'/(('locked' if variant=='original' else variant)+'.png'))
        for k,d,i in PF:
            pts=marks0[variant][k]
            if variant=='rig':pts={n:v for n,v in pts.items() if n in ref(k)[1] and ref(k)[1][n][2]>=.5}
            cell=annotate(tile(im,d,i),pts,k)
            paste(sheet,cell.crop((73,38,248,267)),175*i,229*HEAD.index(d))
        sheet.save(out/'evidence'/('marks-'+variant+'.png'))
        sheet.paste('#394343',(0,0,sheet.width,sheet.height))
def score(out,one,two):
    pts=marks();manifest=read(ROOT/'rig/manifest-v9.json')
    atlases={n:Image.open(out/'atlases'/(n+'.png')) for n in ['locked','source','raw','fit','played','rigBare','rig']}
    pivot=read(out/'atlases/pivots.json')['poses']
    snaps=read(out/'atlases/snapshots.json')['sheets']
    first=read(one/'atlases/points.json')['armor']
    rows={n:{} for n in KINDS};features={n:{} for n in ['original']+KINDS}
    summary={};dispute={};byKey={};commonSet={}
    for k,d,i in PF:
        art={n:tile(im,d,i) for n,im in atlases.items()}
        t=ref(k)[1];src=ref(k)[0];assert np.array_equal(art['locked'],src)
        art['v9']=locked.old(d,i+1);art['rig01']=old01(one,d,i);art['rig02'],pack=old02(two,d,i)
        r=pivot[k]
        f={'original':t,'v9':find_v9(pts[k],r,manifest['directions'][d.lower()]['cells'][i+1]),
           'rig01':first[d][i+1]['features'],'rig02':pack['features'],'fit':pts[k],
           'raw':move(pts[k],np.negative(r['fit'])),'played':move(pts[k],r['adjustment'])}
        for n in ['rigBare','rig']:f[n]=snaps[n]['landmarks'][k]['features']
        for n in ['v9','raw','fit','played']:f[n]['crown']=anchors(art[n])[:2].tolist()
        common=[n for n in t if t[n][2]>=.5 and (k,n) not in Pose.drop and all(n in q for q in f.values())]
        commonSet[k]=common
        for n in features:features[n][k]=f[n]
        for n in rows:
            rows[n][k]=describe(art[n],src,art['source'],f[n],k,common)
        a,b=mask(src),mask(art['source'])
        dispute[k]=dict(lockedOnly=int((a&~b).sum()),secondaryOnly=int((b&~a).sum()),agreement=iou(a,b))
        byKey[k]={n:rows[n][k]['locked'] for n in rows}
    for n,items in rows.items():
        group={field:overview({k:v[field] for k,v in items.items()}) for field in ['locked','separateMask']}
        group.update({field:summarize([e for v in items.values() for e in v[field].values()]) for field in ['annotated','common']})
        group['byDirection']={d:summarize([e for k,v in items.items() if k[:-1]==d for e in v['common'].values()]) for d in HEAD}
        group['byFeature']={tag:summarize([v['common'][tag] for v in items.values() if tag in v['common']]) for tag in sorted(set(t for v in items.values() for t in v['common']))}
        summary[n]=group
        print(f"{n:8} {group['locked']['average']:.6f} SE3 {group['locked']['SE3']:.6f} second {group['separateMask']['average']:.5f} common {group['common']['mean']:.2f} n {group['common']['n']} worst {group['locked']['worst'][0]}",flush=True)
    save(out/'checks/matches.json',dict(cells=rows,maskDisagreement=dispute,common=commonSet))
    save(out/'checks/points.json',features)
    save(out/'checks/score.json',dict(summary=summary,byKey=byKey,maskDisagreement=dict(
        removed=sum(v['lockedOnly'] for v in dispute.values()),added=sum(v['secondaryOnly'] for v in dispute.values()))))
    marker_print(out,features)
    travel(out,features,pivot)
def travel(out,f,pivots):
    stats={};paths={};seams={};diagnostic={}
    for n,rows in f.items():
        steps=[];seam=[];series={}
        for k,d,i in PF:
            nextkey=d+str((i+1)%8+1)
            variant=rows[k];future=rows[nextkey]
            # Right loads at pose 3 and left at 7. Use the same marked heel
            # across the load then toe across the transfer on each side.
            side='R' if i in [2,3,4,5] else 'L'
            marker=('heel' if i in [2,3,6,7] else 'toe')+side
            # Compare common markings only. Skip unmarked or hidden soles.
            ok=all(marker in f[g][j] for j in (k,nextkey) for g in ('original','played',n))
            v=np.array(V[HEAD.index(d)],float)/4
            if ok:
                z=np.subtract(future[marker][:2],variant[marker][:2])
                steps.append(dict(keys=[k,nextkey],point=marker,local=z.tolist(),root=v.tolist(),
                    net={str(h):float(np.linalg.norm(z*(h/202)+v)) for h in [96,148,202,214]}))
            if i==7:
                for tag in ['crown','pelvis','heelL','toeL','kneeL','wristR','wristL']:
                    if tag in future and tag in variant and tag in f['original'][k] and tag in f['original'][nextkey]:
                        q=np.subtract(future[tag][:2],variant[tag][:2])
                        r=np.subtract(f['original'][nextkey][tag][:2],f['original'][k][tag][:2])
                        seam.append(dict(direction=d,point=tag,delta=q.tolist(),referenceDelta=r.tolist(),error=float(np.linalg.norm(q-r))))
            series[k]={tag:p[:2] for tag,p in variant.items() if tag in ['crown','pelvis','heelL','heelR','toeL','toeR','kneeL','kneeR','wristL','wristR','shoulderL','shoulderR']}
        stats[n]={str(h):summarize(q['net'][str(h)] for q in steps) for h in [96,148,202,214]}
        diagnostic[n]=steps;paths[n]=series;seams[n]=seam
    opt=read(out/'checks/optical.json')
    saturated={k:dict(fit=p['fit'],extra=p['adjustment'],evidence={tag:opt[k][tag] for tag in ('torso','hips','boots')},remaining={tag:np.subtract(opt[k][tag][:2],p['adjustment']).tolist() for tag in ('torso','hips','boots')}) for k,p in pivots.items() if p['saturated']}
    save(out/'checks/travel.json',dict(markerGlide=stats,steps=diagnostic,wrap8to1=seams,paths=paths,saturated=saturated,
        timing='Project. Displacement at successive 80 ms pose starts over translating root. Uses common heel through load and toe during transfer. No contact inference from obscured feet.'))
    print('Glide 148 px',[(n,round(x['148']['mean'],2)) for n,x in stats.items()])
if __name__=='__main__':score(*map(Path,sys.argv[1:4]))
