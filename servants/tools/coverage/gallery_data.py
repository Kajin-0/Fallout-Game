"""Build a portable, read-only comparison bank from private delivery receipts.

No source page is regenerated or edited. The working directory contains
links for economical ZIP assembly. The archive writer dereferences them
and validates the decoded dimensions against the installed clip rectangles.
"""
import argparse
import ast
from collections import Counter
import csv
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import sys

from PIL import Image

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'animation'))
from banks_io import Runtime,HEADINGS,landing,routes
from atlas_index import (Index,ACTOR,PRIMARY,LABELS,RETAINED,LIVE,READY,STUDY,CHECK,
                         MISSING,BLOCKED,load,table,MATCH)

GAME=(*PRIMARY,'Peasant','T51b')
CITY={'PrimitiveMale':'Primitive','PrimitiveFemale':'PrimitiveFemale','Vault13Female':'Workwear',
      'LongHairJacket':'LongHair'}
GAIT={'idle':'Idle','walk':'Walk','run':'Run','hit':'Hit1','punch':'Punch','shoot':'Shoot',
      'fall':'Fall','bite':'Bite','pool':'Pool'}
SOURCE='Original cells. No timestamps.'
DEATH=('Chunk','Chest','Ripped','Chopped','Explode','Meltdown','ElectricAsh','Crispyfall',
       'Flaming','ElectricFall','Burnout')
DEMO={'endings02':'Stationary outcome only. Full-density comparison. No matching display mesh or incoming strip.',
      'canine01':'Endpoint only. No incoming clip is shown on the dog sheet. Head intact and untreated.',
      'claw01':'Native body and intact head. Temporary body fragments. No gameplay outcome assigned.',
      'edge01':'T-51b close study. Ripper uses the thrust route only.',
      'long01':'T-51b study. No item or attack assigned to this classic class.',
      'shell01':'T51b native body. The advanced armor on 143 is an analogue only.',
      'sling01':'Civilian weapon study on the accepted worker. No inventory assigned.',
      'aside01':'Three keyed exposures in the source. No command or motive assigned.',
      'city02':'Dense city source. Visor reach or landing. Reduced display surface unresolved.',
      'city02f':'Second hip study on the dense city source. Check wrist depth.',
      'city01':'Dense city source. The shipping reduced surface was not recovered.',
      'women01':'Independent female rig. Transfer study, not the district costume.',
      'fvnew01':'Independent female rig with the same A03 waist and launcher geometry. Study only.',
      'fvrot01':'Female held contacts. Study without discharge effects.',
      'arms01':'Independent suit idle. The district version is separate.',
      'animal01':'Native animal controls. No new encounter rule.',
      'gecko01':'Independent gecko skeleton. Check the near arm and floor.',
      'fv01':'Independent female terminal study.',
      'fv02':'No confirmed firing rule for this rig.',
      'heat01':'Source-supported special. No certified outcome selector.',
      'chop01':'Single wrapped strip. No blade death trigger.',
      'labor01':'Civilian motion study. No new interaction.',
      'tools01':'139 blade or 140 short stick. Same registered worker, no assigned inventory.'}


def compact(x):
    return json.dumps(x,ensure_ascii=False,allow_nan=False,separators=(',',':'))


def readjs(path,tag):
    s=path.read_text()
    i=s.index(tag)+len(tag)
    return json.JSONDecoder().raw_decode(s,i)[0]


def textkey(k):
    parts=k.split('/')
    word=re.sub(r'(?<!^)([A-Z])',r' \1',parts[-1])
    return word.replace('Hit1','Hit · front').replace('Hit2','Hit · rear')


def bucket(k):
    group,verb=k.split('/',1)
    if verb in DEATH or verb.startswith(('Bleed','Pool','Rest')):return 'Deaths'
    if verb.startswith(('React','Hit','Dodge','Down','Fall','Roll','Reel','Rise','Prone','Supine')) or verb in ('Back','Forward','Recovery'):return 'Damage'
    if verb.startswith('Stop'):return 'Legacy exits'
    if group in ('body','free'):
        if verb in ('Run','Idle','Survey','Walk'):return 'Movement'
        return 'Actions'
    return {'smg10':'SMG','huntingRifle':'Rifle','heavy':'Waist','rocketLauncher':'Launcher',
            'stick':'Short stick','sheet':'Other source','fx':'Effect'}.get(group,group.title())


def as_array(p):
    return list(csv.DictReader(p.open(encoding='utf8')))


class Deck:
    def __init__(self,a):
        self.args=a
        self.legacy=a.a01/'review/Inspector'
        self.yard=a.a02/'delivery/Review/Yard'
        self.rows={};self.clips=[];self.names={};self.paths=[]
        self.files={};self.shas={};self.sizes={};self.ids={};self.warn=[]
        self.refs=Index(a.work/'evidence/refs')
        self.matched=load(self.legacy/'matched.json')
        self.reg=load(self.legacy/'registrations.json')
        fixed=self.matched['Vault']['free/Survey']['low'][0]
        self.reg['Vault']=dict(units=fixed[0][7],offset=[[c[5]-c[3]/2,c[6]-c[4]] for c in fixed])
        self.data1=readjs(self.legacy/'motion.js','window.A01_BANK=')
        self.ledger={(r['actor'],r['key']):r for r in as_array(a.a01/'engineering/ACTION_MATRIX.csv')}
        self.pose={(r['actor'],r['key']):r for r in as_array(a.a02/'engineering/Data/Pose-library.csv')}
        self.game=[a.before/'servants',a.after/'servants']
        self.registry=[readjs(p/'engine/male.js','window.actorTakes=registeredTakes(') for p in self.game]
        self.book=readjs(self.game[1]/'engine/male.js','window.fieldMotion=fieldClips(')
        self.issue=load(a.after/'build.json').get('ordnance',{})
        self.origin={};self.notes={}
        self.regular={v['id']:v for v in self.data1['actors']}

    def page(self,path):
        if path in self.files:return self.files[path]
        src=path.resolve(strict=True)
        if src in self.files:
            i=self.files[src]
        else:
            if src.suffix.lower() not in ('.png','.webp','.jpg','.jpeg','.gif'):raise ValueError(src)
            h=sha256(src.read_bytes()).hexdigest()
            if h in self.shas:i=self.shas[h]
            else:
                i=len(self.paths)
                self.shas[h]=i
                self.paths.append(src)
                with Image.open(src) as im:self.sizes[i]=im.size
            self.files[src]=i
        self.files[path]=i
        return i

    def patch(self,path,r,ppm=None):
        pg=self.page(path)
        x,y,w,h,u,v=r[:6]
        density=ppm if ppm is not None else r[6]
        W,H=self.sizes[pg]
        if min(x,y)<-.001 or min(w,h,density)<=0 or x+w>W+.01 or y+h>H+.01:
            raise ValueError(('crop outside sheet',path,r,W,H))
        return [pg,x,y,w,h,u,v,density]

    def track(self,frames,ms=None,events=None):
        n=len(frames)
        assert n and all(len(row)==6 for row in frames)
        if not isinstance(ms,list):ms=[ms or 95]*n
        assert len(ms)==n and min(ms)>0
        meta=dict(frames=frames,ms=ms,events=events or {})
        digest=sha256(compact(meta).encode()).digest()
        if digest not in self.ids:
            self.ids[digest]=len(self.clips)
            self.clips.append(meta)
        return self.ids[digest]

    def record(self,name,key,take,change,status,source,note='',*,pre=True,title=None,block=None):
        actor=self.rows.setdefault(name,dict(title=LABELS.get(name,name),
                ppm=self.regular.get(name,{}).get('ppm148',75),clips={}))
        clips=actor['clips']
        old=clips.get(key,{})
        entry=dict(id=key,title=title or textkey(key),group=bucket(key),change=change,
                  status=status,origin=source,note=note,
                  a=take if pre else old.get('a'),b=take)
        if block:entry['source']=block
        clips[key]=entry
        return entry

    def historic(self,c):
        def layers(p):
            if not p:return
            def cell(r):return self.patch(self.legacy/r[0],r[1:])
            return [cell(p),cell(p[8]) if len(p)>8 and p[8] else None,
                    None,cell(p[10]) if len(p)>10 and p[10] else None]
        return self.track([[layers(r) for r in row] for row in c['frames']],c['ms'],c['events'])

    def current(self,db,actor,key,count,ms,events):
        def view(i,d):
            loc,n=landing(actor,key,i)
            filename,box,x,y,ppm=db.region(actor,loc,n,d)
            a,b,c,e=box
            cells=[self.patch(db.root/filename,[a,b,c-a,e-b,x,y],ppm)]
            for kind in ('shadows','lights'):
                row=db.humanLayers.get(actor,{}).get(kind,{}).get(loc+':'+str(n))
                if not row:cells.append(None);continue
                item=row[d]
                path=db.root/db.humanSheets[item[0]]
                cells.append(self.patch(path,item[1:7],(123 if actor=='T51b' else 127.5)/item[7]))
            return cells
        return self.track([[view(i,d) for d in range(6)] for i in range(count)],ms,events)

    def core(self):
        db=Runtime(self.game[0])
        for name in [*GAME,'Enclave','Radscorpion','Dog','Rat','Gecko','Primitive','LongHair','PrimitiveFemale','VaultFemale']:
            for c in self.regular[name]['clips']:
                k=c['id'];f,k2=k.split('/')
                if c['status']=='route' or k2.startswith('Turn') or k2 in (
                    'WalkStart','RunStart','RunStop','WalkStop','Guard','Prepare','LowerGuard','Plant'):continue
                if c['status']=='new':
                    # Keep only an evidenced action that is not replaced by a
                    # later game registry. A01 alternatives stay in the archive.
                    if name in GAME and k in self.registry[1].get(name,{}):continue
                    if f in ('hammer','stick') or k in ('spear/Drive','pistol/Sleeve','free/Pace'):continue
                    if name in ('Primitive','LongHair','PrimitiveFemale','VaultFemale','Rat'):continue
                    if name=='Dog' and k!='free/Lunge':continue
                    if name in GAME and k not in ('knife/Idle','knife/Slash','knife/Throw','spear/Swing','body/Chopped'):continue
                    self.record(name,k,self.historic(c),RETAINED,STUDY,'A01 study',
                                'Preserved comparison. No new action selector.')
                    continue
                if name in GAME:
                    ms=c['ms']
                    raw=db.humanFrames[name].get(k)
                    if raw is not None and len(raw)!=len(ms):
                        raise ValueError((name,k,len(raw),len(ms)))
                    track=self.current(db,name,k,len(ms),ms,c['events'])
                else:track=self.historic(c)
                status=LIVE
                note='Registered game bank. Preview clock from the prior action record.'
                row=self.ledger[name,k]
                if not row['runtime'] or k2.startswith('Stop') or k in ('body/Climb','body/LadderIn','body/LadderOut'):
                    status=READY;note='Registered bank. Independent field trigger unconfirmed.'
                if name=='Radscorpion' and k in ('free/Walk','free/Dodge','free/Claw','free/Hit'):
                    status=LIVE
                    note='Retained Gate and district selections. Six directions verified.'
                    if k=='free/Claw':note+=' Shared dodge cells on the existing claw contact clock.'
                if name=='Enclave':note='Existing artwork. Matched editable source unavailable.'
                self.record(name,k,track,RETAINED,status,'A02 game',note,title=c['title'])
        # The remaining two civilian sheets have no skeletal source receipt.
        for name in ('Skirt','Vest'):
            p=db.root/'art'/('shift-'+name+'.webp')
            W,H=db.dimensions(p);w=W/17;h=H/6
            for k,indices in [('Idle',[0]),('Walk',range(1,17))]:
                rows=[[[self.patch(p,[i*w,d*h,w,h,w/2,h*326/368],170*w/320)] for d in range(6)] for i in indices]
                self.record(name,'free/'+k,self.track(rows,45 if k=='Walk' else 500),RETAINED,LIVE,
                            'A02 game','Registered display sheet only. Rig and movement clock unverified.')

    def atlas(self,p,frames,ms,ppm=None,events=None):
        def layers(cell):
            body,shadow,*extra=cell if len(cell)>1 else (cell[0],None)
            return [self.patch(p,body,ppm),self.patch(p,shadow,ppm/2 if ppm else None) if shadow else None,
                    self.patch(p,extra[0]) if extra and extra[0] else None]
        return self.track([[layers(c) for c in row] for row in frames],ms,events)

    def installed(self):
        # Hit1 on the shorter unarmed tables contains two forward and
        # two rear positions. Keep them before fitting the A02 overlays.
        numeric={a:self.slot(a,'free/Hit1') for a in GAME}
        for n,(registry,folder) in enumerate(zip(self.registry,self.game)):
            for actor,rows in registry.items():
                for key,take in rows.items():
                    if take.get('native'):
                        assert key in self.rows[actor]['clips']
                        continue
                    issue=n and self.issue.get('changes',{}).get(actor,{}).get(key)
                    if issue:assert take['src']==issue['installed']
                    if n and not issue and key in self.registry[0].get(actor,{}):
                        assert take==self.registry[0][actor][key],(actor,key)
                        continue
                    pose=self.pose.get((actor,key),{})
                    ev=ast.literal_eval(pose.get('controlEvents') or '{}')
                    if n:
                        # Resolve the actual installed page rather than guessing
                        # its production run from the weapon or outfit name.
                        page_path=(folder/take['src']).resolve()
                        group=page_path.relative_to(self.args.work/'bakes').parts[0]
                        page=load(self.args.work/'bakes'/group/actor/(key.replace('/','-')+'.json'))
                        ev=page['clock']['events']
                    if take.get('hit') is not None:ev={**ev,take['hit']:'impact'}
                    track=self.atlas(folder/take['src'],take['frames'],take['ms'],events=ev)
                    status=LIVE
                    if key.startswith('minigun/'):note='Vindicator. Six light pulses on full bursts. See paired combat film.'
                    elif key.startswith('heavy/'):note='Flamer and M60 share the waist weapon. Discharge varies by mode.'
                    elif key.startswith('rocketLauncher/'):note='Shoulder class. Flight and blast are separate world effects.'
                    elif actor=='T51b' and key.startswith('knife/'):
                        note='Ripper. Ready frame comes from Thrust key 0. No slash or throw assignment.'
                    elif n and key=='spear/Cast':note='Throwing spear. Last attached on key 7. Release at 450 ms.'
                    elif n and key=='smg10/Inspect':note='Magazine exchange on the quiet idle clock. No rounds consumed.'
                    elif n and key=='spear/Idle':note='Left gauntlet at the visor. Existing rest clock.'
                    elif n and key.startswith('smg10/Snap'):note='One round. Discharge on key 1. Elevation follows the existing target.'
                    elif n and key.endswith('/Dodge'):note='Armed evasion on an incoming miss. Tested in six facings.'
                    elif n and key.endswith('/Unequip'):note='Active hand swap. Keep the existing inventory interval.'
                    elif key=='free/Throw' and actor=='T51b':note='Thrown equipment. Inventory contact at 320 ms.'
                    elif key=='free/Punch':note='Processing Gate, unarmed fitter. Contact on key 4.'
                    elif key=='free/Survey':note='Quiet unarmed interval. Silent, interrupted by movement.'
                    else:note='A02 equipment registry. Preview durations may differ from the event clock.'
                    if n and key.endswith('/Dodge'):
                        proven=(actor=='T51b' and group in ('sling01','edge01') or
                                actor in (*PRIMARY,'T51b') and key in ('rocketLauncher/Dodge','heavy/Dodge','minigun/Dodge'))
                        if proven:note+=' Incoming miss verified in all six facings.'
                        else:status=READY;note='Registered reaction. No A03 combat miss in the paired firing sample.'
                    if n and actor=='Peasant' and key.startswith('huntingRifle/'):
                        note='Courtyard trader. Existing guard ready interval and recoil clock.'
                    if issue:
                        note+=(' Shared shaft length corrected from strips 90 and 92.' if key.startswith('heavy/')
                               else ' Shoulder tube corrected from strips 103 and 110.')
                    if n and group in ('maghit01','reelfit01'):
                        note=('Front and rear in order. End a turn within reach to take a hit. '+
                              'Held pose inferred from the same actor. Each half ends at the existing idle.'
                              if key.endswith(('/Reel','/React')) else
                              'Native impact positions plus the three distinct recovery poses and settled hold.')
                    if n and group in ('lower00','lower01'):
                        note=('Shoulder draw on the existing hand swap.' if key.endswith('/Draw') else
                              'After normal fire. High targets retain the established reverse raise.')
                    if actor=='T51b' and n:note+=' Advanced armor 143 is an analogue only.'
                    source=None
                    if n and actor=='T51b' and group in ('edge01','big01','sling01','watch01','reelfit01','side01'):
                        source='143-'+str(load(self.args.work/'masters'/group/actor/'manifest.json')['entries'][key]['original'][1])
                    if n and group in ('lower00','lower01'):
                        mark=load(self.args.work/'masters'/group/actor/'manifest.json')['entries'][key]['original']
                        source='-'.join(map(str,mark))
                    if n and actor=='Peasant' and key.startswith('huntingRifle/'):
                        source='139-'+str({'Draw':32,'Unequip':33,'Lower':36}[key.split('/')[1]])
                    if n and group=='maghit01':source=str(ACTOR[actor])+'-6'
                    x=self.record(actor,key,track,'New' if n else RETAINED,status,
                                 'A03 game' if n else 'A02 game',note,pre=not n,block=source)
                    if n and group=='side01':
                        x['a']=self.prior(actor,'pistol/High','a',[2,3,4,5])
                        x['note']='10 mm and .223 high shot. Flash at 355 ms. Heavy order from 143, with the original T-51b aim.'
                        assert x['a'] is not None
                    if n and group in ('lower00','lower01'):
                        x['change']='Revised'
                        if key.endswith('/Draw'):
                            x['a']=self.prior(actor,'huntingRifle/Equip')
                        else:
                            nkeys=4 if key.startswith('smg10/') else 5
                            x['a']=self.prior(actor,key.replace('/Lower','/Raise'),'a',list(reversed(range(nkeys))))
                        assert x['a'] is not None
                    if n and actor=='Peasant' and key.startswith('huntingRifle/'):
                        x['change']='Revised'
                        if key.endswith('/Lower'):
                            x['a']=self.prior(actor,'huntingRifle/Raise','a',[4,3,2,1,0])
                        else:
                            order=[5,4,3,2,1,0] if key.endswith('/Unequip') else None
                            x['a']=self.prior(actor,'huntingRifle/Equip','a',order)
                    if issue and x['a'] is not None:x['change']='Revised'
                    if issue and actor=='T51b' and key.endswith('/Reel'):
                        x['change']='Revised'
                        x['a']=self.hit_prior(actor,key,numeric[actor])
                        x['two_hits']=True
                    if n and group in ('reelfit01','maghit01'):
                        x['change']='Revised'
                        x['a']=self.hit_prior(actor,key,numeric[actor])
                        if key.endswith(('/Reel','/React')):x['two_hits']=True

    def hit_prior(self,name,key,numeric):
        if name=='Vault':
            samples=[row for move in ('free/Hit1','free/Hit2')
                     for row in self.clips[self.slot(name,move,'a')]['frames']]
        else:
            if key=='huntingRifle/Reel':numeric=self.slot(name,'huntingRifle/React','a')
            rows=self.clips[numeric]['frames']
            assert len(rows)==4,(name,key,len(rows))
            hits=[rows[j] for j in (0,1,1,0,0,2,3,3,2,2)]
            if key.startswith('free/'):
                i=5 if key=='free/Hit2' else 0
                samples=hits[i:i+5]+self.clips[self.slot(name,'free/Idle')]['frames'][:1]
            else:samples=hits
        return self.track(samples,1000/15)


    def yard_takes(self):
        yard=readjs(self.yard/'bank.js','window.yardBank=')
        for actor,items in yard['actors'].items():
            for key,r in items.items():
                info=yard['clips'][key]
                cur=r['current']
                page=self.yard/'Pages'/cur['page']
                frames=[[[self.patch(page,body),self.patch(page,shade) if shade else None]
                         for shade,body in row] for row in cur['frames']]
                take=self.track(frames,info['ms'],info['cues'])
                self.record(actor,key,take,RETAINED,STUDY,'A02 yard','No item assignment in play.')

    def population(self):
        root=self.game[0]
        city=root/'engine/city-data.js'
        poses=readjs(city,'const cityFrames=')
        pages=readjs(city,'const cityPages=')
        def layer(name,k,file,frames,ppm,ms,src='A02 game',note='City or native actor. Review rate inferred.'):
            act='body/' if k in ('Pool','Fall','Back') else 'free/'
            take=self.atlas(file,frames,ms,ppm)
            self.record(name,act+k,take,RETAINED,LIVE,src,note)
        for name,actor in CITY.items():
            for key,frames in poses[name].items():
                layer(actor,GAIT[key],root/pages[name],frames,153,dict(idle=330,walk=90,fall=68).get(key,75))
        for actor in ('Dog','Rat'):
            n=actor.lower()
            animal=readjs(root/('engine/'+n+'-data.js'),'const '+n+'Atlas = ')
            for k,v in animal['frames'].items():
                layer(actor,GAIT[k],root/('art/'+n+'.webp'),v,animal['ppm'],dict(idle=165,walk=85,run=59).get(k,75))
        for name,r in readjs(root/'engine/male.js','window.poseResponses=registeredResponses(').items():
            for k,frames in r['rows'].items():
                layer(CITY.get(name,name),'Hit1' if k=='Hit' else k,root/r['src'],frames,r['ppm'],75)

    def slot(self,name,key,side='b'):
        return self.rows.get(name,{}).get('clips',{}).get(key,{}).get(side)

    def prior(self,actor,key,side='a',indices=None):
        index=self.slot(actor,key,side)
        if index is None:return None
        if indices is None:return index
        t=self.clips[index]
        return self.track([t['frames'][i] for i in indices],[t['ms'][i] for i in indices])

    def field(self):
        base=self.game[1]
        data=self.book
        for name,rows in data['city'].items():
            actor=CITY[name]
            for k,r in rows.items():
                n=len(r['frames'])
                key=('free/' if k=='Survey' else 'body/')+k
                evt='NPC stand action' if k.startswith('Rise') else 'Knockdown or ordinary death'
                t=self.atlas(base/r['src'],r['frames'],115 if k=='Survey' else 680/n,153)
                entry=self.record(actor,key,t,'New',LIVE,'A03 game',
                      'Silent district idle.' if k=='Survey' else evt+'. Preview at 680 ms. The live clock owns the action.',pre=False)
                if k=='Survey':entry['a']=self.slot(actor,'free/Idle')
                else:entry['a']=self.prior(actor,'body/Fall',indices=list(reversed(range(10))) if k.startswith('Rise') else None)
        for name,clips in data['endings'].items():
            actor=CITY.get(name,name)
            for k,r in clips.items():
                key='body/'+k
                t=self.atlas(base/r['src'],r['frames'],95,events={str(int(k=='Chunk')):'contact'})
                reason={'Chunk':'Confirmed critical bullet and existing chunk cue. Contact is key 1.',
                        'Ripped':'Qualifying gunfire.',
                        'Explode':'Lethal explosive splash or traps. Also qualifying gunfire with a matching bank.'}[k]
                x=self.record(actor,key,t,'New',LIVE,'A03 game',
                      reason+' Default appearance. A02 shows the ordinary fall.',pre=False,
                      block='143-17' if name=='T51b' and k=='Explode' else None)
                x['a']=self.slot(actor,'body/Fall' if actor=='Workwear' else 'body/Back','a')
        for actor in GAME:
            if self.slot(actor,'body/Chunk') is not None:
                self.rows[actor]['clips']['body/Chunk']['note']+=(
                    ' Added NPC dispatch on the critical chunk cue. Key 1 at contact.'
                    +(' Includes the existing A to D appearances.' if actor in PRIMARY else ''))
        self.rows['Vault']['clips']['body/Explode']['note']+=(
            ' Also selected for NPC fatalities from explosive splash or traps, including appearances A to D.')
        trail=data['trail']
        for k,frames in trail['rows'].items():
            t=self.atlas(base/trail['src'],frames,75,trail['ppm'])
            key='free/'+('Hit1' if k=='Hit' else k)
            x=self.record('Dog',key,t,'Revised',LIVE,'A03 game',
                          'L01 road dogs. The courtyard dog keeps its established timing.',pre=False)
            x['a']=self.slot('Dog','free/Idle','a')
        # Two directions already used the original rear roll. Keep their
        # exact frames in both panes. The other four used the flinch.
        adult=readjs(base/'engine/modules.js','const adultFrames31=')
        page=base/'art/rad-adult.webp'
        pre=[];post=[]
        for i,f in enumerate(data['roll']['frames']):
            left=[];right=[]
            for d in range(6):
                if d in (0,5):
                    old=self.patch(page,adult['fall'][0][i],102.9)
                    if d==0:old.append(-1)
                    new=old
                else:
                    old=self.patch(page,adult['hit'][d][[3,2,1,0,0,1,2,2][i]],102.9)
                    new=self.patch(base/data['roll']['src'],f[d],102.9)
                left.append([old]);right.append([new])
            pre.append(left);post.append(right)
        change=self.record('Radscorpion','body/Roll',self.track(post,50),'Revised',LIVE,
                           'A03 game','Gate and district. E, SE, SW and W rebuilt. NE and NW retained.',pre=False)
        change['a']=self.track(pre,50)
        # Match adultDeath31 and adultPool31. The four side sectors
        # expose the same static pool progressively over the prone shell.
        floor=[]
        for i,spread in enumerate((.36,.62,.84,1.)):
            row=[]
            for d in range(6):
                if d in (0,5):
                    bleed=self.patch(page,adult['bleed'][0][i],102.9)
                    if d==0:bleed.append(-1)
                    row.append([bleed])
                else:
                    stain=self.patch(page,adult['pool'][d][0],102.9)
                    if spread==1:row.append([stain])
                    else:
                        back=self.patch(page,adult['back'][d][0],102.9)
                        row.append([stain+[1,spread],None,None,back])
            floor.append(row)
        floor.append([[self.patch(page,adult['pool'][d][0],102.9)] for d in range(6)])
        x=self.record('Radscorpion','body/BleedBack',self.track(floor,[70]*4+[540]),RETAINED,LIVE,
                      'A02 game','Same four pool phases on both builds. NE mirrors NW. Side masks follow the live game.')
        x['composition']=True
        self.rows['Radscorpion']['clips']['free/Claw']['composition']=True
        # Present original floor cells as the final exposure. No synthetic
        # scaling, no new corpse time, no duplication of the death action.
        db=Runtime(base)
        for n,layer in data['floors'].items():
            ident='BleedBack' if n=='wound' else 'BleedChest'
            p=base/layer['src']
            seq=[[[self.patch(p,c)] for c in row] for row in layer['frames'][:3]]
            last=[[self.patch(base/db.humanSheets[-2],c,127.5)] for c in db.humanGround[n]]
            seq.append(last)
            for actor in (*GAME,'Workwear'):
                t=self.track(seq,[95,95,95,380])
                x=self.record(actor,'body/'+ident,t,'Revised',LIVE,'A03 game',
                              'Shared ground layer. Final cell and pivot preserved.',pre=False)
                x['a']=self.track([last],665)
        for name in GAME:
            before=self.slot(name,'body/Back')
            after=self.slot(name,'body/Forward')
            if before is None or after is None:continue
            x=self.record(name,'body/RearImpact',after,'Revised',LIVE,'A03 game',
                          'Rear hit on a standing actor. Different dispatch of two existing clips. Pool shown separately.',pre=False)
            x.update(a=before,title='Ordinary death · rear hit',group='Deaths',composition=True)
        r=data['impact']
        frames=[[[self.patch(base/r['src'],cell)] for _ in range(6)] for cell in r['frames']]
        self.record('Effects','fx/Detonation',self.track(frames,48,{'0':'arrival'}),'New',
                    LIVE,'A03 game','Launcher endpoint at 48 ms per key. Frag grenade uses the same plate over 520 ms.',pre=False)

    def runs(self):
        for tag in self.args.studies:
            assert re.fullmatch('[a-zA-Z0-9_-]+',tag)
            root=self.args.work/'bakes'/tag
            if not root.is_dir():raise FileNotFoundError(root)
            for path in sorted(root.glob('*/*.json')):
                r=load(path)
                if 'atlas' not in r:continue
                name=r['actor'];k=r['key']
                if r.get('partial'):raise ValueError(path)
                deployed='Vault13Female' if name=='Workwear' else name
                if k.startswith('body/') and k.split('/')[1] in self.book.get('endings',{}).get(deployed,{}):continue
                if name in ('T51b','Peasant') and k in self.registry[1].get(name,{}):continue
                if tag=='animal01' and name in self.book.get('lair',{}) and k in ('body/PoolBack','body/BleedBack'):continue
                if tag=='city02' and name=='PrimitiveFemale':continue
                if tag=='labor01' and k in ('free/Survey','free/Punch'):continue
                transfer=r.get('controls',{}).get('study') and k.startswith('body/')
                if name=='Workwear' and not transfer and k not in ('body/Chest','body/Chunk','body/Chopped','body/Meltdown','body/Prone','body/Supine'):continue
                if tag in ('city01','gecko01') and k in ('body/Hit','body/Hit2','body/Dodge'):
                    k='free/'+('Hit1' if k=='body/Hit' else k.split('/')[1])
                p=path.with_name(r['atlas']['file'])
                if r.get('head_local',0)>2.e-7 or r.get('head_raster',0)>1e-5:
                    raise ValueError(('head lock',p))
                def layer(c):return self.patch(p,[*c['rect'],*c['origin']],c['ppm'])
                def proc(c):
                    return [layer(c),layer(c['shadow']) if c.get('shadow') else None,
                            layer(c['light']) if c.get('light') else None]
                seq=[[proc(c) for c in row] for row in r['frames']]
                track=self.track(seq,r['clock']['ms'],r['clock'].get('events'))
                block=r.get('reference') or r.get('sheet')
                if not isinstance(block,str):block=None
                c=r.get('controls',{})
                if not block and 'block' in c:
                    block=str(c.get('sheet',ACTOR.get(name,133)))+'-'+str(c['block'])
                if tag in ('edge01','long01','sling01'):
                    block='-'.join(map(str,load(self.args.work/'masters'/tag/name/'manifest.json')['entries'][k]['original']))
                status=CHECK if tag.startswith('city') or (tag=='long01' and k=='hammer/Idle') else STUDY
                note=DEMO.get(tag,'Independent study. No gameplay assignment.')
                old=self.slot(name,k,'a')
                change='Revised' if old is not None else 'New'
                x=self.record(name,k,track,change,status,tag,note,pre=False,block=block)
                if transfer:
                    x['transfer']=True
                    x['note']='Vault acting on a separate binding. No local chronological strip or confirmed outcome.'
                    if name in ('LongHair','Primitive','PrimitiveFemale'):
                        x['status']=CHECK
                        x['note']+=' Full-detail resident. The reduced game mesh remains unmatched.'
                    if k=='body/Flaming':
                        x['note']+=' Moving exposure only. No static ending.'
                if tag=='endings02':
                    x['composition']=True
                    x['status']=CHECK
                    if k=='body/RestMeltdown':x['note']+=' Intact hair remains visible above the ground mass.'
                if tag=='canine01':
                    x['composition']=True
                    if k=='body/RestCharred':
                        x['status']=CHECK
                        x['note']+=' 104-12 and 14 are identical. Body-only char leaves a visible coat boundary.'
                if tag=='claw01' and name=='Rat' and k=='body/Chunk':
                    x['note']+=' 120-6, 8 and 11 are identical, grouped here once.'
                if old is not None and tag.startswith('city'):x['note']+=' A02 is the deployed display mesh.'
                self.origin[name,k]=r.get('revision') or r.get('signature')

    def explain(self):
        for name,row in self.rows.items():
            for k,c in row['clips'].items():
                if c['a'] is not None or c['origin']!='A03 game':continue
                group,verb=k.split('/')
                if group=='knife' and name=='T51b':
                    if verb in ('Equip','Walk','Unequip'):
                        c['a']=self.prior(name,'pistol/'+('Equip' if verb=='Unequip' else verb),
                                         indices=list(reversed(range(6))) if verb=='Unequip' else None)
                    if verb=='Thrust':c['a']=self.prior(name,'free/Punch')
                    if c['a'] is not None:c['note']+=' A02 fallback phase.'
                if group in ('minigun','rocketLauncher','heavy') and name in GAME:
                    if verb in ('Idle','Equip','Walk','Unequip'):
                        pose='Equip' if verb=='Unequip' else verb
                        order=list(reversed(range(6))) if verb=='Unequip' else [0] if verb=='Idle' else None
                        c['a']=self.prior(name,'pistol/'+pose,indices=order)
                    elif verb in ('Burst','Single','Flame','Launch'):
                        c['a']=self.prior(name,'pistol/Low',indices=[2,3,2,5])
                    elif verb=='Raise':
                        c['a']=self.prior(name,'pistol/High',indices=[0,1])
                    if c['a'] is not None:c['note']+=' A02 numbered sidearm fallback, representative phase.'
                if name=='T51b' and k=='free/Survey':c['a']=self.slot(name,'free/Idle','a')
                if name=='T51b' and k=='free/Throw':
                    rest=self.clips[self.slot(name,'free/Idle','a')]['frames'][0]
                    strike=self.clips[self.slot(name,'free/Punch','a')]['frames']
                    c['a']=self.track([rest,*strike,rest],58)
                    c['note']+=' A02 numbered punch fallback. Preview holds approximate.'
                if name=='Peasant' and k in ('free/Survey','free/Punch'):
                    c['a']=self.slot(name,'free/Idle','a')

    def composed(self):
        # Inspect the original numbered cells after all equipment patches
        # are installed. These selections add no new posed exposures.
        def route(actor,name,label,key,slots,ms,e=None,status=LIVE):
            if self.slot(actor,name) is not None:return
            idx=self.slot(actor,key)
            if idx is None:return
            seq=self.clips[idx]['frames']
            track=self.track([seq[j] for j in slots],ms,e)
            c=self.record(actor,name,track,RETAINED,status,'Selected cells',label)
            c['composition']=True
        for name in GAME:
            for group,n in [('huntingRifle',5),('smg10',4)]:
                route(name,group+'/Lower','Original raise in reverse. Reference lowering differs.',
                      group+'/Raise',reversed(range(n)),68)
            route(name,'huntingRifle/Single','Single trigger. First discharge, recoil and two remaining recovery keys.',
                  'huntingRifle/Fire',[0,1,6,7],[66,70,110,110],{'0':'discharge'})
        for k,j in [('Hit1',0),('Hit2',6)]:
            route('Peasant','free/'+k,'Civilian recoil selected by impact side.',
                  'free/React',range(j,j+6),280/6)
        route('Rat','body/Supine','Sixth key of the existing rat fall.', 'body/Fall',[-1],800)
        for animal,data in self.book.get('lair',{}).items():
            dog=animal=='Dog'
            plate=self.game[1]/data['src']
            floor=[[self.patch(plate,r,data['ppm']) for r in row] for row in data['frames']]
            old=self.slot(animal,'body/Back' if dog else 'body/Supine')
            bodies=self.clips[old]['frames'][0]
            if not dog:
                native=self.clips[self.slot(animal,'body/Pool')]['frames'][0]
                floor.append([r[0] for r in native])
            samples=[[list(body[:3])+[stain] for body,stain in zip(bodies,row,strict=True)]
                     for row in floor]
            if not dog:
                add=self.record(animal,'body/BleedBack',self.track(samples,80),'Revised',LIVE,
                      'A03 game','Five phases after .32 s. The original body and last ground layer are unchanged.',
                      pre=False)
                add['composition']=True
            final=self.track([samples[-1]],800)
            x=self.record(animal,'body/PoolBack',final,'Revised' if dog else RETAINED,LIVE,'A03 game',
                          'Existing settled body on the final pool.',pre=not dog)
            if dog:x['a']=old
            x['composition']=True
        for animal,key in [('Dog','body/Back'),('Gecko','body/Pool')]:
            row=self.rows[animal]['clips'][key]
            row['note']+=' Matching ground pose shown once.'
        # Demonstrate floor placement on an intact body rather than asking
        # the viewer to infer registration from a stain alone.
        city=('Primitive','PrimitiveFemale','LongHair')
        # Snapshot the two bare plates before replacing any displays.
        # Reading the Vault slot again would put the Vault body under
        # the next performer and erase all four phases of the stain.
        floors={side:self.clips[self.slot('Vault','body/Bleed'+side)] for side in ('Back','Chest')}
        for name in (*GAME,'Workwear','VaultFemale',*city):
            for side,pose in [('Back','Supine'),('Chest','Prone')]:
                body=self.slot(name,'body/'+pose)
                if body is None:continue
                base=self.clips[body]['frames'][0]
                landing=None
                if name in ('Workwear','LongHair'):
                    fall='body/Back' if side=='Back' else 'body/Forward'
                    landing=self.slot(name,fall)
                    if landing is not None:base=self.clips[landing]['frames'][-1]
                key='body/Bleed'+side
                layers=floors[side]
                assert all(len(plate)==1 for row in layers['frames'] for plate in row)
                framed=[[list(f[:3])+[None]*(3-len(f[:3]))+[plate[0]]
                         for f,plate in zip(base,row,strict=True)] for row in layers['frames']]
                final=self.track([framed[-1]],700)
                track=self.track(framed,layers['ms'])
                if name in city:
                    donor=name=='LongHair'
                    if not donor or landing is not None:
                        x=self.record(name,key,track,'New',CHECK,'Shared floor',
                            'Vault sequence on a transferred landing. Sheet 107 shows the final pool only.'
                            if donor else 'Dense city landing and existing pool. Ground composite only.',
                            pre=False,block=('142-25' if side=='Back' else '142-26') if donor else None)
                        x['composition']=True
                elif name=='VaultFemale':
                    x=self.record(name,key,track,'New',STUDY,'Shared floor',
                        'Native suit landing with the shared project ground plates. No player route.',
                        pre=False)
                    x['composition']=True
                else:
                    x=self.rows[name]['clips'][key]
                    x['b']=track
                    if name!='Workwear':x['a']=final
                    else:x['a']=self.prior(name,'body/Fall','a',[-1])
                k='body/Pool'+side
                if name in GAME and side=='Chest':
                    x=self.rows[name]['clips']['body/Pool']
                    x['a']=x['b']=final
                else:
                    live=name in GAME or name=='Workwear'
                    x=self.record(name,k,final,RETAINED if live else 'New',LIVE if live else CHECK if name in city else STUDY,
                          'Shared floor','Last floor exposure, shown with the registered body.',pre=live)
                    if name=='Workwear':
                        x['a']=self.prior(name,'body/Fall','a',[-1])
                        x['change']='Revised'
                    x['composition']=True

    def rests(self):
        # Final terrain comparisons use the actual last cell. No extra
        # motion, root corrections or exposure in a runtime bank.
        poses={'on Chest Mutilated right side':'Chunk','on Chest Mutilated left side':'Ripped',
               'on Back Shot Chest':'Chest','on Back Chopped':'Chopped','in Pieces':'Explode',
               'Fleshpile':'Meltdown','on Back Charred':'Crispyfall','on Back Charred2':'ElectricFall',
               'in Ashes':'Burnout','in Ash Pile':'ElectricAsh'}
        for b,r in self.refs.blocks.items():
            if r['kind']!='facing' or not r['label'].startswith('LayStill '):continue
            k=poses.get(r['label'][9:])
            n=int(r['source'])
            if not k or n in (104,140):continue
            targets={143:['T51b'],133:['Workwear','VaultFemale']}.get(n,[self.refs.owners.get(n)])
            for actor in targets:
                key='body/'+k
                if actor=='Rat' and k in ('Ripped','Explode'):continue
                row=self.rows.get(actor,{}).get('clips',{}).get(key)
                if not row or row['b'] is None or row.get('transfer'):continue
                def last(side):
                    t=self.slot(actor,key,side)
                    if t is not None:return self.track([self.clips[t]['frames'][-1]],700)
                c=self.record(actor,'body/Rest'+k,last('b'),row['change'],row['status'],'Last exposure',
                    'Rest comparison only. Same final pose as the preceding action. Static evidence.',
                    pre=False,block=b,title='Rest · '+row['title'])
                c.update(composition=True,a=last('a'))

        # Compare transferred landings with the donor's final row. Preserve
        # local endpoint studies, including the independent 107 resident set.
        for actor,row in self.rows.items():
            for k,c in list(row['clips'].items()):
                if not c.get('transfer') or k=='body/Flaming':continue
                verb=k.split('/')[1]
                if verb in ('Back','Forward'):
                    block='107-'+('37' if verb=='Back' else '38')
                else:
                    sheet,index=map(int,c['source'].split('-'))
                    assert sheet in (142,133)
                    block=str(sheet)+'-'+str(index+(100 if sheet==142 else 94))
                assert self.refs.blocks[block]['kind']=='facing'
                last=self.track([self.clips[c['b']]['frames'][-1]],700)
                ident='body/Rest'+verb
                if ident in row['clips']:ident='body/RestLanding'+verb
                x=self.record(actor,ident,last,c['change'],c['status'],'Last exposure',
                              'Hold from the preceding transfer. No new action or local attack.',
                              pre=False,block=block,title='Landing · '+c['title'])
                x.update(transfer=True,composition=True)

    def raw(self,block):
        index=self.refs
        r=index.blocks[block]
        sheet=int(r['source']);kind=r['kind']
        root=index.folder/(block+'.png')
        nx,ny=r['cols'],r['rows']
        w,h=r['size'][0]/nx,r['size'][1]/ny
        if nx*ny==0:raise ValueError(block)
        name=index.owners.get(sheet)
        fixed=self.reg.get(name) if sheet!=140 else None
        def one(i,j,d):
            left,top,right,bottom=round(i*w),round(j*h),round((i+1)*w),round((j+1)*h)
            rx,ry=fixed['offset'][d] if fixed else (0,-.08*h)
            s=fixed['units'] if fixed else max(1,h*.53)
            if s<=0:raise ValueError((name,s))
            return [self.patch(root,[left,top,right-left,bottom-top,(right-left)/2+rx,bottom-top+ry],s)]
        def sparse(f):return [None]*5+[f]
        if kind=='facing' and nx==6 and ny==1:
            seq=[[one(d,0,d) for d in range(6)]]
            msg='Still · six columns'
        elif block=='137-41':
            # Twelve cells through index 11, including the repeated hold,
            # then five sets of eleven. Preserve the supplied 67 cells.
            assert nx==67 and ny==1 and r['exact_repeat']==[[9,8]]
            counts=[12]+5*[11]
            seq=[[one(sum(counts[:d])+i,0,d) if i<counts[d] else None
                  for d in range(6)] for i in range(max(counts))]
            track=self.track(seq)
            self.clips[track]['counts']=counts
            return track,'Inferred groups of 12 + five × 11. Hold at 8–9 in first group.'
        elif kind=='wrap':
            seq=[sparse(one(i,j,5)) for j in range(ny) for i in range(nx)]
            msg='Single wrapped sequence · NW inferred'
        elif kind=='sequence' and ny==6:
            seq=[[one(i,d,d) for d in range(6)] for i in range(nx)]
            msg='Six rows in supplied order · heading labels inferred'
        elif kind=='sequence' and ny==1:
            seq=[sparse(one(i,0,5)) for i in range(nx)]
            msg='One view only · NW inferred'
        else:
            # Never infer missing or malformed cells on an ambiguous grid.
            w,h=r['size']
            seq=[sparse([self.patch(root,[0,0,w,h,w/2,h*.92],max(w/3,h/2))])]
            msg='Whole block · headings unresolved'
        return self.track(seq),msg+('' if fixed else ' · scale unregistered')

    def evidence(self):
        ids={}
        for actor,pending in self.refs.wanted.items():
            # Display unsupported sheets in their own list. They are not
            # alternate skins, replacement actors or deployed combatants.
            sheet=actor.startswith('Sheet')
            if sheet:
                n=actor[5:]
                self.rows.setdefault(actor,dict(title=n+' · '+self.refs.sources[n]['actor'],clips={},ppm=72,only=True))
            for k,b in pending.items():
                row=self.rows[actor]['clips']
                if k in row:continue
                # Do not count a selector alias as a missing performance.
                existing=[e for e in row if MATCH.get(e)==k and e!='free/Idle']
                if existing and actor!='Gecko':continue
                if k=='free/Survey' and self.refs.blocks[b]['cols']==1 and 'free/Idle' in row:continue
                if actor=='Rat' and k=='body/Back' and 'body/Fall' in row:continue
                if actor=='Gecko' and k=='body/PoolBack' and 'body/Pool' in row:continue
                if actor=='Dog' and k=='body/Supine' and 'body/Back' in row:continue
                absent=sheet or actor=='Enclave'
                c=self.record(actor,k,None,'Gap',BLOCKED if absent else MISSING,'Sheet only',
                    'No matched approved rig in the release sources.' if absent else 'No assigned performance.',
                    block=b,title=self.refs.blocks[b]['label'])
        for actor,row in self.rows.items():
            for k,c in row['clips'].items():
                analogue=bool(c.get('transfer'))
                ident=c.get('source') or self.refs.match(actor,k)
                if k=='body/RearImpact':ident=self.refs.match(actor,'body/Forward')
                if actor=='Rat' and k=='body/Fall':ident='120-5'
                if actor=='T51b' and c.get('source'):analogue=True
                if actor=='T51b' and not c.get('source'):
                    ident=self.refs.match('Vault',k if k!='body/RearImpact' else 'body/Forward')
                    analogue=True
                if actor=='Workwear':
                    ident=ident or self.refs.match('VaultFemale',k)
                    analogue=True
                if actor=='Radscorpion' and k=='body/BleedBack':
                    p=self.args.work/'evidence/adult146.png'
                    if sha256(p.read_bytes()).hexdigest()!=self.refs.sources['146']['sha256']:raise ValueError('146')
                    seq=[[None]*5+[[self.patch(p,[i*1273,0,1273,800,636,490],615)]] for i in range(4)]
                    c.update(high=self.track(seq),refnote='146 · NW inferred · unregistered scale')
                if actor=='Radscorpion' and k=='body/Roll':
                    p=self.args.work/'evidence/adult148.png'
                    if sha256(p.read_bytes()).hexdigest()!=self.refs.sources['148']['sha256']:raise ValueError('148')
                    seq=[[None]*5+[[self.patch(p,[i*676,0,676,767,338,620],516)]] for i in range(8)]
                    c.update(high=self.track(seq),refnote='148 · NW inferred · unregistered scale')
                if ident:
                    if ident not in ids:ids[ident]=self.raw(ident)
                    tid,msg=ids[ident]
                    caption=ident+' · '+self.refs.blocks[ident]['label']
                    if c.get('two_hits'):
                        other=ident.split('-')[0]+'-7'
                        if other not in ids:ids[other]=self.raw(other)
                        first,second=(self.clips[t] for t in (tid,ids[other][0]))
                        tid=self.track(first['frames']+second['frames'])
                        caption=ident+' + '+other+' · both responses'
                        self.refs.associate(actor,k,[other])
                    if analogue:caption+=' · class comparison only'
                    c.update(source=ident,low=tid,refnote=caption+' · '+msg)
                    self.refs.associate(actor,k,[ident])
                match=self.matched.get(actor,{}).get(k)
                if match and match.get('high'):
                    seq=[[[self.patch(self.legacy/u[0],u[1:])] if u else None for u in (seq or [None]*6)] for seq in match['high']]
                    c.update(high=self.track(seq),detail=match['note'])
                if c.get('low') is None and c.get('high') is None:
                    c['refnote']='No direct registered reference'
                if not c.get('refnote'):c['refnote']=c['detail']
        # The raw source rollup includes every extra terminal still, target
        # marker and repeated cell group even when not selectable as a move.
        self.blocks=self.refs.evidence(self.rows)

    def publish(self):
        root=self.args.dest
        if root.exists():raise FileExistsError(root)
        root.mkdir()
        assets=root/'Pages';assets.mkdir()
        catalog=[];used=set()
        for actor,row in self.rows.items():
            for key,item in row['clips'].items():
                for side in ('low','high','a','b'):
                    if item.get(side) is not None:used.add(item[side])
                t=self.clips[item['b']] if item.get('b') is not None else None
                selection=' '.join(d for j,d in enumerate(HEADINGS) if t and all(r[j] for r in t['frames']))
                catalog.append(dict(actor=actor,action=key,section=item['group'],status=item['status'],
                    change=item['change'],evidence=item['origin'],block=item.get('source',''),
                    comparison=item.get('refnote',''),existing=item.get('a') is not None,
                    exposures=len(t['ms']) if t else 0,headings=selection,revision=self.origin.get((actor,key),''),
                    composite=item.get('composition',False),note=item['note']))
        # Drop superseded trials before exposing any media in the archive.
        pages=set()
        for i,t in enumerate(self.clips):
            if i not in used:
                self.clips[i]=None
                continue
            for row in t['frames']:
                for view in row:
                    if view:
                        for c in view:
                            if c:pages.add(c[0])
        paths=[None]*len(self.paths);media=[]
        for h,i in sorted(self.shas.items()):
            if i not in pages:continue
            p=self.paths[i]
            dst=assets/(h[:28]+p.suffix.lower())
            dst.symlink_to(p)
            paths[i]='Pages/'+dst.name
            media.append(dict(file=paths[i],sha256=h,bytes=p.stat().st_size))
        data=dict(actors=self.rows,tracks=self.clips,pages=paths,directions=HEADINGS)
        (root/'Bank.js').write_text('window.galleryBank='+compact(data)+';\n')
        for fn in ('Start.html','gallery.js','gallery.css'):
            if (HERE/fn).is_file():(root/fn).write_bytes((HERE/fn).read_bytes())
        stats=dict(entries=len(catalog),unique_display_tracks=len(used),pages=len(media),
                   actor_entries=len(self.rows),bytes=sum(r['bytes'] for r in media),
                   actors={name:dict(Counter(r['status'] for r in actor['clips'].values())) for name,actor in self.rows.items()},
                   by_status=dict(Counter(r['status'] for r in catalog)),changes=dict(Counter(r['change'] for r in catalog)))
        out=self.args.work/'metrics'/root.name;out.mkdir(exist_ok=False)
        table(out/'Gallery-pages.csv',media)
        table(out/'Actions.csv',catalog)
        table(out/'Blocks.csv',self.blocks)
        (out/'summary.json').write_text(json.dumps(stats,indent=1)+'\n')
        print({k:v for k,v in stats.items() if k!='actors'})


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for n in ('a01','a02','work','before','after','dest'):p.add_argument(n,type=Path)
    p.add_argument('--studies',nargs='+',default=[])
    args=p.parse_args()
    panel=Deck(args)
    for job in ('core','installed','yard_takes','population','field','runs','explain','composed','rests','evidence','publish'):
        getattr(panel,job)()
        print(job,len(panel.clips),len(panel.paths),flush=True)
