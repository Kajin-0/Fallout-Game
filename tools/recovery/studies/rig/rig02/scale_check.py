"""Three real unblocked paths end in the yard, away from the encounter.
Record the third step west, southeast (the weakest fitted strike) and northeast.
Read the existing scene canvas over its actual station layer at native scale.
"""
from browser import actor_size,appearance,home
from experience import *
from evidence import title,CREAM,GOLD,MINT
from PIL import Image,ImageDraw
import io
PATHS=[
    ('W',[327,671],[411,671],3),
    ('SE',[453,791],[411,751],3),
    ('NE',[663,591],[537,711],5)]
WATCH="""([x,y])=>{
 const rows=window.samples02=[];
 const w=160,h=262;
 function watch(t){
  if(rows.done)return;
  if(player.moving&&player.cell.x===x&&player.cell.y===y){
     const z=document.createElement('canvas');z.width=w;z.height=h;
     const g=z.getContext('2d'),u=Math.round(player.x)-80,v=Math.round(player.y)-222;
     const plate=document.querySelector('#plate');g.filter=getComputedStyle(plate).filter;g.drawImage(plate,u,v,w,h,0,0,w,h);g.filter='none';g.drawImage(canvas,u,v,w,h,0,0,w,h);
     const phase=player.phase*640,look=PumpRig.snapshot();
     rows.push({at:t,pos:[player.x,player.y],phase,plate:look.id,missing:look.missing||null,photo:z})
  }
  requestAnimationFrame(watch)
 }
 requestAnimationFrame(watch)
}"""
def route(pg,out,name,h,suit):
    home(pg)
    if h!=214:actor_size(pg,h)
    appearance(pg,suit)
    begin(pg)
    assert abs(pg.evaluate('sceneScale')-1)<.0001
    log={}
    for d,dst,third,count in PATHS:
        pg.evaluate(WATCH,third)
        click(pg,*dst)
        pg.wait_for_function('p=>!player.moving&&player.cell.x===p[0]&&player.cell.y===p[1]&&PumpRig.current().mode==="i"',arg=dst)
        shots=pg.evaluate('''()=>{const z=window.samples02;z.done=true;return z.map(r=>({...r,photo:r.photo.toDataURL().split(',')[1]}))}''')
        assert len(shots)>=4 and not any(s['missing'] for s in shots)
        assert pg.evaluate('!inBattle()')
        for j,s in enumerate(shots):
            data=s.pop('photo');path=out/(name+'-'+d+'-%02d.png'%j);s['path']=path.name
            path.write_bytes(base64.b64decode(data))
        picks=[next((j for j,r in enumerate(shots) if r['phase']>=t),len(shots)-1) for t in (0,80,160,240,320)]
        if suit!='v9':
            idx=HEAD.index(d)
            # The sampler rounds to the nearest 10 ms. In the final five
            # milliseconds it already displays the next support at zero.
            for q in shots:
                j=math.floor(q['phase']/10+.5)
                assert 0<=j<=32,q
                expected=f'{suit}/w{h:03}{idx}{idx}{j//32}@{j%32*10}'
                if abs(q['phase']%10-5)<1e-5:
                    # Position is computed separately from cycle phase.
                    # At the exact half-sample tie the two can differ by 1 ulp.
                    other=j+(1 if q['phase']%10<5 else -1)
                    if q['plate']==f'{suit}/w{h:03}{idx}{idx}{other//32}@{other%32*10}':continue
                assert q['plate']==expected,(expected,q)
        log[d]=dict(target=dst,steps=count,frames=shots,picks=picks)
        print(name,d,[s['plate'] for s in (shots[j] for j in picks)],flush=True)
    samples=finish(pg,out,name)
    cues=[e for e in samples['sounds'] if e['id']=='step']
    assert ''.join(e['action'] for e in cues)=='RLRRLRRLRLR'
    assert len({e['at'] for e in cues})==11
    stats=pg.evaluate('PumpRig.stats')
    assert not stats['misses'] and not stats['absent'] and not stats['failed'],stats
    save(out/(name+'.json'),samples)
    return dict(height=h,suit=suit,shots=log,cache=stats,steps=cues,load=pg.loadSeconds)
def board(folder,dest,records):
    sub='Third step on three real routes. Native game layers, actual display samples at 1x. Time labels give the live game phase in ms.'
    rows=[(name,d) for name in records for d in ('W','SE','NE')]
    sheet,g=title(1092,108+307*len(rows),'PUMP 07    /    THE LONG DIAGONAL     +     WALK HEIGHT',sub)
    for i,(name,d) in enumerate(rows):
        row=records[name];block=row['shots'][d];y=108+307*i
        g.text((25,y+17),{'armor':'T-51b','blue':'Blue 13','v9':'v9 armor'}[row['suit']],fill=GOLD,font_size=21)
        g.text((25,y+53),str(row['height'])+' px   /   '+d,fill=CREAM,font_size=18)
        g.text((25,y+95),'Front' if d=='SE' else 'Rear' if d=='NE' else 'Profile',fill=MINT,font_size=16)
        for j,k in enumerate(block['picks']):
            p=block['frames'][k];x=213+171*j
            a=Image.open(folder/p['path'])
            sheet.paste(a,(x,y))
            g.text((x,y+265),'%d ms   /   %s'%(round(p['phase']),p['plate'].split('/')[-1]),fill=CREAM,font_size=13)
        g.line((23,y+294,1070,y+294),fill='#3c493f')
    sheet.save(dest,quality=97,subsampling=0)
def run(file,out,folder,choices,tag):
    folder.mkdir(exist_ok=True,parents=True);table={}
    with chromium() as browser:
        for suit,h in choices:
            with page(browser,file,1672,1040,timeout=80000) as pg:
                name=tag+'-'+suit+str(h)
                table[name]=route(pg,folder,name,h,suit)
                for stem in ['.json','-mix.webm','-out.webm','-templates.npz']:
                    path=folder/(name+stem)
                    if path.exists():
                        import shutil
                        shutil.copyfile(path,out/'checks'/path.name)
    board(folder,out/'evidence'/(tag+'.jpg'),table)
    frames=out/'checks'/(tag+'-frames')
    frames.mkdir(exist_ok=True)
    for record in table.values():
        for block in record['shots'].values():
            for row in block['frames']:shutil.copyfile(folder/row['path'],frames/row['path'])
    save(out/'checks'/(tag+'.json'),dict(method='Three successive field clicks at a 1x camera. W, SE, NE. Third step in each, sampled in real time by reading the actual scene canvas over the original yard layer. Plate color filters are applied. The viewport vignette and HUD are excluded in these diagnostic crops. First displayed frames at or after 0, 80, 160 and 240 ms and the last before 320. No fitting. Each path is relative to the sibling -frames folder.',routes=table))
if __name__=='__main__':
    file=Path(sys.argv[1])/'playable.html'
    selections=[('v9',148),('armor',148)] if '--focus' in sys.argv else [('armor',214),('armor',148),('armor',96)]
    run(file,Path(sys.argv[1]),Path(sys.argv[2]),selections,'scale-focus' if '--focus' in sys.argv else 'scale')
