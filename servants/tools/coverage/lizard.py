"""Additional discrete gecko actions in the A01 bind space. Sheet 115.

Source strips give explicit keys for both flinches, the long duck,
both rises and the distinct chest landing. Timing is study-only.
"""
import argparse
from pathlib import Path
import numpy as np
from gecko import Gecko
from gecko_motion import Body,script,rot
from native_export import axes,save
from city_study import camera
from segment_audit import gecko_parts

CUES={'Dodge':(4,16,62),'Hit':(5,8,71),'Hit2':(6,8,71),'Forward':(11,3,97),
      'BleedBack':(19,3,100),'BleedChest':(20,3,100),'RiseChest':(21,12,79),
      'RiseBack':(22,12,79),'Supine':(24,1,1100),'PoolChest':(34,1,1100)}

# Rearward pelvic shift, breastbone, snout, bank, height, arms and tail.
REACT={
 'Hit':([-29,-58,-50,-37,-16,0,0,0],[22,48,45,37,24,14,4,0],[27,45,37,31,19,9,4,0],
        [3,9,8,6,4,2,1,0],[-28,-65,-59,-48,-27,-15,-6,0],[20,51,39,27,10,0,-1,0],[-8,-14,-14,-7,2,5,1,0]),
 'Hit2':([39,70,58,36,24,12,3,0],[-30,-43,-42,-29,-18,-8,-2,0],[-37,-59,-55,-47,-25,-15,-4,0],
         [-8,-14,-11,-6,-4,-3,1,0],[-29,-52,-57,-43,-25,-16,-7,0],[-37,-51,-43,-32,-19,-9,-3,0],[-26,-35,-30,-23,-16,-9,-3,0]),
 'Dodge':([-23,-31,-42,-55,-67,-72,-69,-64,-59,-52,-39,-30,-21,-12,-5,0],
          [-9,-16,-24,-31,-37,-41,-42,-39,-37,-32,-27,-22,-16,-10,-4,0],
          [-4,-7,-8,-11,-16,-20,-22,-21,-18,-15,-12,-11,-9,-5,-2,0],
          [3,5,6,7,9,11,12,12,11,9,6,3,0,-2,-1,0],
          [-24,-49,-69,-88,-104,-112,-118,-117,-107,-96,-75,-54,-37,-22,-10,0],
          [4,8,10,16,20,26,28,26,23,20,18,16,12,7,2,0],
          [-6,-5,-6,-4,-5,-4,-5,-6,-7,-9,-8,-8,-7,-6,-3,0])}

# Torso load, whole-body rotation, front support, lower limb extension.
# The wrapped tail on a dorsal rise is a separate curve from the hind leg.
PUSH=[(1,1,1,1),(1,.95,.91,.92),(.94,.81,.90,.85),(.83,.78,.80,.76),
      (.76,.71,.62,.68),(.65,.68,.43,.58),(.56,.53,.26,.52),(.45,.48,.19,.4),
      (.33,.32,.14,.32),(.19,.23,.11,.21),(.08,.09,.05,.11),(0,0,0,0)]
ROLL=[(1,1,1,1),(.93,.96,1,.88),(.87,.81,.82,.74),(.68,.65,.62,.59),
      (.52,.5,.61,.51),(.35,.31,.53,.4),(.24,.11,.36,.33),(.06,-.17,.19,.22),
      (-.07,-.19,.11,.17),(-.11,-.15,.09,.12),(-.04,-.05,.03,.06),(0,0,0,0)]


class Sequence(Body):
    def reaction(self,k,i):
        dy,pitch,look,bank,z,reach,tip=(v[i] for v in REACT[k])
        self.joints={'pelvis':(rot(pitch*.16,bank*.24,-bank*.25),
                              self.rest['pelvis']+[bank*.0016,dy*.001,z*.001])}
        for j,r in [('abdomen',rot(.65*pitch,.73*bank,bank*.42)),('thorax',rot(pitch,bank,bank)),
                    ('neck',rot(pitch*1.1,bank,bank)),('head',rot(look,bank*.57,bank*.75))]:
            self.add(j,r)
        for j in range(8):
            self.add('tail'+str(j),rot(tip*(1.4-.11*j),0,-2*bank+.6*j*bank))
        self.feet('Idle',i,{})
        for s,side in [(-1,'.L'),(1,'.R')]:
            if k=='Dodge':
                # The forelimbs open to either side of the crouch. Keep
                # the elbows outside the powerful rear thighs.
                u=-z/118
                self.add('upper'+side,rot(-6*u,-s*47*u,-s*38*u))
                self.add('fore'+side,rot(-29*u,-s*14*u,-s*53*u))
                self.add('claw'+side,rot(-42*u,-s*9*u,-s*29*u))
                continue
            self.add('upper'+side,rot(pitch-s*bank,-s*abs(reach)*.42,-s*abs(bank)*1.4))
            self.add('fore'+side,rot(reach+s*bank,-s*abs(reach)*.29,-s*abs(bank)*2.1))
            self.add('claw'+side,rot(reach*1.23,s*bank,s*bank))

    def push(self,k,i,front):
        if k=='Forward':phase=[(.24,.61,.55,.2),(.82,.91,1,.85),PUSH[0]][i]
        else:phase=(PUSH if front else ROLL)[i]
        if phase==(1,1,1,1):
            self.rest_on_ground('Prone' if front else 'Pool',0)
            return 1
        if phase==(0,0,0,0):
            self.reaction('Hit',7)
            return 0
        root,spine,arm,leg=phase
        twist=(3 if front else 7)*root
        self.joints={'pelvis':(rot((-33 if front else 124)*root,twist,0),
                              self.rest['pelvis']+[0,-.05*root,0])}
        for j,angle in zip(('abdomen','thorax','neck','head'),
                           ([-91,-89,-63,-7] if front else [109,115,104,130])):
            self.add(j,rot(angle*spine,twist,0))
        for j in range(8):
            if front:
                angle=(4-j)*root
                sweep=-1.8*j*root
            else:
                # Fold the tip out to the side on the roll and let
                # the hocks, not the tail tip, catch the lower body.
                angle=([161,167,168,162,160,152,148,143][j] if i==1 else
                       [119,55,15,-8,-18,-11,-9,-5][j] if i==2 else
                       [76,6,-12,-20,-24,-10,-4,-5][j] if i==3 else
                       [42,2,-8,-19,-18,-14,-7,-7][j] if i==4 else
                       [25,-7,-10,-14,-10,-8,-5,-3][j]*max(0,root/.35))
                sweep=([-4,-18,-40,-56,-61,-67,-72,-77][j] if i==1 else
                       -[0,35,64,82,100,110,126,137][j]*min(1,max(0,root/.45)))
            self.add('tail'+str(j),rot(angle,twist*(1-j/7),sweep))
        for s,side in [(-1,'.L'),(1,'.R')]:
            if front:
                angles=[-145,-18,-121,-162,-52,11,14]
                line=[23,23,23,23,-25,-25,-25]
            else:
                angles=[78,130,98,76,102,88,88]
                line=[-7,-7,-7,-7,-5,-34,-28]
            for n,(bone,angle) in enumerate(zip(['thigh','shin','hock','pad','upper','fore','claw'],angles)):
                load=leg if n<4 else arm
                bend=-s*(10 if n<=3 else 24 if front else 11)*load
                spread=s*line[n]*load
                self.add(bone+side,rot((angle+s*4)*load,bend,spread))
        return root

    def sample(self,k,i):
        tilt=28.
        if k in REACT:
            tilt=22.5
            self.reaction(k,i)
        elif k in ('RiseChest','RiseBack','Forward'):
            tilt=22.5+5.5*max(0,self.push(k,i,k!='RiseBack'))
        else:
            self.rest_on_ground('Prone' if k.endswith('Chest') else 'Pool',0)
        mat=self.rig.matrix(self.joints)
        mat[:,1,3]-=.215
        return mat,tilt


def produce(root,out,controls,select,pilot):
    from quadruped import frame,stain,publish
    q=Gecko(root.parent)
    q.neutral()
    check,pairs=gecko_parts(q)
    cam=camera(q.src,186)
    body=Sequence(q)
    turns={};cues={}
    for key,cue in CUES.items():
        if select and key not in select:continue
        n=cue[1]
        steps=sorted({0,n//2,n-1}) if pilot else range(n)
        images=[];frames=[];deltas=[];audits=[]
        for i in steps:
            m,tilt=body.sample(key,i)
            full=q.deform(m)
            if key not in REACT:
                lift=full[:,2].min()
                full[:,2]-=lift
                m[:,2,3]-=lift
            r=q.inspect(full,m)
            r.update(body.landmarks(m))
            r.update(crossings=check.test(full,pairs),key=i,tilt=tilt)
            frames.append(frame(cam,full,tilt,stain('Gecko',key,[0,2,4][i] if key.startswith('Bleed') else i),images))
            deltas.append(m);audits.append(r)
        turns[key]=np.stack(deltas)
        cues[key]=publish(out/'Gecko','Gecko',key,cue,q.src.manifest(),images,frames,audits,deltas,
                          [Path(__file__),Path(__file__).with_name('quadruped.py')],115,pilot and n>3)
    q.src.assert_intact()
    save(controls/'Gecko','Gecko',q.parents,axes(q.rest,q.parents),turns,cues,q.src.manifest()['source'],
         'Native gecko body. Rigid registered throat, jaw and frills. No live spawn.')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out','controls'):p.add_argument(k,type=Path)
    p.add_argument('--select',nargs='+')
    p.add_argument('--pilot',action='store_true')
    produce(**vars(p.parse_args()))
