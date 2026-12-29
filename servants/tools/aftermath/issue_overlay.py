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
    records = data['cast'][ACTOR]
    page = json.loads((output/'issue.json').read_bytes())
    records.update(gesture(page))
    atlas = page['atlas']
    payload = (output/atlas['file']).read_bytes()
    if sha(payload)!=atlas['sha256']:
        raise ValueError('Unverified gesture')
    edits = {'servants/'+records['free/Idle']['src']:payload}
    text = text[:start]+dumps(data)+text[start+length:]
    # Keep unrelated private registrations and plugs byte-for-byte.
    lo = text.index(' function lookout(skin){')
    hi = text.index(' function choose(p,c,plain,g,m){',lo)
    player = (ROOT/PLAYER).read_text()
    text = text[:lo]+player[player.index(' function lookout(skin){'):player.index(' function choose(p,c,plain,g,m){')]+text[hi:]
    contacts = json.JSONDecoder().raw_decode(text.split('const contacts=',1)[1])[0]
    fittings = json.JSONDecoder().raw_decode(text.split('const fittings=',1)[1])[0]
    text = script(text,CAST,'function registeredCast(data){',"'use strict';\n// The private registration adds only artwork.")
    edits[PACK] = text.replace('/* claimant contacts */{}', dumps(contacts)).replace('/* claimant fittings */{}', dumps(fittings)).encode()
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
