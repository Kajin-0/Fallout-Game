"""Assign evidence without turning a repeated cell or alias into a new take."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path

ACTOR={'Vault':142,'Combat':134,'Metal':138,'Leather':135,'Jacket':137,
       'Peasant':139,'VaultFemale':133,'PrimitiveFemale':130,'LongHair':107,
       'Primitive':141,'Dog':104,'Rat':120,'Gecko':115,'Enclave':143}
LABELS={'Vault':'Vault 13','Combat':'Combat armor','Metal':'Metal armor','Jacket':'Leather jacket',
        'Leather':'Leather armor','Peasant':'Male peasant','T51b':'T-51b','VaultFemale':'Vault female · suit',
        'Workwear':'Caravan worker','LongHair':'Long-haired jacket','PrimitiveFemale':'Primitive female',
        'Skirt':'Skirt','Vest':'Vest','Effects':'Effects','Radscorpion':'Adult radscorpion'}
RETAINED='Retained'
LIVE='playable'
READY='ready for integration'
STUDY='first-pass animation'
CHECK='requires significant correction'
MISSING='missing'
BLOCKED='blocked by absent source material'
BASE={'Pelvic Thrust':'free/Aside','Idle':'free/Survey','Walk':'free/Walk','Run':'free/Run','Climb Up':'body/Climb',
      'Pick Up':'free/Pickup','Use':'free/Use','Punch':'free/Punch','Kick':'free/Kick',
      'Hit':'free/Hit1','Hit2':'free/Hit2','Dodge':'free/Dodge','Throw':'free/Throw',
      'Knockdown Backwards':'body/Back','Knockdown Forwards':'body/Forward',
      'Knockdown Backw…':'body/Back','Chestburst':'body/Chest','Ripped to pieces':'body/Ripped',
      'Chunk death':'body/Chunk','Chopped':'body/Chopped','Explode':'body/Explode',
      'Crispyfall':'body/Crispyfall','Burnout':'body/Burnout','Electricrisp':'body/ElectricFall',
      'Flaming':'body/Flaming','Meltdown':'body/Meltdown','Stand Up On Chest':'body/RiseChest',
      'Stand Up On Back':'body/RiseBack','Bleed on Back':'body/BleedBack',
      'Bleed on Chest':'body/BleedChest','LayStill on Back':'body/Supine',
      'LayStill on Chest':'body/Prone','LayStill on Back Bloodpool':'body/PoolBack',
      'LayStill on Chest Bloodpool':'body/PoolChest'}
WEAPONS={'Hammer':'hammer','Stick':'stick','Knife':'knife','Heavy':'heavy','Minigun':'minigun',
         'SMG':'smg10','Spear':'spear','Rocket':'rocketLauncher','Rifle':'huntingRifle','Pistol':'pistol'}
RENAME={'Shot':'Raise','Shot2':'Lower','Shot3':'Single'}
MATCH={'smg10/Inspect':'smg10/Idle','smg10/SnapHigh':'smg10/Single','free/Idle':'free/Survey','free/Hit':'free/Hit1','body/Hit':'free/Hit1',
       'body/Hit2':'free/Hit2','body/Dodge':'free/Dodge','spear/Ready':'spear/Idle',
       'body/Pool':'body/PoolChest','spear/Cast':'spear/Throw','pistol/Fire':'pistol/Single',
       'pistol/High':'pistol/Raise','pistol/Low':'pistol/Lower',
       'smg10/Fire':'smg10/Burst','smg10/Snap':'smg10/Single','huntingRifle/Fire':'huntingRifle/Burst'}
PRIMARY=('Vault','Combat','Metal','Leather','Jacket')


def as_key(label,actor,order):
    if actor=='Gecko' and label in ('Punch','Kick'):
        return 'free/Claw' if label=='Punch' else 'free/Bite'
    if label=='Idle' and actor in ('Dog','Rat','Gecko'):return 'free/Idle'
    if label=='Punch' and actor in ('Dog','Rat'):
        return 'free/Lunge' if actor=='Dog' else 'free/Bite'
    if label=='Electricrisp' and order>0:return 'body/ElectricAsh'
    if label in BASE:return BASE[label]
    family,_,action=label.partition(' ')
    if family in WEAPONS:return WEAPONS[family]+'/'+RENAME.get(action,action)


def table(dest,rows):
    with dest.open('w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,fieldnames=rows[0])
        w.writeheader()
        w.writerows(rows)


def load(p):
    return json.loads(p.read_bytes())


class Index:
    def __init__(self,folder):
        self.folder=folder
        a=load(folder/'blocks.json')
        self.sources=a['sources']
        self.blocks=a['blocks']
        self.by=defaultdict(dict)
        self.known=defaultdict(set)
        self.wanted=defaultdict(dict)
        self.owners={v:k for k,v in ACTOR.items()}
        self.owners[140]='Peasant'
        seen=Counter()
        for b,r in sorted(self.blocks.items(),key=lambda p:tuple(map(int,p[0].split('-')))):
            n=int(r['source'])
            name=r['label']
            actor=self.owners.get(n,'Sheet'+str(n))
            key=as_key(name,actor,seen[n,name])
            seen[n,name]+=1
            if key and r['kind'] not in ('irregular-strip','partial-direction'):
                self.by[n][key]=b
            if r['kind']=='target':continue
            # End-state reference stills share the preceding motion. List
            # them in the block ledger, without claiming separate actions.
            if name.startswith('LayStill') and not key:continue
            if n==140 and key in self.by[139]:
                # This is a second source costume, not another set of
                # deployed workers. Keep its distinct observations.
                self.wanted['Sheet140'][key]=b
                continue
            self.wanted[actor][key or 'sheet/'+str(r['index'])]=b
        self.maps={}
        # Several named blocks are byte-for-byte the same decoded art.
        # Preserve their identities in the index without duplicate actions.
        self.duplicates={}
        for b,other in [('115-7',['115-2']),('115-8',['115-3']),('120-6',['120-8','120-11']),
                        ('104-12',['104-14']),('120-17',['120-19','120-22'])]:
            assert all(self.blocks[k]['sha256']==self.blocks[b]['sha256'] for k in other)
            self.duplicates[b]=other
        for actor,key in [('Gecko','sheet/2'),('Gecko','sheet/3'),('Rat','body/Ripped'),('Rat','body/Explode')]:
            self.wanted[actor].pop(key)

    def match(self,actor,key):
        if actor=='Jacket' and key=='hammer/Equip':return '137-41'
        if actor=='Gecko' and key=='body/Pool':return '115-33'
        if actor=='Dog' and key=='body/Back':return '104-10'
        if actor=='Rat' and key=='body/Pool':return '120-23'
        n=ACTOR.get(actor)
        if actor=='Peasant' and key.split('/')[0] in ('smg10','stick'):n=140
        if not n:return
        v=self.by[n]
        return v.get(key) or v.get(MATCH.get(key))

    def associate(self,actor,key,ids):
        ids=[x for ident in ids for x in (ident,*self.duplicates.get(ident,[]))]
        self.maps[actor,key]=ids
        for b in ids:
            assert b in self.blocks,b
            self.known[b].add((actor,key))

    def evidence(self,bank):
        rows=[]
        for b,r in sorted(self.blocks.items(),key=lambda p:tuple(map(int,p[0].split('-')))):
            n=int(r['source']);actor=self.owners.get(n)
            uses=sorted(self.known[b])
            full=[(a,k) for a,k in uses if bank[a]['clips'][k].get('b') is not None]
            linked=[a+'/'+k for a,k in uses]
            note=('terminal still' if r['label'].startswith('LayStill') else 'target marker' if r['kind']=='target'
                  else 'source-only actor' if not actor else 'reference sequence')
            rows.append(dict(id=b,source=self.sources[str(n)]['actor'],label=r['label'],type=r['kind'],
                rows=r['rows'],columns=r['cols'],blank=len(r['blank']),repeated=len(r['exact_repeat']),
                duplicate_group=r['cell_group'],boundary_contacts=len(r['boundary_contact']),
                evidence=note,connection=' | '.join(linked),paired_or_study=len(full),
                view='rows in supplied order' if r['rows']==6 and r['kind']!='wrap' else 'orientation inferred or unknown',
                timing='static sheet',hash=r['sha256']))
        return rows
