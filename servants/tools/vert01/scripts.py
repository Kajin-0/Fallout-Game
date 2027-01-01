from base import *
import sys,struct
sys.path.insert(0,os.environ['M']+'/survey')
from archive import Archive,Reader
a=Archive(Path(os.environ['DAT']))
names=[s.split('.')[0].strip()for s in a.read('scripts/scripts.lst').decode('latin1').splitlines()]
class WithScripts(Reader):
 def skip_scripts(self):
  self.ids={}
  for group in range(5):
   n=self.size(50000)
   for start in range(0,n,16):
    for j in range(16):
     offset=self.offset
     sid=self.words(1)[0]
     extra={1:2,2:1}.get(sid>>24,0)
     self.offset+=8+4*extra
     index=self.words(1)[0]
     if start+j<n:self.ids[sid]=index
     self.offset=offset+64+extra*4
    assert self.words(2)[0]==min(16,n-start)
def analyze(script):
 code=a.read('scripts/'+script+'.int')
 rd=lambda n:struct.unpack_from('>I',code,n)[0]
 n=rd(42);base=46+n*24
 procs=[]
 for i in range(n):
  off=46+i*24
  nm=code[base+rd(off):].split(b'\0')[0].decode()
  procs.append((rd(off+16),nm))
 procs.sort()
 ops={}
 for i,(u,nm)in enumerate(procs):
  at=u;end=procs[i+1][0] if i+1<len(procs) else len(code)
  seq=[]
  while at+2<=end:
   op=int.from_bytes(code[at:at+2],'big');at+=2
   if op in (0xC001,0xA001,0x9001,0x9801):at+=4
   seq.append(op)
  ops[nm]=seq
 return ops
res=[]
for x in rows(E/'metrics/vertical.csv'):
 if x['sid']=='-1'and x['scriptIndex']=='-1':continue
 site=x['src'].split('.')[0]
 r=WithScripts(a,'maps/'+site+'.map');r.decode()
 index=r.ids.get(int(x['sid']),-1)
 script=names[index]if index>=0 else ''
 ops=analyze(script)if script else {}
 seq=ops.get('use_p_proc',[])
 res.append(dict(src=x['src'],tile=x['h'],stored=x['script'],bound=script,index=index,use=len(seq),override=seq.count(0x80B9),move=seq.count(0x80B6),load=seq.count(0x80E4),anyOverride=sum(a.count(0x80B9) for a in ops.values())))
 print(res[-1])
write('scripts',res)
