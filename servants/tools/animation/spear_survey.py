"""Shaft directions from visible straight, narrow runs on the original sheet.

Only the line tangent is used for posing. Absolute projections use the same
fixed origins as the body comparisons. A specular endpoint supplies sign,
never a missing joint, hand position or calibration offset.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.ndimage import convolve
from PIL import Image



def projection(tilt=22.5):
    t=np.radians(tilt)
    return np.array([[[-np.cos(a),np.sin(a),0],
                      [np.sin(t)*np.sin(a),np.sin(t)*np.cos(a),-np.cos(t)]]
                     for a in np.radians([150,90,30,-30,-90,-150])])


def line(points):
    if len(points)<10:return None
    # Vote in a 1 px strip. A high peak supports a shaft even when an arm
    # interrupts it or the staff is visible at one end only.
    angles=np.arange(180)*np.pi/180
    normal=np.stack([np.cos(angles),np.sin(angles)],axis=1)
    dst=np.rint(points@normal.T+150).astype(int)
    score=np.bincount((dst+300*np.arange(180)).ravel(),minlength=300*180).reshape(180,-1)
    score=score[:,1:-1]+.44*(score[:,:-2]+score[:,2:])
    i,j=np.unravel_index(score.argmax(),score.shape)
    axis=normal[i]
    centre=j+1-150
    for _ in range(3):
        good=points[abs(points@axis-centre)<1.65]
        if len(good)<10:return None
        cov=np.cov(good.T)
        axis=np.linalg.eigh(cov)[1][:,0]
        centre=good.mean(0)@axis
    unit=np.array([-axis[1],axis[0]])
    distance=good@unit
    start,end=distance.min(),distance.max()
    if end-start<13 or len(good)/(end-start)<.32:return None
    return axis,centre,unit,start,end,len(good)


class Survey:
    def __init__(self,root):
        self.data=json.loads((root/'reference-index.json').read_text())
        self.src=Image.open(root/'reference/142-sheet.png')
        palette=np.array(self.src.getpalette()).reshape(-1,3).astype(float)
        self.solid=(palette[:,0]!=palette[:,2])|(palette[:,1]!=0)
        self.steel=(palette.min(1)>130)&(np.ptp(palette,axis=1)<43)&(palette[:,2]>=palette[:,0]-28)
        self.p=projection()

    def observation(self,r):
        file,x,y,w,h,ox,oy,m=r[:8]
        assert file.endswith('142-sheet.png')
        c=np.array(self.src.crop(tuple(map(int,[x,y,x+w,y+h]))))
        mask=self.solid[c]
        near=convolve(mask.astype('i'),np.ones((5,5),'i'),mode='constant')
        thin=mask&(near<13)
        def points(m):return np.stack(np.nonzero(m),axis=1)[:,::-1]+.5-[ox,oy]
        fit=line(points(thin))
        if fit is None:return None
        n,b,u,low,high,count=fit
        p=points(self.steel[c])
        along=p[abs(p@n-b)<=1.9]@u
        a=int(np.sum(abs(along-high)<=7))
        z=int(np.sum(abs(along-low)<=7))
        sign=int(np.sign(a-z)) if abs(a-z)>=2 else 0
        return dict(normal=n.tolist(),offset=b,tangent=u.tolist(),length=high-low,n=count,
                    ends=[(b*n+v*u).tolist() for v in [low,high]],highlights=[z,a],
                    sign=sign,ppm=m)

    def sample(self,key,i):
        visible=[self.observation(x) for x in self.data[key]['low'][i]]
        ids=[i for i,r in enumerate(visible) if r]
        if len(ids)<2:return dict(rows=visible)
        p=self.p[ids]
        a=np.array([visible[i]['normal'] for i in ids])
        planes=np.einsum('di,dij->dj',a,p)
        w=np.array([min(1,visible[i]['length']/55)*min(1,visible[i]['n']/25) for i in ids])
        if np.linalg.matrix_rank(planes)<2:return dict(rows=visible)
        active=w.copy()
        for _ in range(6):
            v=np.linalg.svd(planes*active[:,None])[2][-1]
            e=planes@v
            active=w/(1+(e/.11)**2)
        votes=[]
        for j,t in enumerate(ids):
            r=visible[t]
            votes.append(r['sign']*(r['tangent']@p[j]@v)*active[j])
        sign=1 if sum(votes)>0 else -1
        v*=sign
        good=0
        for t,z in enumerate(ids):
            projected=self.p[z]@v
            angle=float(np.degrees(np.arcsin(min(1,abs(planes[t]@v)/max(1.e-7,np.linalg.norm(projected))))))
            visible[z].update(residual_deg=angle,weight=float(active[t]),vote=float(votes[t]*sign))
            if angle<10 and active[t]>.15:good+=1
        return dict(rows=visible,axis=v.tolist(),pitch=float(np.degrees(np.arcsin(v[2]))),
                yaw=float(np.degrees(np.arctan2(-v[0],v[1]))),vote=abs(sum(votes)),
                consistent=good,sign_votes=sum(bool(x) for x in votes))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('inspection',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    s=Survey(args.inspection)
    out={}
    for key,n in [('spear/Swing',17),('spear/Throw',8)]:
        track=out[key]=[]
        print(key)
        for i in range(n):
            r=s.sample(key,i)
            track.append(r)
            print(i,r.get('consistent',0),*(round(r.get(k,0),1) for k in ('pitch','yaw','vote')))
    args.output.write_text(json.dumps(out,indent=1)+'\n')
