"""Overlay only the verified A05 player registry in a separate private installation."""
import argparse
import hashlib
import json
from pathlib import Path
from claimant_overlay import ROOT, CAST, PACK, store

PLAYER = 'servants/tools/fidelity/player.js'
PREFIX = 'window.fieldMotion=fieldClips('
ACTOR = 'VaultFemale'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def dumps(data):
    return json.dumps(data, separators=(',', ':'), ensure_ascii=False)


def read_inventory(path):
    return {line[66:]:line[:64] for line in (path/'SHA256SUMS').read_text().splitlines()}


def model(page):
    def tile(r):
        return [*r['rect'], *r['origin'], r['ppm']]
    frames = [[[tile(v),tile(v['shadow'])] for v in row] for row in page['frames']]
    if page['actor'] != ACTOR or any(len(x) != 6 for x in frames):
        raise ValueError('Issue model or facing mismatch')
    return dict(src='art/takes/'+ACTOR+'/'+page['atlas']['file'], size=page['atlas']['size'],
                frames=frames, ending=False, order=list(range(len(frames))))


def gesture(page):
    take = model(page)
    frames = take['frames']
    if len(frames)!=18 or frames[0]!=frames[-1] or len(page['clock']['ms'])!=18:
        raise ValueError('Expected matching lowered hands on 133-0')
    return {'free/Idle':dict(take,frames=frames[:1],order=[0]),
            'free/Survey':dict(take,ms=page['clock']['ms'],restPage=True)}


def script(code, rel, marker, end):
    start = code.index(marker)
    stop = code.index(end,start)
    source = (ROOT/rel).read_text()
    return code[:start] + source[source.index(marker):].strip() + '\n\n' + code[stop:]


REUSE = {'Walk':(1,8,'588e1f7fa35fc23f4b1fe2b882e9a0a0b29fd56244491ee925ac89fab735751d'),
         'Punch':(8,9,'de5bc23728aa4bbe0325ba25553b7c17d4c02adb2c04cf3aee8b8f8317aff238')}
ACTIONS = {'Run':(11,10),'Throw':(10,11),'Kick':(9,16),'Pickup':(3,9),'Use':(4,12),
           'Hit1':(6,5),'Hit2':(7,6),'Dodge':(5,8)}
BLUE = 'c8cb324e1ea2fd3eb254cfc0f3bfe56c80eb710a940b6248264518edfb568735'


def registry(base, output, original, edits):
    from issue_sheets import SHEETS
    def atlas(name, digest):
        if Path(name).name!=name:
            raise ValueError('Expected one page')
        rel='art/takes/VaultFemale/'+name
        if 'servants/'+rel not in edits:
            blob=(output/name).read_bytes()
            if sha(blob)!=digest:
                raise ValueError('Unverified '+name)
            edits['servants/'+rel]=blob
        return rel

    outfitted={}
    refs=json.loads((output/'refs.json').read_bytes())
    for sid,(skin,_) in SHEETS.items():
        takes=outfitted[skin]={}
        for key,strip in refs[skin].items():
            if strip['source'][0]!=sid or any(len(row)!=6 for row in strip['frames']):
                raise ValueError((sid,skin,key))
            takes[key]=dict(src=atlas(strip['file'],strip['sha256']),size=strip['size'],
                            frames=strip['frames'],source=strip['source'],views=strip['directions'],
                            unfinished=True,ending=key.startswith('body/'))
        if skin!='Vault':
            survey=takes['free/Survey']
            survey['ms']=[115]*len(survey['frames'])
            takes['free/Idle']=dict(survey,frames=survey['frames'][:1])
        for key,strip in refs[skin].items():
            if 'release' in strip:
                takes[key]['point']=[strip['release']]*len(strip['frames'])
            if 'muzzle' in strip:
                group=key.split('/')[0]
                for action in ('Single','Burst','Flame','Launch'):
                    shot=takes.get(group+'/'+action)
                    if shot:
                        shot['point']=[strip['muzzle']]*len(shot['frames'])
    suit=outfitted.pop('Vault')
    for name,(block,n,digest) in REUSE.items():
        key='free/'+name
        old=original[key]
        if sha((base/'servants'/old['src']).read_bytes())!=digest or len(old['frames'])!=n:
            raise ValueError('Expected verified independent '+name)
        suit[key]=dict(old,source=[133,block])
    for name,(block,n) in dict(ACTIONS,Survey=(0,18)).items():
        stem='issue' if not block else 'issue-'+name.lower()
        page=json.loads((output/(stem+'.json')).read_bytes())
        if page['albedo']!=BLUE or len(page['frames'])!=n or page.get('reference',[133,0])!=[133,block]:
            raise ValueError('Unexpected model or reference for '+name)
        atlas(page['atlas']['file'],page['atlas']['sha256'])
        if block:
            suit['free/'+name]=dict(model(page),source=[133,block])
        else:
            for key,take in gesture(page).items():
                suit[key]=dict(take,source=[133,0])
    return suit,outfitted



def install(base, stage, output):
    if base.resolve()==stage.resolve() or stage.is_symlink():
        raise ValueError('Use an independent staging copy')
    before = read_inventory(base)
    installed = read_inventory(stage)
    raw = (base/PACK).read_bytes()
    if sha(raw)!=before[PACK]:
        raise ValueError('Damaged base')
    text = raw.decode()
    start = text.index(PREFIX)+len(PREFIX)
    data, length = json.JSONDecoder().raw_decode(text[start:])
    if not data['cast'][ACTOR]['free/Idle']['src'].endswith('free-Idle-7c1969868465.webp'):
        raise ValueError('Expected A05 as the input')
    edits={}
    data['cast'][ACTOR],data['issueOutfits']=registry(base,output,data['cast'][ACTOR],edits)
    text = text[:start]+dumps(data)+text[start+length:]
    # Keep unrelated private registrations and plugs byte-for-byte.
    lo = text.index(' function lookout(skin){')
    hi = text.index(' function choose(p,c,plain,g,m){',lo)
    player = (ROOT/PLAYER).read_text()
    text = text[:lo]+player[player.index(' function lookout(skin){'):player.index(' function choose(p,c,plain,g,m){')]+text[hi:]
    contacts = json.JSONDecoder().raw_decode(text.split('const contacts=',1)[1])[0]
    contacts={'free/Walk':contacts['free/Walk']}
    text = script(text,CAST,'function registeredCast(data){',"'use strict';\n// The private registration adds only artwork.")
    edits[PACK] = text.replace('/* claimant contacts */{}', dumps(contacts)).encode()
    for rel, blob in edits.items():
        target = stage/rel
        if target.is_symlink() or not target.resolve().is_relative_to(stage.resolve()):
            raise ValueError(rel)
        if target.exists() and (sha(target.read_bytes())!=installed.get(rel) or
                                (base/rel).exists() and target.samefile(base/rel)):
            raise ValueError('Changed or shared file: '+rel)
        installed[rel]=sha(blob)
    edits['SHA256SUMS']=''.join(f'{v}  {k}\n' for k,v in sorted(installed.items())).encode()
    for k,v in edits.items():
        store(stage/k,v)
    print(sha(edits[PACK]),len(edits))
    

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('base','stage','output'):
        parser.add_argument(arg,type=Path)
    opt=parser.parse_args()
    install(opt.base,opt.stage,opt.output)
