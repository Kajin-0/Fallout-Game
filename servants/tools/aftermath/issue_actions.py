"""Blue suit performance from 133, in native metres, positive Y forward.

Angles trace the successive knee, heel, elbow and wrist breaks in the two
profile rows. Use the oblique rows for depth, side, reach and crossover.
Only the original key counts are sampled. No run-up or ease frames.
"""
import hashlib
import json
from pathlib import Path
import numpy as np
from issue_pose import Figure, Native, HEADINGS, aim, rotate, pack

# Relative angles from downward. Frame zero plants the left foot.
RUN = [(14,-37,-5), (48,-55,-20), (69,-29,-15),
       (59,27,1), (33,10,0), (10,-7,0), (-19,-28,-17),
       (-37,-52,-44), (-30,-64,-62), (-3,-96,-60)]
# Profile of local shoulder swing with the opposing leg.
PUMP = [(5,83), (29,95), (43,102), (48,105), (29,90),
        (-10,77), (-42,50), (-67,22), (-66,19), (-32,52)]
# Right thigh, shin, foot. Supporting boot stays at the same spot.
KICK = [(3,-4,0),(20,-11,0),(41,-10,-2),(74,-11,-11),
        (89,76,14),(99,87,18),(103,107,20),(112,116,20),
        (108,64,14),(82,100,13),(49,55,0),(37,14,0),
        (19,-17,-9),(6,-13,-4),(4,-7,0),(0,0,0)]
# Deep lunge and reach from 133-3. Near knee goes down, far boot stays planted.
LOW = [(10,-20,-3,-15,11),(40,-26,-9,-42,31),(83,-16,-5,-82,56),
       (100,-9,10,-92,67),(101,-10,11,-94,65),(93,-18,7,-90,46),
       (63,-24,-2,-64,29),(24,-20,-1,-30,14)]
# Two-hand operation, alternating extension on the centre keys of 133-4.
USE = [(20,29,6),(52,57,16),(77,81,25),(82,77,24),(76,84,25),(81,80,23),
       (77,83,25),(81,78,23),(56,58,21),(30,34,11)]
# Back swing, release, follow-through. Absolute arm angles unwrapped past overhead.
THROW = [(-27,17,5),(-94,-60,-16),(-113,-182,-9),(-123,-185,14),
         (108,66,54),(38,12,65),(-6,-8,45),(-30,-24,20),(-19,8,6),(7,11,4)]


class Movement(Figure):
    def root(self, lean, turn, shift=0., side=0.):
        self.set('pelvis', rotate(-lean*.33,0,turn*.25), [shift,0,1.])
        self.set('chest', rotate(-lean,side,turn))
        self.set('head', rotate(-lean*.46,side*.6,turn*.26))
        for s,sign in (('.R',1),('.L',-1)):
            self.set('clavicle'+s,rotate(-lean,side,turn+3*sign))

    def arm(self, side, up, low, spread=12, curl=20, yaw=0):
        sign = 1 if side=='.R' else -1
        for part, after, tilt, bend in (('upper','forearm',up,spread),
                                        ('forearm','palm',low,spread*.1)):
            a,b = part+side,after+side
            v=self.joints[b]-self.joints[a]
            rotation=rotate(tilt,-sign*bend,yaw) @ aim(v,[0,0,-1])
            self.set(a,rotation)
            if part=='upper':
                self.m[self.q.names.index('sleeve'+side)] = self.m[self.q.names.index(a)]
        v=self.joints['fingers'+side]-self.joints['palm'+side]
        palm=rotate(low+2,sign*5,yaw)@aim(v,[0,0,-1])
        self.set('palm'+side,palm)
        for part in ('thumb','thumb_tip','fingers','tips'):
            fold = curl if part=='fingers' else 1.6*curl if part=='tips' else 0
            self.set(part+side,palm@rotate(0,sign*fold,0))

    def leg(self, side, pose, spread=0):
        thigh,shin,boot=pose
        for key,angle in (('thigh',thigh),('shin',shin),('boot',boot)):
            self.set(key+side,rotate(angle,-spread if key=='thigh' else 0,0))

    def plant(self, foot, y, lift=0.):
        full,stats = self.q.pose(self.m)
        sole=stats['feet']['boot.'+foot]['sole']
        # Keep the pose and shadow together. Take height from both boots.
        self.m[:,1,3] += y-sole[1]
        self.m[:,2,3] += lift-stats['floor']

    def trace(self, move, i):
        if move=='Run':
            self.root([23,16,12,15,23][i%5],[-1,5,10,12,6][i%5]*(1 if i<5 else -1))
            for s,j in (('.R',i),('.L',(i+5)%10)):
                self.leg(s,RUN[j])
                self.arm(s,*PUMP[j],11,40)
            self.plant('L' if i<5 else 'R',[.16,-.16,-.51,-.73,.41][i%5],
                       [0,0,.20,.31,.025][i%5])
            if i%5>=2:
                # Flight and landing. The outgoing boot no longer owns the root.
                self.m[:,1,3] += .03-self.at('chest')[1]
        elif move=='Pickup' and i<len(LOW):
            upper,lower,rear,trail,lean=LOW[i]
            self.root(lean,7)
            self.leg('.L',(upper,lower,0),7)
            self.leg('.R',(rear,trail,max(-86,trail)),6)
            self.arm('.R',[12,31,21,22,17,21,37,14][i], [18,24,7,4,15,61,58,22][i],10,7)
            self.arm('.L',lean*.44,lean*.78,19,7)
            self.plant('L',[.13,.32,.43,.46,.46,.46,.38,.21][i])
        elif move=='Use' and i<len(USE):
            a,b,lean=USE[i]
            self.root(lean,2)
            self.leg('.R',(12,-22,0))
            self.leg('.L',(20,-14,0))
            self.arm('.R',a-13,a+10,8,8,10)
            self.arm('.L',b-12,b+10,10,7,-9)
            self.plant('L',.1)
        elif move=='Kick' and i<len(KICK)-1:
            u=[0,.23,.57,.78,.9,.96,.99,1,.98,.87,.68,.55,.31,.15,.05][i]
            self.root(-24*u,21*u,-.084*u,-9*u)
            self.leg('.L',(7,-9,0))
            self.leg('.R',KICK[i],9*u)
            self.arm('.L',33*u,19+81*u,12+12*u,39)
            self.arm('.R',-44*u,21+55*u,14+18*u,41)
            self.plant('L',.05)
        elif move=='Throw' and i<len(THROW):
            shoulder,arm,lean=THROW[i]
            self.root(lean,[-8,-27,-33,-21,22,35,22,19,7,1][i])
            self.leg('.L',(26,-10,0))
            self.leg('.R',[(-3,-29,0),(-9,-21,0),(-2,-20,0),(-12,-22,0),
                           (-36,-44,-41),(-45,-68,-53),(-26,-41,-25),
                           (-19,-24,-17),(-3,-5,0),(6,-11,0)][i])
            self.arm('.R',shoulder,arm,21,35 if i<4 else 5)
            self.arm('.L',[17,59,29,13,-34,-45,-16,9,19,14][i], [38,74,97,61,-22,-41,-24,-3,31,23][i],22)
            self.plant('L',.21 if i<8 else .14)
        else:
            return self.pose(0)
        return self.m.copy()


MOVES = {'Run':(11,10), 'Pickup':(3,9), 'Use':(4,12), 'Kick':(9,16), 'Throw':(10,11),
         'Dodge':(5,8), 'Hit1':(6,5), 'Hit2':(7,6)}


def bake(masters, out, moves=MOVES):
    q=Native(masters,'VaultFemale')
    fig, cam=Movement(q),q.camera()
    cam.ppm=153
    reply=masters/'reply-v4/VaultFemale'
    bind=json.loads((reply/'bind.json').read_bytes())
    if bind['actor']!='VaultFemale' or list(q.names)!=bind['names'] or bind['source']!=q.controls['origin']:
        raise ValueError('Incompatible independent reply bind')
    old=np.load(reply/'deltas.npz')
    for name in moves:
        block,count=MOVES[name]
        action='Hit' if name=='Hit1' else name
        rows,cells,samples,poses=[],[],[],[]
        for i in range(count):
            pose=old[action][i] if action in old else fig.trace(name,i)
            full,stats=q.pose(pose)
            row=[]
            for view, ((im,x,y),(shade,u,v)) in zip(HEADINGS,cam.render(full,22.5)):
                shadow=dict(origin=[u,v],ppm=76.5)
                cell=dict(origin=[x,y],view=view,ppm=153,shadow=shadow)
                row.append(cell)
                cells.extend([(cell,im),(shadow,shade)])
            rows.append(row)
            samples.append(stats)
            poses.append(pose)
        q.assert_intact()
        stem='issue-'+name.lower()
        np.savez_compressed(out/(stem+'.npz'),names=q.names,poses=poses)
        atlas=pack(out/(stem+'.webp'),cells)
        result=dict(atlas=atlas,frames=rows,actor='VaultFemale',reference=[133,block],
                    guard=q.manifest(),albedo=hashlib.sha256(cam.tex.tobytes()).hexdigest(),
                    samples=samples)
        (out/(stem+'.json')).write_text(json.dumps(result))
        print(name,atlas['bytes'],flush=True)
