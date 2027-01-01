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
