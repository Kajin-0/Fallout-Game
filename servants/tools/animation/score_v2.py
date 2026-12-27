"""Knife guards and right-leading attacks from the original multi-view poses.

All curves operate on the existing metric body controls. Source joint
triangulation is a guide to the key poses. The two foot plants and arm reach
limits take precedence over discrepancies between views of the original.
"""
from copy import deepcopy

import numpy as np
from score_v1 import curve,library as first,score

GUARD=(-.018,-.126,.093,7,1,0,-3,4)
STANCE=(.249,-.044,0,0,2,-.234,-.196,0,0,12)
READY=(.308,.236,.866,46,-8,7)
LEFT=(-.367,-.182,.821)
PLANTED=(.324,-.088,0,0,4,-.103,-.361,0,0,29)


def attack_step(n,phase,shift=0):
    # Let the back foot open while the right is still loaded. Keep that
    # back heel down as the right changes direction and plants for impact.
    front=list(PLANTED)
    front[0]+=shift
    front[5]+=shift
    other=(*STANCE[:5],*front[5:])
    return {0:STANCE,
            1:(*STANCE[:5],-.173+shift*.5,-.261,.061,-14,21),
            2:other,phase-1:tuple(front),phase+2:tuple(front),
            n-3:other,n-2:(*STANCE[:5],-.186+shift*.5,-.263,.058,-13,19),n-1:STANCE}


def thrust():
    feet=attack_step(10,4)
    # Right heel roll during the load, toe pressure during the return.
    feet[2]=(.285,-.059,.031,-7,4,*PLANTED[5:])
    feet[6]=(.297,-.074,.029,-9,4,*PLANTED[5:])
    return score(10,{
        0:READY,1:(.336,.177,.869,43,-11,11),2:(.338,-.039,.928,31,3,14),
        3:(.304,.369,.896,18,0,24),4:(.152,.721,1.067,7,4,53),
        5:(.251,.374,.949,10,-3,34),6:(.302,.117,.913,26,-5,18),
        7:(.319,.172,.876,42,-9,8),9:READY},
        {0:GUARD,1:(-.028,-.138,.124,8,-8,-2,-5,-1),
         2:(.021,-.164,.154,17,-24,-2,-5,-13),
         3:(.059,-.118,.209,24,15,2,-2,11),
         4:(.12,-.24,.277,17,32,6,0,24),
         5:(.094,-.174,.229,23,22,4,-1,18),
         6:(.032,-.144,.166,15,-4,1,-3,8),7:GUARD,9:GUARD},
        feet=feet,off={0:LEFT,1:(-.407,-.038,.83),2:(-.467,-.155,.908),
                       3:(-.421,-.454,1.025),4:(-.231,-.807,1.1),
                       5:(-.359,-.462,.981),6:(-.386,-.213,.867),8:LEFT},
        ms=[104,91,101,67,68,75,88,98,107,147],
        events={2:'load',4:'impact',9:'ready'},arrive=[9])


def slash():
    feet=attack_step(12,5,-.08)
    feet[3]=(.251,-.056,.038,-6,3,*feet[2][5:])
    feet[8]=(.248,-.086,.031,-9,3,*feet[2][5:])
    return score(12,{
        0:READY,1:(.293,.184,.993,74,3,10),2:(.116,.276,1.061,53,37,8),
        3:(-.069,.332,1.223,39,49,2),4:(.062,.523,1.205,21,22,12),
        5:(.356,.559,.991,4,-26,17),6:(.672,.253,.876,-11,-57,21),
        7:(.552,-.219,.882,-25,-98,23),8:(.451,-.223,.921,-17,-60,16),
        9:(.361,.05,.872,21,-28,9),11:READY},
        {0:GUARD,1:(-.037,-.133,.119,11,9,-3,-3,2),
         2:(-.033,-.159,.141,12,29,-4,-4,14),
         3:(-.037,-.186,.182,17,45,-8,-3,23),
         4:(.004,-.179,.235,21,36,-2,-2,22),
         5:(.011,-.224,.287,22,12,3,0,11),
         6:(.038,-.192,.259,25,-21,11,-7,-11),
         7:(.034,-.167,.196,16,-36,7,-5,-17),
         8:(.026,-.157,.149,11,-21,2,-6,-8),
         9:(-.014,-.13,.096,6,-7,-2,-3,-3),11:GUARD},
        feet=feet,off={0:LEFT,2:(-.424,-.312,.918),3:(-.43,-.53,1.006),
                       4:(-.391,-.702,1.022),5:(-.46,-.606,.802),
                       6:(-.581,-.18,.839),7:(-.451,.079,.892),
                       8:(-.415,-.014,.861),10:LEFT},
        ms=[110,85,84,93,62,58,64,75,91,100,114,138],
        events={3:'load',5:'impact',7:'follow-through',11:'ready'},arrive=[11])


def seated(row,i):
    for field,v in [('implement',READY),('other',LEFT),('body',GUARD),('ankles',STANCE)]:
        row[field][i]=list(v)
    if i:row['arrive']=[(len(row['ms'])+i)%len(row['ms'])]


def library():
    data=first()
    data['knife/Thrust']=thrust()
    data['knife/Slash']=slash()
    draw=data['knife/Equip']
    draw['body']=curve({0:draw['body'][0],1:draw['body'][1],
                      3:(-.009,-.092,.082,9,7,-1,-5,6),4:GUARD},5).tolist()
    draw['ankles']=[draw['ankles'][0],list((.297,0,0,0,0,-.252,-.113,.063,-16,9)),
                    list((.297,0,0,0,0,*STANCE[5:])),list((.266,-.022,.032,-7,1,*STANCE[5:])),list(STANCE)]
    draw['other']=curve({0:draw['other'][0],2:(-.381,-.113,.882),4:LEFT},5).tolist()
    draw['implement'][3]=[.341,.146,.879,43,-11,9]
    seated(draw,-1)
    stow=data['knife/Unequip']
    for key in ('ankles','body','other','implement'):
        stow[key]=deepcopy(draw[key][::-1])
    idle=data['knife/Idle']
    idle['ankles']=[list(STANCE) for i in range(12)]
    idle['body']=curve({0:GUARD,1:(-.026,-.132,.102,9,-2,-2,-10,2),
         3:(-.033,-.078,.061,5,11,-3,-4,7),5:(-.039,-.086,.049,0,10,-5,7,6),
         7:(-.04,-.07,.061,6,9,-4,-4,5),9:(-.011,-.118,.09,8,4,0,-5,3),11:GUARD},12).tolist()
    idle['other']=curve({0:LEFT,2:(-.358,-.195,.88),4:(-.385,-.421,1.051),
                       5:(-.39,-.46,1.033),7:(-.402,-.405,1.012),
                       9:(-.371,-.226,.866),11:LEFT},12).tolist()
    idle['implement'][1]=[.319,-.01,.788,-13,-12,0]
    idle['implement'][2]=[.346,.199,.836,2,-19,2]
    idle['implement'][10]=[.316,.221,.863,402,-10,8]
    seated(idle,0)
    seated(idle,-1)
    dodge=data['knife/Dodge']
    for i in range(9):
        step=1-min(1,max(0,(i-2)/4))
        orig=np.array(dodge['ankles'][i])
        orig[:5]=STANCE[:5]
        if not step:orig[5:]=STANCE[5:]
        else:orig[6]-=.196
        dodge['ankles'][i]=orig.tolist()
        dodge['body'][i][1]-=.112
        dodge['body'][i][2]+=.06
    seated(dodge,-1)
    return data
