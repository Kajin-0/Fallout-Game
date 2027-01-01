"""Private native-scale inspection plates with optional survey marks."""
import json
from pathlib import Path

import numpy as np
from PIL import Image,ImageDraw
from source import n
from views import render,palette

COLORS={'public':'#5eefc5','delivery':'#ffc679','work':'#7bc9ff','private':'#ff90b5'}
# Fixed source inspection points. Not available to the generator.
REGIONS=[
    ('Klamath','kladwtwn.0'),('Den','denbus1.0'),('Vault City','vctyctyd.0'),
    ('NCR','ncr1.0'),('Gecko','gecksetl.0'),('Broken Hills','broken1.0'),
    ('San Francisco','sfchina.0'),('Navarro','navarro.0'),('Vault 15','vault15.0'),
    ('Redding','redment.0'),('Modoc','modinn.0'),('New Reno','newr1.0')
]


def scene(bank,level):
    sprites=[]
    for o in level['objects']:
        h=o['hex']
        if o['flags']&1 or o['pid']>>24 not in (0,2,3) or not 0<=h<40000:
            continue
        im,info=bank.sprite(o['fid'],o['dir'],o['frame'])
        if info['ink']:
            x=int(n.PX[h])+o['dx']+info['ox']-im.width//2
            y=int(n.PY[h])+o['dy']+info['oy']-im.height+1
            sprites.append((x,y,im,o,info))
    sprites.sort(key=lambda p:(not p[3]['flags']&8, n.PY[p[3]['hex']],n.PX[p[3]['hex']]))
    return np.array(level['tiles']),sprites


def overview(db,a,ref,m,raw,dim=(920,600)):
    def rows(sql):
        return db.execute(sql,(ref,)).fetchall()
    size=np.asarray(dim)
    mask=m['inside'] & ~m['void'] | m['exit'] | m['scroll']
    x,y=n.PX[mask],n.PY[mask]
    # Use the same native projection for all overlays. Clip outliers only at
    # the limits of storage, never trim a route or exit by percentile.
    if not x.size:
        return Image.new('RGB',dim,'#17222a')
    origin=np.array((min(x),min(y)))
    extent=np.maximum([np.ptp(x),np.ptp(y)],1)
    scale=min((size-32)/extent)
    offset=(size-extent*scale)/2-origin*scale
    xy=np.column_stack((n.PX,n.PY))*scale+offset
    im=Image.new('RGB',dim,'#17222a')
    g=ImageDraw.Draw(im)
    def dot(h,r,color):
        u,v=xy[h]
        g.ellipse((u-r,v-r,u+r,v+r),fill=color)
    def path(hs,width,color):
        if len(hs)>1:
            g.line(list(map(tuple,xy[hs])),fill=color,width=width,joint='curve')
    step=max(1,scale*8)
    road=n.tilemask(np.array([a.bank.tiles[t&4095].startswith(('road','curb')) for t in raw]))
    for use,color in ((mask,'#374141'),(m['reachable'],'#82735b'),(m['roof']&mask,'#665375'),
                      (road&mask,'#c2bfb0'),(m['blocked']&mask,'#2c2627'),
                      (m['scroll'],'#f4756f'),(m['exit'],'#84be55')):
        for h in np.flatnonzero(use):
            u,v=xy[h]
            g.rectangle((u-step,v-step*.55,u+step,v+step*.55),fill=color)
    for run, in rows('SELECT run FROM spans WHERE ref=?'):
        path(json.loads(run),2,'#faf1d9')
    for role,run in rows('SELECT role,run FROM routes WHERE ref=?'):
        cells=json.loads(run)
        if cells:
            path(cells,3,COLORS[role])
            dot(cells[-1],5,COLORS[role])
            dot(cells[0],5,'#ffffff')
    for h, in rows('SELECT h FROM verticals WHERE ref=?'):
        dot(h,4,'#fc8f54')
    for h, in rows('SELECT h FROM doors WHERE ref=?'):
        dot(h,2,'#fff697')
    return im


def focus(db,ref):
    faces=db.execute('SELECT h FROM faces WHERE ref=? AND accessible>0',(ref,)).fetchall()
    doors=db.execute('SELECT h,separated FROM doors WHERE ref=?',(ref,)).fetchall()
    # Stratified visual check. Most near-door fixture pins, then lowest
    # native address. Do not use a door success flag to select the sample.
    candidates=[h for h,*_ in doors] or [h for h, in faces]
    if not candidates:
        return db.execute('SELECT entry FROM layers WHERE ref=?',(ref,)).fetchone()[0]
    return min(candidates,key=lambda h:(-sum(abs(n.PX[k]-n.PX[h])<260 and abs(n.PY[k]-n.PY[h])<120
                                          for k, in faces),h))


def detail(db,a,ref,l,m,h,w=760,height=440):
    x,y=int(n.PX[h])-w//2,int(n.PY[h])-int(height*.62)
    im=render(a.bank,l,x,y,w,height)
    cover=Image.new('RGBA',im.size)
    g=ImageDraw.Draw(cover)
    def uv(h):
        return (int(n.PX[h])-x,int(n.PY[h])-y)
    for i in np.flatnonzero((n.PX>=x)&(n.PX<x+w)&(n.PY>=y)&(n.PY<y+height)):
        u,v=uv(i)
        if m['roof'][i]:
            g.rectangle((u-1,v-1,u+1,v+1),fill='#ddb4ffb0')
        if m['blocked'][i]:
            g.line([(u-2,v-1),(u+2,v+1)],fill='#ff8f7099',width=2)
    for role,points in db.execute('SELECT role,run FROM routes WHERE ref=?',(ref,)):
        pts=list(map(uv,json.loads(points)))
        if len(pts)>1:
            g.line(pts,fill=COLORS[role]+'ae',width=2)
    for j,sides in db.execute('SELECT h,faces FROM doors WHERE ref=?',(ref,)):
        u,v=uv(j)
        for q,leg in enumerate(json.loads(sides).values()):
            for k in leg:
                p,t=uv(k)
                g.ellipse((p-3,t-3,p+3,t+3),fill=['#83fff2','#f1a0ff','#ff8544'][min(q,2)])
        g.ellipse((u-10,v-6,u+10,v+6),outline='#ffed92',width=2)
    for j,reachable in db.execute('SELECT h,accessible FROM faces WHERE ref=?',(ref,)):
        u,v=uv(j)
        g.rectangle((u-4,v-4,u+4,v+4),outline='#84ffc1' if reachable else '#ff7863',width=2)
    for j,enabled in db.execute('SELECT h,enabled FROM light WHERE ref=?',(ref,)):
        if enabled:
            u,v=uv(j)
            g.ellipse((u-5,v-3,u+5,v+3),fill='#fff089')
    return im,Image.alpha_composite(im.convert('RGBA'),cover).convert('RGB')


def draw(db,a,ce,out,refs=REGIONS):
    palette(a.bank,ce)
    out.mkdir(exist_ok=True)
    points={}
    for area,ref in refs:
        key,z=ref.split('.')
        f=a.page(key)['floors'][int(z)]
        m=a.masks(ref,f)
        l=scene(a.bank,f)
        overview(db,a,ref,m,l[0]).save(out/(ref+'-plan.png'))
        h=focus(db,ref)
        front,marks=detail(db,a,ref,l,m,h)
        front.save(out/(ref+'-native.png'))
        marks.save(out/(ref+'-pins.png'))
        points[ref]=int(h)
        print(area,ref,h)
    (out/'points.json').write_text(json.dumps(points,indent=2))
    (out/'inspect.json').write_text(json.dumps(list(audit(db,a,points)),indent=2))


def visible(sprites, h, art):
    """Nontransparent ink left after overdraw in this static plate, no CE egg."""
    for i,(x,y,image,record,info) in enumerate(sprites):
        if (record['hex'],record['frameName'])!=(h,art):
            continue
        w,b=image.size
        before=image.getchannel('A').point(lambda value: 255 if value else 0)
        after=before.copy()
        for a,t,other,*_ in sprites[i+1:]:
            if a < x+w and t < y+b and a+other.width>x and t+other.height>y:
                after.paste(0,(a-x,t-y,a-x+other.width,t-y+other.height),other.getchannel('A'))
        return [sum(after.histogram()[1:]),sum(before.histogram()[1:])]
    return [None,None]


def audit(db, corpus, points):
    """Pin one door and one close fitting in each sampled district."""
    for key,h in points.items():
        name,z=key.split('.')
        _,sprites=scene(corpus.bank,corpus.page(name)['floors'][int(z)])
        art,walk,sides=db.execute(
            'SELECT art,reachable,sides FROM doors WHERE ref=? AND h=?',(key,h)).fetchone()
        near=db.execute('SELECT h,art,kind,accessible FROM faces WHERE ref=? ORDER BY offset',
                        (key,)).fetchall()
        j,other,role,access=min(near,key=lambda r: abs(n.PX[r[0]]-n.PX[h])+abs(n.PY[r[0]]-n.PY[h]))
        yield dict(ref=key,h=h,door=art,sides=sides,walk=walk,ink=visible(sprites,h,art),
                   near=j,fixture=other,role=role,faces=access,otherInk=visible(sprites,j,other))
