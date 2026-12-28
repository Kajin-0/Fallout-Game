"""Reproducible matched plates for the keeper turn and the second click.
Diagnostic bars and dots stay outside the playable scene.
"""
from common import *
from PIL import Image,ImageDraw
from plan import clip
from pack import get
from validate import render
from yardstudy import study
CREAM='#eae5d7';GOLD='#f7c674';MINT='#a5e6c1';DARK='#151b18'
def title(width,height,text,sub):
    board=Image.new('RGB',(width,height),DARK)
    g=ImageDraw.Draw(board)
    g.text((24,18),text,font_size=23,fill=GOLD)
    g.text((24,55),sub,font_size=16,fill=CREAM)
    g.line((24,88,width-24,88),fill='#696a56')
    return board,g
def plate(im,mark,box,scale,points,fill='#615547'):
    a=Image.new('RGBA',im.size,fill)
    a.alpha_composite(im)
    x,y,w,h=box;im=a.crop((x,y,x+w,y+h)).resize((w*scale,h*scale),Image.Resampling.LANCZOS)
    g=ImageDraw.Draw(im)
    for p,r,color in points:
        u,v=(p[0]-x)*scale,(p[1]-y)*scale
        g.ellipse((u-r,v-r,u+r,v+r),outline='#101512',width=4)
        g.ellipse((u-r+1,v-r+1,u+r-1,v+r-1),outline=color,width=2)
    return im
def arm(dest,work):
    # Reconstruct the exact rejected binding. Cycles retains post-action IK
    # for both the old and delivered wrist. All other parameters stay fixed.
    params=read(HERE/'config.json');del params['walk']['balance']
    times=[40,60,80];key='s214130'
    item=clip('start',1,3,0,214,10,times)
    assert item['key']==key
    render(work,params,dict(clips=[item],samples=14,denoise=True))
    before,after=[read(dest/'checks/mesh'/(n+'.json'))['tested'] for n in ('yard-before','final')]
    board,g=title(1388,1074,'PUMP 07    /    LEAVING THE KEEPER     +     E TO SW',
      'Left wrist on the loaded side. The triangle test checks the moving cuff against the leg. Mint marks a clear pair.')
    rows=[]
    for i,s in enumerate(('armor','blue')):
        p=work/'images'/s/key
        old={q['time']:q for q in read(p/'done.json')['frames']}
        for j,t in enumerate(times):
            label=key+'@'+str(t)
            f=old[t]['markers'];im=Image.open(p/f'{t:03}.png').convert('RGBA')
            now,m=get(dest,s,key,t)
            err=max(math.dist(f['joints'][name],m['joints'][name]) for name in ('pelvis','hipL','ankleL','ankleR','kneeL','kneeR'))
            assert err<.001,err
            for b,(frame,M,record) in enumerate([(im,f,before),(now,m,after)]):
                hit=record[s][label]['overlaps'];x=24+450*j+223*b;y=102+462*i
                q=M['joints']['wristL']
                part=plate(frame,M,(109,50,107,204),2,[(q,9,GOLD if hit else MINT)])
                board.paste(part,(x,y+27))
                text=('T-51b' if s=='armor' else 'Blue 13')+'    /    '+str(t)+' ms    /    '+['Before','Shipped'][b]
                g.text((x,y),text,fill=CREAM,font_size=15)
                g.text((x,y+438),'Cuff intersects thigh' if hit else 'Clear',font_size=16,fill=GOLD if hit else MINT)
                if b:assert not hit
            rows.append(dict(look=s,time=t,wristChangePx=math.dist(f['joints']['wristL'],m['joints']['wristL']),legChangeMaxPx=err,
               before=before[s][label]['overlaps'],after=after[s][label]['overlaps']))
    g.line((24,1027,1364,1027),fill='#5d6356')
    g.text((24,1040),'Both outfits use the same balance curve. No leg joint or pelvic marker moves in these pairs. Shown at 2× source size.',fill=CREAM,font_size=17)
    board.save(dest/'evidence/arm-clearance.png')
    save(dest/'checks/arm-comparison.json',dict(strip=key,before=params,matchedPlates=rows))
def resume(dest):
    board,g=title(1318,828,'PUMP 07    /    SECOND CLICK     +     SOUTHEAST',
       'New input 120 ms into the stop. Blue marks the right support toe, amber the free left toe. The figures give displacement since input.')
    rows=[]
    for i,s in enumerate(['armor','blue']):
        anchor=None
        cases=[('e148221',120,'Before click',0),('s214220',0,'Reset',0),('w214221',0,'Resume walk',0),
               ('r214221',0,'Shipped',0),('r214221',30,'Shipped + 30 ms',30),('w214221',60,'Shipped + 60 ms',60)]
        for j,(k,t,tag,u) in enumerate(cases):
            frame,m=get(dest,s,k,t)
            points=[m['soles'][side]['toe'] for side in ('R','L')]
            c=214/202
            world=[(x*c+u*42/320,y*c+u*40/320) for x,y in points]
            if anchor is None:anchor=world
            a,b=[math.dist(z,w) for z,w in zip(anchor,world)]
            rows.append(dict(look=s,strip=k,time=t,label=tag,loadedToePx=a,freeToePx=b))
            x=24+212*j;y=108+i*323
            z='T-51b' if s=='armor' else 'Blue'
            g.text((x,y),z+'   /   '+tag,fill=CREAM,font_size=15)
            board.paste(plate(frame,m,(60,27,200,249),1,[(points[0],6,'#78ecff'),(points[1],6,GOLD)]),(x,y+28))
            g.text((x+4,y+286),f'R  {a:.2f} px',fill='#78ecff',font_size=15)
            g.text((x+106,y+286),f'L  {b:.2f} px',fill=GOLD,font_size=15)
    g.line((24,764,1294,764),fill='#606657')
    g.text((24,779),'214 px actor. Reset and Resume walk are rejected alternatives. The final two panels include actual root travel.',fill=CREAM,font_size=17)
    board.save(dest/'evidence/second-click.png')
    save(dest/'checks/restart-comparison.json',rows)
def encounter(dest):
    opts=[(dest,'v9','v9'),(dest,'fieldArmor','Rig 02   /   T-51b'),(dest,'fieldBlue','Rig 02   /   Blue 13')]
    study(dest/'evidence/encounter.jpg',opts,('combat','spent','enemy','neutral'),436,312)
    study(dest/'evidence/arrival.jpg',opts,('entry','diagonal','pivot','keeper','combat','neutral'),334,310)
if __name__=='__main__':
    dest=Path(sys.argv[1])
    if sys.argv[2]=='arm':arm(dest,Path(sys.argv[3]))
    elif sys.argv[2]=='resume':resume(dest)
    elif sys.argv[2]=='encounter':encounter(dest)
    else:raise ValueError('Choose arm, resume or encounter')
