"""Decorative rigid prop surfaces in the existing game socket coordinates."""
import numpy as np

def design(g,kind,tip,axis,back,cable):
 # A single chamfered outline swept through sections (forward, width, bottom, top).
 dark=(33,34,33,21);steel=(96,101,99,35);blue=(60,67,69,38)
 edge=(137,140,136,38);wood=(169,104,51,14);end=(112,63,32,13)
 def loft(rows,mat,c=.24):
  rings=[]
  for y,w,b,t in rows:
   x=w/2;d=c*min(x,(t-b)/2)
   section=[(-x,b+d),(-x+d,b),(x-d,b),(x,b+d),(x,t-d),(x-d,t),(-x+d,t),(-x,t-d)]
   # Slight cast at the comb clears the trigger wrist and upper arm.
   cast=.018*min(1,max(0,(-.018-y)/.124)) if kind=='huntingRifle' else 0
   ring=np.array([(u+cast,y,z) for u,z in section])
   if rings:
    prev=rings[-1]
    for i in range(8):
     shade=[1,.89,.74,.87,.98,1.08,1.05,1.05][i]
     color=(*[min(255,round(j*shade)) for j in mat[:3]],mat[3])
     g.face([prev[i-1],ring[i-1],ring[i],prev[i]],color)
   rings.append(ring)
  g.face(rings[0],mat);g.face(rings[-1][::-1],mat)
 def spout(radius):
  g.tube([0,tip-.009,axis],radius,.018,blue,16)
  g.tube([0,tip-.001,axis],radius*.63,.002,(12,13,12,2),16)
 def grip(y,z,depth):
  # Raked oval along the established trigger-hand grip axis.
  cable([[0,-.018,-depth],[0,-.010,-.033],[0,.001,0],[0,y,z]],.022,end if kind=='huntingRifle' else dark,14,.024)
  cable([[0,.022,-.018],[0,.071,-.015],[0,.087,.001],[0,.086,z+.004]],.0045,steel)
  cable([[0,.045,z],[0,.044,.032],[0,.052,.017]],.004,blue)
 if kind=='huntingRifle':
  # Sloping comb with an inset wrist. No second mass behind the wood.
  loft([(-back,.049,-.066,.087),(-.248,.052,-.055,.094),(-.161,.046,.022,.106),
        (-.092,.035,.068,.108),(-.053,.036,.066,.105),(-.014,.043,.053,.111),
        (.024,.045,.052,.117)],wood,.43)
  loft([(-back-.006,.05,-.065,.087),(-back,.05,-.066,.087)],end)
  grip(.021,.065,.047)
  loft([(-.025,.039,.059,.121),(.010,.046,.058,.143),(.215,.047,.060,.142),
        (.265,.045,.062,.135),(.277,.042,.073,.129)],steel)
  loft([(.257,.045,.064,.114),(.32,.057,.059,.116),(.411,.058,.058,.116),
        (.515,.050,.061,.116),(.563,.044,.070,.114),(.575,.036,.087,.113)],wood,.46)
  g.tube([0,(.257+tip-.016)/2,axis],.014,tip-.016-.257,(82,87,89,31),18,.0115)
  spout(.013)
  loft([(tip-.046,.007,axis+.008,axis+.011),(tip-.033,.007,axis+.008,axis+.027),
        (tip-.026,.007,axis+.009,axis+.027)],dark)
  for side in (-1,1):
   # Recessed bolt slot and rolled lip under the inspecting hand.
   cable([[side*.024,.034,.119],[side*.024,.172,.119],[side*.023,.223,.117]],.003,blue)
   cable([[side*.021,-.008,.134],[side*.025,.025,.136],[side*.025,.178,.136],[side*.022,.198,.132]],.0045,steel)
   cable([[side*.028,.344,.071],[side*.029,.412,.075],[side*.025,.51,.085]],.002,end)
   g.box([side*.023,.12,.096],[.003,.113,.018],blue)
  g.box([0,.054,.143],[.021,.065,.008],blue)
 else:
  grip(.020,.072,.062)
  loft([(-.052,.039,.099,.149),(-.036,.049,.101,.169),(.249,.050,.103,.169),
        (.291,.045,.106,.165),(.304,.037,.111,.152)],blue)
  loft([(-.039,.042,.071,.103),(.005,.047,.064,.104),(.072,.048,.056,.104),
        (.263,.041,.070,.104),(.285,.037,.086,.105)],dark)
  # Warm inset spanning the bevel, flush to the lower edge.
  loft([(.105,.047,.061,.089),(.12,.051,.048,.089),(.243,.048,.054,.089),(.254,.046,.069,.089)],wood)
  spout(.019)
  loft([(.25,.008,.167,.168),(.266,.008,.165,.18),(.276,.008,.165,.18)],steel)
  for side in (-1,1):
   g.box([side*.013,-.022,.173],[.011,.014,.011],steel)
   g.box([side*.025,.115,.152],[.002,.25,.0035],edge)
   g.box([side*.024,.13,.108],[.003,.236,.004],steel)
   for j in range(5):
    g.box([side*.025,-.023+j*.01,.133],[.003,.004,.033],dark)
   for j in range(5):
    g.box([side*.025,.13+j*.025,.072],[.0028,.003,.019],end)
   g.box([side*.024,.086,.13],[.003,.054,.02],dark)
 return g.mesh()
