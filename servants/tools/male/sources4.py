"""Read the original cuts and recover each six-row pistol take."""
from review import *
pistolPPM={'Shot1':178,'Shot2':178,'Equip':188,'Idle':188,'Walk':182}
shots={'Shot1':4,'Shot2':3,'Idle':9,'Equip':6,'Walk':8}
# One routing table used by audit, film and plate tests. First index per
# source column. Extra runtime samples include recoil and recovery.
match={'Shot1':('High',[0,1,2,3]),'Shot2':('Low',[2,5,6]),'Equip':('Equip',list(range(6))),'Walk':('Walk',list(range(8))),'Idle':('Idle',[0,1,2,3,4,5,6,7,8])}
def lines(weight,n):
 w=len(weight);out=[0]
 for i in range(1,n):
  mid=round(w*i/n);a=min(range(mid-32,mid+33),key=lambda j:(weight[j]+weight[j-1],abs(j-mid)))
  out.append(a)
 return out+[w]
@lru_cache(4)
def sheet(k):
 if k in shots:return Image.open(R/'pistol'/(k+'.webp')).convert('RGBA')
 return Image.open(R/'source'/ref[k]['file']).convert('RGBA')
@lru_cache(None)
def cuts(k):
 if k in shots:
  a=np.array(sheet(k))[:,:,3]>104
  return lines(a.sum(0),shots[k]),lines(a.sum(1),6)
 return ref[k]['x'],ref[k]['y']
def cell(k,i,d):
 x,y=cuts(k)
 if k not in shots:
  if ref[k]['facingAxis']=='column':i,d=d,0
  elif k in single:d=0
 return sheet(k).crop((x[i],y[d],x[i+1],y[d+1]))
def lookup(k,i):
 if k in shots:
  clip,idx=match[k];return 'pistol/'+clip,idx[i]
 return mapping[k],i
if __name__=='__main__':
 report={}
 for k in shots:
  x,y=cuts(k);a=np.array(sheet(k))[:,:,3]>104
  both=[sum(int((a[:,j]&a[:,j-1]).sum()) for j in x[1:-1]),sum(int((a[j]&a[j-1]).sum()) for j in y[1:-1])]
  clip,index=match[k]
  rows=table['pistol/'+clip]
  hh=[cell(k,i,d).getchannel('A').getbbox()[3]-cell(k,i,d).getchannel('A').getbbox()[1] for d in range(6) for i in range(shots[k])]
  print(k,x,y,both,np.median(hh),np.max(hh))
  report[k]=dict(x=x,y=y,seamPixels=both,order=names,take=clip,sourceToRuntime=index,inferredRuntime=sorted(set(range(len(rows)))-set(index)))
 (F/'pistol-map.json').write_text(json.dumps(report,indent=2))
