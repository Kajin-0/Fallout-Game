"""Separate city stride study for an eight-key, 84-pixel AI step at 148.

A two-link solution changes the leg bodies and distributes a common vertical
correction. Pelvis angle, body lean, shoulder arcs and head angle are inherited.
The projected and held-key diagnostics are separate from exact 3D samples.
"""
import argparse
from pathlib import Path
import json
import numpy as np

from city_study import City,camera,save_views
from rig_city import rot,turn,unit
from independent import atlas,compare,summary

SCALE={'Primitive':.90,'PrimitiveFemale':.88*.94,'LongHair':.91}


def pixel_density(name):
    return SCALE[name]*153*148/284


def stance(p,step,variant):
    # Right side plants at 0, left at 4. The swing clears the foot and
    # accelerates past the opposite knee before heel presentation.
    if variant==3:
        from scipy.interpolate import CubicSpline
        # Continuous heel-to-toe phase and an unloaded return. Boundary
        # velocity is prescribed by support speed in metres per key.
        pitch=CubicSpline([0,1,2,3,4,5,6,7,8],[2.8,.8,0,-.7,-2.8,-15,-11,4,2.8],
                          bc_type='periodic')(p)
        if p<=4:return (2-p)*step,float(pitch),0.
        y=CubicSpline([4,5,6,7,8],[-2,-1.52,-.12,1.48,2],bc_type=((1,-1.),(1,-1.)))(p)
        return float(y*step),float(pitch),.089*np.sin(np.pi*(p-4)/4)**2
    if variant==2:
        return ((2,1,0,-1,-2,-1.52,-.14,1.48)[p]*step,
                (3,1,0,-1,-3,-16,-12,5)[p],(0,0,0,0,0,.052,.09,.068)[p])
    return ((2,1,0,-1,-2,-1.79,-.19,1.69)[p]*step,
            (5,1,0,-1,-5,-17,-10,5)[p],(0,0,0,0,0,.043,.084,.061)[p])


class Step(City):
    def pose(self,kind,key):
        if kind!='walk':raise ValueError('Walk only')
        self.i=key
        return super().pose(kind,key)

    def skin(self,transforms):
        delta=84/pixel_density(self.actor.name)/8
        reach=[]
        legs=[]
        for n,(s,hip,knee,ankle,shoulder,elbow,wrist) in enumerate(self.limbs):
            j=3+n*5
            H=transforms[j][1]
            p=(self.i+4*(s<0))%8
            y,pitch,lift=stance(p,delta,self.variant)
            R=rot(pitch,0,-s*6)
            sole=self.rest[self.soles[n]]-ankle
            center=sole.mean(0)
            fixed=rot(0,0,-s*6)@center
            goal=np.array([s*.105,y,0])+fixed-R@center
            goal[2]=-((self.rest[self.feet[n]]-ankle)@R[2]).min()+lift
            l=np.linalg.norm(knee-hip)
            m=np.linalg.norm(ankle-knee)
            # Lower the body together if either ankle would hyperextend.
            radius=(l+m-.003)**2-np.sum((H[:2]-goal[:2])**2)
            if radius<=0:raise ValueError('Unreachable target')
            reach.append(goal[2]+np.sqrt(radius)-H[2])
            legs.append((j,s,hip,knee,ankle,R,goal,l,m))
        lower=min(*reach,0.)
        offset=np.array([.014*np.sin(self.i*np.pi/4),0.,lower])
        adjusted=[(R,p+offset) for R,p in transforms]
        self.corrections=dict(offset=offset.tolist(),knees=[],length_error=[])
        for j,s,hip,knee,ankle,R,B,l,m in legs:
            H=adjusted[j][1]
            dist=np.linalg.norm(B-H)
            if dist>=l+m:raise ValueError('Recheck knee reach')
            u=unit(B-H)
            projection=(l*l-m*m+dist*dist)/(2*dist)
            pole=np.array([s*.23,1.,0])
            K=H+projection*u+np.sqrt(l*l-projection**2)*unit(pole-u*(u@pole))
            adjusted[j:j+3]=[(turn(knee-hip,K-H),H),(turn(ankle-knee,B-K),K),(R,B)]
            self.corrections['knees'].append(K.tolist())
            self.corrections['length_error'].append(max(abs(np.linalg.norm(K-H)-l),abs(np.linalg.norm(B-K)-m)))
        return super().skin(adjusted)


def evaluate(rows,density):
    headings=np.radians([150,90,30,-30,-90,-150])
    el=np.radians(rows[0]['tilt'])
    results=[]
    for n in range(2):
        indices=(np.arange(5)+[4,0][n])%8
        foot=np.array([rows[i]['feet'][n]['sole'] for i in indices])
        if max(rows[i]['feet'][n]['floor'] for i in indices)>.005:raise ValueError('Lost support')
        travel=np.arange(5)*84/density/8
        world=foot+np.column_stack((travel*0,travel,travel*0))
        for j,a in enumerate(headings):
            mat=np.array([[-np.cos(a),np.sin(a),0.],
                          [np.sin(el)*np.sin(a),np.sin(el)*np.cos(a),-np.cos(el)]])
            delta=np.array([84*np.sin(a),32*np.cos(a)/np.sin(np.pi/3)])/8
            pixels=foot@mat.T*density+np.arange(5)[:,None]*delta
            def spread(v):return float(np.linalg.norm(v[:,None]-v[None,:],axis=-1).max())
            results.append(dict(foot=n,view=j,indices=indices.tolist(),mm=1000*spread(world[:,:2]),
                       registered_px=spread(pixels),held_px=spread(np.vstack((pixels,pixels+delta)))))
    return results


def bake(root,actor,stage):
    src=root/'bakes/city-v1'/actor
    report=json.loads((src/'report.json').read_text())
    rig=Step(root,actor)
    rig.variant={'step-v1':1,'step-v2':2}[stage]
    cam=camera(rig.actor,153)
    out=root/'bakes'/stage/actor
    controls=root/'masters'/stage/actor
    for folder in [out,controls]:folder.mkdir(parents=True,exist_ok=True)
    edits=[]
    poses=[]
    for i in range(8):
        full,prop,angle,row=rig.study('Walk',i)
        # Small constant elevation adjustment across every view in the
        # second take. Keep projected vertical foreshortening below 1%.
        if rig.variant==2:angle=23.65
        row.update(key=i,tilt=angle,views=save_views(cam,out,'Walk',i,full,prop,angle),ik=rig.corrections)
        poses.append(rig.motion)
        edits.append(row)
    rig.actor.assert_intact()
    d=pixel_density(actor)
    old=report['clips']['Walk']
    stats=dict(prior=evaluate(old,d),study=evaluate(edits,d),ppm=d,projected_scale=SCALE[actor],
               note='At 148 and one 84px hex. Held interval endpoint is a conservative supremum. Review only.')
    report['clips']={'Walk':edits}
    report['study']='leg IK · retained head rotations'
    comparison=compare(out,*atlas(Path(__file__).resolve().parents[2],actor),report)
    stats['shape']=summary(comparison)
    stats['registered']=comparison
    np.savez(controls/'controls.npz',Walk=np.stack(poses))
    (out/'report.json').write_text(json.dumps(report,indent=1)+'\n')
    (out/'comparison.json').write_text(json.dumps(stats,indent=1)+'\n')
    print(actor,[(key,[round(max(r[key] for r in stats[k]),4) for k in ('prior','study')])
                 for key in ('mm','registered_px','held_px')],stats['shape']['Walk']['minimum'],flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('actor',choices=SCALE)
    p.add_argument('stage')
    bake(**vars(p.parse_args()))
