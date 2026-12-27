"""Short stick from the supplied original Vault atlas, blocks 37 to 43.

The side view suggests about 0.57 m ahead of the right grip. Endpoints
vary with foreshortening. The grip tape, diameter, colour and balance are
interpretations. Exposures are authored because the GIF is a still atlas.
No inventory binding, hit event, reach stat or animation ID is introduced.
"""
import argparse
from copy import deepcopy
from pathlib import Path
from time import monotonic
import numpy as np

from melee import generate,PROFILES
from score_v1 import score,REST,PLANT,FREE
from tracks import LockedRig,SCHEMA,create,load_takes,save_master
from counterarm import plan,apply,twist

# The far hand steadies the stick across the belt, then lets go for swings.
HOLD=(.233,.287,.899,15,86,5)
READY=(.001,.001,.019,2,4,-1,-3,2)
SUPPORT=.461
OPEN=(-.321,.282,1.024)


def settle(n,prop,body,feet,off,ms,events,brace,**extra):
    nfirst='empty' not in extra or 0 not in extra['empty']
    nlast=n-1 not in extra.get('empty',[])
    if nfirst:prop[0]=HOLD;body[0]=READY;off[0]=OPEN;brace[0]=SUPPORT
    if nlast:prop[n-1]=HOLD;body[n-1]=READY;off[n-1]=OPEN;brace[-1]=SUPPORT
    return score(n,prop,body,feet,off,ms,events,brace=brace,clearance=True,
                 arrive=[n-1],**extra)


def balance():
    # Block 37. The hands tip the far end, then roll it back to the guard.
    return settle(12,{
        1:(.233,.31,.916,21,87,5),3:(.21,.348,.97,17,84,12),
        5:(.202,.373,1.034,7,82,19),7:(.206,.354,.997,5,87,12),
        9:(.235,.31,.915,9,89,6)},
        {3:(-.006,.012,.026,5,8,-4,-11,2),5:(-.008,.012,.019,4,10,-3,-13,3),
         7:(-.002,.008,.024,4,7,1,-7,2),9:(.004,.002,.022,3,2,0,-4,0)},
        PLANT,{},[260,123,102,109,122,164,145,138,119,130,148,295],
        {3:'inspect',6:'tip',11:'ready'},[SUPPORT]*12)


def carry():
    return score(8,{
        0:(.374,.211,.801,19,-13,1),1:(.402,-.017,.787,6,-16,2),
        2:(.409,-.247,.853,-8,-18,6),3:(.387,-.196,.821,-12,-21,7),
        4:(.372,.027,.766,0,-17,5),5:(.367,.201,.801,11,-11,3),
        6:(.331,.354,.871,26,-4,4),7:(.343,.282,.84,22,-9,2)},
        gait=True,clearance=True,ms=80)


def equip():
    # The hand rises towards the back of the right shoulder first. A partial
    # shaft is readable on the third image. Shoulder socket depth is inferred.
    return settle(9,{
        0:(.334,.331,1.048,0,0,0),1:(.37,.18,1.43,0,0,0),
        2:(.376,-.052,1.534,-81,-131,6),3:(.417,-.042,1.646,-39,-145,7),
        4:(.456,.097,1.781,-21,-158,9),5:(.397,.324,1.638,26,-167,8),
        6:(.322,.484,1.325,94,-173,6),7:(.256,.398,1.066,54,68,2)},
        {0:REST,2:(-.024,.008,.031,5,-16,-4,-7,-6),4:(-.014,.016,.011,1,-11,-4,4,-3),
         6:(.012,-.005,.02,2,9,2,-1,5)},
        PLANT,{0:FREE,2:(-.352,.015,.921),4:(-.366,.025,.905),
        6:(-.374,.085,.869),7:(-.332,.199,.946)},[93,93,84,86,85,80,75,89,140],
        {2:'draw',4:'lift',8:'ready'},[0]*9,empty=[0,1])


def stow():
    return settle(8,{
        1:(.278,.44,1.258,63,70,6),2:(.412,.314,1.622,15,-160,9),
        3:(.407,.015,1.638,-39,-148,9),4:(.39,-.061,1.499,-86,-124,4),
        5:(.374,.26,1.36,0,0,0),6:(.382,.313,.974,0,0,0),7:(.344,-.019,.874,0,0,0)},
        {2:(-.018,.011,.013,2,-7,-4,2,-2),3:(-.019,.013,.025,5,-16,-4,-7,-8),
         5:(.006,.002,.021,3,1,1,-2,1),7:REST},PLANT,
        {1:(-.362,.182,.942),2:(-.356,.006,.902),5:(-.357,.029,.91),7:FREE},
        [106,93,89,98,93,89,101,143],{3:'stow',5:'release',7:'rest'},[0]*8,empty=[5,6,7])


def evade():
    return settle(8,{
        1:(.216,.393,1.029,30,67,8),2:(.117,.446,1.327,42,62,13),
        3:(.106,.441,1.378,49,68,15),4:(.156,.415,1.212,34,64,6),
        5:(.221,.407,1.032,22,78,4),6:(.249,.332,.915,17,82,4)},
        {1:(.056,-.079,.098,-5,16,-5,-3,6),2:(.063,-.154,.176,-11,20,-8,-4,9),
         3:(.061,-.148,.171,-9,23,-6,-3,11),4:(.058,-.114,.151,-6,16,-4,-2,7),
         5:(.042,-.038,.109,2,10,-2,-6,5),6:(.011,.005,.069,5,6,1,-4,2)},
        {0:PLANT,1:(.269,-.201,.152,-31,-8,*PLANT[5:]),
         2:(.221,-.408,0,0,-11,-.235,.18,.073,12,10),
         3:(.221,-.408,0,0,-11,-.235,.197,0,0,10),
         4:(.221,-.408,0,0,-11,-.235,.197,0,0,10),
         5:(.269,-.201,.152,-31,-8,-.235,.197,0,0,10),
         6:(*PLANT[:5],-.262,.092,.052,-13,5),7:PLANT},{},
        [84,79,82,87,79,78,93,120],{1:'lift',3:'block',7:'ready'},[SUPPORT]*8)


def jab():
    loaded=(.192,-.327,0,0,-14,-.196,.221,0,0,7)
    return settle(10,{
        1:(.277,.22,.908,49,39,5),2:(.318,.052,.944,46,8,7),
        3:(.327,.167,.949,12,1,14),4:(.112,.834,1.002,8,3,46),
        5:(.143,.748,.951,7,1,34),6:(.208,.552,.896,11,0,21),
        7:(.294,.349,.884,22,17,9),8:(.28,.288,.917,31,54,7)},
        {1:(.024,-.024,.079,8,-6,-4,-6,-2),2:(.051,-.128,.135,14,-19,-3,-5,-7),
         3:(.043,-.081,.22,18,-16,-2,-3,-9),
         4:(-.039,.064,.245,19,38,-4,1,19),5:(-.026,.034,.219,19,35,0,-1,16),
         6:(.011,.018,.156,16,25,4,-4,9),7:(.022,.004,.104,8,14,0,-3,5)},
        {0:PLANT,1:(.248,-.149,.093,-24,-7,*PLANT[5:]),
         2:(*loaded[:5],-.223,.08,.057,-9,4),3:loaded,5:loaded,
         6:(*loaded[:5],-.226,.163,.081,-13,4),
         7:(*loaded[:5],*PLANT[5:]),8:(.238,-.166,.082,-15,-8,*PLANT[5:]),9:PLANT},
        {1:(-.379,.23,.932),2:(-.388,.042,.98),3:(-.452,-.197,1.058),
         4:(-.353,-.548,1.227),5:(-.394,-.458,1.138),
         6:(-.402,-.316,1.017),7:(-.384,-.117,.89),8:(-.366,.157,.941)},
        [108,96,93,98,73,78,84,92,103,151],{3:'load',4:'impact',9:'ready'},[0]*10)


def overhead():
    # #43 lifts the left knee. The rear boot remains in place until the
    # weight is over the leading leg. The shaft continues past horizontal.
    rear=(.204,-.379,0,0,-12)
    land=(-.178,.256,0,0,7)
    return settle(12,{
        1:(.321,.243,.963,52,32,7),2:(.428,.093,.992,59,-27,13),
        3:(.627,-.113,1.158,64,-63,21),4:(.552,-.024,1.556,88,-94,39),
        5:(.473,.126,1.749,62,-148,42),6:(.348,.414,1.549,43,-169,38),
        7:(.189,.771,1.112,13,0,41),8:(.093,.635,.609,-21,3,36),
        9:(.23,.457,.809,4,8,18),10:(.295,.317,.902,24,39,7)},
        {1:(.016,-.012,.039,4,-9,-2,-3,-3),2:(.038,-.039,.064,6,-27,-3,-4,-13),
         3:(.065,-.107,.117,9,-38,-8,-3,-19),4:(.093,-.206,.11,3,-20,-9,1,-11),
         5:(.117,-.236,.084,-4,-6,-8,3,-1),6:(.067,-.086,.14,9,16,-7,-1,9),
         7:(-.023,.05,.253,23,38,-4,-2,17),8:(-.044,.105,.292,36,44,4,-7,22),
         9:(-.022,.053,.171,23,24,4,-4,13),10:(.004,.004,.077,9,8,2,-3,4)},
        {0:PLANT,1:PLANT,2:(.243,-.188,.086,-18,-6,*PLANT[5:]),3:(*rear,*PLANT[5:]),
         4:(*rear,-.176,.075,.146,-26,8),5:(*rear,-.074,.217,.326,-43,11),
         6:(*rear,-.129,.257,.141,-21,9),7:(*rear,*land),8:(*rear,*land),
         9:(.263,-.201,.101,-29,-8,*land),10:(*PLANT[:5],-.241,.108,.065,-15,6),11:PLANT},
        {1:(-.378,.266,1.018),3:(-.502,.113,1.018),5:(-.463,-.032,.991),
         6:(-.415,-.317,1.084),7:(-.407,-.502,1.046),8:(-.485,-.309,.973),
         9:(-.418,-.071,.893),10:(-.34,.174,.933)},
        [115,104,101,92,95,121,77,64,81,100,103,142],
        {3:'load',5:'apex',7:'impact',8:'follow-through',11:'ready'},[0]*12)


def library():
    labels=('Idle','Walk','Equip','Unequip','Dodge','Thrust','Slash')
    return {'stick/'+label:fn() for label,fn in zip(labels,
            (balance,carry,equip,stow,evade,jab,overhead),strict=True)}


def solve(masters,stage,actor):
    start=monotonic()
    q=LockedRig(masters,actor)
    bank=load_takes(masters/'collection-4'/actor)
    edits=masters/('edits-'+stage)
    data=create(edits/'baton.json',dict(schema=SCHEMA,actions=library()))
    profile=create(edits/'profiles'/(actor+'.json'),dict(
        schema=SCHEMA,actor=actor,controls=PROFILES[actor],overrides={}))
    if data['schema']!=SCHEMA or profile['schema']!=SCHEMA or profile['actor']!=actor:
        raise ValueError('Mismatched baton profile')
    tracks={}
    ids=list(library())
    for k,row in data['actions'].items():
        cue=deepcopy(row)
        for field,values in profile['overrides'].get(k,{}).items():
            if field not in ('body','other','implement','ankles','poles'):
                raise ValueError('Invalid override')
            for i,v in values.items():
                if field=='poles':cue.setdefault('poles',{})[i]=v
                else:cue[field][int(i)]=v
        take=generate(q,bank,k,cue,profile['controls'])
        if cue.get('ease'):
            left=plan(q,take)
            right=twist(q,take)
            for i,angle in profile.get('pole_angles',{}).get(k,{}).items():left[int(i)]=angle
            take=apply(take,left,right)
        take.source='Short stick study from original block '+str(37+ids.index(k))
        for i,r in enumerate(take.meta):
            if r['prop'] and 'grip' not in r['points']:raise ValueError('Missing contact')
            if 'mount' in r['points']:
                a,b=(np.array(r['points'][v]) for v in ('grip','mount'))
                if abs(np.linalg.norm(a-b)-cue['brace'][i])>1.e-6:raise ValueError('Brace slipped')
        tracks[k]=take
    guard=tracks['stick/Idle'].pose[0]
    for k,t in tracks.items():
        for i in ([0] if k.endswith('Unequip') else [-1] if k.endswith('Equip') else
                  [] if k.endswith('Walk') else [0,-1]):
            if np.max(abs(guard-t.pose[i]))>1.e-6:raise ValueError('Guard seam '+k)
    folder=masters/stage/actor
    folder.mkdir(exist_ok=True,parents=True)
    save_master(q,folder,{},tracks,profile,tracks,{},start)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('masters',type=Path)
    p.add_argument('stage')
    p.add_argument('actors',nargs='+')
    args=p.parse_args()
    for name in args.actors:solve(args.masters,args.stage,name)
