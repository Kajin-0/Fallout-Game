"""Additional actual background studies and controlled-display-rate captures."""
from base03 import *
from trace import show
from itertools import groupby
START=[(453,631),(411,591),(453,551),(537,551),(579,591),(537,631)]
def extend(b,file,out,old):
    key='02' if old else '03';record={}
    init=(R2/'record_init.js').read_text()
    with page(b,file,width=1040,height=644,init=init,timeout=80000) as pg:
        pg.wait_for_function('new Set(art.sheets).size===6&&art.scorpionWalk!=null')
        pg.evaluate((HERE/'trace.js').read_text(),316207)
        def step(dt,include=False):
            s=pg.evaluate('async a=>{await layers03.settle();return layers03.step(...a)}',[dt,include])
            pics=list(map(b64,s.pop('images',[])));assert s['count']==1
            return s,pics
        def start(h,pt):
            pg.evaluate('''([h,x,y])=>{restart();setSize(h);const c=nearest(x,y);
                Object.assign(player,{cell:c,x:c.x,y:c.y});PumpRig.reset?.()}''',[h,*pt])
            step(60)
        for h in [96,148,214]:
            captures=[]
            for j in [1,4,2,0]:
                d=HEAD[j];pt=START[j];start(h,pt)
                goal=np.add(pt,2*np.array(V[j])).tolist()
                click(pg,*goal)
                frames=[];strip=Image.new('RGB',(4*245,2*274),'#1c2223')
                for ms in range(20,661,20):
                    take=ms%80==20 and ms<=580
                    s,pics=step(20,take);frames.append(s)
                    if take:
                        pose=ms//80+1;name=d+str(pose)
                        if not old:assert s['shown']['id']==f'played/{d}/{pose}',(name,s)
                        x=(pose-1)%4*245;y=(pose-1)//4*274
                        label(strip,x+6,y+1,str(ms)+' ms     '+s['shown']['id'],14)
                        paste(strip,pics[5].crop((8,16,251,266)),x+1,y+20)
                        if name in ('E3','E7','W3','W7','SE3','NE7'):
                            captures.append((name+'    '+str(h)+' px    '+str(ms)+' ms',s,pics))
                record[d+str(h)]=frames
                assert not s['moving'] and s['cell']==goal,(h,d,s)
                strip.save(out/'evidence/layers'/f'{key}-{d}-{h}.jpg',quality=92,subsampling=0)
            show(out,key+'-stride-'+str(h),captures)
            print(key,h,len(captures),flush=True)
        # Independently bracket detection at 20 ms intervals. Keep the
        # authoritative first cold miss separate if it doesn't repeat.
        start(96,(579,671));click(pg,873,471)
        for t in range(112):step(20)
        click(pg,789,631);images=[];observed=[]
        for t in range(20,741,20):
            s,pics=step(20,600<=t<=680);observed.append(s)
            if pics:images.append((str(t)+' ms',s,pics))
        show(out,key+'-detect',images)
        record['detect']=observed
        record['scale']=pg.evaluate('sceneScale')
        if not old:
            pg.keyboard.press('Space')
            last=None;buf=[];turn=[]
            for t in range(20,3801,20):
                s,pics=step(20,True);turn.append(s)
                if last and bool(last[1]['pose'])!=bool(s['pose']):
                    buf.extend([last,(str(t)+' ms',s,pics)])
                last=(str(t)+' ms',s,pics)
            if buf:show(out,key+'-action',buf)
            record['response']=turn
            assert all(x['shown']['chosen']=='armor' for x in turn) and any(x['pose']>=9 for x in turn)
        save(out/'checks'/('additional-'+key+'.json'),record)
def cadence(b,out):
    init=(R2/'record_init.js').read_text()
    data={}
    with page(b,out/'playable.html',init=init,timeout=80000) as pg:
        pg.evaluate((HERE/'clock03.js').read_text())
        for h in [96,148,214]:
            for hz in [30,60,120]:
                pg.evaluate('h=>probe03.clear(h)',h)
                def route(id,goal,t,turn=False):
                    click(pg,*goal)
                    res=pg.evaluate('a=>probe03.run(...a)',[hz,t,turn])
                    seq=[(n,len(list(g))) for n,g in groupby(res['frames'],lambda r:r[2])]
                    res['holds']=seq;data[f'{h}/{hz}/'+id]=res
                    print(h,hz,id,'holds',len(seq),'min',min(v for k,v in seq if k.startswith('played')),'end',seq[-1],res['state']['cell'],flush=True)
                    return res
                a=route('keeper',[873,471],2090)
                r=route('interrupt',[789,631],820)
                pg.evaluate('h=>probe03.clear(h)',h)
                z=route('replan',[873,471],1600,True)
                pg.evaluate('h=>probe03.clear(h)',h)
                route('one',[621,631],420)
                route('restart',[453,631],1140)
        data['stats']=pg.evaluate('PumpRig.stats')
    save(out/'checks/rates.json',data)
    for ident,run in data.items():
        if ident=='stats':continue
        seq=run['holds']
        assert all(r[3]<=1 and r[4]==0 for r in run['frames']),ident
        if ident.endswith('keeper'):
            order=[f"played/{'NE' if i<20 else 'E'}/{i%8+1}" for i in range(24)]+['v9/E/0']
            assert [s[0] for s in seq]==order,(ident,seq)
            assert ''.join(x[1] for x in run['events'] if x[0]=='step')=='RLRLRL'
        if ident.endswith('interrupt'):assert run['state']['cell']==[789,551] and run['state']['combat']
if __name__=='__main__':
    out=Path(sys.argv[1])
    with chromium() as b:
        if 'extra' in sys.argv:
            extend(b,Path(sys.argv[2]),out,True)
            extend(b,out/'playable.html',out,False)
        if 'rates' in sys.argv:cadence(b,out)
