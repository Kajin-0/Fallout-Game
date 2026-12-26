"""Body clearance and tool leverage for both two-handed strikes."""
from score_v2 import library as parent
from score_v1 import score,MAUL,REST,PLANT,GUARD


def thrust():
    # Block 49. The right boot drives forward. The rear heel rolls up.
    # Both hands slide towards the head to present the striking face.
    forward=(.206,.153,0,0,3)
    rear=(-.195,-.704,.131,-49,21)
    return score(9,{
        0:MAUL,1:(-.21,.242,.99,13,-49,1),2:(-.139,.359,1.052,4,-19,2),
        3:(-.023,.523,1.067,8,-4,1),4:(-.017,.541,1.05,6,-3,1),
        5:(-.033,.511,1.072,8,-6,2),6:(-.124,.407,1.1,8,-28,2),
        7:(-.194,.325,1.046,14,-56,2),8:MAUL},
        {0:GUARD,1:(.048,-.149,.126,12,13,-5,-7,4),
         2:(.053,-.189,.207,21,29,0,-6,16),3:(.086,-.251,.283,29,33,7,2,26),
         4:(.083,-.233,.297,28,34,6,-1,27),5:(.069,-.242,.273,28,31,6,0,26),
         6:(.041,-.157,.185,15,22,5,-6,15),7:(.019,-.037,.112,9,13,1,-4,6),8:REST},
        feet={0:PLANT,1:(*PLANT[:5],-.213,-.379,.117,-37,16),
              2:(.24,.104,.054,2,4,*rear),3:(*forward,*rear),5:(*forward,*rear),
              6:(*forward,-.226,-.424,.071,-24,17),
              7:(.255,.083,.042,-7,5,*PLANT[5:]),8:PLANT},
        ms=[124,111,91,90,87,110,119,128,159],events={1:'load',3:'impact',8:'ready'},
        choke=[0,.032,.168,.291,.31,.283,.169,.054,0],
        spacing=[.401,.373,.326,.281,.276,.283,.339,.36,.401],
        avoid=True,arrive=[8])


def library():
    clips=parent()
    clips['hammer/Thrust']=thrust()
    # The same ready position must use the same elbow branch on arrival
    # from every take. Lift the haft clear of the rear pauldron first.
    for k,row in clips.items():
        if not k.startswith('hammer/'):continue
        row['avoid']=True
        if k in ['hammer/Equip','hammer/Slash','hammer/Idle','hammer/Dodge']:
            row['arrive']=[len(row['ms'])-1]
    clips['hammer/Equip']['implement'][0][:3]=[-.328,-.193,1.53]
    clips['hammer/Idle']['implement'][16][:3]=[-.229,.349,.926]
    clips['hammer/Idle']['implement'][17]=list(MAUL)
    clips['hammer/Thrust']['body'][0]=list(REST)
    clips['hammer/Dodge']['body'][0]=list(GUARD)
    return clips
