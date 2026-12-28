"""Re-observe neutral points on the native stage. Positive deltas right and down."""
from stage07 import *
from PIL import ImageDraw
def guide():
 oldpts=read(A/'data/standing/human06.json')
 for a in dirs:
    ref=mask(a,'human')[1]
    col=Image.open(T/'S3/study'/(a+'.png'))
    cur=Image.open(T/'S3/clay'/(a+'.png'))
    ctrl=Image.open(old/'measurements/native/human'/(a+'.png'))
    P=read(data/'control.json')['standing']['views'][a]['points']
    def plot(img,key):
        img=flat(img.resize((960,1104),Image.Resampling.NEAREST));draw=ImageDraw.Draw(img)
        for k,q in P.items():
            x,y=np.array(q[key])*3
            draw.ellipse((x-3,y-3,x+3,y+3),outline='#f4ca73' if q['reliable'] else '#75cfe0')
        return img.crop((218,40,742,1084))
    row([plot(ref,'art'),plot(ctrl,'model'),plot(cur,'model'),plot(col,'model')]).resize((1468,731)).save(T/('marks'+a+'.png'))
    print(a,' '.join('%s%d,%d'%(k,*q['model']) for k,q in P.items()))
if __name__=='__main__':guide()

def measured():
 # Integer reading from guides. Unlisted readings retained where the old
 # observation falls on the same feature within about one native pixel.
 offsets={
 'NE':dict(hair=(0,1),ear=(0,0),collar=(0,2),wrist=(0,1),tip=(-6,-1),farTip=(3,3),heel=(0,-1),hem=(0,-1)),
 'E':dict(hair=(0,0),ear=(0,1),nose=(-2,-1),chin=(0,0),collar=(0,-1),elbow=(-1,0),tip=(-3,-2),hem=(0,1)),
 'SE':dict(hair=(-1,-1),chin=(0,-1),collar=(3,0),nose=(0,0),tip=(4,-2),farTip=(0,-1),toe=(0,1),hem=(0,1)),
 'SW':dict(hair=(0,-3),ear=(0,0),nose=(-2,-1),chin=(0,-1),collar=(0,-1),wrist=(0,-1),tip=(-2,0),farTip=(0,-5),toe=(0,0),hem=(0,-1)),
 'W':dict(hair=(2,0),nose=(2,-1),chin=(0,0),collar=(-1,0),elbow=(0,-1),tip=(5,0),heel=(0,0)),
 'NW':dict(hair=(0,1),ear=(0,0),wrist=(1,0),tip=(8,-1),farTip=(-4,2),knee=(-1,0),heel=(0,-1),hem=(0,0))}
 p=read(A/'data/standing/human06.json')
 for d,o in offsets.items():
    for k,v in o.items():p[d][k]=np.add(p[d][k],v).tolist()
 save(data/'standing07.json',p)
 z=standing({d:Image.open(T/'S3/clay'/(d+'.png')) for d in dirs},p)
 print('Neutral',z['mean'],z['median'],z['outside'])
if __name__=='__main__':measured()
