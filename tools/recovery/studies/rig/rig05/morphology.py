"""Symmetric, bind-space sculpt controls. Lengths of bones cannot change.
Both diagnostics and the final mesh use these same displacements once.
Dimensions are in scene units and axes are those of the model, never the image.
"""
import numpy as np
import kinematics as K
def ease(q):
 t=np.clip(q,0.,1.);return t*t*(3-2*t)
def bell(q,x,l):return np.exp(-((q-x)/l)**2)
def membership(v,bones,mask):
 match=np.array([int(mask(n)) for n in bones.names])
 return match[v[:,3].astype(int)]*v[:,5]+match[v[:,4].astype(int)]*(1-v[:,5])
def split(v,tags,test):
 a=np.zeros(len(v))
 for name,i,j,_,role in tags:
    if test(name):a[i:j]=1.
 return a
def human_fields(v,tags,bones):
 x,y,z=v[:,:3].T;u=abs(x);s=np.sign(x)
 arm=membership(v,bones,lambda n:n.startswith(('arm.','forearm.','hand.')))
 hand=membership(v,bones,lambda n:n.startswith('hand.'))
 boot=membership(v,bones,lambda n:n.startswith(('foot.','toe.')))
 face=membership(v,bones,lambda n:n=='head')
 leg=membership(v,bones,lambda n:n.startswith(('thigh.','shin.')))*(1-boot)
 trunk=np.maximum(0,1-arm-leg-boot-face)
 # Use one centered frame for head dimensions including hair and ears.
 yield 'headWidth',x*.058*face,0,0
 yield 'headDepth',0,(y-.005)*.045*face,0
 yield 'nape',0,.009*face,0
 yield 'crown',0,0,(z-K.NECK-.051)*.029*face
 # Tailoring dimensions vary continuously, including across the belt.
 for name,h,r in [('seat',1.001,.104),('waist',1.171,.136),('chest',1.394,.135)]:
    f=bell(z,h,r)*trunk
    yield name+'Girth',x*.052*f,0,0
    yield name+'Depth',0,y*.070*f,0
    yield name+'Front',0,.009*f,0
 shoulder=trunk*ease((u-.04)/.182)*ease((z-1.414)/.15)
 yield 'slope',0,0,-shoulder*.017
 yield 'clavicle',s*shoulder*.013,0,0
 yield 'neckLine',x*trunk*.077*bell(z,1.596,.069)*bell(u,0,.15),0,0
 for n,h,r in [('cap',1.50,.091),('upper',1.352,.101),('elbow',1.219,.081),('radius',1.117,.092),('cuff',.98,.085)]:
    a=bell(z,h,r)*arm*(1-hand)
    yield n+'Size',(x-s*K.SHOULDER)*.091*a,(y-K.BACK)*.075*a,0
    if n in ['cap','upper','radius']:
        yield n+'Mass',s*.006*a,.003*a,0
 yield 'deltoid',0,0,.013*arm*bell(z,1.552,.072)
 yield 'fingers',0,0,(z-K.WRIST)*.054*hand
 yield 'palm',(x-s*K.SHOULDER)*.112*hand,(y-K.BACK)*.092*hand,0
 yield 'knuckle',s*.006*hand,0,0
 for n,h,r in [('thigh',.824,.127),('quad',.68,.12),('knee',.536,.082),('calf',.386,.124),('ankle',.207,.123)]:
    f=leg*bell(z,h,r)
    yield n+'Width',(x-s*K.HIP)*.091*f,0,0
    yield n+'Depth',0,y*.094*f,0
    yield n+'Offset',.007*s*f,0,0
    yield n+'Sagittal',0,.007*f,0
 yield 'soleWidth',(x-s*K.HIP)*.094*boot,0,0
 yield 'instep',s*.009*boot*ease(y/.154),0,0
 yield 'toeBox',0,0,.006*boot*ease((z-.018)/.052)*ease((y-.036)/.065)
 yield 'shaft',0,y*.095*boot*ease((z-.041)/.065)*(1-ease(y/.112)),0
 # Secondary transverse section controls. Paired muscles and creases share
 # the same coefficients. C2 rolloff with height avoids vertex-level edits.
 for name,center,depth,width,z0,dz,mul in [
     ('delts',K.SHOULDER,K.BACK,.09,1.49,.093,arm),('biceps',K.SHOULDER,K.BACK,.078,1.333,.122,arm),
     ('forearms',K.SHOULDER,K.BACK,.06,1.094,.12,arm),('hips',K.HIP,0,.112,.937,.123,leg),
     ('outerQuad',K.HIP,0,.103,.742,.133,leg),('patella',K.HIP,0,.074,.545,.105,leg),
     ('gastro',K.HIP,0,.080,.402,.109,leg),('hock',K.HIP,0,.062,.252,.126,leg)]:
    a=(u-center)/width;b=(y-depth)/width
    f=bell(z,z0,dz)*mul*.0055*ease((u-.002)/.085)
    yield name+'Twist',s*b*f,a*f,0
    yield name+'Line',s*a*b*f,0,0
    yield name+'Profile',0,(2*b*b-.6)*f,0
    yield name+'Flare',s*a*(1.15*b*b-.29)*f,b*(1.15*a*a-.29)*f,0
 yield 'bootThroat',s*.004*boot*bell(y,.043,.076),0,0
 yield 'heelCup',0,.007*boot*ease((z-.025)/.052)*bell(y,0,.068),0
 yield 'fingertips',0,.006*hand*ease((K.WRIST-z)/.11),0
 yield 'jaw',0,.005*face*bell(z,K.NECK+.044,.041),0
 yield 'cheek',x*.061*face*bell(z,K.NECK+.077,.061),0,0
def components(name,v,tags,bones):
 if name in ('human','body'):gen=human_fields(v,tags,bones)
 else:
    from armor_fields import armor_fields
    gen=armor_fields(v,tags,bones)
 for key,x,y,z in gen:
    out=np.zeros((len(v),3),np.float32)
    out[:,0]=x;out[:,1]=y;out[:,2]=z
    yield key,out
def apply(name,v,tags,bones,recipe):
 result=v.copy()
 for key,delta in components(name,v,tags,bones):
    if key in recipe:result[:,:3]+=delta*recipe[key]
 return result
