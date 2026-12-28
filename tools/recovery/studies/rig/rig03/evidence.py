"""Proof prints and independent verification of field placement and boundaries."""
from base03 import *
from score03 import summarize
def boards(out):
    root=directory(out/'evidence/bearings')
    a={k:Image.open(out/'atlases'/(k+'.png')) for k in ['locked','source','raw','fit','played','rig','blue']}
    score=read(out/'checks/score.json')['byKey']
    for d in HEAD:
        g=Image.new('RGB',(1632,2164),'#1a2324')
        for j,title in enumerate(['Original','v9','Raw','Fit','Played','Overlap','Rig','Overlap','Blue 13']):
            label(g,16+j*180,14,title,19,'#eebe77' if j in (4,6) else '#d5ddda')
        for i in range(8):
            y=50+264*i;k=d+str(i+1)
            cell={n:tile(im,d,i) for n,im in a.items()};cell['v9']=locked.old(d,i+1)
            for j,n in enumerate(['source','v9','raw','fit','played','played','rig','rig','blue']):
                x=14+j*180
                im=cell[n];is_matte=j in (5,7)
                if is_matte:im=locked.blend(cell['locked'],im)
                paste(g,im.crop((74,32,246,272)),x,y)
                tag=k if j==0 else ('locked mask' if is_matte else f"{score[k][n]:.2%}" if j<8 else 'same action')
                label(g,x+6,y+238,tag,15,'#f0c886' if j in (0,4,6) else '#9dacaa')
        g.save(root/(d+'.jpg'),quality=96,subsampling=0)
def evidence(out):
    readc=lambda name:read(out/'checks'/(name+'.json'))
    rates=readc('rates');prior=readc('replan-before')
    assert rates['stats']['misses']==0
    old=readc('trace02');new=readc('trace03')
    stats={};state=0
    for label,r in rates.items():
        if label=='stats':continue
        oldr=prior[label]
        assert oldr['state']==r['state'] and oldr['events']==r['events']
        assert len(oldr['frames'])==len(r['frames'])
        for a,b in zip(oldr['frames'],r['frames']):
            assert a[:2]+a[3:]==b[:2]+b[3:]
            assert b[3]<=1 and b[4]==0
            if b[7]:assert b[3]==1 and b[2].startswith('played/')
        state+=len(r['frames'])
        h,hz,name=label.split('/')
        sequence=[n for n,count in r['holds'] if n.startswith('played/')]
        assert [int(k[-1]) for k in sequence]==[1+i%8 for i in range(len(sequence))]
        if name=='replan':assert sequence==[f'played/{"NE" if j<8 else "W"}/{j%8+1}' for j in range(16)]
        cases=stats.setdefault(hz,dict(before=[],after=[]))
        for key,v in [('before',oldr),('after',r)]:cases[key].extend(count for n,count in v['holds'] if n.startswith('played/'))
    bounds={k:{j:[min(q),max(q)] for j,q in v.items()} for k,v in stats.items()}
    assert min(row['after'][0] for row in bounds.values())>=2
    probe=readc('single-v-atlas')
    assert all(v['raw']==v['matte']==0 for v in probe.values())
    assert all(obs['worst']==obs['diff']==0 for v in probe.values() for obs in v['count'])
    all2=readc('additional-02');all3=readc('additional-03')
    assert all3['scale']<.7
    # Verify the actual toe / heel positions on translating and rounded
    # root coordinates. The first and last samples bracket 7 phase changes.
    # At 640 ms the 2-hex click stops, so the wrap is separate in travel.json.
    travel=readc('travel');points=readc('points')
    ground={}
    for h in [96,148,214]:
        net=[];hold=[];records={};ends=[]
        for d in HEAD:
            seq=readc('desk')[d+str(h)][:8]
            assert [z['pose'] for z in seq]==list(range(1,9))
            for r in travel['steps']['played']:
                k,l=r['keys'];i=int(k[-1])-1
                if k[:-1]!=d or i==7:continue
                p=r['point']
                def xy(y,j):
                    root=np.floor(np.array([seq[j]['x'],seq[j]['y']])+.5)
                    return root+(np.array(points['played'][y][p])-np.array([160,261]))*h/202+[0,h*.055]
                a=xy(k,i);b=xy(l,i+1)
                net.append(float(np.linalg.norm(a-b)))
                records[k]=dict(next=l,marker=p,a=a.tolist(),b=b.tolist(),distance=net[-1])
            if d in ('E','W','NE','SE'):
                trace=all3[d+str(h)]
                for j in range(8):
                    chunk=[s for s in trace if s['shown']['name']=='played' and s['shown']['n']==j+1]
                    x=[[math.floor(s['x']+.5),math.floor(s['y']+.5)] for s in chunk]
                    if len(x)==4:hold.append(math.dist(x[0],x[-1]))
        # Same root throughout stop and detection. A new drawing is inevitable.
        for tag in ('keeper','retreat','one','pickup'):
            seq=new[str(h)+'-'+tag]
            last=next(i for i,v in enumerate(seq) if not v['moving'])
            assert all(s['count']==1 and s['shown']['chosen']=='armor' and s['shown']['misses']==0 for s in seq)
            assert len(set((a['x'],a['y']) for a in seq[last:]))==1
            ends.append(dict(route=tag,cut=[s['shown']['id'] for s in seq[last-1:last+2]],root=seq[last]['cell']))
        ground[h]=dict(markers=records,phaseToPhase=summarize(net),within60ms=summarize(hold),stops=ends)
    # Review the edge pixels at both alpha thresholds without changing them.
    atlas=Image.open(out/'atlases/played.png');components={}
    for k,d,i in PF:
        a=np.array(tile(atlas,d,i))[...,3]
        def parts(cut):
            lab,n=nd.label(a>=cut,ST)
            bins=np.bincount(lab.ravel())[1:];return [n,int(bins.sum()-bins.max())]
        components[k]={c:parts(c) for c in [1,16,128]}
    assert all(rec[1][0]==1 for rec in components.values())
    save(out/'checks/ground.json',ground)
    save(out/'checks/verified.json',dict(clockFrames=state,routes=len(rates)-1,cadenceRangeByHz=bounds,
       identicalMotionEvents=True,directReadbacks=len(probe),singleComposites=sum(len(v['count']) for v in probe.values()),
       maxChannelDiff=0,alphaComponentsAndDetachedPixels=components,displayScale=all3['scale'],
       coldMiss02=old['96-retreat'][31]['shown'],repeat02=all2['detect'][31]['shown'],sameTick03=all3['detect'][31]['shown'],
       sizeDiagnostics={h:dict(marked=rec['phaseToPhase'],held=rec['within60ms']) for h,rec in ground.items()}))
    print(bounds,state,[(h,round(ground[h]['phaseToPhase']['mean'],2)) for h in ground])
if __name__=='__main__':
    dest=Path(sys.argv[1]);evidence(dest);boards(dest)
