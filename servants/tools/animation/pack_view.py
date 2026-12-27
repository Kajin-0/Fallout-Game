"""Private read-only input view for the private SFX packer.

Only page files with an exact before-and-after receipt may shadow W art.
No shared destinations or implicit output names. Run in the A01 worktree.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess


def sha(f):
    with f.open('rb') as src:
        return hashlib.file_digest(src,'sha256').hexdigest()


def assemble(source,dest,overlays):
    if source!=Path('servants').resolve() or dest.is_relative_to(source.parent):
        raise ValueError('Use the current dedicated project and an external private directory')
    if dest.exists():raise FileExistsError(dest)
    selected={}
    for overlay in overlays:
        data=json.loads((overlay/'patch.json').read_text())
        if data['head_local']>1e-11 or data['head_raster']>5e-7:
            raise ValueError('Unverified face')
        for key,rec in data['pages'].items():
            f=Path(key)
            if f.parent!=Path('art/human') or f.suffix!='.webp' or f in selected:
                raise ValueError(f)
            if sha(source/f)!=rec['before'] or sha(overlay/f)!=rec['after']:
                raise ValueError('Patch belongs to a different baseline')
            selected[f]=(overlay/f,rec)
    dest.mkdir(parents=True)
    for k in ('data','engine','index.html'):
        (dest/k).symlink_to(source/k)
    (dest/'art/human').mkdir(parents=True)
    for directory in ['art','art/human']:
        for path in (source/directory).iterdir():
            relative=path.relative_to(source)
            if relative==Path('art/human'):continue
            linked=selected[relative][0] if relative in selected else path
            (dest/relative).symlink_to(linked)
    (dest/'tools').mkdir()
    code={}
    for n in ('pack_singlefile.cjs','combat_pages.py','check_release.cjs','page_transport.cjs'):
        path=source/'tools'/n
        copy=dest/'tools'/n
        shutil.copyfile(path,copy)
        code[n]=sha(path)
        assert sha(copy)==code[n]
    receipt={'overlays':{str(k):v[1] for k,v in selected.items()},'tools':code,
             'git':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()}
    return receipt


def main():
    p=argparse.ArgumentParser()
    for k in ('input_view','out','private','receipt'):p.add_argument(k,type=Path)
    p.add_argument('overlays',nargs='+',type=Path)
    a=p.parse_args()
    dest=a.input_view.resolve()
    # Keep the legacy first path reserved so old callers cannot expose private audio.
    outputs=[a.private.resolve()]
    parent=a.receipt.resolve().parent
    if parent==Path.cwd() or parent.is_relative_to(Path.cwd()):
        raise ValueError('Use a private release folder')
    if (a.receipt.exists() or a.out.resolve()==outputs[0] or
            any(f.exists() or f.parent!=parent or f.suffix!='.html' for f in outputs)):
        raise ValueError('Use a new private HTML next to the receipt, separate from the retired destination')
    receipt=assemble(Path('servants').resolve(),dest,[f.resolve() for f in a.overlays])
    parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['node','--max-old-space-size=6000',str(dest/'tools/pack_singlefile.cjs'),
                    '--private-only',str(outputs[0])],check=True)
    receipt['artifacts']={f.name:dict(sha256=sha(f),bytes=f.stat().st_size) for f in outputs}
    for key,r in receipt['overlays'].items():
        assert sha(Path('servants')/key)==r['before'] and sha(dest/key)==r['after']
    a.receipt.write_text(json.dumps(receipt,indent=1)+'\n')


if __name__=='__main__':main()
