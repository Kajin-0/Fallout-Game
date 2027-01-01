// A filled collision channel alone cannot certify a wall. Project the actual
// closed pieces, including both returns on a shared T and the leaf in a jamb.
import assert from 'node:assert/strict'
import {boundary} from './network.mjs'
import {seat} from '../gen02/modular/native.mjs'

export function projectedJoins(m,reg,d,origin){
  const parts=Map.groupBy(m.objects.filter(o=>reg.get(o.proto).layer==='walls'),o=>[o.x,o.y].join())
  const tally={edges:0,windows:0,leaves:0,returns:0}
  function pieces(i,j){
    const {x,y}=seat(m,origin,i,j)
    return (parts.get([x,y].join())||[]).map(o=>{
      const p=reg.get(o.proto),[dx,dy]=o.offset||[0,0]
      assert(!o.scale&&!dx&&!dy,'Shifted structural part '+o.id)
      const left=x-p.width*p.pivot[0],top=y-p.height*p.pivot[1]
      return {left,right:left+p.width,top,bottom:top+p.height,label:p.label,leaf:!!o.door}
    })
  }
  for(const {x,y,axis} of boundary(d).edges){
    const h=Number(axis==='H'),i=2*x,j=2*y
    const a=pieces(i,j),b=pieces(i+h,j+1-2*h),c=pieces(i+2*h,j+2*(1-h))
    assert(a.length&&c.length,'Missing structural return')
    const panels=[...a,...b,...c].sort((u,v)=>u.left-v.left)
    let r=panels[0].left
    for(const p of panels){
      assert(p.left<=r+1e-6,'Projected wall gap at '+[x,y,axis,p.label,p.left-r,...panels.map(q=>q.label)])
      r=Math.max(r,p.right)
    }
    // Require a common band at body height. The projecting window sill
    // may overlap the next panel. A leaf must still have both jambs.
    assert(Math.min(...panels.map(p=>p.bottom))-Math.max(...panels.map(p=>p.top))>64,'Staggered wall tops')
    if(b.some(p=>p.leaf)){
      const code=h?'JCD':'JDD'
      assert(a.some(p=>p.label===code+'1002')&&c.some(p=>p.label===code+'1003'),'Unpaired jamb')
      tally.leaves++
    }
    if(panels.some(p=>/^J.W/.test(p.label)))tally.windows++
    if(panels.some(p=>/^C(N|OR)/.test(p.label)))tally.returns++
    tally.edges++
  }
  return tally
}
