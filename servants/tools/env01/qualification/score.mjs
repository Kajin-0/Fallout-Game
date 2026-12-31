// One point per contact including co-located contacts. No edge imputation.
export const separation=([i,j],[u,v])=>Math.hypot(i-u+((j&1)-(v&1))*.5,(j-v)*Math.sqrt(.75))
export function median(xs){
  if(!xs.length)return null
  const s=xs.slice().sort((a,b)=>a-b)
  return (s[(s.length-1)>>1]+s[s.length>>1])/2
}
export function neighbours(core,points){
  const nearest=(x,skip)=>points.reduce((d,p,i)=>i===skip?d:Math.min(d,separation(x,p)),Infinity)
  const nn=points.length>1?points.map(nearest):[]
  return {n:points.length,density:100*points.length/core.size,spacing:median(nn),
    open:[...core].filter(k=>nearest(k.split(',').map(Number))>4).length/core.size,
    tight:nn.length?nn.filter(x=>x<=2).length/nn.length:null}
}
export function family(a){
  return /^(edg|cav)\d/.test(a)?a.slice(0,4):a.replace(/\d+$/,'')
}
export function adjacent(cells,floor){
  const hist={}
  let repeat=0,n=0
  for(const k of cells){
    const [u,v]=k.split(',').map(Number)
    for(const [axis,to] of [['U',String([u+1,v])],['V',String([u,v+1])]]){
      if(!cells.has(to))continue
      const a=floor[k],b=floor[to]
      if(!a||!b)throw Error('Missing floor')
      const bin=axis+'/'+family(a)+'/'+family(b)
      hist[bin]=(hist[bin]||0)+1
      if(a===b)repeat++
      n++
    }
  }
  return {n,hist,repeat:n?repeat/n:null}
}
export function tv(a,b){
  if(!a.n||!b.n)return null
  const keys=new Set([...Object.keys(a.hist),...Object.keys(b.hist)])
  return [...keys].reduce((t,k)=>t+Math.abs((a.hist[k]||0)/a.n-(b.hist[k]||0)/b.n),0)/2
}
export const change=(ref,x)=>ref>0&&x!=null?100*(x/ref-1):null
export const within=(x,t)=>x!=null&&Math.abs(x)<=t+1e-10
