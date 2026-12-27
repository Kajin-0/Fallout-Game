"""Assemble local five-way inspection data. No shared outputs, no game mutation."""
from functools import lru_cache
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import time
from PIL import Image

from banks_io import HEADINGS,Runtime,landing
from catalog import pairing
from registered_views import Archive,VaultRegistration


ACTORS={
    'Vault':('Vault 13 Male','Approved R16 body and face. R10 run retained.'),
    'Combat':('Combat Armor','Later shell and stance corrections retained.'),
    'Metal':('Metal Armor','Fitted plates and R21 handoff controls.'),
    'Leather':('Leather Armor','Fitted suit and R21 upper body.'),
    'Jacket':('Leather Jacket','Registered jacket with its own sleeve offsets.'),
    'Peasant':('Male Peasant','Separate posture, stride and acting profile.'),
    'T51b':('T-51b','Heavy rig with rigid plates and a separate stance.'),
    'Enclave':('Enclave','Original game plates. Editable registration unresolved.')
}
GROUPS={'free':'Unarmed','pistol':'Pistol','huntingRifle':'Rifle','smg10':'SMG','spear':'Spear',
        'knife':'Knife','hammer':'Hammer','stick':'Short stick','body':'Body','turn':'Transitions'}
COMPARISONS={'spear/Drive':'spear/Thrust','huntingRifle/Seat':'huntingRifle/Equip',
             'free/Pace':'free/Walk','pistol/Sleeve':'pistol/Idle','free/PlateKick':'free/Kick',
             'free/PlatePunch':'free/Punch','free/Duck':'free/Dodge','free/Reel':'free/Hit1'}
TITLES={'Seat':'Equip · stock clearance','Drive':'Thrust · cuff clearance',
        'Pace':'Planted stride','Sleeve':'Brow wipe · sleeve clearance','PlateKick':'Plate study · sweep',
        'PlatePunch':'Plate study · punch','Duck':'Plate study · dodge','Reel':'Plate study · impact',
        'WalkStart':'Step into a walk','WalkStop':'Finish walking','RunStart':'Break into a run',
        'RunStop':'Brake from a run','Prepare':'Raise guard','Guard':'Watch and slip','LowerGuard':'Lower guard',
        'BleedBack':'Pool growth · back','BleedChest':'Pool growth · chest',
        'High':'High shot','Low':'Low shot','Reload':'Reload','Back':'Knockdown · back',
        'Forward':'Knockdown · forward','RiseBack':'Rise from back','RiseChest':'Rise from chest',
        'Pool':'Chest & pool','Supine':'Lie on back','Prone':'Lie on chest','Ripped':'Ripped to pieces',
        'Chest':'Chest burst','Chunk':'Chunk death','LadderIn':'Approach ladder','LadderOut':'Leave ladder',
        'Fire':'Burst','FireHigh':'High burst','RaiseHigh':'High raise','Hit1':'Front hit','Hit2':'Rear hit'}
ORDER='Idle Ready Walk Run Equip Unequip Pickup Use Punch Kick Dodge Hit1 Hit2 Recovery Raise High Low Fire Single RaiseHigh FireHigh Thrust Slash Throw'.split()


def title(key):
    family,k=key.split('/')
    if family=='pistol' and k=='Idle':return 'Idle & brow wipe'
    if family=='pistol' and k=='Fire':return 'Aimed shot study'
    if family=='spear' and k=='Idle':return 'Lookout'
    if k=='TurnLeft':return 'Turn left · 60°'
    if k=='TurnRight':return 'Turn right · 60°'
    if k=='PoolBack':return 'Back & pool'
    if k=='Chopped':return 'Chopped'
    if k=='Cast':return 'Long throw'
    if k=='Swing' and family=='spear':return 'Sweep and reverse'
    if k=='Snap':return 'Single shot · counter-turn'
    if k=='Draw':return 'Draw from back'
    if k=='Inspect':return 'Magazine exchange'
    if k=='Survey':return 'Lookout'
    if k=='Stow':return 'Stow in game'
    if k=='OneRound':return 'Raise, shoot & lower'
    if k=='Depart':return 'Step off & walk'
    if family=='spear' and k in ('Low','Near'):return k+' thrust'
    if k.startswith('Stop'):return 'Stop · phase '+k[4:]
    return TITLES.get(k,k)


def sort_key(k):
    f,a=k.split('/')
    return (list(GROUPS).index(f) if f in GROUPS else len(GROUPS),
            ORDER.index(a) if a in ORDER else 100,a)


def copy_once(path,dest):
    if path.is_file() and dest.exists() and dest.stat().st_size==path.stat().st_size:
        if path.stat().st_mtime_ns==dest.stat().st_mtime_ns:
            return
    dest.parent.mkdir(parents=True,exist_ok=True)
    if dest.is_symlink():
        raise ValueError('Invalid destination')
    shutil.copy2(path,dest)


def load(p):return json.loads(Path(p).read_text())


def source(rect):
    file,x,y,w,h,ox,oy,ppm,*tail=rect
    return [file,*[round(float(i),5) for i in [x,y,w,h,ox,oy,ppm]],*tail]


def compact(s):
    return json.dumps(s,ensure_ascii=False,allow_nan=False,separators=(',',':'))


def write_js(file,name,data):
    payload='window.'+name+'='+compact(data)+';\n'
    p=file.with_suffix('.new')
    p.write_text(payload)
    p.replace(file)


class Bank:
    def __init__(self,game,root,dest,versions,playable,patches=()):
        self.game=game
        self.root=root
        self.stages=versions
        self.out=dest
        self.catalog=dict(schema='1.0',headings=HEADINGS,playable=playable,actors=[])
        self.material={}
        self.overlay={}
        self.changed={}
        for folder in patches:self.patch(folder)

    def patch(self,folder):
        receipt=load(folder/'patch.json')
        actor=receipt['actor']
        for name,r in receipt['pages'].items():
            if (name in self.overlay or not name.startswith('art/human/'+actor+'-')
                    or '..' in Path(name).parts):
                raise ValueError('Unrecognized overlay '+name)
            for base,field in ((self.game.root,'before'),(folder,'after')):
                with (base/name).open('rb') as f:
                    if hashlib.file_digest(f,'sha256').hexdigest()!=r[field]:
                        raise ValueError('Wrong page revision '+name)
            self.overlay[name]=folder
        for c in receipt['cells']:
            file,x,y,w,h=c['region']
            for a,k,i,d in c['aliases']:
                page,box,*_=self.game.region(a,k,i,d,True)
                if a!=actor or file!=page or list(box)!=[x,y,x+w,y+h]:
                    raise ValueError('Different pose registration')
                self.changed[a,k,i,d]=file

    def copy(self,base,prefix,name):
        path=prefix+'/'+name
        if path not in self.material:
            file=base/name
            copy_once(file,self.out/path)
            self.material[path]=file.stat().st_size
        return path

    def native(self,actor,key,i,d,present=False):
        location=self.game.region(actor,key,i,d,present)
        page,(x,y,r,b),ox,oy,ppm=location
        if present and (actor,key,i,d) in self.changed:
            if self.changed[actor,key,i,d]!=page:raise ValueError('Unexpected region')
            file=self.copy(self.overlay[page],'corrected',page)
        else:
            file=self.copy(self.game.root,'plates',page)
        result=source([file,x,y,r-x,b-y,ox,oy,ppm])
        k,j=landing(actor,key,i) if present else (key,i)
        pose=k+':'+str(j)
        shadows=self.game.humanLayers.get(actor,{}).get('shadows',{}).get(pose)
        markers=None
        if k in self.game.humanFrames.get(actor,{}):
            cell=self.game.humanFrames[actor][k][j][d]
            if len(cell)>=9 and k.split('/')[0] in ('spear','pistol','smg10','huntingRifle'):
                # The engine uses h / 232.5 for markers regardless of the
                # Vault raster supersampling ratio.
                scale=1.5 if actor=='Vault' else 1.
                markers={'tip' if k.startswith('spear/') else 'muzzle':[cell[7]*scale,cell[8]*scale]}
        shade=None
        if shadows and shadows[d]:
            p,u,v,w,h,sx,sy,*extra=shadows[d]
            page=self.copy(self.game.root,'plates',self.game.humanSheets[p])
            factor=extra[0] if extra else 1
            shade=source([page,u,v,w,h,sx,sy,(123 if actor=='T51b' else 127.5)/factor])
        ground=None
        if pose in self.game.humanGround:
            u,v,w,h,sx,sy=self.game.humanGround[pose][d]
            page=self.copy(self.game.root,'plates',self.game.humanSheets[-2])
            ground=source([page,u,v,w,h,sx,sy,127.5/(164/170*1.09 if actor=='T51b' else 1)])
        if shade or markers or ground:
            result.extend([shade,markers,ground])
        return result

    def defeat(self,actor,key,d):
        if key=='body/Pool':return self.native(actor,key,0,d)
        if key!='body/Supine':raise ValueError('Unknown end plate')
        # This conditional layer is present in a Back defeat but absent
        # from a clean recovery. Keep those cases separate.
        cell=self.native(actor,key,0,d)[:10]
        u,v,w,h,sx,sy=self.game.humanGround['wound'][d]
        file=self.copy(self.game.root,'plates',self.game.humanSheets[-2])
        return cell+[None]*(10-len(cell))+[source([file,u,v,w,h,sx,sy,127.5])]

    def deposit(self,path,data):
        if data['actor']!='Vault' or data['key'] not in ('body/BleedBack','body/BleedChest'):
            raise ValueError('Floor-only layer on wrong actor')
        original=[self.defeat('Vault',data['base'],d) for d in range(6)]
        atlas=data['atlas']
        plate=self.copy(path.parent,'studies/Vault',atlas['file'])
        frames=[]
        for cells in data['frames']:
            frame=[]
            for d,c in enumerate(cells):
                floor=source([plate,*c['rect'],*c['origin'],c['ppm']])
                if floor[3:8]!=original[d][10][3:8]:raise ValueError('Stain registration')
                frame.append(original[d][:10]+[floor])
            frames.append(frame)
        return frames,[original]*len(frames)

    def baked(self,path,record):
        page=record['atlas']['file']
        base=path.parent
        file=self.copy(base,'studies/'+record['actor'],page)
        def rpt(c):return source([file,*c['rect'],*c['origin'],c['ppm']])
        def actor(c):
            markers={k:v for k,v in c['joints'].items() if k in
                     ('grip','mount','tip','muzzle','belt','bootA','bootB')}
            return rpt(c)+[rpt(c['shadow']),markers,rpt(c['floor']) if c.get('floor') else None]
        return [[actor(c) for c in frame] for frame in record['frames']]

    def build_actor(self,actor,partial=False):
        title_name,note=ACTORS[actor]
        tracks={}
        if actor=='Enclave':
            for k,n in [('free/Idle',1),('free/Walk',8)]:
                tracks[k]=dict(mode='inherited',samples=n,
                        clock=dict(ms=[500 if n==1 else 80]*n,events={},rules={},source='route preview'))
        for stage in self.stages:
            folder=self.root/'masters'/stage/actor
            if (folder/'manifest.json').exists():
                for k,c in load(folder/'manifest.json')['entries'].items():
                    tracks[k]=dict(c,stage=stage)
        entries=[]
        for k in sorted(tracks,key=sort_key):
            row=tracks[k]; mode=row['mode']
            if mode.startswith('withheld'):continue
            family,act=k.split('/')
            clock=row['clock']
            count=row['samples']
            status='same'
            original=None
            annotation='Unchanged game plate'
            if mode=='sequence study':
                frames=[[self.native(actor,u,j,d,True) for d in range(6)] for u,j in row['route']]
                original=[[self.native(actor,u,j,d) for d in range(6)] for u,j in row['route']]
                status='route'
                annotation=('Held aim and recoil assembled from the existing high shot. No effect sprites.'
                            if k=='pistol/Fire' else 'Existing poses in playback order. No damage events.')
            elif mode=='new review':
                path=self.root/'bakes'/row['stage']/actor/(k.replace('/','-')+'.json')
                if not path.is_file():
                    if partial:continue
                    raise FileNotFoundError(path)
                data=load(path)
                if data['revision']!=row['revision'] or data['head_local']>1e-11 or data['head_raster']>5e-7:
                    raise ValueError('Unverified bake '+str(path))
                if data.get('floor_only'):
                    frames,original=self.deposit(path,data)
                else:frames=self.baked(path,data)
                status='new'
                annotation='Review motion only. No game clip to replace.'
                if k in COMPARISONS:
                    parent=COMPARISONS[k]
                    if parent not in tracks or tracks[parent]['samples']!=count:
                        raise ValueError('Mismatched base sequence '+k)
                    original=[[self.native(actor,parent,i,d) for d in range(6)] for i in range(count)]
                    if k in ('huntingRifle/Seat','spear/Drive'):
                        annotation='Grip and weapon retained. The existing clock is used. The study changes arm motion only.'
                        if k=='huntingRifle/Seat' and actor in ('Leather','Jacket'):
                            annotation+=' Includes the seated support on the last frame.'
                    elif k=='pistol/Sleeve':
                        annotation='Left glove and sleeve only. The game retains its existing wipe, sidearm and clock.'
                    elif k=='free/Pace':
                        distance='1.568 m per cycle' if actor=='Peasant' else '1.768 m per cycle'
                        annotation=distance+'. Independent step study. Shorter than the live route. No gameplay change.'
                    else:
                        annotation='Heavy shell locked to torso. Impact limb and support retained. Review only.'
                if data.get('floor_only'):
                    annotation='Fixed game body and shadow. Four-step floor study. Pre-A01 shows the final game stain. Only NW inferred from the original.'
                if family=='stick':
                    annotation='Short stick study. The far hand steadies the shaft during guard and block. Timing and length inferred.'
                if k=='body/Chopped':
                    annotation='One inferred NW view in the sheet. Five additional views and rhythm reconstructed.'
                if k=='body/PoolBack':
                    original=[[self.defeat(actor,'body/Supine',d) for d in range(6)]]
                    # Keep every approved supine body pixel and its exact
                    # registration. Put the new world-space layer beneath.
                    for d in range(6):
                        b=original[0][d][:10]
                        frames[0][d]=b+[None]*(10-len(b))+[frames[0][d][10]]
                    annotation='Same body and shadow. Larger floor proposal compared with the game’s Back defeat.'
                if k=='spear/Cast':
                    annotation='Original 15-key throw study. Release inferred at key 07. Gameplay retains the short throw.'
                if k=='spear/Swing':
                    annotation='Shaft direction measured from block 57. Two-hand grip and rhythm inferred.'
                if k=='smg10/Snap':
                    annotation='One hand, five poses. Light appears on the second original exposure. Firing effects omitted.'
                if k=='huntingRifle/Draw':
                    annotation='Nine-key back draw. Each sleeve clears its own stock. Gameplay retains the six-key equip.'
                if k=='smg10/Inspect':
                    annotation='Tumbling part read as a magazine. Release and catch timing inferred.'
                if k=='pistol/Unequip':
                    annotation='Twirl study. The loop uses a grip proxy. Individual finger contact is unverified.'
                if k in ('spear/Unequip','smg10/Unequip','huntingRifle/Unequip'):
                    annotation='Stow study. Wrist path and off-body release inferred from the sheet.'
            else:
                frames=[[self.native(actor,k,i,d,True) for d in range(6)] for i in range(count)]
                if mode=='registered page':
                    if not any((actor,k,i,0) in self.changed for i in range(count)):
                        raise ValueError('Missing verified page for '+actor+' '+k)
                    status='fixed'
                    original=[[self.native(actor,k,i,d) for d in range(6)] for i in range(count)]
                    annotation='Adjusted cuff and elbow poses. Grip and contact timing retained.'
                elif mode=='reused seated plate':
                    status='fixed'
                    original=[[self.native(actor,k,i,d) for d in range(6)] for i in range(count)]
                    annotation='Final equip frame uses this suit’s seated grip. The existing gear clock is unchanged.'
            assert len(frames)==len(clock['ms'])==count
            assert all(len(f)==6 for f in frames)
            label={'new':'New study','same':'Game bank','fixed':'In game','route':'Sequence'}[status]
            cue=dict(id=k,title=title(k),group=GROUPS.get(family,family),status=status,label=label,
                     note=annotation,clock=clock['source'],ms=clock['ms'],events=clock['events'],
                     frames=frames,study=status=='new',cycle=clock['rules'].get('cycle',count))
            if k in COMPARISONS:
                cue['compare']=COMPARISONS[k]
                if k!='free/Pace':cue['once']=True
            if clock['rules'].get('once') or (status=='new' and clock['rules'].get('hold_last')):
                cue['once']=True
            if clock['rules'].get('baked_travel'):
                cue['note']='Travel already included. Connects to the game pose. No movement commands are sent.'
            if act in ('Guard','Prepare','LowerGuard'):
                cue['note']='Two planted feet. The high guard, hand closure and tempo are inferred.'
            if act in ('TurnLeft','TurnRight'):
                cue['turn']=-1 if act=='TurnLeft' else 1
                cue['note']='Two planted steps. Each loop hands off to the adjacent view. Gameplay heading logic is unchanged.'
            if original:cue['pre']=original
            entries.append(cue)
        if entries:
            self.catalog['actors'].append(dict(id=actor,title=title_name,note=note,clips=entries,
                ppm148=round(148*(164 if actor=='T51b' else 170*.94)/310,4)))
        return entries

    def finish(self,references):
        self.out.mkdir(parents=True,exist_ok=True)
        files=Path(__file__).parent/'inspector'
        for file in files.iterdir():
            if file.is_file() and file.suffix in ('.js','.css','.html'):
                copy_once(file,self.out/file.name)
        write_js(self.out/'motion.js','A01_BANK',self.catalog)
        write_js(self.out/'references.js','A01_REFERENCE',references)
        return dict(actors={a['id']:len(a['clips']) for a in self.catalog['actors']},
                    bytes=sum(self.material.values()),sheets=len(self.material))


def regenerate(servants,root,dest,versions,names,partial,playable,references,patches=(),native_stage=None,city_stage=None,step_stage=None,gecko_stage=None,rad=False,reaction_stage=None):
    init=time.monotonic()
    catalog=Bank(Runtime(servants),root,dest,versions,playable,patches)
    for actor in names:
        rows=catalog.build_actor(actor,partial)
        print(actor,len(rows),round(time.monotonic()-init,2),flush=True)
    if native_stage:
        from native_desk import append
        append(catalog,native_stage)
    if reaction_stage:
        from native_desk import reactions
        reactions(catalog,reaction_stage)
    if city_stage:
        from native_desk import append
        append(catalog,city_stage,True,step_stage)
    if gecko_stage or rad:
        import beast_desk
        if gecko_stage:beast_desk.gecko(catalog,gecko_stage)
        if rad:beast_desk.rad(catalog)
    atlas=load(references) if references else {}
    report=catalog.finish(atlas)
    print(report,flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for part in ('servants','root','dest'):
        p.add_argument(part,type=Path)
    p.add_argument('--versions',nargs='+',default=['actions-v4'])
    p.add_argument('--names',nargs='+',default=list(ACTORS))
    p.add_argument('--partial',action='store_true')
    p.add_argument('--playable',action='store_true')
    p.add_argument('--native-stage')
    p.add_argument('--reaction-stage')
    p.add_argument('--city-stage')
    p.add_argument('--step-stage')
    p.add_argument('--gecko-stage')
    p.add_argument('--rad',action='store_true')
    p.add_argument('--references',type=Path)
    p.add_argument('--patches',nargs='+',type=Path,default=[])
    regenerate(**vars(p.parse_args()))
