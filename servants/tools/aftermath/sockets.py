"""Transfer the shared Vault library in registered city and native female axes.

Never infer a clothing change from a weapon or give an NPC an item. Produce
six-facing plates, grip residuals, discrete timing and projected sockets.
Use the local actor strip first. A Vault reference is a transfer, not a
claim that the actor has every item in the deployed game.
"""
import argparse
import json
from pathlib import Path
import numpy as np

from residents import Display
from city_profiles import Resident, SHEETS, PROFILE, inputs, build
from native_transfer import aligned, two, shift, project_records, BLOCKS, prop_model
from catalog import VAULT
from rig import unit
from tracks import digest, file_hash
from rigid_source import fingerprint

MALE={key:j for j,(_,key) in VAULT.items()}
for family,start,actions in [
    ('heavy',85,'Idle Walk Equip Unequip Dodge Raise Lower Single Burst Flame'),
    ('minigun',95,'Idle Walk Equip Unequip Dodge Raise Lower Burst'),
    ('rocketLauncher',103,'Idle Walk Equip Unequip Dodge Raise Lower Launch')]:
    for j,key in enumerate(actions.split()):
        MALE[family+'/'+key]=start+j

# Forearm-end to palm center on each display proxy, in metres. The city
# anatomy has a single palm rigidly parented to the elbow segment.
HAND={'LongHair':.085,'Primitive':.078,'PrimitiveFemale':.071}
ARMS=((6,7,13),(11,12,14))


class Equipped(Resident):
    def __init__(self,root,display,game,actor):
        super().__init__(root.parent,actor,model=Display(root,display,game,actor))
        self.reg=digest([self.reg,file_hash(Path(__file__)),HAND[actor]])
        self.length=HAND[actor]

    def grip(self,p,r,row):
        # The right hand owns the original prop rotation. Intersect the
        # left/right reach volumes before solving either elbow. Never scale
        # an arm or shorten a weapon to bring the other hand to its socket.
        natural=[p[hand]+unit(p[hand]-p[elbow])*self.length for _,elbow,hand in ARMS]
        self.start=natural[1].copy()
        point=row.get('points',{}).get('support')
        pos=self.start.copy()
        anchors=ARMS
        if self.family=='spear':
            # A shorter forearm can put the tip below the floor on return.
            # Use the same sole plane as the final skin, then lift via the
            # original elbow pole. Leave the shaft angle and length alone.
            axis=np.asarray(row['prop'])[3:].reshape(3,3)
            raw=np.stack([shift(x,turn,base) for x,turn,base in zip(p,r,self.params)])
            plane=self.evaluate(raw)[:,2].min()
            tip=(prop_model(self.family)[0]@axis.T)[:,2].min()+pos[2]
            pos[2]+=max(0.,plane-tip)
        if point is None:
            if np.array_equal(pos,self.start):
                return pos,None
            offsets=[np.zeros(3)]
            anchors=ARMS[1:]
            natural=natural[1:]
        else:
            offsets=[np.array(point)-np.array(row['prop'])[:3],np.zeros(3)]
        for _ in range(12):
            for (base,elbow,_),end,delta in zip(anchors,natural,offsets,strict=True):
                _,reach=two(p[base],p[elbow],end,pos+delta)
                pos=reach-delta
        miss=0.
        for (base,elbow,hand),end,delta in zip(anchors,natural,offsets,strict=True):
            e,h=two(p[base],p[elbow],end,pos+delta)
            r[base]=aligned(r[base],self.params[elbow]-self.params[base],e-p[base])
            r[elbow]=aligned(r[elbow],self.params[hand]-self.params[elbow],h-e)
            p[elbow]=e
            p[hand]=e+r[elbow]@(self.params[hand]-self.params[elbow])
            contact=p[hand]+unit(p[hand]-e)*self.length
            miss=max(miss,float(np.linalg.norm(contact-pos-delta)))
        return pos,miss

    def fit(self,key,points,axes,oldroot,row):
        if key.startswith('smg10/'):
            from shared_smg import presentation
            row=presentation(key,row)
        if key.startswith(('pistol/', 'pistol223/', 'plasmaPistol/')):
            from shared_pistol import presentation
            row=presentation(key,row)
        self.family=key.split('/')[0]
        v,prop,m,proof=super().fit(key,points,axes,oldroot,row)
        if prop is not None:
            raw=np.array(row['prop'])
            body=prop_model(key.split('/')[0])[0]
            anchor=prop[0][0]-body[0]@raw[3:].reshape(3,3).T
            if self.family == 'smg10':
                from shared_smg import resident_grasp
                m = resident_grasp(m, self.params, anchor, raw[3:].reshape(3,3))
                v = self.evaluate(m)
            markers={'grip':anchor.tolist()}
            for name in ('tip','muzzle','butt','support','mount'):
                pt=row.get('points',{}).get(name)
                if pt is not None:
                    markers[name]=(np.array(pt)-raw[:3]+anchor).tolist()
            proof.update(sockets=markers,prop_floor=float(prop[0][:,2].min()),
                         hand_shift_m=float(np.linalg.norm(anchor-self.start-[0,0,proof['offset']])),
                         geometry=fingerprint(body))
        return v,prop,m,proof


def samples(a,c,k,records,grid):
    if c.label=='PrimitiveFemale':
        stem=Path('VaultFemale')/(k.replace('/','-')+'.npz')
        a.female=next(bank for bank in a.guides if (bank/stem).exists())
    yield from inputs(a,c,k,records,grid)


def block(actor,key):
    if key in ('free/Idle','free/Walk'):
        return str(SHEETS[actor])+('-0' if key=='free/Idle' else '-1')
    if key in PROFILE[actor]:
        return str(SHEETS[actor])+'-'+str(PROFILE[actor][key])
    if actor=='PrimitiveFemale':
        return '133-'+str(BLOCKS[key])
    return '142-'+str(MALE[key])


def run(a):
    refs=json.loads(a.reference.read_bytes())['blocks']
    bank=project_records(a.root,a.prior,a.rotary)
    for actor in a.actors:
        c=Equipped(a.root,a.display,a.game,actor)
        for key in a.keys:
            if key not in bank[0] or key not in BLOCKS:
                raise ValueError('Missing supplied motion '+key)
            build(a,c,key,bank,refs,reference=block(actor,key),provider=samples)
        c.actor.assert_intact()


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for tag in ('root','folder','masters','display','game','prior','rotary','reference'):
        p.add_argument(tag,type=Path)
    p.add_argument('--guides',type=Path,nargs='+',required=True)
    p.add_argument('--actors',nargs='+',choices=list(SHEETS),required=True)
    p.add_argument('--keys',nargs='+',required=True)
    p.add_argument('--pilot',action='store_true')
    run(p.parse_args())
