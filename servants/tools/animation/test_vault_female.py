import unittest
import vault_female as vf
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image


class Standard(unittest.TestCase):
    def test_correspondence(self):
        row = dict(pose_sha256='p',r05='s',r05_pixels='52')
        data = {('Walk',1,d):row.copy() for d in vf.DIRECTIONS}
        proof = dict(pose='p',surface='s',control=[52]*6)
        vf.match(data,'Walk',1,proof)
        for field in row:
            bad = data.copy()
            bad['Walk',1,'NW'] = dict(row,**{field:'10'})
            with self.assertRaises(ValueError):
                vf.match(bad,'Walk',1,proof)

    def test_rest(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            path = root/'pair.webp'
            im = Image.new('RGBA',(4,4),'red')
            im.save(path,lossless=True)
            a = dict(file=path.name,size=[4,4],sha256=vf.digest(path.read_bytes()))
            pixel = vf.digest(im.tobytes())
            proof = dict(pose='p',surface='s',control=[16]*6,pixels=[[pixel]*2]*6)
            pair = [[0,0,4,4,2,3,p] for p in (153,76.5)]
            controls = {('Survey',k,d):dict(pose_sha256='p',r05='s',r05_pixels='16')
                        for k in range(18) for d in vf.DIRECTIONS}
            row = dict(key='free/Survey',atlas=a,frames=[[pair]*6]*18,proof=[proof]*18)
            bank = {'free/Idle':dict(order=[0],source=[133,0]),
                    'free/Survey':dict(order=list(range(18)),frames=[None]*18,
                                       source=[133,0],ms=[115]*18)}
            vf.attach(bank,row,root,controls)
            self.assertEqual(bank['free/Idle']['frames'],bank['free/Survey']['frames'][:1])
            path.write_bytes(b'stale')
            with self.assertRaises(ValueError):
                vf.attach(bank,row,root,controls)

    def test_missing_recovery(self):
        with TemporaryDirectory() as temp:
            path = Path(temp)/'RECOVERY.sha256'
            path.write_text('not the authorized ledger')
            with self.assertRaisesRegex(ValueError,'Unexpected recovery'):
                vf.source(path.parent,'0'*64)

    def test_wrong_family(self):
        with self.assertRaisesRegex(ValueError,'Wrong original'):
            vf.authored(dict(source=[133,32],unfinished=True),dict(key='stick/Idle'),
                        None,dict(block=39,keys=['hammer/Idle']),[])

    def test_pose_stack(self):
        from types import SimpleNamespace as Node
        seen=[]
        def stage(name,result):
            def run(*args):
                seen.append((name,args))
                return result
            return run
        layer = Node(body=lambda x:'skin-'+x,control=lambda x:'neutral',
                     intensity=lambda x:1,model=Node(apply=stage('isolate','jacket')))
        previous = Node(stage3=layer,model4=Node(solve=stage('contact','collar')))
        model = Node(n=1,solve=stage('shell',['body','hair']))
        self.assertEqual(vf.solve(Node(job=previous,model=model),'pose'),['body','hair'])
        self.assertEqual(seen,[('isolate',('pose','skin-pose','skin-neutral')),
                               ('contact',('pose','jacket','skin-neutral')),
                               ('shell',('pose','collar'))])

    def test_original_and_exposures(self):
        from types import SimpleNamespace
        old = dict(source=[133,32],unfinished=True,frames=[None])
        header = dict(event=0,count=1,fps=8)
        ref = dict(block=32,keys=['stick/Idle'],dat=1,sheet=1,headers=[header]*6)
        pose = SimpleNamespace(tobytes=lambda:b'pose')
        row = dict(pose=vf.digest(b'pose'),surface='s',body='b',hair='h',floor=0)
        for bad,reason in [({'pose':'other'}, 'Pose mismatch'),
                           ({'body':'h'}, 'Missing separate surfaces'),
                           ({'prop_floor':-.05}, 'Floor contact')]:
            record = dict(key='stick/Idle',proof=[dict(row,**bad)])
            with self.assertRaisesRegex(ValueError,reason):
                vf.authored(old,record,None,ref,[pose])
        header['event'] = 1
        with self.assertRaises(ValueError):
            vf.authored(old,dict(key='stick/Idle'),None,ref,[pose])


class Refine(unittest.TestCase):
    def test_only_verified_revisions(self):
        for key in ['free/Idle','free/Punch','free/Walk','free/Survey','body/Back','pistol/Fire']:
            with self.assertRaisesRegex(ValueError, 'Protected'):
                vf.refinement({}, dict(key=key), None, {}, [], {})

    def test_replay_before_decode(self):
        key = 'free/Hit1'
        base = dict(key=key, frames=[[]]*5, atlas=dict(sha256='b'*64))
        previous = dict(standard=vf.STANDARD, source=[133,6], sha256='b'*64,
                        frames=base['frames'], order=list(range(5)))
        headers = [dict(count=5, fps=10, event=0)]*6
        ref = dict(block=6, keys=[key], headers=headers)
        proof = dict(pose='p'*64, body='b'*64, hair='h'*64, surface='s'*64, floor=0)
        record = dict(base, proof=[proof]*5)
        for field in ('pose', 'body', 'hair', 'surface'):
            with self.assertRaisesRegex(ValueError, field):
                vf.refinement(previous, record, None, base, [dict(proof, **{field:'bad'})]*5, ref)
        for old in (dict(previous, source=[132,6]), dict(previous, standard='old'),
                    dict(previous, sha256='0'*64)):
            with self.assertRaisesRegex(ValueError, 'baseline'):
                vf.refinement(old, record, None, base, [proof]*5, ref)


class MotionRevision(unittest.TestCase):
    def test_frozen_dispatch(self):
        from unittest.mock import patch
        for name, fps, event in [('Walk',10,0), ('Run',22,0), ('Throw',10,4), ('Kick',10,6)]:
            block, count = vf.KEYS[name]
            key = 'free/'+name
            base = dict(key=key, frames=[[]]*count, atlas=dict(sha256='b'*64))
            previous = dict(standard=vf.STANDARD, source=[133,block], sha256='b'*64,
                            frames=base['frames'], order=list(range(count)), ending='Idle')
            if name == 'Kick':
                previous['contact'] = event
            if name == 'Run':
                previous['stride'] = [1, [1,1,1,None,1]*2]
            proof = [dict(pose='a'*64, body='b'*64, hair='c'*64, surface='d'*64,
                          floor=.1 if name == 'Run' and i in (3,8) else 0) for i in range(count)]
            record = dict(base, proof=proof, atlas=dict(sha256='e'*64, size=[1,1]))
            headers = [dict(count=count, fps=fps, event=event) for _ in range(6)]
            ref = dict(block=block, keys=[key], headers=headers)
            args = (previous, record, None, base, proof, ref)
            with patch.object(vf, 'decode', return_value='ok'):
                take, path = vf.revise_motion(*args)
                self.assertEqual(path, 'ok')
                for field in previous.keys() - {'frames','sha256'}:
                    self.assertEqual(take[field], previous[field])
            proof[0]['floor'] = -.002
            with self.assertRaisesRegex(ValueError, 'Ground'):
                vf.revise_motion(*args)
            proof[0]['floor'] = 0
            headers[-1]['event'] += 1
            with self.assertRaisesRegex(ValueError, 'clock'):
                vf.revise_motion(*args)
        with self.assertRaisesRegex(ValueError, 'Protected'):
            vf.revise_motion({}, dict(key='free/Punch'), None, {}, [], {})
