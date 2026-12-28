"""Decompose actual Pump draws. Figure and cast are intercepted during unit()."""
from base03 import *
def onplate(im,xy):
    x,y=map(round,xy)
    bg=Image.open(ROOT/'dist/art/station.png').convert('RGBA').crop((x-124,y-248,x+180,y+46))
    return Image.alpha_composite(bg,im)
def show(out,tag,items):
    dest=directory(out/'evidence'/'layers')
    w,h=304,294
    board=Image.new('RGB',(6*(w+4)+12,len(items)*(h+24)+52),'#151b1c')
    for i,t in enumerate(['Body only','Cast + contact','Step dust','Without shadow','Without dust','Actual field']):
        label(board,10+i*(w+4),14,t,19)
    for j,(name,s,imgs) in enumerate(items):
        xy=(s['x'],s['y']);top=48+j*(h+24)
        label(board,10,top,name+'     /     '+s['shown']['id']+'     /     '+str(round(s['time']))+' ms')
        for i,g in enumerate(imgs[:6]):
            g=onplate(g,xy) if i<3 else g
            paste(board,g,8+i*(w+4),top+21)
        raw=Image.new('RGBA',(w*4,h*2))
        for i,g in enumerate(imgs):raw.paste(g,(w*(i%4),h*(i//4)))
        raw.save(dest/(tag+'-'+str(j+1)+'.png'))
    board.save(dest/(tag+'.jpg'),quality=96,subsampling=0)
def trace(browser,file,out,old):
    mode='02' if old else '03'
    result={};items=[];switch=[];gallery={}
    with page(browser,file,init=(R2/'record_init.js').read_text(),timeout=80000) as pg:
        pg.wait_for_function('new Set(art.sheets).size===6&&art.scorpionWalk!=null')
        pg.evaluate((HERE/'trace.js').read_text(),316207)
        def step(t,dt=20,want=False):
            s=pg.evaluate('async a=>{await layers03.settle();return layers03.step(...a)}',[dt,want])
            pics=list(map(b64,s.pop('images',[])))
            assert s['count']==1,(s,t)
            return s,pics
        def action(x,y,b='left'):pg.mouse.click(*point(pg,x,y),button=b)
        def move(h,title,dest,n,selected={},event=None,dt=20):
            log=result[str(h)+'-'+title]=[]
            action(*dest)
            for t in range(dt,n+1,dt):
                if event:event(t)
                save=t in selected or t in range(0,n+1,80) and title in ('keeper','retreat','pickup')
                s,pics=step(t,dt,save)
                log.append(s)
                if t in selected:
                    rec=(f'{h} px     {selected[t]}    +{t}',s,pics)
                    (switch if 'blue' in title else items).append(rec)
                if save:gallery.setdefault((h,title),[]).append((t,s,pics[5]))
            print(mode,h,title,len(log),s['cell'],s['shown']['id'],flush=True)
        for h in (96,148,214):
            pg.evaluate('h=>{restart();setSize(h);PumpRig.reset?.()}',h)
            step(-1,60)
            move(h,'keeper',(873,471),2260,{500:'NE 7',1620:'NE into E',1960:'at rest'} if h==214 else {500:'NE 7'})
            move(h,'retreat',(789,631),820,{200:'SW retreat',660:'interrupt'} if h==148 else {620:'last SW',640:'detection',660:'next draw'} if h==96 else {})
            pg.evaluate('h=>{restart();setSize(h);PumpRig.reset?.()}',h);step(-1,60)
            move(h,'one',(621,631),420)
            move(h,'pickup',(453,631),1020,{20:'100 ms restart',180:'W 3',500:'W 7'} if h==96 else {20:'100 ms restart'} if h==214 else {})
        if old:
            pg.evaluate('()=>{restart();setSize(214);PumpRig.reset();return PumpRig.choose(2)}');step(-1,60)
            move(214,'blue-walk',(873,471),2120,{440:'Blue 13',460:'change to armor',480:'next draw'},lambda t: pg.evaluate('PumpRig.choose(1)') if t==460 else None)
            pg.evaluate('PumpRig.choose(2)')
            move(214,'blue-encounter',(789,631),940)
            # Real enemy turn. Record the first and last action drawings, including the one-frame edges.
            pg.keyboard.press('Space');log=result['enemy']=[];prev=None
            for t in range(20,3801,20):
                s,pics=step(t,20,True);log.append(s)
                if prev and bool(prev[0]['shown'].get('fallback'))!=bool(s['shown'].get('fallback')):
                    switch.extend([(f'Enemy turn    +{t-20}',*prev),(f'Enemy turn    +{t}',s,pics)])
                prev=(s,pics)
            assert len(switch)>3,len(switch)
        result['cache']=pg.evaluate('PumpRig.stats')
    save(out/'checks'/f'trace{mode}.json',result)
    if switch:show(out,'02-switch',switch)
    for i in range(0,len(items),5):show(out,mode+'-field-'+str(i//5+1),items[i:i+5])
    for h in [96,148,214]:
        for title in ['keeper','retreat','pickup']:
            imgs=gallery[h,title]
            panel=Image.new('RGB',(6*238,math.ceil(len(imgs)/6)*289),'#20211e')
            for i,(ms,s,img) in enumerate(imgs):
                x=i%6*238;y=i//6*289
                label(panel,x+6,y+3,f"{ms:04}   {s['shown']['id']}",13)
                paste(panel,img.crop((8,5,244,273)),x+1,y+20)
            panel.save(out/'evidence'/'layers'/f'{mode}-{h}-{title}.jpg',quality=94,subsampling=0)
if __name__=='__main__':
    with chromium() as b:trace(b,Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]=='02')
