"""Unmodified native game plates beside independent body-only reconstructions."""
import hashlib
import json
from pathlib import Path

from PIL import Image
from independent import NATIVE,atlas

PPM148=dict(VaultFemale=153*148*.94/284,Dog=84/1.76,Rat=28/.72)
TITLES=dict(VaultFemale='Vault 13 Female',Dog='Courtyard dog',Rat='Rat')
NOTES=dict(VaultFemale='Vault 13 suit from the approved punch and walk rig. Workwear in game.',
           Dog='Canine armature. Fore and hind pads measured independently.',
           Rat='Independent rig. Whole-head playback locks the jaw. The game keeps its original bite.')


CITY_SCALES={'Primitive':.9,'LongHair':.91,'PrimitiveFemale':.88*.94}
for name,factor in CITY_SCALES.items():
    PPM148[name]=148*153/284*factor
    NOTES[name]='Full-density study on the archived city source. The reduced display copy is missing.'
TITLES.update(Primitive='Primitive Male',PrimitiveFemale='Primitive Female',LongHair='Long-haired Jacket')


def clock(actor,k,n):
    if actor in CITY_SCALES:
        if k=='Idle':return [1000/1.55]*4,{},'city.js · 1.55 keys/s'
        if k=='Walk':return [300/8]*8,{},'city.js · 300 ms step at default actor scale'
        if k=='Fall':return [68]*10,{},'city.js · 68 ms per key'
        if k=='Hit':return [72,113,95],{},'city.js · 280 ms hit'
        if k=='Shoot':return [147.2,172.8,130,430],{'2':'Contact · 320 ms'},'modules.js · standard pistol'
        if k=='Punch':return [119.6,100.4,170,370],{'2':'Contact · 260 ms'},'city.js · 760 ms attack'
        raise ValueError(k)
    if actor=='VaultFemale' and k=='Walk':
        return [300*1.76*PPM148[actor]/84/n]*n,{},'300 ms AI step at scale 1 · carried phase'
    if actor=='VaultFemale':
        return [260/3]*3+[76]+[424/5]*5,{'3':'Contact · 260 ms'},'city.js · 760 ms'
    if actor=='Dog':
        span={'Idle':2750,'Walk':720,'Run':425}[k]
        return [span/n]*n,{},'dog.js · '+str(span)+' ms per cycle'
    if k=='Bite':
        return [110,140,145,165],{'2':'Contact · 250 ms'},'rat.js · 560 ms · local body only'
    if k=='Hit':return [90,95,95],{},'rat.js · 280 ms hit'
    if k=='Walk':return [44]*n,{},'rat.js · 3 cycles per hex at 148'
    if k=='Fall':return [92]*6,{'4':'Pool spreading'},'rat.js · 92 ms per key'
    if k=='Pool':return [1200],{},'Settled hold for review'
    return [245]*n,{},'rat.js · 245 ms per key'


def layout(folder,report):
    images=[tuple(cell) for rows in report['clips'].values() for r in rows
            for views in r['views'] for cell in views]
    stamp=hashlib.sha256((folder/'report.json').read_bytes())
    locations={}
    x=y=3
    for path,w,h,ox,oy in sorted(images,key=lambda p:(-p[2],-p[1],p[0])):
        if x+w>4093:x,y=3,next_y
        if x==3:next_y=y+h+4
        if w>=4090 or next_y>=8192:raise ValueError('Check native atlas density')
        stamp.update((folder/path).read_bytes())
        locations[path]=[x,y,w,h,ox,oy]
        x+=w+4
    file=folder/(report['actor']+'-'+stamp.hexdigest()[:14]+'.webp')
    if not file.exists():
        page=Image.new('RGBA',(4096,next_y))
        for path,(x,y,w,h,ox,oy) in locations.items():
            with Image.open(folder/path) as im:
                if im.size!=(w,h):raise ValueError('Bad native key')
                page.paste(im,(x,y))
        tmp=file.with_suffix('.partial')
        page.save(tmp,'WEBP',lossless=True,exact=True,method=3)
        with Image.open(tmp) as check:
            if check.convert('RGBA').tobytes()!=page.tobytes():raise ValueError('Page changed pixels')
        tmp.replace(file)
    return file,locations


def append(bank,stage,city=False,step_stage=None):
    for actor in (CITY_SCALES if city else NATIVE):
        folder=bank.root/'bakes'/stage/actor
        report=json.loads((folder/'report.json').read_text())
        page,baseline,ppm=atlas(bank.game.root,actor)
        file=bank.copy(page.parent,'plates/'+actor,page.name)
        output,rects=layout(folder,report)
        bake=bank.copy(output.parent,'studies/'+actor,output.name)
        entries=[]
        for k,rows in report['clips'].items():
            old=[]
            new=[]
            for i,r in enumerate(rows):
                if r['local']>1e-11 or r['raster']>5e-7 or r['border']>1e-10:
                    raise ValueError('Unverified head')
                prev=[]
                frame=[]
                for d,(im,shadow) in enumerate(r['views']):
                    a,b=baseline[k.lower()][i][d]
                    body=[file,*a,ppm,[file,*b,ppm/2],{},None]
                    study=[bake,*rects[im[0]],report['ppm'],[bake,*rects[shadow[0]],report['ppm']/2],{},None]
                    if actor=='Rat' and k=='Fall' and i>=4:
                        progress=min(1.,(i*.092-.32)*2.5)
                        ground=[file,*baseline['pool'][0][d][0],ppm/progress,None,{},None,.79]
                        body[10]=study[10]=ground
                    prev.append(body)
                    frame.append(study)
                if len(frame)!=6:raise ValueError('Missing direction')
                old.append(prev)
                new.append(frame)
            ms,events,note=clock(actor,k,len(rows))
            entries.append(dict(id='free/'+k,title=k,group='Native rig',status='new',
                            label='Rig study',clock=note,ms=ms,events=events,live=False,study=True,
                            note=NOTES[actor],frames=new,pre=old,cycle=len(rows)))
            if k=='Fall' and actor=='Rat':
                def terminal(frame):
                    return [[*v[:10],[file,*baseline['pool'][0][d][0],ppm,None,{},None,.79]]
                            for d,v in enumerate(frame)]
                ms,events,note=clock(actor,'Pool',1)
                entries.append(dict(id='body/Pool',title='Settled pool',group='Native rig',status='new',
                              label='Rig study',clock=note,ms=ms,events=events,live=False,study=True,
                              note='Final pose with the registered game pool at 79% opacity.',
                              frames=[terminal(new[-1])],pre=[terminal(old[-1])],cycle=1))
        if city and step_stage:
            folder=bank.root/'bakes'/step_stage/actor
            result=json.loads((folder/'report.json').read_text())
            path,loc=layout(folder,result)
            dest=bank.copy(path.parent,'studies/'+actor,path.name)
            take=next(t for t in entries if t['id']=='free/Walk')
            frames=[]
            for row in result['clips']['Walk']:
                if row['local']>1e-11 or row['raster']>5e-7 or row['border']>1e-10:
                    raise ValueError('Unverified head')
                frames.append([[dest,*loc[v[0]],153,[dest,*loc[g[0]],76.5],{},None] for v,g in row['views']])
            n=len(frames)
            if n not in (8,24):raise ValueError('Unverified step sequence')
            entries.append(dict(take,id='free/Plant',title='Walk · planted keys',frames=frames,
                           ms=[300/n]*n,pre=[take['pre'][i*8//n] for i in range(n)],cycle=n,
                           clock=f'{n} samples in 300 ms',
                           note='Leg IK at zone scale. Eight original keys held for comparison. Review only.'))
        bank.catalog['actors'].append(dict(id=actor,title=TITLES[actor],note=NOTES[actor],
                                           ppm148=PPM148[actor],clips=entries))


def reactions(bank,stage):
    """Add only cleared independent studies. No substitution in gameplay."""
    for actor in ('Dog','Rat','VaultFemale'):
        entry=next(e for e in bank.catalog['actors'] if e['id']==actor)
        folder=bank.root/'bakes'/stage/actor
        result=json.loads((folder/'report.json').read_text())
        output,locations=layout(folder,result)
        dest=bank.copy(output.parent,'studies/'+actor,output.name)
        ppm=result['ppm']
        for k,rows in result['clips'].items():
            frames=[]
            spec=result['score']['actions'][k]
            for r in rows:
                if r['local']>1e-11 or r['raster']>5e-7 or r['border']>1e-10:
                    raise ValueError('Unverified head')
                if (r['floor']<-.005 or sum(r['crossings'].values()) or
                    max(r['drift_mm'].values())>.1 or len(r['views'])!=6):
                    raise ValueError('Contact or coverage changed')
                frames.append([[dest,*locations[b[0]],ppm,[dest,*locations[s[0]],ppm/2],{},None]
                               for b,s in r['views']])
            title={'Hit2':'Hit · turn','Lunge':'Forward lunge'}.get(k,k)
            note='Independent body study. Cue times and contacts are inferred from the static sheet.'
            if k=='Lunge':
                note='Forward reach from the strip marked Punch. No bite claim or jaw control.'
            key='free/'+k
            if len(frames)!=len(spec['ms']) or any(t['id']==key for t in entry['clips']):
                raise ValueError('Inspect timing or naming')
            entry['clips'].append(dict(id=key,title=title,group='Reactions',status='new',
                                label='Rig study',clock='Inferred timing · sheet '+str(spec['sheet']),
                                ms=spec['ms'],events=spec['events'],live=False,study=True,
                                once=True,note=note,frames=frames,cycle=len(rows)))
