from base03 import *
from direct import inputs,sample
from score03 import overview
def run(out,b):
    checks={};pairs=[]
    piv=read(out/'atlases/pivots.json')['poses'];jobs=inputs(out)
    with page(b,out/'playable.html',init=(R2/'record_init.js').read_text(),timeout=75000) as pg:
        pg.evaluate((HERE/'canvas.js').read_text())
        for k,d,i in PF:
            rgba,r=jobs[k];a=sample(rgba,r,piv[k]['translation'])
            u=io.BytesIO();a.save(u,format='PNG')
            url='data:image/png;base64,'+base64.b64encode(u.getvalue()).decode()
            h={'NE7':96,'E3':148,'SE3':214,'W7':214}.get(k,0)
            result=pg.evaluate('args=>compare03.run(args)',[HEAD.index(d),i+1,url,h])
            pics=result.pop('pics')
            if pics:pairs.append((k,h,pics))
            checks[k]=result
        print('Direct maximum',max(v['raw'] for v in checks.values()),max(q['worst'] for v in checks.values() for q in v['count']),flush=True)
        save(out/'checks/single-v-atlas.json',checks)
    for k,h,pics in pairs:
        g=Image.new('RGB',(4*324+16,4*307+54),'#172121')
        for j,tag in enumerate(['Atlas','One PNG','Atlas + cast','One PNG + cast']):label(g,12+324*j,10,tag,21)
        for j,pair in enumerate(pics):
            y=j//2*307+52;x=j%2*648+8
            if j%2==0:label(g,12,y,k+'    /    '+str(h)+' px     '+['Dark','Pale','Contrast','Station'][j//2])
            for i,cell in enumerate(pair):paste(g,b64(cell),x+i*324,y+23)
        g.save(out/'evidence'/('single-'+k+'.png'))
    results={};desk={}
    with page(b,out/'comparison.html',ready='!!window.Desk03',timeout=85000) as pg:
        pg.evaluate('Desk03.pause()')
        pg.evaluate((HERE/'canvas.js').read_text())
        names=['source','v9','raw','fit','played','rig','blue','idle']
        for h in (96,148,202,214):
            scores={s:{} for s in names[1:-2]};stops={};unique={s:[] for s in names[:-1]}
            for k,d,i in PF:
                data=pg.evaluate('args=>compare03.alphas(args)',[HEAD.index(d),i+1,h,names])
                al={n:np.frombuffer(base64.b64decode(v),'u1').reshape(304,352) for n,v in data.items()}
                for n in unique:
                    unique[n].append(data[n])
                    assert not np.any(al[n][[0,-1],:]) and not np.any(al[n][:,[0,-1]])
                mask0=al['source']>=128
                for n in scores:scores[n][k]=iou(mask0,al[n]>=128)
                if i in (0,3,7):
                    def top(z):return int(np.where(z>=128)[0].min())
                    stops[k]={n:dict(overlap=iou(al['idle']>=128,al[n]>=128),idleMinusWalkY=top(al['idle'])-top(al[n])) for n in ['played','v9','rig','source']}
            results[h]=dict(againstDisplayedOriginal={n:overview(r) for n,r in scores.items()},distinct={n:len(set(v)) for n,v in unique.items()},stops=stops)
            print(h,[(n,round(mean,4)) for n,mean in [(n,r['average']) for n,r in results[h]['againstDisplayedOriginal'].items()]],results[h]['distinct'],flush=True)
            assert min(results[h]['distinct'].values())==48
        save(out/'checks/display.json',results)
        pg.evaluate('Desk03.pause()')
        for h in [96,148,214]:
            for j,d in enumerate(HEAD):
                res=pg.evaluate('''([j,h])=>{
                 const result=[Desk03.select(String(j),h)];
                 for(let i=1;i<8;i++)result.push(Desk03.sample(80*i));
                 result.push(Desk03.step(1));return result}''',[j,h])
                for i,s in enumerate(res):
                    assert s['dir']==d and s['pose']==i%8+1,(h,d,i,s)
                    assert [r['name'] for r in s['reads']]==['source','played','v9','rig']
                    assert len(set((r['row'],r['n'],r['phase']) for r in s['reads']))==1
                desk[d+str(h)]=res
        for r in ['cross','turn','hostile']:
            pg.evaluate('r=>Desk03.select(r,214)',r)
            v=pg.evaluate('''()=>{const out=[Desk03.snapshot()];for(let i=80;i<=Desk03.snapshot().duration;i+=80)out.push(Desk03.sample(i));return out}''')
            assert v[-1]['pose']==0 and all(x['name']=='v9' for x in v[-1]['reads'])
            assert v[-1]['combat']==(r=='hostile')
            desk[r]=v
        pg.evaluate("Desk03.select('2',214);Desk03.seek(160)")
        pg.screenshot(path=out/'evidence/comparison.jpg',quality=96)
        for shortcut,n in [('ArrowRight',4),('ArrowLeft',3)]:
            pg.keyboard.press(shortcut);assert pg.evaluate('Desk03.snapshot().pose')==n
        pg.keyboard.press('Space');assert not pg.evaluate('Desk03.snapshot().paused')
        pg.keyboard.press('Space');assert pg.evaluate('Desk03.snapshot().paused')
        pg.evaluate("Desk03.seek(160)")
        pg.locator('#look').select_option('blue')
        assert pg.evaluate('Desk03.snapshot().reads[3].name')=='blue'
        pg.locator('#exposure-desk button#shade').click();pg.locator('#magnify').click()
        assert pg.evaluate('Desk03.snapshot().zoom&&!Desk03.snapshot().shadow')
        pg.screenshot(path=out/'evidence/comparison-blue.jpg',quality=96)
        save(out/'checks/desk.json',desk)
    assert not any(v['raw'] or any(x['diff'] for x in v['count']) for v in checks.values())
if __name__=='__main__':
    with chromium() as b:run(Path(sys.argv[1]),b)
