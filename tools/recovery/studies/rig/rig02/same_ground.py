"""Read all three moving lanes in the comparison on the very same tick.
No synthetic bodies, marker substitutions or nearest matching frames.
"""
from common import *
from browser import READY

TRACE="""async params=>{
    await walkLab.change({playing:false,zoom:1,soles:true,grid:false,joints:false,...params});
    if(!walkLab.available())throw Error('Route unavailable');
    const focus=walkLab.snapshot().focusTime;
    const times=new Set([-1,1,0]);
    for(let j=-80;j<=80;j+=5)for(const t of [j-.000001,j,j+.000001])if(t>=-80&&t<=80)times.add(t);
    const rows=[];
    for(const phase of [...times].sort((a,b)=>a-b)){
        const t=focus+phase;
        if(t<0)continue;  // A start at time zero has no prior viewer frames.
        const frame=walkLab.seek(t);
        if(Math.abs(frame.t-t)>0.0001)throw Error('Seek did not reach '+t);
        rows.push({phase,t,actors:frame.selection.map(x=>({id:x.id,root:x.pos,sole:x.foot}))});
    }
    return {focus,rows,route:walkLab.snapshot().cells,stats:walkLab.snapshot().stats};
}"""
def farthest(rows,keys,halfopen=False):
    points=[p for p in rows if not halfopen or p['phase']<80]
    answer=dict(px=-1)
    for i,u in enumerate(points):
        for v in points[i+1:]:
            for key in keys:
                mag=math.dist(u[key],v[key])
                if mag>answer['px']:
                    answer=dict(px=mag,key=key,at=[u['t'],v['t']],phase=[u['phase'],v['phase']],ids=[u['id'],v['id']])
    return answer
def measure(raw,side):
    result={}
    for j,s in enumerate(['v9','rig01','rig02']):
        data=[]
        for shot in raw['rows']:
            row=shot['actors'][j]
            sole=row['sole']
            assert sole and sole['heel'] and sole['toe'],(shot['t'],s,row)
            e,t=sole['heel'],sole['toe']
            data.append(dict(t=shot['t'],phase=shot['phase'],id=row['id'],heel=e,toe=t,mid=[(a+b)*.5 for a,b in zip(e,t)]))
        samples={q['phase']:q for q in data}
        at_start=raw['focus']==0
        assert min(samples)==(0 if at_start else -80) and max(samples)==80
        if at_start:assert -1 not in samples and -.000001 not in samples
        result[s]=dict(windowMs=[min(samples),max(samples)],full=farthest(data,['heel','mid','toe']),mid=farthest(data,['mid']),
            rig01Definition=farthest(data,['mid'],True),oneMs=None if at_start else math.dist(samples[-1]['mid'],samples[0]['mid']),
            switchAtEdge=None if at_start else math.dist(samples[-.000001]['mid'],samples[0]['mid']),count=len(data),support=side)
    return result

def run(folder,pilot=None):
    options={'legacyNW':dict(clip='turn',d=5,to=4,h=148),'old':dict(clip='old',d=1,to=2,h=148),'keeper':dict(clip='keeper',d=0,to=1,h=214)}
    if not pilot:
        options.update(large=dict(clip='turn',d=4,to=5,h=214),worst148=dict(clip='flat'),worst=dict(clip='global'))
    result={};measurements={};out=pilot if pilot else folder/'checks'
    out.mkdir(exist_ok=True,parents=True)
    with chromium() as b,page(b,folder/'comparison.html',ready=READY,timeout=90000) as pg:
        for which,spec in options.items():
            if which.startswith('worst'):
                focus=pg.evaluate('k=>reference.focus[k]',spec['clip'])
                spec.update(d=focus['a'],to=focus['b'],h=focus['h'])
            for suit in ('armor','blue'):
                key=which+'-'+suit
                args=dict(spec,suit=suit)
                r=pg.evaluate(TRACE,args)
                side='R' if r['focus']//320%2 else 'L'
                assert not r['stats']['misses'] and not r['stats']['failed']
                m=measure(r,side)
                assert m['rig02']['full']['px']<2
                result[key]=dict(config=args,focusMs=r['focus'],route=[HEAD[i] for i in r['route']],methods=m)
                measurements[key]=r['rows']
                print(key,'whole flat, midpoint, original',[(round(v['full']['px'],4),round(v['mid']['px'],4),round(v['rig01Definition']['px'],4)) for v in m.values()],flush=True)
    old=read(folder/'checks/baseline.json')
    assert abs(result['legacyNW-armor']['methods']['v9']['rig01Definition']['px']-old['maxFlat148']['v9'])<.0001
    for k in result:
        if k.endswith('-armor'):assert result[k]['methods']['v9']==result[k.replace('armor','blue')]['methods']['v9']
    for key,tag in [('old-armor','turn'),('large-armor','large')]:
        if key not in result:continue
        one=result[key]['methods']['rig01']
        assert abs(one['oneMs']-old[tag]['oneMs']['flat'])<.0001
        assert abs(one['switchAtEdge']-old[tag]['instant']['flat'])<.0001
    brief=dict(method='Real Chromium comparison. Seek the same 5 ms times on both sides of every threshold over a fixed support. Read the displayed actor IDs and ground marks in the world, before following the common camera. Full counts the farthest travel of a single point among heel, sole midpoint and toe, inclusive of both ends. Rig 01 definition uses only the midpoint on [-80,80). A start at zero has only the 0 through 80 ms window. Its pre-boundary comparisons are null. The separate matrix also includes the held stance before departure. v9 is always armor with hand-marked, sometimes occluded treads. These are projected positions. See raster.json for the separate image test.',cases=result)
    save(out/'same-ground.json',brief)
    save(out/'same-ground-rows.json',measurements,None)
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
