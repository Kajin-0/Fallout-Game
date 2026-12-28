"""Browser evidence for worst observed transitions and all 108 poses."""
from pathlib import Path
import json,sys,math,io
from PIL import Image,ImageDraw
from browser import browser
from score import read,save,full,walk,old,blend,mask
from project import HEAD
def take(page,**patch):
    page.evaluate('(q)=>review.change(q)',dict(playing=False,**patch))
    page.evaluate('document.fonts.ready')
def shot(page,lane):
    return Image.open(io.BytesIO(page.locator('#stage article canvas').nth(lane).screenshot())).convert('RGB')
def run(out,work):
    dest=out/'evidence'
    full(dest,work,3,'final')
    scores=read(dest/'scores.json')
    poses=[(r['iou'],d,r) for d,panels in scores['walk'].items() for r in panels]
    iou,worstDir,worstPose=min(poses,key=lambda q:q[0]);n=worstPose['pose']
    ref,targets=walk(worstDir,n-1);cur=old(worstDir,n)
    cand=Image.open(work/'final'/f'armor-{worstDir}-{n}.png').resize((320,272),Image.Resampling.LANCZOS)
    panel=Image.new('RGB',(1430,632),'#1a211f');d=ImageDraw.Draw(panel)
    d.text((18,15),f'LOWEST WALK OVERLAP    /    {worstDir}    /    EXPOSURE {n} OF 8',font_size=26,fill='#efbc76')
    for j,(title,im) in enumerate([('User crop',ref),(f"v9   {worstPose['v9IoU']:.1%}",cur),(f"Rig   {iou:.1%}",cand),('Mask overlap',blend(ref,cand))]):
        q=im.crop((80,40,240,272)).resize((336,487))
        panel.paste(q,(14+354*j,94),q if q.mode=='RGBA' else None)
        d.text((22+354*j,58),title,font_size=22)
    d.text((16,593),'Amber = reference only     Cyan = rig only     Ivory = intersection     All views use fixed registration.',font_size=19,fill='#b5c5b5')
    panel.save(dest/'worst-silhouette.png')
    ground=read(out/'checks'/'routes.json')
    rig=[q for q in ground if q['suit']!='v9' and q['method']=='bounded' and q['h']==148]
    all_heights=[q for q in ground if q['suit']!='v9' and q['method']=='bounded']
    def worst(rows,filter=lambda e:True):
        return max(((q,e) for q in rows for e in q['edges'] if filter(e)),key=lambda p:p[1]['slip'])
    top=worst(rig);largest=worst(all_heights)
    failures={}
    with browser(out/'comparison.html',1600,920) as pg:
        for case,(q,e) in [('standard',top),('all-sizes',largest),('stop',worst(rig,lambda e:e['transition']=='stop'))]:
            heading=q['heading'];h=q['h'];suit=q['suit'];ms=80*(e['n']+1)
            take(pg,d=HEAD.index(heading),mode='route',suit=suit,camera='yard',method='bounded',h=h,contacts=True,joints=False,t=ms-.01)
            start=shot(pg,2)
            take(pg,t=ms);end=shot(pg,2)
            failures[case]={'heading':heading,'height':h,'outfit':suit,'boundary':e}
            proof=Image.new('RGB',(start.width*2+54,start.height+168),'#18201c')
            d=ImageDraw.Draw(proof)
            d.text((16,15),f"{heading} start    /    {suit}    /    {h} px    /    {e['transition']}    /    {e['slip']:.2f} scene px",font_size=24,fill='#efbc76')
            for j,im in enumerate([start,end]):
                tx=18+j*(im.width+18)
                d.text((tx,59),['Immediately before','At the change'][j]+'   ·   '+str(ms)+' ms',font_size=19)
                proof.paste(im,(tx,91))
            d.text((18,start.height+112),'Same planted boot and world grid. The red hex follows simulation. The bright marker follows the sole.',font_size=17)
            proof.save(dest/('worst-'+case+'.png'))
        for h in (96,148,214):
            take(pg,d=1,mode='route',suit='both',h=h,camera='yard',contacts=False,t=202)
            pg.screenshot(path=str(dest/f'yard-{h}.png'))
        take(pg,d=5,mode='cycle',suit='both',h=148,camera='close',contacts=True,joints=True,outline=True,t=550)
        pg.screenshot(path=str(dest/'joint-overlay.png'))
        take(pg,d=2,mode='route',suit='armor',h=148,camera='full',contacts=False,joints=False,outline=False,t=450)
        pg.set_viewport_size({'width':1672,'height':941})
        pg.add_style_tag(content='body,main{padding:0;margin:0} #stage{display:block} #stage article{border:0;border-radius:0} #stage article:not(:nth-child(3)),header,nav,.row,footer{display:none!important} canvas{width:1672px;height:941px}')
        pg.evaluate('review.seek(450)')
        shot(pg,2).save(dest/'yard-native.png')
    failures['lowestIoU']={'heading':worstDir,'pose':n,'iou':iou}
    save(out/'checks'/'worst.json',failures)
    print('WORST',failures)
if __name__=='__main__':run(*map(Path,sys.argv[1:3]))
