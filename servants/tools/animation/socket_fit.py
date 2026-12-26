"""Calibrate a fixed prop arc once for a fitted suit. Keep the raw take and fits."""
import argparse
import json
from pathlib import Path

from grip_arcs import tune
from tracks import load_takes,LockedRig,revision
from surface import Surface


def solve(root,prior,target,actor,take,frames,out):
    q=LockedRig(root,actor)
    source=root/('edits-'+prior)/'profiles'/(actor+'.json')
    inputs=json.loads(source.read_text())
    t=load_takes(root/prior/actor)[take]
    cues,log=tune(q,Surface(q),take,t,frames,True,86)
    inputs.setdefault('socket_fit',{})[take]=dict(parent=revision(t),cues=cues)
    loc=root/('edits-'+target)/'profiles'/(actor+'.json')
    loc.parent.mkdir(parents=True,exist_ok=True)
    with loc.open('x') as f:json.dump(inputs,f,indent=1)
    out.mkdir(parents=True,exist_ok=True)
    (out/(actor+'.json')).write_text(json.dumps(log,indent=1)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('prior')
    p.add_argument('target')
    p.add_argument('out',type=Path)
    p.add_argument('take')
    p.add_argument('actor',nargs='+')
    p.add_argument('--frames',type=int,nargs='+',required=True)
    args=p.parse_args()
    for name in args.actor:solve(args.root,args.prior,args.target,name,args.take,args.frames,args.out)
