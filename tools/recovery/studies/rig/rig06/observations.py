"""Manual readings of the fixed registration on the enlarged clay views.

These are display ruler positions in readback.py's 2x prints, with the
unchanged control projected as a starting cross on smooth areas. A mark
without a refinement retains its surface correspondence. Edges are
right-exclusive. The scoring code reads only the frozen JSON results.
"""
from readback import *
hand=dict(
 NE=dict(hair=(164,125),tip=(244,429),farTip=(65,388),hem=(252,626),knee=(248,468),toe=(310,636),heel=(258,663)),
 E=dict(ear=(516,114),nose=(563,118),chin=(548,145),tip=(486,439),knee=(536,496),toe=(578,666),heel=(482,672),hem=(506,637)),
 SE=dict(hair=(875,95),ear=(836,110),nose=(886,131),chin=(873,155),wrist=(742,358),tip=(751,407),farTip=(940,369),knee=(809,493),heel=(749,652),toe=(785,669)),
 SW=dict(hair=(162,101),ear=(196,111),nose=(151,135),chin=(156,155),wrist=(285,362),tip=(269,409),toe=(245,666),heel=(277,650),hem=(261,614)),
 W=dict(ear=(513,116),chin=(481,146),wrist=(545,391),tip=(540,437),hem=(524,640),toe=(459,669),heel=(555,668)),
 NW=dict(hair=(861,129),ear=(830,113),wrist=(774,380),tip=(780,430),knee=(785,469),hem=(782,624),toe=(723,639),heel=(789,664)))
steelmarks=dict(
 NE=dict(lip=(357,173),ear=(254,122),port=(110,208),fan=(174,232),pelvis=(196,390),wrist=(322,399),tip=(320,440),farTip=(89,386),knee=(334,479),ankle=(333,630),heel=(300,674),toe=(384,628)),
 E=dict(lip=(622,208),ear=(655,139),visor=(688,134),nose=(719,158),elbow=(604,331),wrist=(608,419),tip=(618,458),knee=(661,511),ankle=(618,652),heel=(577,677),toe=(721,674)),
 SE=dict(lip=(911,171),ear=(1036,136),visor=(1090,147),nose=(1106,186),port=(1044,231),farPort=(1154,205),pelvis=(1088,390),wrist=(922,387),tip=(937,428),farTip=(1172,380),knee=(1003,537),farKnee=(1184,493),ankle=(922,617),heel=(925,646),toe=(977,683)),
 SW=dict(lip=(356,162),ear=(239,137),visor=(189,147),nose=(176,188),port=(228,232),farPort=(117,208),pelvis=(190,390),wrist=(346,388),tip=(333,428),farTip=(96,378),knee=(273,535),farKnee=(92,494),ankle=(354,618),heel=(344,650),toe=(303,686)),
 W=dict(lip=(646,209),ear=(620,138),visor=(591,137),nose=(552,160),wrist=(659,419),tip=(646,458),knee=(610,512),ankle=(652,654),heel=(690,681),toe=(547,676)),
 NW=dict(lip=(915,172),ear=(1013,129),port=(1037,238),fan=(1100,233),pelvis=(1083,394),wrist=(946,400),tip=(959,439),farTip=(1190,389),knee=(932,479),ankle=(930,629),heel=(962,674),toe=(880,630)))
spans={'NE':(57,364,132,274,153),'E':(545,705,576,700,177),
       'SE':(906,1214,988,1129,197),'SW':(57,367,132,275,197),
       'W':(567,727,572,694,176),'NW':(906,1215,999,1141,151)}
def convert(folder,out):
    for n in ('human','suit'):
        h=n=='human';width=172 if h else 212
        f=config['human' if h else 'turnaround']
        refined=read(folder/(n+'-proposed.json'))
        for i,d in enumerate(dirs):
            def measure(x,y):
                q=np.array([x-(i%3)*2*width,y])/2+[160-width//2,10]+f['origins'][d]-np.array(f['floor'])
                return np.floor(q+.5).astype(int).tolist()
            vals=refined[d]
            for name,pt in (hand if h else steelmarks)[d].items():
                assert name in vals
                vals[name]=measure(*pt)
            if not h:
                a,b,c,e,g=spans[d]
                vals.update(shoulder=[measure(x,0)[0] for x in (a,b)],waist=[measure(x,0)[0] for x in (c,e)],helmetEnd=measure(0,g)[1])
        save(out/(n+'06.json'),refined)
if __name__=='__main__':convert(*map(Path,sys.argv[1:]))
