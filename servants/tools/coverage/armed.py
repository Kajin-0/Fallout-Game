"""Stow, armed evasion and single shot, solved on the worker and powered rig.

Separate source blocks have different held cells even for the same tool.
143 is an armored analogue for ordering only. The deployed suit supplies
rest axes, first/last poses, wrists, elevation and collision surfaces.
"""
from pathlib import Path
from copy import deepcopy
import argparse

import stowing, defence, weapon_draw, single_shot
from tracks import LockedRig,load_takes,revision,write_takes,encode

MARKS={
    'T51b':{'spear/Unequip':(143,48,10),'spear/Dodge':(143,49,11),
            'pistol/Unequip':(143,55,11),'pistol/Dodge':(143,56,8),
            'smg10/Unequip':(143,63,6),'smg10/Dodge':(143,64,8),
            'smg10/Snap':(143,67,5),'huntingRifle/Unequip':(143,72,9),
            'huntingRifle/Dodge':(143,73,8)},
    'Peasant':{'huntingRifle/Unequip':(139,33,10),'smg10/Unequip':(140,32,6),
               'smg10/Dodge':(140,33,7),'smg10/Snap':(140,36,5)}}
FITTED={'T51b':dict(space=.079,reach=.033,chest=.80,roll=3.8,elbow=.742),
        'Peasant':dict(space=.024,reach=.02,chest=.92,roll=1.,elbow=.46)}


def selection(row,columns):
    for k,v in row.items():
        if isinstance(v,list):
            row[k]=[deepcopy(v[i]) for i in columns]


def controls(actor,key,n):
    if key.endswith('Unequip'):
        row=stowing.score()[key]
        if key=='smg10/Unequip':
            selection(row,[0,1,7,8,8,9])
            row['hold'][1]=[.327,.031,.879,-55,5]
            row['hold'][2]=[.307,-.019,1.02,-68,1]
            row['hold'][3]=[.304,-.055,1.051,-70,0]
            row['hold'][4]=[.319,-.08,.981,-70,0]
            row.update(disappear=2,events={'0':'carry','1':'stow','5':'unarmed'})
        if key=='pistol/Unequip':
            selection(row,[*range(9),8,9])
            row['hold'][9]=[.348,-.098,.952,-70,0]
            row['events']['10']=row['events'].pop('9')
        if n==10:
            selection(row,[*range(7),6,7,8])
            row['hold'][7]=[.371,.371,1.19,0,0]
            row['events']['9']=row['events'].pop('8')
        solver=stowing.stow
    elif key.endswith('Dodge'):
        row=defence.evade()[key]
        if key in ('pistol/Dodge','smg10/Dodge'):
            selection(row,[0,1,2,3,4,5,7,8] if n==8 else [0,1,2,3,5,7,8])
            row['events'][str(n-1)]=row['events'].pop('8')
        solver=defence.dodge
    else:
        row=weapon_draw.score()[key]
        row['origin']=actor+' one shot'
        solver=weapon_draw.perform
    if actor=='T51b':
        for channel in ('hold','off'):
            data=row[channel]
            for p in (data.values() if isinstance(data,dict) else data):
                p[2]+=.102 if p[2]<1.4 else .068
        for p in row.get('body',[]):p[2]*=.83
    assert len(row['ms'])==n
    return solver,row


def build(root,folder,actor):
    q=LockedRig(root,actor)
    bank=load_takes(root/('heavy-v5' if actor=='T51b' else 'actions-v5')/actor)
    result={};records={}
    for key,(sheet,index,n) in MARKS[actor].items():
        solver,row=controls(actor,key,n)
        profile=FITTED[actor]
        take=solver(q,bank,key,row,profile)
        def keep(k,t):
            assert len(t)==n
            t.source=actor+' '+k+' from '+str(sheet)+'-'+str(index)
            result[k]=t
            records[k]=dict(mode='fitted',revision=revision(t),original=[sheet,index],
                clock=dict(ms=row['ms'],events=row['events'],reference_ms=None),
                score=row,profile=profile)
            print(actor,k,len(t),flush=True)
        keep(key,take)
        if actor=='T51b' and key=='smg10/Snap':
            # Apply the elevation difference already present in the same rig.
            high=single_shot.solve(q,take,bank['smg10/Fire'],bank['smg10/FireHigh'],profile)
            keep('smg10/SnapHigh',high)
    path=folder/actor
    if path.exists():raise FileExistsError(path)
    write_takes(path,result)
    (path/'manifest.json').write_text(encode(dict(actor=actor,entries=records))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out'):p.add_argument(k,type=Path)
    a=p.parse_args()
    for name in MARKS:build(a.root,a.out,name)
