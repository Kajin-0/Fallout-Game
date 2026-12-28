"""Offline review plates. Keep assets outside version control.

Input paths point to private immutable banks. The prior inspector is used
only as a source of metadata and referenced media. A clean output folder
gets read-only input references which the archive writer dereferences.
"""
import argparse
import hashlib
import json
from pathlib import Path

FEATURED=[
    ('Laser cut','Combat','body/Chopped',5),
    ('Plasma','Jacket','body/Meltdown',5),
    ('Electrical','Metal','body/ElectricAsh',5),
    ('Burnout','Peasant','body/Burnout',5),
    ('Caravan','Workwear','body/Chest',5),
    ('Fall','Primitive','body/Forward',1),
    ('Street pistol','LongHair','pistol/High',1),
    ('Stacks support','LongHair','pistol/Low',3),
    ('Road retreat','Dog','free/Run',4),
    ('Counter','PrimitiveFemale','free/Dodge',3),
    ('Night shift','VaultFemale','smg10/Walk',2),
    ('Strike','VaultFemale','free/Punch',1),
    ('Thrown spear','Primitive','spear/Cast',2),
    ('Stacks rat','Rat','body/ElectricFall',5),
    ('Lateral roll','Radscorpion','body/Roll',4),
    ('Moving fire study','Vault','body/Flaming',5),
    ('Gecko study','Gecko','body/RiseChest',1),
]
FAMILY={'huntingRifle':'Rifle','heavy':'Waist','smg10':'SMG','spear':'Spear','rocketLauncher':'Launcher',
        'minigun':'Minigun','knife':'Knife','pistol':'Pistol','hammer':'Hammer','stick':'Short stick'}
FIELD={'campaign':'Game','practice':'Practice','review':'Study'}
SOURCE_KEYS=('source','refnote','detail','low','high')
ROOT=Path(__file__).resolve().parents[1]/'coverage'


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def catalog(folder):
    raw=(folder/'Bank.js').read_text()
    if not raw.startswith('window.galleryBank='):
        raise ValueError('Unexpected donor')
    return json.loads(raw.split('=',1)[1].strip(' ;\n\r'))


def align(actor,name):
    family,key=name.split('/')
    if family=='body':return 'Damage' if key in ('Back','Forward','RiseChest','RiseBack','Supine','Prone') else 'Deaths'
    if family=='free':return 'Movement' if key in ('Walk','Idle','Run','Survey') else 'Actions'
    return FAMILY[family]


def layer(cell,page):
    return [page,*cell['rect'],*cell['origin'],cell['ppm']]


def plate(record,page):
    clock=record['clock']
    frames=[[[layer(pair,page),layer(pair['shadow'],page),None] for pair in row] for row in record['frames']]
    if not frames or any(len(row)!=6 for row in frames):
        raise ValueError('Incomplete pose')
    ms=clock['ms']
    if record['actor']=='Rat':ms=[92]*len(frames)
    if len(ms)!=len(frames) or min(ms)<=0:raise ValueError('Clock length mismatch '+record['key'])
    return dict(frames=frames,ms=ms,events=clock.get('events') or {})


def find(root,prior,item):
    k=item['key'].replace('/','-')+'.json'
    for owner in (root,prior,prior.parent/'A01'):
        path=owner/'bakes'/item['bank']/item['actor']/k
        if path.is_file() and sha(path)==item['receipt']:return path
    raise ValueError('No exact action receipt for '+item['actor']+' '+k)


def make(root,prior,donor,stage,evidence,dest):
    if dest.exists() or root.resolve() not in dest.resolve().parents:
        raise ValueError('Use a fresh private output below the active root')
    dest.mkdir(parents=True)
    pages=dest/'Pages'
    pages.mkdir()
    bank=catalog(donor)
    actors=bank['actors']
    tracks=bank['tracks']
    sources={i:(donor/v).resolve() for i,v in enumerate(bank['pages']) if v}
    by_path={v:i for i,v in sources.items()}
    def append(track):
        tracks.append(track)
        return len(tracks)-1
    def picture(p):
        p=p.resolve()
        if p in by_path:return by_path[p]
        i=len(bank['pages']);bank['pages'].append(None)
        by_path[p]=i;sources[i]=p
        return i
    def variant(label,index,status):
        return label+(' · Absent' if index is None else ' · Game' if status=='playable' else ' · Study')
    refs={}
    for a in actors.values():
        for e in a['clips'].values():
            src=e.get('source')
            if src and e.get('low') is not None:
                refs.setdefault(src,{k:e[k] for k in SOURCE_KEYS if k in e})
            e.update(previous=variant('A03',e.get('b'),e['status']),a=e.get('b'),
                     current=variant('A04',e.get('b'),e['status']),
                     change='Gap' if e.get('b') is None else 'Retained')
    known={(r['actor'],r['action']):r for r in read(evidence)}
    incoming=read(stage/'receipt.json')['additions']
    assert len(known)==len(incoming)
    for item in incoming:
        s,k=item['actor'],item['key']
        p=find(root,prior,item)
        m=read(p)
        picture_path=p.with_name(m['atlas']['file'])
        if m['atlas']['sha256']!=item['sha256'] or sha(picture_path)!=item['sha256']:
            raise ValueError('Atlas SHA mismatch')
        role=known[s,k]['role']
        c=actors[s]['clips']
        if k not in c:
            c[k]=dict(id=k,title=k.split('/')[1],a=None,previous='A03 · Absent',
                      group=align(s,k),refnote='No direct reference for this actor')
        e=c[k]
        if e.get('low') is None:
            ref=m.get('reference')
            if ref in refs:
                e.update(refs[ref])
                e['refnote']='Family reference · '+e['refnote']
        j=append(plate(m,picture(picture_path)))
        live=role!='review'
        note={'campaign':'Verified game selector. A matching body and an eligible result are required.',
              'practice':'Live in the isolated practice cast. No campaign identity is assigned.',
              'review':'Review only. No verified game selection for this plate.'}[role]
        if s=='Dog':
            end='Chopped' if k=='body/RestBisected' else 'Explode'
            note='Native ground still for '+end+'. The same instant landing as Back. No incoming sequence on the supplied sheet.'
        if s=='Rat' and k=='body/Chunk':note='One shared sequence for Ripped and Explode. The three original strips match.'
        if k=='free/Run':note+=' The final four keys show the existing tail outside the running loop.'
        if (s,k)==('LongHair','pistol/Low'):
            note='Vex aims at a wounded rat in the Stacks. Cover at contact cancels the shot and its recoil.'
        if e.get('a') is not None:
            old=tracks[e['a']]['frames']
            # Same body pages and same crops mean an activation. Keep
            # the study visible without claiming a newly drawn sequence.
            def shapes(frames):
                return [[(sources[cell[0][0]],cell[0][1:]) if cell and cell[0] else None
                         for cell in frame] for frame in frames]
            if shapes(old)==shapes(tracks[j]['frames']):
                e['sameCells']=True
                note+=' Same body cells as A03. The change is in game selection.'
        if k.endswith('/React'):note+=' The engine chooses one of the two reaction sectors.'
        if s=='VaultFemale':note+=' Independent blue suit.'
        e.update(b=j,current='A04 · '+FIELD[role],change='New' if e.get('a') is None else 'Revised',
                 status='playable' if live else 'ready for integration',yard=role=='practice',
                 note=note,origin='A04 '+FIELD[role].lower(),proof=known[s,k]['evidence'])
    dog=actors['Dog']['clips']['free/Run']
    dog.update(change='Revised',origin='A04 retreat',sameCells=True,
               note='The existing eight-key run also serves a road dog fleeing after End Turn. Its path and targeting bounds are unchanged.')
    # A terminal alias must point to the actual last cell. The pool is a
    # separate floor layer and must not reintroduce a prior body at rest.
    for name in {k[0] for k in known}:
        c=actors[name]['clips']
        for key,e in c.items():
            if not key.startswith('body/Rest'):continue
            move='body/'+key[len('body/Rest'):]
            if (name,move) not in known:continue
            final=tracks[c[move]['b']]['frames'][-1]
            e.update(b=append(dict(ms=[950],events={'0':'hold'},frames=[final])),
                     note='Endpoint of '+move+'. This hold adds no performance.',
                     change='Revised',origin='A04 terminal plate',current='A04 · Hold')
        for side,move in [('Back','Back'),('Chest','Forward')]:
            if (name,'body/'+move) not in known:continue
            bleed='body/Bleed'+side
            pool='body/Pool'+side if 'body/Pool'+side in c else 'body/Pool'
            if bleed not in c or pool not in c:continue
            end=tracks[c['body/'+move]['b']]['frames'][-1]
            old=tracks[c[bleed]['b']]
            seq=[[end[d][:3]+[pair[3]] for d,pair in enumerate(row)] for row in old['frames']]
            c[bleed]['b']=append(dict(old,frames=seq))
            c[pool]['b']=append(dict(ms=[950],events={'0':'hold'},frames=[seq[-1]]))
            for ref in (bleed,pool):
                c[ref].update(note='Separate ground layer at the registered landing. No new performance.',
                              current='A04 · Ground',origin='A04 landing',change='Revised')
    # Eliminate unused donor tracks and coalesce repeated pages by bytes.
    wanted={e[k] for a in actors.values() for e in a['clips'].values() for k in ('a','b','low','high')
            if e.get(k) is not None}
    keep=set()
    for i,t in enumerate(tracks):
        if i not in wanted:
            tracks[i]=None
            continue
        if not t:raise ValueError('Missing track')
        for frame in t['frames']:
            for f in frame:
                for v in f or []:
                    if v is not None:keep.add(v[0])
    paths=[None]*len(bank['pages'])
    for idx in sorted(keep):
        source=sources[idx]
        if source.suffix not in ('.webp','.png','.jpg','.jpeg'):raise ValueError('Unexpected media type')
        name=sha(source)[:32]+source.suffix
        output=pages/name
        if not output.exists():output.symlink_to(source)
        paths[idx]='Pages/'+name
    bank.update(pages=paths,prior='A03',version='A04',featured=FEATURED)
    (dest/'Bank.js').write_text('window.galleryBank='+json.dumps(bank,separators=(',',':'),ensure_ascii=False)+';\n')
    html=(donor/'Start.html').read_text().replace('A03','A04').replace('A02','A03')
    html=html.replace('>Playable</option>', '>Playable</option><option value="yard">Practice cast</option>')
    a=html.index('<p>A04 game');b=html.index('</p>',a)
    html=html[:a]+('''<p>The left pane shows the supplied evidence, the center shows the A03 game or study, and the right shows A04. Game labels indicate a tested selector. Practice labels identify live controls confined to the optional yard. A hold or alternate direction adds no new action. A blank pane has no matching take.''')+html[b:]
    (dest/'Start.html').write_text(html)
    for name in ['gallery.css','gallery.js']:
        (dest/name).write_bytes((ROOT/name).read_bytes())
    print(len(actors),'groups',sum(len(a['clips']) for a in actors.values()),'entries',
          len(wanted),'tracks',len(set(paths)-{None}),'pages')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('root','prior','donor','stage','evidence','dest'):parser.add_argument(arg,type=Path)
    make(**vars(parser.parse_args()))
