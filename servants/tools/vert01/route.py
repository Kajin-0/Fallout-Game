from base import *
import sys
sys.path.insert(0,os.environ['M']+'/survey')
from convert import pin,cell,tiling,touching,point
v=rows(E/'metrics/vertical.csv')
layers={l['layer']for l in rows(E/'metrics/layers.csv')}
scripts={(r['src'],r['tile']):r for r in rows(E/'metrics/scripts.csv')}
links=[];exceptions=[]
for o in v:
 site,z=o['src'].split('.');dest=o['dest']+'.'+o['z'];typ=o['status'];src=o['src']
 if o['kind']=='lift':
  o['class']=typ
  if typ=='unset':exceptions.append(o)
  continue
 if typ=='unset':reason='built -1'
 elif typ=='invalid':reason='invalid elevation'
 elif typ=='same':reason='self tile 0'
 elif dest not in layers:reason='missing layer'
 else:reason=''
 o['class']=reason or ('within'if site==o['dest']else'across')
 if reason:exceptions.append(o);continue
 sc=scripts.get((src,o['h']),{})
 links.append(dict(src=src,h=int(o['h']),kind=o['kind'],dest=dest,t=int(o['t']),mode=typ,turn=o['rot'],script=sc.get('bound',''),override=sc.get('override',0),survey=o['survey']))
write('exceptions',exceptions);write('classified',v)
print(collections.Counter(i['class'] for i in v))
runs=[];groups=collections.defaultdict(set)
for o in rows(E/'metrics/edges.csv'):
 if not o['to']:continue
 dst=o['to']+'.'+o['z']
 if dst not in layers:continue
 groups[o['src'],dst,int(o['t']),int(o['rot'])].add(int(o['h']))
for (src,dst,t,rot),hs in groups.items():
 cells={cell(h):h for h in hs}
 while cells:
  first=min(cells);q=collections.deque([first]);g=[]
  while q:
   x=q.popleft()
   if x in cells:
    g.append(cells.pop(x));q.extend(touching(x))
  mid=min(g,key=lambda h:(sum(math.dist(pin(h),pin(a))for a in g),h))
  runs.append(dict(src=src,h=mid,kind='grid',dest=dst,t=t,mode='area',turn=rot,script='',override='',survey='',width=len(g),members=' '.join(map(str,g))))
write('runs',runs)
links.extend([{k:l[k]for k in links[0]}for l in runs if l['src'].startswith(('cave1.','cave2.','cave3.','cave4.','cave5.','red','kla','depol','geck','newr2','newrba')) and l['src']!=l['dest']])
for l in rows(E/'metrics/banks.csv'):
 if l['bank']=='12':
  for o in v:
   if o['bank']=='12' and o['stop']!=l['stop']:
    links.append(dict(src=o['src'],h=int(o['h']),kind='lift',dest=l['target']+'.'+l['elevation'],t=int(l['tile']),mode='table',turn='',script='',override='',survey=o['survey']))
write('directions',links)
print(len(runs),len(links))
survey={};plates=[];proof=[];camera={}
def path(a,free):
 if a not in free:return {}
 d={a:None};q=collections.deque([a])
 while q:
  c=q.popleft()
  for b in touching(c):
   if b in free and b not in d:d[b]=c;q.append(b)
 return d
def reach(back,source):
 out=[]
 while source is not None:out.append(source);source=back[source]
 return out[::-1]
def route(back,goals):
 opts=[reach(back,u) for u in goals if u in back]
 return min(opts,key=len)if opts else []
def wh(x):return {'x':x[0],'y':x[1]}
def focus(layer):return layer.startswith(('cave1.','cave2.','cave3.','cave4.','cave5.','red','klaratcv','klatoxcv','depolv','geck','newr2','newrba'))
for layer in sorted({l[k]for l in links for k in ['src','dest']}):
 site,z=layer.split('.');f=S/('survey-'+site.replace('_','-')+'.json')
 index,m=next((i,a)for i,a in enumerate(read(f)['maps']) if str(a['survey']['level'])==z)
 s=m['survey'];ground={c for k in m['terrain']for c in tiling(*map(int,k.split(',')))}
 blocked=set(map(tuple,s['pins']));shut=set();caps=set();occlude=[];defs={a['id']:a for a in read(S.parent/'pieces.json')} if not survey else defs
 for a in m['objects']:
  if 'door'in a or a.get('solid'):
   i,j=a['x'],a['y']//32;c=((i-75-42*(j%2))//84,j)
   target=shut if 'door'in a else blocked
   target.add(c)
   if a.get('multiHex'):target.update(touching(c))
  if a['id'].startswith('cap-'):
   u=int(a['id'][4:]);caps.update(tiling(99-u%100,u//100))
  elif a.get('solid') and a.get('sight'):occlude.append((a['x'],a['y']))
 opened=ground-blocked;closed=opened-shut
 out=[l for l in links if l['src']==layer];inbound=[l for l in links if l['dest']==layer]
 gates=[]
 for o in out:
  h=o['h'];anchor=cell(h)
  if o['kind']=='grid':
   run=next(g for g in runs if g['src']==layer and g['h']==h and g['dest']==o['dest'])
   near={cell(int(t))for t in run['members'].split()}
  elif o['kind']=='up':near={cell(h+200)}
  else:near=set(touching(anchor))
  gates.append((o,near))
  o.update(approaches=len(near&closed),open_approaches=len(near&opened))
 arrivals=[]
 for d in inbound:
  t=d['t'];a=cell(t);x,y=pin(t)
  d.update(floor=a in ground,legal=a in closed,neighbors=len(set(touching(a))&closed),roof=a in caps,occluders=sum(abs(X-x)<100 and 0<Y-y<130 for X,Y in occlude))
  arrivals.append(a)
  for state,free in [('closed',closed),('open',opened)]:
   back=path(a,free)
   d[state]=len(back)
   paths=[(o,route(back,n))for o,n in gates]
   d[state+'Links']=sum(bool(r)for _,r in paths)
   returns=[r for o,r in paths if o['dest']==d['src'] and r]
   d[state+'Return']=min(map(len,returns))-1 if returns else ''
   if state=='open' and focus(layer)and back:
    for o,r in paths:
     if r and len(r)>1:proof.append(dict(layer=layer,src=d['src'],t=t,via=o['h'],to=o['dest'],count=len(r)-1,track=[point(c)for c in r]))
 camera[layer]=dict(file=str(f),index=index,points=[wh(point(a))for a in arrivals])
 survey[layer]=dict(layer=layer,ground=len(ground),closed=len(closed),doors=len(shut),covered=len(caps&closed),scroll=len(s['scroll']),out=len(out),arrive=len(inbound),source=s['source'])
 if focus(layer):
  plates.append(dict(layer=layer,file=str(f),index=index,arrivals=[wh(point(c)) for c in arrivals],gates=[dict(h=o['h'],kind=o['kind'],target=o['dest'],**wh(pin(o['h'])),near=[wh(point(c))for c in n]) for o,n in gates]))
write('reach',links);write('surface',list(survey.values()))
for name,obj in [('tracks',proof),('camera',camera),('plates',plates)]:(E/'metrics'/f'{name}.json').write_text(json.dumps(obj))
print(len(survey),len(plates),len(proof))
