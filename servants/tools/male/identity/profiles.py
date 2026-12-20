"""Matched reference views and dimensionless distances at fixed source landmarks."""
from sculpts import *

landmarks={'cheek':[6969,7189],'jaw':[4656,5840],'eyes':[6915,7140],
           'noseBase':[587],'tip':[2537],'mouth':[1190],'chin':[2996],'corners':[443,2947]}
def proportions(v):
 p={k:v[ids].mean(0) for k,ids in landmarks.items()}
 def width(k):
  a,b=landmarks[k]
  return v[b,0]-v[a,0]
 w=width('cheek')
 result=dict(jaw=width('jaw'),midface=p['eyes'][2]-p['noseBase'][2],
             mouth=width('corners'),tip=p['tip'][1]-p['mouth'][1],
             face=p['eyes'][2]-p['chin'][2],eyeSpacing=width('eyes'))
 return {k:round(float(a/w),5) for k,a in result.items()}

def clay(v,angle):
 mesh=meshprep(v-pivot,faces,uv,np.full((1,1,4),255,'uint8'))
 a,_=draw(mesh,cam(angle),1850,470,520,[235 if angle==0 else 222,262,0],style=1)
 return Image.fromarray(a)

if __name__=='__main__':
 old=np.load(sys.argv[1])
 new=[make(i)[0] for i in range(4)]
 data={'indices':landmarks,'units':'Distances divided by the span of the two lateral malar vertices in fitted bind space. Midface and face use vertical distances from the average orbital landmark to base of nose and chin. Tip uses anterior offset from the mouth. Widths are transverse.'}
 for tag,heads in [('R12',old),('R13',new)]:
  data[tag]={k:proportions(v) for k,v in zip('ABCD',heads)}
  for k,v in data[tag].items():print(tag,k,v)
 for i,v in enumerate(new):
  def normals(p):
   a,b,c=p[faces].transpose(1,0,2)
   return unit(np.cross(b-a,c-a))
  dot=(normals(v)*normals(fit(xyz))).sum(1)
  print('min dot',i,round(dot.min(),3),np.sum(dot<0),xyz[faces[dot.argmin()]].mean(0).round(3))
 def views(heads):
  return board([clay(v,angle) for angle in [0,45,90] for v in heads],4)
 views(new).save(F/'clay.jpg',quality=97)
 views([old[0],old[2],new[0],new[2]]).save(F/'AC.jpg',quality=97)
 (F/'proportions.json').write_text(json.dumps(data,indent=2))
