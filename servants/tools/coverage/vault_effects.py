"""Vault 142 special studies on compatible non-Vault bindings.

These are transfers, not new matching observations on sheets 134–139.
No attack condition or corpse registration is installed by this exporter.
"""
import argparse
import json
from pathlib import Path

from elemental import CUES, MELT, Heat
from theatre import Stage, publish
from tracks import load_takes, file_hash


class SuitHeat(Heat):
    software = [Path(__file__), *Heat.software]

    def __init__(self, stage, key, run, master):
        super().__init__(stage, key, run)
        self.master = master

    def controls(self):
        info = super().controls()
        info.update(transfer='Vault 142 performance on the fitted body. No local outcome assigned.',
                    rig=self.s.q.name, reference_master=self.master, study=True,
                    rest=self.count-1 if self.k != 'Flaming' else None)
        return info


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('root', 'output', 'tracks'):
        p.add_argument(name, type=Path)
    p.add_argument('actors', nargs='+', choices=tuple(k for k in MELT if k != 'Vault'))
    p.add_argument('--reference', type=Path, required=True)
    p.add_argument('--parent', type=Path, required=True)
    p.add_argument('--clips', nargs='+', choices=tuple(k for k in CUES if k != 'Meltdown'))
    p.add_argument('--pick', type=int, nargs='+')
    args = p.parse_args()
    ref = json.loads(args.reference.read_text())['blocks']
    for actor in args.actors:
        stage = Stage(args.root, actor)
        for key in args.clips or ('Crispyfall','ElectricFall','Burnout','ElectricAsh','Flaming'):
            parent = args.parent/'Vault'/('body-'+key+'.json')
            master = json.loads(parent.read_text())
            action = None
            if key == 'Flaming':
                # The civilian R10 body and gait live in the separate
                # action library. Do not substitute the Vault run.
                bank='actions-v5' if actor=='Peasant' else 'collection-5'
                action = load_takes(args.root/bank/actor)['free/Run']
                assert len(action)==24
            scene = SuitHeat(stage,key,action,file_hash(parent))
            assert scene.sheet == 142 and ref['142-'+str(scene.block)]['cols'] == scene.count
            assert master['controls']['selection'] == scene.order
            assert master['controls']['clock'] == scene.clock
            publish(stage,scene,args.output,args.tracks,args.pick)


if __name__ == '__main__':
    main()
