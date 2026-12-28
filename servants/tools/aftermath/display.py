"""Seal an independently reproduced city registration for motion transfer.

Run after extract_city.py and atlas_city.py bake with the same private
display directory as both O and current working directory. Only byte-exact
sheets and identical native actor frame tables may receive a seal.
"""
import argparse
import hashlib
import json
from pathlib import Path


def sha(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()


def verify(game, display):
    text=(game/'engine/city-data.js').read_text()
    data=json.JSONDecoder().raw_decode(text.split('const cityFrames=',1)[1])[0]
    result={}
    for actor in ('PrimitiveMale','LongHairJacket','PrimitiveFemale'):
        rel=Path('art/city')/(actor+'.webp')
        base=sha(game/rel)
        actual=sha(display/rel)
        keys=json.loads((display/(actor+'-keys.json')).read_bytes())
        if actual!=base or keys!=data[actor] or (game/rel).samefile(display/rel):
            raise ValueError('Reconstruct and compare a separate display copy of '+actor)
        if not all(len(row)==6 for frames in keys.values() for row in frames):
            raise ValueError('Incomplete facings for '+actor)
        result[actor]=dict(output=actual,accepted=base,byteEqual=True,tableEqual=True,
                           views=sum(len(v)*6 for v in keys.values()),
                           mesh=sha(display/(actor+'.npz')),albedo=sha(display/(actor+'.image')))
    return result


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('game',type=Path)
    args.add_argument('display',type=Path)
    a=args.parse_args()
    game,display=a.game.resolve(),a.display.resolve()
    if display.is_relative_to(game.parent):
        raise ValueError('Use an isolated private output directory')
    report=verify(game,display)
    with (display/'match.json').open('x') as out:
        json.dump(report,out,indent=1)
