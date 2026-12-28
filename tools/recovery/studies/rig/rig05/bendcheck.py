"""Articulation check before walk design. Pose the shell over the clothed
man at the prior study's extremes. These controls are not final motion."""
from packing import *
def adapted(d):
    d=dict(d)
    for s,j in SIDES:
        d['out'+s]+=6;d['in'+s]=min(d['in'+s],24)
        d['stance'+s]+=.022
        d['adduct'+s]=7.;d['palm'+s]=0.;d['pronate'+s]=7.
        d['pitch'+s]=max(d['pitch'+s],-55.)
        d['flex'+s]=min(d['flex'+s],24.)
        dx=j*d['stance'+s]-d['side'];dy=d['stride'+s]-d['advance']
        hip=rz(d['hips'])@ry(d['bank'])@[j*HIP,0.,0.]
        v=footheight(d['pitch'+s],d['flex'+s])+d['lift'+s]-hip[2]
        d['height']=min(d['height'],v+math.sqrt(.891**2-(dx-hip[0])**2-(dy-hip[1])**2))
    return d
if __name__=='__main__':
 root=Path(sys.argv[1]);human=Path(sys.argv[2])
 a=Look(root,'suit');h=Look(human)
 for i in (3,1,7,5,8,2,4,6):
    d=adapted(read(R.parent/'rig04/data/poses.json')[str(i)])
    m=a.bones.solve(d)[0]
    print(i,np.array(list(exterior(a,h,m).values())).sum(0),flush=True)
    collision_board(a,h,m,root/('bend%d.png'%i))
    print(' '.join(n+':%.1f'%(100*r['inStock']/r['vertices']) for n,r in impact(a,h,m,False).items()),flush=True)
