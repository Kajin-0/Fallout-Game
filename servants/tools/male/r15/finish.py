"""Recesses and rubbed edges on the two sides of the generic sidearm."""
import numpy as np

def detail(g):
 steel=(114,121,121,43)
 nick=(170,171,157,46)
 cut=(29,30,28,12)
 dull=(76,74,63,21)
 turn=np.array([[0,-1,0],[1,0,0],[0,0,1]])
 for s in [-1,1]:
  def plate(x,y,z,w,h,c,slope=0):
   g.face([[s*x,y,z],[s*x,y+w,z],[s*x,y+w+slope,z+h],[s*x,y+slope,z+h]][::s],c)
  def pin(x,y,z,r):
   g.tube([s*x,y,z],r,.002,steel,12,turn=turn)
   g.tube([s*(x+.001),y,z],r*.57,.001,cut,10,turn=turn)
  g.box([s*.013,-.022,.173],[.011,.014,.011],steel)
  plate(.0253,-.026,.152,.274,.005,steel)
  plate(.0255,.126,.153,.095,.004,nick)
  plate(.0254,.012,.109,.23,.005,dull)
  plate(.0256,.041,.12,.084,.031,cut,.007)
  plate(.0258,.049,.122,.063,.018,(77,84,84,25),.006)
  plate(.026,.051,.119,.069,.005,nick)
  for j in range(5):
   y=-.032+.012*j
   plate(.0253,y,.112,.006,.037,cut,.009)
   plate(.0256,y+.006,.112,.003,.037,steel,.009)
  pin(.024,.067,.085,.014)
  pin(.023,.016,.089,.007)
  pin(.025,.217,.133,.006)
  # Narrow end grain across the bevel, deeper grooves nearer the rear.
  for j in range(7):
   y=.121+.018*j
   x=.0259-j*.00019
   z=.055+.001*j
   plate(x,y,z,.014,.083-z,[(181,102,40,14),(155,80,30,11),(207,136,63,14)][j%3])
   plate(x+.0001,y+.013,z,.005,.082-z,(87,47,25,9))
   plate(x+.0002,y+.002,z+.004,.004,.078-z,(227,156,76,18))
  plate(.026,.119,.084,.119,.004,(215,151,85,12))
  plate(.0042,.267,.172,.007,.006,nick)
