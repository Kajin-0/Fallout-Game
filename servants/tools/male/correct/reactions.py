"""Transport the settled grip, shoulders and receiver through hit and dodge."""
from publish import *
import combat
from scipy.spatial.transform import Rotation as R

def make():
    n='Combat'
    q=Rig(n);combat.plates(q);b=Baker(q)
    controls=record(n,'classic')
    poses={};images=[];clips={}
    for w in ('pistol','smg10','huntingRifle','spear'):
        m,meta,*_=record(n,w)[w+('/Ready' if w=='spear' else '/Idle'),0]
        old=m[:,:3,3];base_d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
        rows=clips[w+'/React']=[]
        for i in range(12):
            r=controls['react',i+(i>=4)][0]
            q.rest();q.tag='Combat'
            new=r[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
            q.p=old.copy();q.d=base_d.copy()
            q.p[0]+=.78*(r[0,:3,3]-q.home[0]);q.chain(0,1)
            D=R.from_rotvec(.8*R.from_matrix(new[1]).as_rotvec()).as_matrix()
            q.d[1:12]=D@base_d[1:12]
            def carry(a):return q.p[1]+D@(a-old[1])
            q.p[2:12]=A([carry(x) for x in old[2:12]])
            for j in (12,16):
                q.chain(0,j);q.limb(j,old[j+2],old[j+1],base_d[j+2])
            for j,kind in zip([5,9],meta['hands']):
                q.mount(j,q.d[j+2]@rot(-90-np.degrees(hands.spec(n,1 if j==5 else -1,kind)[2])),kind)
            t=A(meta['prop']);q.prop=w,carry(t[:3]),D@t[3:].reshape(3,3)
            q.notes={key:carry(A(v)) for key,v in meta['markers'].items() if key in ('grip','support','mount','muzzle','tip','butt')}
            # Settle lower limb roll, then restore the carried rigid upper pose.
            upper=q.d[1:12].copy();q.settle();q.d[1:12]=upper
            b.lock=q.skin()[:,2].min()
            cells,marks,z=render_at(b)
            mat,info,gap=capture(q,b)
            key=w+'/React:'+str(i)
            poses[key]=mat,info,b.ppm,[],gap,0.
            row=[];rows.append(row)
            for im,x,y,p in cells:
                r=[];row.append(r)
                images.append((r,im.filter(ImageFilter.GaussianBlur(.39)),x,y,p.get('muzzle',p.get('tip',[]))+(p['butt'] if 'tip' in p else [])))
    name='Combat-recovery-0.webp'
    replate.dest=Path('art/human')
    replate.arrange(images,n,'recovery',name)
    rects={}
    for k,take in clips.items():
        for i,rows in enumerate(take):
            rects[k+':'+str(i)]=[['human/'+name,*r[1:7]] for r in rows]
            for r in rows:r[0]=len(files)-2
    vis.skin=q;vis.flags=vis.material(q)
    spans={k:vis.part((k,*v[:3],rects[k]))[1] for k,v in poses.items()}
    pickle.dump((poses,clips,spans),open(O/'reactions.bin','wb'))
if __name__=='__main__':make()
