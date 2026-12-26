"""Stage the opt-in local lab without changing packed gameplay or audio data."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil

LOADER=b"""<script>
if(location.protocol==='file:'&&new URLSearchParams(location.search).get('a01')==='1'&&new URLSearchParams(location.search).has('motionLab')){
  const data=document.createElement('script');
  data.src='motion.js';
  data.onload=()=>{const panel=document.createElement('script');panel.src='field.js';document.body.appendChild(panel)};
  document.body.appendChild(data);
}
</script>
"""


def stage(src,dest):
    if src.resolve()==dest.resolve():
        raise ValueError('Select a fresh output directory')
    dest.mkdir(parents=True,exist_ok=True)
    report={}
    for name in ['A01.html','A01-Private.html']:
        original=src/name
        out=dest/name
        if out.exists():
            raise FileExistsError(out)
        prefix=original.stat().st_size-4096
        if prefix<=0:raise ValueError('Source HTML too small')
        expected=(src/(name+'.sha256')).read_text().split()[0]
        old=hashlib.sha256()
        with original.open('rb') as inp,out.open('xb') as target:
            left=prefix
            while left:
                buf=inp.read(min(1<<20,left))
                if not buf:raise EOFError()
                old.update(buf);target.write(buf);left-=len(buf)
            tail=inp.read();old.update(tail)
            end=tail.rindex(b'</body>')
            if b'</html>' not in tail[end:]:raise ValueError('No HTML end')
            target.write(tail[:end]+LOADER+tail[end:])
        if old.hexdigest()!=expected:raise ValueError('Pack hash differs')
        reverse=hashlib.sha256()
        result=hashlib.sha256()
        with out.open('rb') as f:
            left=prefix
            while left:
                buf=f.read(min(1<<20,left))
                if not buf:raise EOFError()
                reverse.update(buf);result.update(buf);left-=len(buf)
            tail=f.read();result.update(tail)
            if tail.count(LOADER)!=1:raise ValueError('Missing opt-in')
            reverse.update(tail.replace(LOADER,b''))
        if reverse.hexdigest()!=expected:raise ValueError('Unrelated change')
        (dest/(name+'.sha256')).write_text(result.hexdigest()+'  '+name+'\n')
        report[name]=dict(base=expected,reverse=reverse.hexdigest(),sha256=result.hexdigest(),
                          bytes=out.stat().st_size,insert_bytes=len(LOADER),mode='file-only, motionLab and a01=1')
        print(name,report[name],flush=True)
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('input',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('receipt',type=Path)
    a=p.parse_args()
    a.receipt.write_text(json.dumps(stage(a.input,a.out),indent=1)+'\n')
