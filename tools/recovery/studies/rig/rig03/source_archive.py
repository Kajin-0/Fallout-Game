"""Local tracked snapshot, exact Git ID and minimal offline regression inputs."""
from base03 import *
from zipfile import ZipFile,ZIP_DEFLATED
import subprocess
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT).decode().strip()
def build(out,one,two,mission):
    assert not git('status','--porcelain')
    head=git('rev-parse','HEAD')
    log=git('log','--format=%h %s','0ce6dbd..HEAD')
    target=out/'source.zip'
    subprocess.run(['git','archive','--format=zip','-5','-o',str(target),head],cwd=ROOT,check=True)
    summary='Local source commit '+head+'\nBranch '+git('branch','--show-current')+'\nBase '+git('rev-parse','0ce6dbd')+'\n\n'+log+'\n'
    (out/'COMMIT.txt').write_text(summary)
    with ZipFile(target,'a',compression=ZIP_DEFLATED,compresslevel=5) as z:
        z.writestr('COMMIT.txt',summary)
        z.write(mission/'MISSION.md','RIG03-MISSION.md')
        z.write(one/'atlases/points.json','prior/01/atlases/points.json')
        z.write(two/'character.blend','prior/02/character.blend')
        for i,d in enumerate(HEAD):
            n='atlases/armor-'+d+'.webp'
            z.write(one/n,'prior/01/'+n)
            for j in [0,1]:
                for suffix in ('webp','json'):
                    n=f'atlases/armor/w148{i}{i}{j}.{suffix}'
                    z.write(two/n,'prior/02/'+n)
        z.comment=head.encode()
    with ZipFile(target) as z:
        assert z.testzip() is None
        assert z.comment.decode()==head and len(z.namelist())==len(set(z.namelist()))
        tracked=git('ls-files').splitlines()
        assert all(z.read(name)==(ROOT/name).read_bytes() for name in tracked)
        print(head,len(tracked),len(z.namelist()),target.stat().st_size,flush=True)
if __name__=='__main__':build(*map(Path,sys.argv[1:5]))
