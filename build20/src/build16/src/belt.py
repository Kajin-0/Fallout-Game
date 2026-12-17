# Keep the hip influences on their own side through the high extension.
def belt(o):
 p=coordinates(o.data);x,y,z=p.T
 def ramp(t):
  t=np.clip(t,0,1);return t*t*(3-2*t)
 w=np.zeros((len(p),20),np.float32)
 for i,v in enumerate(o.data.vertices):
  for g in v.groups:w[i,g.group]=g.weight
 m=(abs(x)<.26)&(z>.716)&(z<1.04)&(w[:,4:12].sum(1)<.06)
 ids=np.where(m)[0];xx=x[m];zz=z[m]
 r=ramp((xx+.046)/.092);leg=1-ramp((zz-.766)/.203)
 leg*=1-.42*np.exp(-(xx/.07)**2)*ramp((zz-.78)/.083)
 temp=np.zeros_like(w[m]);temp[:,0]=1-leg;temp[:,12]=leg*r;temp[:,16]=leg*(1-r)
 mix=(ramp((zz-.716)/.07)*ramp((1.04-zz)/.074)*ramp((.26-abs(xx))/.058))[:,None]
 w[m]=temp*mix+w[m]*(1-mix)
 for g in o.vertex_groups:
  q=np.rint(w[m,g.index]*512).astype(int);seq=q.argsort();bins=np.searchsorted(q[seq],np.arange(0,514))
  for idx,(lo,hi) in enumerate(zip(bins,bins[1:])):
   if hi<=lo:continue
   sel=ids[seq[lo:hi]].tolist()
   if idx:g.add(sel,idx/512,'REPLACE')
   else:g.remove(sel)
 o.data.update()
