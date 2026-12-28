"""Compact, directed tests for the defects seen on the keeper route."""
from common import *
def group(reason,probes,n,manual=(),channel='walk'):
    return dict(channel=channel,reason=reason,probes=probes,n=n,manual=manual)
def seed(work):
    cfg=read('seed.json')
    cfg['body'].update(thigh=.45,shin=.46,hip=.987)
    cfg['walk'].update(lean=4.3,lift=.072,swingY=-.064,passRoll=-12,armBack=14,swing=15,
                        rollHeel=20,rollToe=-49,width=.107,lag=.074,drop=.054,yaw=17,trail=-.351)
    cfg['neutral'].update(pole=.42)
    cfg['blue'].update(capInset=.027)
    save(work/'fit-start.json',cfg)
    plan=read(work/'search.json');plan.update(groups=[
      group('keeper side stance and blue knees',dict(spread=(.246,.29),stagger=(-.082,-.027),turnout=(5,20),pole=(.23,.65)),11,
        [dict(spread=.27,stagger=-.04,turnout=10,pole=.31)],'neutral'),
      group('idle elbow clearance',dict(lean=(1.5,6),armBack=(12,22),armOut=(14,22),elbow=(20,34)),8,channel='neutral'),
      group('profile too far forward',dict(lean=(1.5,7),hipBias=(-.085,.02)),7),
      group('shoulder and hip rotation',dict(yaw=(8,25),twist=(3,21),clavicle=(0,4)),7),
      group('short arm swing',dict(armBack=(8,24),swing=(10,27),delay=(-.0625,.11),armOut=(8,16)),9),
      group('separation and stance depth',dict(lag=(-.017,.136),width=(.078,.137),sway=(.018,.052)),9),
      group('marching knee at pass',dict(lift=(.031,.10),passRoll=(-26,-4),swingY=(-.228,.03)),9,
         [dict(lift=.04,passRoll=-15,swingY=-.16)]),
      group('weak trailing leg silhouette',dict(trail=(-.52,-.25),rollToe=(-56,-29),rollHeel=(6,26)),7),
      group('weight transfer into bent knee',dict(drop=(.022,.095),sway=(.011,.059)),6)])
    save(work/'fit-plan.json',plan)
if __name__=='__main__':seed(Path(sys.argv[1]))

def release(work):
    # Fit 1 swung the leading foot almost completely through by 80 ms, then
    # held it aloft. Check a smoother path and a smaller arm lead at contact.
    cfg=read(work/'fit1/best.json')
    cfg['body'].update(hip=.991,thigh=.451,shin=.462)
    cfg['armor'].update(shoeOut=.012)
    cfg['neutral'].update(spread=.294,armBack=15,lean=2.8,armOut=19.5,pole=.36)
    cfg['walk'].update(width=.111,drop=.047,lag=.088,hipBias=-.044,rollToe=-55,rollHeel=25,
          quietToe=-36,quietHeel=11,swingY=-.14,lift=.078,passRoll=-18,passTime=.44,trailFollow=.18,
          passVel=.0043,trailRoll=-33,swingArc=.017,dorsal=0,rock=.034,pitchCycle=3,travelYaw=.6,pole=.19)
    save(work/'release-start.json',cfg)
    plan=read(work/'search.json');plan.update(groups=[
      group('neutral shoulder and foot alignment',dict(spread=(.277,.31),footAdvance=(-.018,.042),pole=(.17,.68),stagger=(-.078,-.026)),13,channel='neutral'),
      group('stance and glove relaxation',dict(lean=(1,4.7),armBack=(10,20),armOut=(16,22),elbow=(19,31)),11,channel='neutral'),
      group('swing reaches too early in the side view',dict(passTime=(.25,.65),passVel=(.003,.0055),dorsal=(-7,7),swingArc=(0,.04)),9),
      group('diagonal collapse at strike',dict(rollHeel=(12,27),rollToe=(-59,-39),drop=(.018,.065),yaw=(12,30)),11),
      group('diagonal weight and head on approach',dict(pitchCycle=(-2,6),travelYaw=(-.5,1),rock=(-.02,.081),hipBias=(-.066,.002)),11),
      group('step reach and calf passage',dict(lag=(.048,.154),width=(.088,.125),pole=(.108,.30),sway=(.009,.042)),11),
      group('rear foot drags',dict(trail=(-.477,-.248),trailRoll=(-49,-22),trailFollow=(.02,.34),swingY=(-.211,-.091)),8),
      group('arm clearance at full extension',dict(armOut=(9,17),armBack=(7,19),swing=(12,25),twist=(9,21),delay=(-.055,.07)),9)])
    save(work/'release-plan.json',plan)

def sleeves(work):
    cfg=read(work/'quiet.json')
    cfg['blue'].update(capInset=.021,sleeve=.981,gusset=.037)
    cfg['armor'].update(shoeOut=.027)
    cfg['walk'].update(pressureOffset=.0135)
    save(work/'sleeves-start.json',cfg)
    plan=read(work/'search.json')
    plan.update(preserveStance=True,groups=[
      group('settle the stance in rigid and soft boots',dict(spread=(.272,.305),stagger=(-.088,-.045),pole=(.25,.58),footAdvance=(-.018,.024)),16,channel='neutral'),
      group('free the left tricep while keeping a relaxed wrist',dict(offset=(-1,2.5),retract=(0,6),curl=(1,10),armOut=(17,21),elbow=(22,31)),21,channel='neutral'),
      group('check the elbow against the hip',dict(lean=(1.8,4.8),armBack=(14,19),turnout=(12,24)),12,channel='neutral')])
    save(work/'sleeves-plan.json',plan)
