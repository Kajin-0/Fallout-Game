"""Editable, grounded pose tracks. No execution of legacy mesh preparation."""
from dataclasses import dataclass
import json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from motion_registry import active

import numpy as np
from scipy.spatial.transform import Rotation

PARENTS = [-1,0,1,2,1,4,5,6,1,8,9,10,0,12,13,14,0,16,17,18]
ALIASES = {'pistol223':'pistol','plasmaPistol':'pistol'}


@dataclass
class Take:
    pose: np.ndarray
    meta: list
    source: str

    def __post_init__(self):
        assert self.pose.shape == (len(self.meta),20,4,4)
        assert np.isfinite(self.pose).all()
        assert np.max(np.abs(self.pose[...,3,:]-[0,0,0,1]))<1e-5

    def __len__(self):
        return len(self.meta)

    def __getitem__(self, i):
        return self.pose[i], self.meta[i]

    def part(self, a, b):
        return Take(self.pose[a:b],self.meta[a:b],self.source)


def rigid_matrix(arm, bind):
    """Project stored rotation roundoff to SO(3), preserving pivots.

    Constraint rejection is separate from precision loss. A stored scale or
    reflection must never reach the placement path.
    """
    raw = np.asarray(arm,dtype='d')[:,:3,:3] @ np.linalg.inv(bind[:,:3,:3])
    err = np.max(abs(raw.transpose(0,2,1)@raw-np.eye(3)))
    if err>3e-5 or np.min(np.linalg.det(raw))<=0:
        raise ValueError(f'Non-rigid stored frame {err:.8g}')
    r = Rotation.from_matrix(raw).as_matrix()
    result = np.repeat(np.eye(4)[None],len(bind),axis=0)
    result[:,:3,:3] = r
    result[:,:3,3] = arm[:,:3,3]-np.einsum('ijk,ik->ij',r,bind[:,:3,3])
    return result


def prop_info(p):
    if p[2,3]<-5:
        return None
    return [*p[:3,3].tolist(),*p[:3,:3].ravel().tolist()]


def split_classic(records, vault=True):
    """Expose the separate actions from the historical numeric pages."""
    result={}
    def add(page, action, start, end):
        if page in records:
            result['free/'+action] = records[page].part(start,end)
    add('shift','Idle',0,1)
    add('shift','Walk',1,17)
    add('punch','Punch',0,None)
    add('kick','Kick',0,None)
    add('interact','Pickup',0,9)
    add('interact','Use',9,20)
    if vault:
        add('react','Hit1',0,6)
        add('react','Hit2',6,12)
        add('react','Dodge',12,20)
        add('react','Recovery',20,21)
    else:
        add('react','Hit1',0,4)
        add('react','Down',4,5)
        add('react','Dodge',5,13)
    return result


def heavy_sweep(idle,solution):
    """Replay the accepted Build 22 heavy branch on its own rest lengths."""
    sequence=np.repeat(idle,16,axis=0)
    sequence[:,:,:3,:3]=np.asarray(solution['R'])@idle[0,:,:3,:3]
    sequence[:,0,:3,3]+=np.asarray(solution['p'])[:,0]-solution['p'][-1][0]
    # Body-relative translations including the rigid helmet. Reconstruct
    # parents first, then preserve the original loaded foot in world space.
    for j,k in enumerate(PARENTS):
        if k<0:
            continue
        local=np.linalg.inv(idle[0,k])@idle[0,j,:,3]
        sequence[:,j,:3,3]=sequence[:,k,:3,:]@local
    sequence[:,:,:3,3]+=(idle[0,14,:3,3]-sequence[:,14,:3,3])[:,None,:]
    return sequence


def read_tracks(masters, actor='Vault', previous=None):
    masters = Path(masters)
    controls, registry = masters/'controls',masters/'registered'
    vault = actor=='Vault'
    takes = {}
    ref = registry if vault else Path(previous)
    def load(path):
        return json.loads(path.read_text())
    def take(k):
        return active(k) and k.split('/')[0] not in ALIASES
    base = ref/(actor+'-keys.npz')
    if base.exists():
        meta = load((controls if vault else ref)/(actor+'-motion.json'))
        with np.load(base) as moves:
            for label,rows in meta.items():
                if take(label):
                    takes[label] = Take(moves[label],rows,'R16' if vault else 'R9')
    with np.load(controls/(actor+'-run.npz')) as runs:
        for w,rows in load(controls/(actor+'-run.json')).items():
            if w!='free':
                continue
            for row in rows:
                row.update(elevation=22.5,prop=None)
            takes[w+'/Run'] = Take(runs[w+'_mat'],rows,'R10')
    if vault:
        with np.load(registry/'classic-poses.npz') as classic:
            meta=load(registry/'classic.json')
            tracks={k.split('/')[1]:Take(classic[k],rows,'R16 numeric') for k,rows in meta.items()}
            takes.update(split_classic(tracks))
        with np.load(controls/'Vault-terminal.npz') as deaths:
            for label,poses in deaths.items():
                rows=[dict(hands=['rest','rest'],prop=None) for _ in poses]
                takes['body/'+label]=Take(poses,rows,'terminal skeleton, no effects')
        return takes
    # Recover preweapon numeric actions from the sampling schedule in
    # identity/registry.py. No remapping of Peasant's eight-key walk.
    def classic(k, poses, origin):
        rows=[]
        for i,_ in enumerate(poses):
            hand='wrap' if k=='punch' and 1<=i<=8 else 'rest'
            if k=='interact' and 1<(i if i<9 else i-9)<8:
                hand='open'
            rows.append(dict(hands=[hand,hand],prop=None))
        return Take(poses,rows,origin)
    short={}
    with np.load(registry/(actor+'-classic.npz')) as legacy:
        walk='19' if actor=='Peasant' else '11'
        if actor=='T51b':
            with np.load(masters/'heavy/Shift13_T51b.npz') as proof:
                assert np.array_equal(legacy['11'][::2],proof['10'])
                assert np.max(abs(legacy['01']-proof['01']))<1e-5
                short['shift']=classic('shift',np.vstack([proof['01'],proof['10']]),'Shift13 standing and eight exposures')
        else:
            short['shift']=classic('shift',np.vstack([legacy['01'],legacy[walk]]),'registered numeric')
        if actor!='Peasant':
            short['punch']=classic('punch',legacy['20'],'registered numeric')
            short['react']=classic('react',np.vstack([legacy[k] for k in ['33','34','32']]),'registered numeric')
            solution=load(controls/'solution.json')['Kick']
            kicks=np.repeat(legacy['01'],16,axis=0)
            kicks[:,:,:3,:3]=np.asarray(solution['R'])@kicks[:,:,:3,:3]
            kicks[:,:,:3,3]=solution['p']
            if actor=='T51b':
                kicks=heavy_sweep(legacy['01'],solution)
            short['kick']=classic('kick',kicks,'Build 22 heavy sweep' if actor=='T51b' else 'unarmed sweep')
            interact=np.vstack([legacy['51'],legacy['52']])
            ground=load(masters/'accepted'/('ground-'+actor+'.json'))
            for label,start in [('Pickup',0),('Use',9)]:
                for index,_,dz in ground[label]:
                    interact[start+index,:,2,3]+=dz
            short['interact']=classic('interact',interact,'registered numeric + ground')
    takes.update(split_classic(short,False))
    extra=masters/'accepted'/(actor+'-contacts.json')
    recovered=load(extra)['takes'] if extra.is_file() else {}
    if (controls/(actor+'-poses.npz')).exists():
        with np.load(controls/(actor+'-poses.npz')) as revised:
            for label in revised:
                if label in takes:
                    takes[label]=Take(revised[label],recovered.get(label,takes[label].meta),'R21')
                elif label=='classic/shift':
                    rows=[dict(hands=['rest','rest'],prop=None) for _ in revised[label]]
                    takes.update(split_classic({'shift':Take(revised[label],rows,'R21')}))
    if actor=='Combat':
        numeric={}
        with np.load(controls/'Combat-fit.npz') as fit:
            for label,poses in fit.items():
                rows=[]
                for i,sample in enumerate(poses):
                    info=dict(takes[label].meta[i]) if label in takes else {}
                    if label in recovered:
                        info.update(recovered[label][i])
                    info['prop']=prop_info(sample[20])
                    info.setdefault('hands',['wrap' if label=='punch' else 'rest']*2)
                    rows.append(info)
                clip=Take(poses[:,:20],rows,'ef71202')
                (takes if '/' in label else numeric)[label]=clip
        takes.update(split_classic(numeric,False))
    return takes
