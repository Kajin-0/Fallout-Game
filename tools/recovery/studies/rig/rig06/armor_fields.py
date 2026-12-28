"""Coarse forming dimensions for a single set of matched metal castings.
All operate in bind space. No camera, animation or directional dependency."""
from morphology import *
def armor_fields(v,tags,bones):
 x,y,z=v[:,:3].T;u=abs(x);s=np.sign(x)
 def family(*names):return split(v,tags,lambda label:label.split(' | ')[0].split('.')[0] in names)
 def parts(name):return split(v,tags,lambda label:name in label)
 off=K.BASE-K.THIGH-K.SHIN
 helm=family('Dome','Brow','Brow clasp','Temple','Rebreather','Intake')
 cap=helm*ease((z-1.721)/.127)
 yield 'crown',0,0,.009*cap
 yield 'span',x*.029*helm,0,0
 yield 'temples',s*.004*helm*bell(z,1.76,.074),0,0
 yield 'forehead',0,(y-.029)*.037*cap,0
 yield 'headset',0,.0052*helm,.003*helm
 yield 'brow',0,.007*helm*ease((y-.08)/.12)*bell(z,1.744,.047),0
 yield 'muzzle',0,.007*helm*ease((y-.152)/.071)*bell(z,1.617,.094),0
 yield 'filter',0,0,.007*helm*ease((y-.12)/.102)*bell(z,1.588,.068)
 arch=family('Pauldron')
 yield 'length',s*.009*arch*ease((u-.211)/.278),0,0
 yield 'roll',0,y*.052*arch,0
 yield 'flare',0,y*.049*arch*ease((u-.204)/.253),0
 yield 'arc',0,0,.012*arch*ease((z-1.512)/.173)
 yield 'rake',0,0,.011*arch*ease((u-.194)/.278)
 yield 'flange',0,0,.012*arch*ease((1.57-z)/.124)
 yield 'swing',0,.008*arch,0
 for side in 'RL':
    half=parts('Pauldron.'+side)
    yield 'root'+side,0,0,.008*half
    yield 'return'+side,0,0,.012*half*ease((1.545-z)/.11)
 cuir=family('Cuirass')
 yield 'bosom',0,.009*cuir*ease((y-.034)/.18)*bell(z,1.383,.124),0
 yield 'pectoralWidth',x*.032*cuir,0,0
 yield 'undercut',0,0,.01*cuir*ease((1.37-z)/.116)
 yield 'collar',0,0,.007*cuir*ease((z-1.46)/.144)
 back=family('Backplate')
 yield 'housing',0,.008*back,0
 yield 'plenum',x*.036*back,0,.009*back
 yield 'tiltFan',0,.082*(z-1.469)*back,-.082*(y+.216)*back
 yield 'girth',x*.034*family('Lumbar','Pelvis','Seat','Hip cheeks'),0,0
 yield 'bowl',0,.007*family('Seat','Pelvis','Hip cheeks'),0
 yield 'saddle',0,0,.007*family('Seat','Pelvis','Hip cheeks')*ease((1.11-z)/.196)
 arms=family('Upper arm');bicep=arms*ease((1.452-z)/.146)
 yield 'sleeve',(x-s*K.SHOULDER)*.069*bicep,(y-K.BACK)*.057*bicep,0
 yield 'shoulderCup',.017*s*arms*ease((z-1.376)/.094),0,0
 yield 'rotator',0,0,.009*arms*ease((z-1.302)/.142)
 yield 'brachial',0,.009*bicep,0
 arm=family('Vambrace')
 for name,h,r in [('elbow',1.209,.086),('forearm',1.104,.105),('wrist',.952,.085)]:
    f=arm*bell(z,h,r)
    yield name+'Radius',(x-s*K.SHOULDER)*.076*f,(y-K.BACK)*.054*f,0
    yield name+'Mass',s*.007*f,0,0
    yield name+'Depth',0,.008*f,0
 yield 'elbowBack',0,-.01*arm*ease((-.043-y)/.10),0
 yield 'elbowHeight',0,0,.009*arm*bell(z,1.224,.092)
 yield 'rimHeight',0,0,.01*arm*ease((1.026-z)/.132)
 upper=family('Cuissard');leg=family('Greave')
 for name,h,r,base in [('proximal',.91,.148,upper),('distal',.691,.147,upper),('knee',.516,.061,leg),('calf',.354,.091,leg),('scallop',.171,.093,leg)]:
    w=base*bell(z,h,r)
    yield name+'Width',(x-s*K.HIP)*.068*w,0,0
    yield name+'Depth',0,.068*y*w,0
    yield name+'Outer',s*.007*w,0,0
    yield name+'Contour',0,.009*w,0
 yield 'kneeSeat',0,0,.009*leg*ease((z-.408)/.104)
 yield 'jointRim',0,0,.011*upper*ease((.717-z)/.126)
 yield 'shinBreak',0,0,.016*leg*bell(z,.35,.098)
 yield 'hem',0,0,.009*leg*ease((.25-z)/.138)
 boot=family('Hindfoot','Toe')
 yield 'bootWidth',(x-s*K.HIP)*.06*boot,0,0
 yield 'toeRocker',0,0,(z+K.SOLE-off)*.093*boot*ease((y-.12)/.131)
 yield 'toeSpan',(x-s*K.HIP)*.072*boot*ease((y-.14)/.128),0,0
 yield 'ankleDisc',s*.005*parts('Ankle •'),0,0
 yield 'heelWall',0,y*.046*boot*ease((z+.002)/.062)*ease((.05-y)/.144),0


 # Secondary rolls of the cheek returns and line of the guard over the instep.
 for sign in ['R','L']:
    half=parts('Pauldron.'+sign)
    yield 'platePitch'+sign,0,.009*half,0
    yield 'scallop'+sign,0,0,.012*half*ease((u-.19)/.18)*ease((abs(y)-.061)/.122)
    yield 'plateDepth'+sign,0,.049*half*y,0
 yield 'domeNape',0,.005*helm*ease((-y+.012)/.115),0
 yield 'shinFace',0,.007*leg*ease(y/.085)*bell(z,.323,.114),0
 yield 'ankleSweep',0,.006*leg*ease(-y/.102)*bell(z,.202,.089),0
 yield 'rearStep',0,0,.009*leg*bell(z,.189,.113)*ease(-y/.084)
 yield 'soleTip',s*.008*boot*ease((y-.122)/.155),0,0
 yield 'cheekHeel',s*.007*boot*ease((.056-y)/.151),0,0
 yield 'hipOuter',s*.009*upper*bell(z,.898,.115)*ease((u-.134)/.107),0,0
 # Plate crest, opening and rolled return can turn independently. Keep
 # these additions broad so the two sides retain a manufactured profile.
 yield 'rollBack',0,-.012*arch*ease(-y/.131)*ease((u-.319)/.142),0
 yield 'rollFront',0,.012*arch*ease(y/.131)*ease((u-.319)/.142),0
 yield 'archCenter',0,0,.009*arch*bell(y,.00,.124)*ease((u-.342)/.089)
 yield 'axillary',0,.01*arms*ease((z-1.242)/.141),0
 yield 'deltoid',.011*s*arms*ease((1.558-z)/.094),0,0
 yield 'cuffTilt',0,.009*arm*bell(z,1.009,.094),.016*(y-K.BACK)*arm
 yield 'rollElbow',.009*s*arm*bell(z,1.228,.073),.009*arm*bell(z,1.228,.073),0
 yield 'longHead',s*.009*arm*ease((u-.218)/.082)*bell(z,1.206,.073),0,0
 yield 'kneeFace',0,.010*leg*ease(y/.112)*bell(z,.509,.082),0
 yield 'instepLip',0,.009*leg*ease(y/.131)*bell(z,.164,.091),0
 yield 'tibialMid',s*.011*leg*bell(z,.308,.104),0,0
 yield 'ankleBell',s*.009*leg*bell(z,.146,.099),0,0
 yield 'outerCalf',.011*s*leg*bell(z,.36,.101)*ease((u-.13)/.09),0,0
 yield 'medialThigh',s*.011*upper*bell(z,.798,.129)*ease((.126-u)/.099),0,0
 yield 'innerThigh',s*.008*upper*bell(z,.646,.076)*ease((.128-u)/.092),0,0
 yield 'toeRise',0,0,.008*boot*bell(y,.221,.089)*ease((z+.015)/.091)
 yield 'rockerSweep',s*.012*boot*ease((y-.053)/.245),0,0
 yield 'heelWidth',(x-s*K.HIP)*.063*boot*ease((.037-y)/.124),0,0
 yield 'heelSwing',s*.009*boot*ease((.161-y)/.218),0,0
