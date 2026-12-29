"""Additional project-backed branches of authenticated classic actions.

The cited strip is an order or family analogue. It does not establish
another command, animation clock, shot elevation or armed running angle.
Always keep the original branching logic and complete project key order.
"""
import argparse
import json
from pathlib import Path
from types import SimpleNamespace
from tracks import load_takes,revision
from native_transfer import BLOCKS,Woman,produce,project_records
from sockets import Equipped,samples,build

# male and female comparison strips, respectively
ANALOGUE={
    'free/Run':(11,11),'free/Throw':(10,10),'free/Hit1':(6,6),
    'pistol/High':(64,59),'pistol/Low':(65,60),'pistol/Fire':(66,61),
    'pistol/Idle':(59,54),'pistol/Equip':(61,56),'pistol/Unequip':(62,57),
    'smg10/Fire':(75,70),'huntingRifle/Fire':(84,79),
    'huntingRifle/Single':(83,78),'huntingRifle/Idle':(76,71),
    'free/Survey':(0,0),'spear/Cast':(58,53),'spear/Ready':(51,46),
    'spear/Near':(56,51),'spear/Low':(56,51),
    'huntingRifle/Draw':(78,73),'huntingRifle/FireHigh':(84,79),
    'huntingRifle/RaiseHigh':(81,74),'smg10/SnapHigh':(74,69),
    'smg10/Snap':(74,69),'smg10/Inspect':(67,62),
    'smg10/RaiseHigh':(72,67),'smg10/FireHigh':(75,70),
}
for f in ('pistol','huntingRifle','smg10','spear'):
    ANALOGUE[f+'/Run']=(11,11)
for f in ('pistol','huntingRifle','smg10','spear','knife','heavy','rocketLauncher','minigun'):
    ANALOGUE[f+'/React']=(6,6)


def library(root,prior,rotary):
    # In this standalone tool only, include the accepted high-shot and
    # injury records in the prior library's revision-checked lookup.
    for k,(_,female) in ANALOGUE.items():
        BLOCKS[k]=female
    bank=project_records(root,prior,rotary)
    entries=rotary.parent/'maghit01/Vault'
    k='minigun/React'
    take=load_takes(entries)[k]
    meta=json.loads((entries/'manifest.json').read_bytes())['entries'][k]
    if revision(take)!=meta['revision']:raise ValueError('Minigun impact provenance')
    bank[0][k]=take;bank[1][k]=meta['clock'];bank[2][k]='maghit01'
    return bank


def run(o):
    if o.actor=='VaultFemale':
        raise ValueError('Use issue_pose and issue_actions with sheet 133')
    bank=library(o.root,o.prior,o.rotary)
    refs=json.loads(o.reference.read_bytes())['blocks']
    a=SimpleNamespace(**vars(o),pilot=False,guides=[o.masters])
    native=o.actor in ('VaultFemale','Workwear')
    if native:
        w=Woman(o.root,o.actor=='Workwear')
    else:
        w=Equipped(o.root,o.display,o.game,o.actor)
    for k in o.keys:
        male,female=ANALOGUE[k]
        ref='133-'+str(female) if o.actor in ('VaultFemale','Workwear','PrimitiveFemale') else '142-'+str(male)
        grid={**refs[ref],'cols':len(bank[0][k])}
        if native:
            produce(w,bank,a.folder,a.masters,k,{ref:grid},False)
        else:
            build(a,w,k,bank,{ref:grid},reference=ref,provider=samples)
    (w.q if native else w.actor).assert_intact()


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for attr in ('root','prior','rotary','display','game','reference','folder','masters'):
        p.add_argument(attr,type=Path)
    p.add_argument('actor',choices=['Primitive','LongHair','VaultFemale','PrimitiveFemale','Workwear'])
    p.add_argument('keys',nargs='+',choices=list(ANALOGUE))
    run(p.parse_args())
