"""Separate engine sequencing from editable key order and review exposures."""
from dataclasses import dataclass
import numpy as np


@dataclass
class Clock:
    ms:list
    source:str
    events:dict
    rules:dict
    transitions:list


def clock(actor,key,take):
    n=len(take)
    carry,name=key.split('/')
    timed=all('ms' in row for row in take.meta)
    def timed_rows():
        return {i:r['event'] for i,r in enumerate(take.meta) if r.get('event')}
    def sheet(values,source,events=None,transitions=None,**rules):
        if np.isscalar(values):values=[values]*n
        assert len(values)==n and min(values)>0,(key,values)
        return Clock(list(values),source,events or {},rules,transitions or [])
    idle=carry+('/Ready' if carry=='spear' else '/Idle')
    if timed and carry=='free' and name in ('Prepare','Guard','LowerGuard','WalkStart','WalkStop','RunStart','RunStop'):
        following={'Prepare':['free/Guard'],'Guard':['free/Guard','free/LowerGuard'],
                   'WalkStart':['free/Walk'],'RunStart':['free/Run']}.get(name,['free/Idle'])
        seam=take.meta[-1].get('source_pose')
        return sheet([r['ms'] for r in take.meta],'authored preview',timed_rows(),following,
                     once=name!='Guard',reference_duration=None,end_pose=seam,
                     baked_travel='travel_m' in take.meta[0])
    if timed and carry=='body':
        return sheet([r['ms'] for r in take.meta],'terminal study',timed_rows(),[],hold_last=True)
    if timed:
        return sheet([r['ms'] for r in take.meta],'authored preview',timed_rows(),
                     ['free/Idle' if name in ('Throw','Cast','Unequip') else idle],reference_duration=None)
    if name in ('High','Low') and carry=='pistol':
        high=name=='High'
        edges=[0,105,215,355,440,540,685,805,910,1010] if high else [0,115,290,375,485,645,770,875]
        i=3 if high else 2
        return sheet([int(x) for x in np.diff(edges)],'modules.shot26',
                     {i:'contact',i+1:'recoil',i+2:'recover'},[idle],energy='game hold extends recoil')
    if name=='Equip':
        return sheet(80,'maleMotion.swap',{n-1:'ready'},[idle],unequip='reverse')
    if name.startswith('Stop'):
        return sheet(60,'maleMotion.restPose',{n-1:'seated'},[idle],condition='Vault or Combat, hunting rifle, full motion')
    if name=='Walk':
        return sheet(640/n,'route preview at size 148',transitions=[idle,carry+'/Run'],
                     controller='distance and phase',stride='see maleMotion.gait, carry and stance')
    if name=='Run':
        return sheet([34]*20+[60]*(n-20),'distance driven with preview cadence',
                     {8:'left gather branch',18:'right gather branch'},[idle],cycle=20,
                     branch_only=[20,21,22,23] if n==24 else [],controller='maleMotion.runStep, runPose, runShift')
    if name=='Idle':
        if n==11:
            return sheet(105,'maleMotion.idle',{0:'seat'},[idle],period=69,reduced_hold=0)
        if n==15:
            return sheet(115,'maleMotion.idle',{0:'seat'},[idle],period=98,reduced_hold=0)
        return sheet(500,'held',transitions=[carry+'/Walk'])
    if carry=='free':
        if name in ('Pickup','Use'):
            return sheet(1000/11,'interact preview',{4 if name=='Pickup' else 5:'use'},[idle])
        if name=='Punch':
            return sheet(1000/15,'combat punch',{4 if actor=='Vault' else 3:'contact window'},[idle],
                         engine_contact_ms=300,implicit_ends=actor!='Vault')
        if name=='Kick':
            return sheet(1000/16,'combat kick',transitions=[idle],contact='kickContacts by actual heading')
        if name in ('Dodge','Hit1','Hit2'):
            return sheet(1000/(16 if name=='Dodge' else 15),'reaction preview',transitions=[idle])
    if carry=='body':
        follow={'Forward':['body/Pool','body/RiseChest'],'Back':['body/Supine','body/RiseBack'],
                'RiseBack':['free/Idle'],'RiseChest':['free/Idle'],'LadderIn':['body/Climb'],
                'Climb':['body/Climb','body/LadderOut'],'LadderOut':['free/Idle']}
        return sheet(95,'maleMotion.actionPose or motion lab',transitions=follow.get(name,[]),
                     lethal_first={'Chest':3,'Chunk':1}.get(name,0),effects='runtime only')
    if carry=='spear' and name=='Throw':
        return sheet([90]*5+[150]*3+[155],'maleMotion.attack',{5:'release'},['free/Idle'],impact_ms=680)
    if carry=='spear' and name in ('Low','Near','Thrust'):
        return sheet(100,'maleMotion.attack',{3:'contact'},[idle])
    if name.startswith('Raise'):
        return sheet(85 if name.endswith('High') else 76,'maleMotion.timing',transitions=[key.replace('Raise','Fire')],
                     lowering='reverse with 68 ms dwell')
    if name.startswith('Fire'):
        sm=carry=='smg10'
        # Single 3-round preview. Engine pulse timing remains dynamic. A
        # one-round attack skips the unused intermediate pulse keys.
        gap=55 if sm else 130
        pairs=[min(66,gap*.56),gap-min(66,gap*.56)]*3
        values=([68] if sm else [])+pairs+([250/3]*2 if sm else [110]*2)
        if sm:values[6]+=250/3  # Last recoil also starts recovery
        events={i+int(sm):'discharge' if i%2==0 else 'recoil' for i in range(6)}
        return sheet(values,'maleMotion.attack, three-round preview',events,[key.replace('Fire','Raise')],
                     dynamic='shots, high, energy hold, fumble and reduced overrides')
    return sheet(350,'held or unverified preview')


# Approximate anthropometric segment fractions for a trajectory guide.
# No equipment mass is assumed. These values are never supplied to gameplay.
def centre(positions,directions):
    h=positions[:,3]+directions[:,3,:,2]*.102
    body=.081*h+.497*(positions[:,0]*.45+positions[:,2]*.55)
    for j in (5,9):
        shoulder,elbow,wrist=[positions[:,j+i] for i in range(3)]
        body+=.028*(.56*shoulder+.44*elbow)+.016*(.57*elbow+.43*wrist)
        body+=.006*(wrist-.056*directions[:,j+2,:,2])
    for j in (12,16):
        hip,knee,ankle,toe=[positions[:,j+i] for i in range(4)]
        body+=.1*(.567*hip+.433*knee)+.0465*(.567*knee+.433*ankle)+.0145*(ankle+toe)*.5
    return body


def paths(q,take):
    positions=take.pose[:,:,:3,3]
    directions=take.pose[:,:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1)
    return dict(com_proxy=centre(positions,directions).tolist(),pelvis=positions[:,0].tolist(),
                foot_r=positions[:,14].tolist(),foot_l=positions[:,18].tolist(),
                toe_r=positions[:,15].tolist(),toe_l=positions[:,19].tolist(),
                clavicle_r=positions[:,4].tolist(),clavicle_l=positions[:,8].tolist())
