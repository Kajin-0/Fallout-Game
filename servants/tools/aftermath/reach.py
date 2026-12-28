"""Use the city fighter's own arm span for the exposed unarmed contact.

The supplied profiles show a strike along the facing at shoulder level.
Change only the striking chain on the exposed project contact. The parent
motion, cloth, head and camera stay with the registered city display.
"""
import argparse
import json
from pathlib import Path
import numpy as np

from city_profiles import PROFILE, SHEETS, build, inputs
from residents import profile
from sockets import HAND
from native_transfer import project_records, two
from tracks import digest, file_hash
from rig import unit


def punch(a,body,key,records,grid):
    u=body.params
    start,mid,end=11,12,14
    h=u[end]+unit(u[end]-u[mid])*HAND[body.label]
    span=np.linalg.norm(u[mid]-u[start])+np.linalg.norm(h-u[mid])
    def anchor(m,i,pt):
        return m[i,:3,:3]@pt+m[i,:3,3]
    for i,rest,p,r,row in inputs(a,body,key,records,grid):
        if i==4:
            _,_,m,_=body.fit(key,p,r,rest,row)
            p=p.copy()
            shoulder=anchor(m,start,u[start])
            elbow=anchor(m,mid,u[mid])
            fist=anchor(m,mid,h)
            # The original NE view foreshortens the striking arm while
            # the NW and E views expose it. Set the reach along the NE
            # projection axis with a slight lift, retaining the elbow pole
            # and a shallow bend. This is one discrete exposure.
            goal=shoulder+span*.978*unit(np.array([-1/np.sqrt(3),1,.055]))
            joint,target=two(shoulder,elbow,fist,goal)
            p[mid]=p[start]+joint-shoulder
            p[end]=p[mid]+target-joint
        yield i,rest,p,r,row


def make(a):
    controls=project_records(a.root,a.prior,a.rotary)
    refs=json.loads(a.blocks.read_bytes())['blocks']
    for actor in a.actors:
        body=profile(a.root,a.display,a.game,actor)
        body.reg=digest([body.reg,file_hash(Path(__file__)),HAND[actor]])
        build(a,body,'free/Punch',controls,refs,
              reference=f"{SHEETS[actor]}-{PROFILE[actor]['free/Punch']}",provider=punch)
        body.actor.assert_intact()
        def load(path):
            with np.load(path/actor/'free-Punch.npz') as archive:
                return archive['pose'],archive['head']
        old,head=load(a.control)
        new,second=load(a.masters)
        ids=np.ones(old.shape[:2],dtype=bool)
        ids[4,11:13]=False
        if not (np.array_equal(head,second) and np.array_equal(old[ids],new[ids])):
            raise ValueError('Correction escaped the contact chain')
        if np.array_equal(old[~ids],new[~ids]):
            raise ValueError('No contact change')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('root','prior','rotary','female','blocks','display','game','control','folder','masters'):
        parser.add_argument(name,type=Path)
    parser.add_argument('actors',nargs='+',choices=tuple(HAND))
    parser.set_defaults(pilot=False)
    make(parser.parse_args())
