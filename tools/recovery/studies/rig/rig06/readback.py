"""Re-find 05 surface observations in the new clay. The image operator
reads the mounted crosses and corrects local correspondence by eye.
No source coordinates or residuals enter the new readings."""
from boards import *
from scipy.spatial import cKDTree
def guides(n,base,root,dest):
    ca=Look(base,n,factor=3);cb=Look(root,n,factor=3)
    h=n=='human';kind='human' if h else 'turnaround';spec=config[kind]
    a=ca.bones.solve(read(base/(n+'.json')))[0];b=cb.bones.solve(read(root/(n+'.json')))[0]
    now={};w=202 if h else 230
    prev=read(R/'data/standing'/(n+'05.json'))
    for d in dirs:
        k=matrix(d,spec);t,uv,z=ca.snap(d,a)
        ys,xs=np.where(t>=0)
        tree=cKDTree(np.c_[xs+.5,ys+.5]/3.)
        shift=np.subtract(spec['floor'],spec['origins'][d])
        moves={};near={}
        for tag,value in prev[d].items():
            if tag in ('shoulder','waist','helmetEnd'):moves[tag]=value;continue
            dist,ix=tree.query(value+shift,k=9)
            Y,X=ys[ix],xs[ix]
            ids=ca.f[t[Y,X]];u,v=uv[Y,X].T;st=np.c_[1-u-v,u,v]
            def point(obj,m):
                P=skin(obj.v[ids.ravel()],m)
                return np.mean((P.reshape(-1,3,3)*st[:,:,None]).sum(1),axis=0)@k[:2,:3].T
            delta=point(cb,b)-point(ca,a)
            moves[tag]=np.rint(value+delta).astype(int).tolist()
            near[tag]=round(float(dist[0]),2)
        now[d]=moves
        save(dest/(n+'-'+d+'-offsets.json'),near)
    save(dest/(n+'-proposed.json'),now)
def crossings(folder,which,poses,dest):
    n=which;w=212 if n=='suit' else 172
    s=2;spec=config['human' if n=='human' else 'turnaround']
    for j in (0,3):
        im=Image.new('RGB',(3*w*s,352*s),body)
        for i,d in enumerate(dirs[j:j+3]):
            shift=np.subtract(spec['floor'],spec['origins'][d])
            p=Image.open(folder/n/(d+'.png'))
            k=i*w*s;tile(im,k,0,cliptile(p,(w,352),10),(w*s,352*s))
            draw=ImageDraw.Draw(im,'RGBA')
            for tag,val in poses[d].items():
                if tag in ('shoulder','waist','helmetEnd'):continue
                x,y=s*(val+shift-[160-w//2,10]);x+=k
                for sign in [-1,1]:
                    draw.line((x,y+2*sign,x,y+6*sign),fill=(*accent,255),width=1)
                    draw.line((x+2*sign,y,x+6*sign,y),fill=(*accent,255),width=1)
            label(im,k+5,16,d,16)
        im.save(dest/(n+'-marks-'+str(j)+'.png'))
if __name__=='__main__':
    base,root,folder,dest=map(Path,sys.argv[1:]);dest.mkdir(exist_ok=True,parents=True)
    for n in ('human','suit'):
        if not (dest/(n+'-proposed.json')).exists():guides(n,base,root,dest)
        crossings(folder,n,read(dest/(n+'-proposed.json')),dest)
