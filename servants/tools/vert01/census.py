from base import *
import re,sys,struct
sys.path.insert(0,os.environ['M']+'/survey')
from archive import Archive,Reader
from convert import pin,cell
a=Archive(Path(os.environ['DAT']))
assert a.read('data/maps.txt')==Path(os.environ['DAT']).with_name('maps.txt').read_bytes()
idx={n:name for name,li in a.names.items() for n,t in li}
ce=Path(os.environ['CE'])
e=(ce/'elevator.cc').read_text()
levels=list(map(int,re.findall(r'\d+',e.split('gElevatorLevels[ELEVATORS_MAX] = {')[1].split('};')[0])))
stops=[tuple(map(int,m)) for m in re.findall(r'\{ (\d+), (\d+), (-?\d+) \}',e.split('gElevatorDescriptions[ELEVATORS_MAX][ELEVATOR_LEVEL_MAX] = {')[1].split('};')[0])]
assert len(stops)==len(levels)*4
lifts=[dict(bank=k,stop=i,code=m,target=idx.get(m),elevation=z,tile=t)for k,n in enumerate(levels)for i in range(n)for m,z,t in [stops[4*k+i]]]
write('banks',lifts)
scripts=a.read('scripts/scripts.lst').decode('latin1').splitlines()
def clean(name):return name.replace('_','-')
pieces={p['id']:p for p in read(S.parent/'pieces.json')}
data=[];layers=[];edges=[];inventory=[]
for key in a.maps():
 site=Path(key).stem
 r=Reader(a,key);d=r.decode()
 f=S/('survey-'+clean(site)+'.json');si=read(f)['maps']if f.exists()else []
 inventory.append(dict(site=site,sha=d['sha'],version=d['version'],header=d['map'],codes=','.join(str(n)for n,l in a.names.get(site,[])),layers=len(d['floors']),survey=len(si)))
 for z,fl in d['floors'].items():
  m=next((x for x in si if x['survey']['level']==z),None)
  layer=site+'.'+str(z)
  obs={o['id']:o for o in m['objects']}if m else {}
  ex=m['exits']if m else []
  layers.append(dict(layer=layer,placed=len(fl['objects']),storedFloor=sum((t&4095)>1 for t in fl['tiles']),scroll=len(m['survey']['scroll'])if m else None,links=len(ex),synthetic=sum('Survey return' in x['label']for x in ex)))
  for o in fl['objects']:
   h=o['hex'];pid=o['pid'];sub=o['sub'];v=o['detail']
   if 0x5000010<=pid<=0x5000017:
    edges.append(dict(src=layer,h=h,to=idx.get(v[0],''),code=v[0],t=v[1],z=v[2],rot=v[3]))
   if pid>>24!=2 or sub not in range(1,5):continue
   kind=['','stairs','lift','up','down'][sub]
   sid,six=struct.unpack_from('>ii',r.data,o['at']+64)
   script=scripts[six].split('.')[0].strip()if six>=0 else ''
   item=obs.get('survey-'+str(o['at']),{});proto=item.get('proto','')
   code=t=lev=rot=dest='';typ='';bank=stop=''
   if sub==2:
    bank,stop=v
    typ='unset' if bank<0 or stop<0 else 'marker'
   else:
    built,code=(v if sub==1 else v[::-1]) if len(v)==2 else [v[0],0]
    t,lev,rot=built&0x3ffffff,(built>>29)&7,(built>>26)&7
    local=code<=0 if sub==1 else code==0
    dest=site if local else idx.get(code,'')
    typ='unset' if built==-1 else 'invalid' if not dest or t>=40000 or lev>2 else 'local' if local and lev!=z else 'same' if local else 'file'
   tags='|'.join(x['to']for x in ex if x['id'].startswith('pass-'+str(h)+'-'))
   data.append(dict(src=layer,h=h,kind=kind,status=typ,code=code,dest=dest,z=lev,t=t,rot=rot,bank=bank,stop=stop,sid=sid,scriptIndex=six,script=script,pid=pid&0xffffff,art=pieces.get(proto,{}).get('label'),proto=proto,solid=item.get('solid'),flags=o['flags'],survey=tags,at=o['at'],raw=' '.join(map(str,v))))
write('vertical',data);write('files',inventory);write('layers',layers);write('edges',edges)
print(len(inventory),len(layers),len(data),len(edges),len(lifts))
print(collections.Counter((o['kind'],o['status'])for o in data))
print('script',collections.Counter((o['script'],o['sid']!=-1)for o in data))
print('Missing',[(x['site'],x['layers'])for x in inventory if x['layers']!=x['survey']])
