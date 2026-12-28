"""Inexpensive screens before full path, full Cycles and cold checks."""
from occupancy import *
from motion_data import preflight,who
from boards import supplied,cliptile,tile,body
import landmarks
def previews(q,n,sc=1):
 w=204 if n=='suit' else 166
 size=(round(w*sc),round(352*sc))
 pic=Image.new('RGB',(size[0]*6,size[1]*3),body)
 for i,d in enumerate(dirs):
    for j,img in enumerate([supplied(n,d)]+[Image.open(f/'clay'/n/(d+'.png')).convert('RGBA') for f in [R.parent/'rig05/review',q]]):
        tile(pic,size[0]*i,size[1]*j,cliptile(img,(w,352),9),size)
 pic.save(q/(n+'-ABC.png'))
def neutral(root,out):
 for n in ['human','suit']:
    look=Look(root,n);m=look.bones.solve(read(root/(n+'.json')))[0]
    results={};co=read(R.parent/'rig05/review/measurements/standing.json')[n]['views']
    for d in dirs:
        t,_,_=look.snap(d,m);a=look.targets[d];b=t>=0
        def ran(x):
            yy,xx=np.where(x);return [int(yy.min()),int(yy.max())]
        stats=landmarks.bands(a,b,d,n,dict(height=np.ptp(np.where(a)[0])+1))
        results[d]=dict(stats=stats,y=ran(b),ref=ran(a),delta=np.subtract(ran(b),ran(a)).tolist())
    save(out/(n+'-screen.json'),results)
    print(n,'top,bottom', [k['delta'] for k in results.values()])
    print(n,'regions',[(k,round(np.mean([v['stats'][k]['iou'] for v in results.values()]),2)) for k in results['E']['stats']])
    print('covered',[(d,v['stats']['armGaps']['covered']) for d,v in results.items() if d not in 'EW'])
def packing(root,out,data):
 a=Look(root,'suit');h=Look(root,'human')
 rigid=[t for t in a.tags if not flexible(t[0],t[3],t[4])]
 face=triangles(a,rigid);z=zones(h)
 frames={'stand':read(root/'suit.json')}
 seq=Movement(False,data)
 frames.update({str(k):seq.walk(k/80) for k in list(range(0,640,80))+[200,280,520,550]})
 results={};spots=defaultdict(list)
 for key,c in frames.items():
    m=a.bones.solve(c)[0];X=skin(a.v,m);P=skin(h.v,m)
    ix,dep=inside(X,face,rigid,P)
    results[key]={}
    for n in np.unique(z):
        mask=z==n;q=mask&(ix>=0)
        results[key][str(n)]=round(100*q.sum()/mask.sum(),3)
    for i in np.unique(ix[ix>=0]):
        ob,lo,hi,bones,_=rigid[i]
        u=m[a.bones.index[bones[0]]]
        pts=(P[ix==i]-u[:,3])@u[:,:3]
        spots[ob].append(pts)
    if key=='stand':collision_board(a,h,m,out/'overlap.png')
 save(out/'stock-samples.json',results)
 print('firm stock peak',[(n,max(q[n] for q in results.values())) for n in results[key]],flush=True)
 np.savez(out/'dots.npz',**{n:np.vstack(v) for n,v in spots.items()})
 for n,v in sorted(spots.items(),key=lambda p:-sum(map(len,p[1])))[:26]:
    x=np.vstack(v);print(n,len(x),np.round(x.mean(0),3),np.round(x.std(0),3))
if __name__=='__main__':
 root=Path(sys.argv[1]);data=read(Path(sys.argv[2]));out=Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
 for task in sys.argv[4:]:
    if task=='move':preflight(root,data,out/'gait')
    if task=='stand':neutral(root,out)
    if task=='stock':packing(root,out,data)
    if task=='print':
        for n in ('human','suit'):previews(root,n)
