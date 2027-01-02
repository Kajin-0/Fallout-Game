import {paving} from '../loc02/axis.mjs'
import {fenceSites} from '../loc02/interiors/pen.mjs'
import {SpaceConflict} from '../loc02/people/quarters.mjs'

// Reserve a *choice* of complete enclosures. A cottage can use some of the
// same land if another enclosure still fits. No cells are occupied merely
// by testing an option. The actual fence is mounted once, on the final map.
export function reserveStock(frame,requests){
  const lots=frame.plots.filter(p=>requests?.includes(p.id))
  if(!lots.length)return
  const {nodes}=frame
  const held=new Set([...paving(frame)].map(p=>p.k))
  for(const g of nodes.values())if(g.exclude||g.contaminated)held.add(g.k)
  const envelope=({origin:[u,v],w,h})=>{
    const cells=[]
    for(let i=u-1;i<=u+w+1;i++)for(let j=v-1;j<=v+h+2;j++)cells.push(nodes.get(i+','+j))
    return cells
  }
  const proposals=lots.map(p=>fenceSites(frame,p,held).map(plan=>envelope(plan)))
  const evidence={options:proposals.map(a=>a.length),declined:0,placed:[]}
  let next=0
  function fits(taken,start){
    let budget=32768
    const fit=i=>{
      if(i===lots.length)return true
      for(const cells of proposals[i]){
        if(--budget<0)return false
        if(cells.some(c=>c.lot||c.keep||taken.has(c)))continue
        if(i+1===lots.length)return true
        for(const c of cells)taken.add(c)
        const ok=fit(i+1)
        for(const c of cells)taken.delete(c)
        if(ok)return true
      }
      return false
    }
    return fit(start)
  }
  if(!fits(new Set(),0))throw new SpaceConflict('No complete stock enclosure and apron in '+frame.w.id,evidence)
  return {
    evidence,
    admits(occupied){
      if(fits(occupied,next))return true
      evidence.declined++
      return false
    },
    pick(lot,ranked){
      if(lots[next]?.id!==lot.id)throw Error('Stock plan order changed')
      const site=ranked.find(p=>{
        const cells=envelope(p)
        return cells.every(c=>!held.has(c.k))&&fits(new Set(cells),next+1)
      })
      if(site){
        next++
        evidence.placed.push({lot:lot.id,options:ranked.length,origin:site.origin})
      }
      return site
    }
  }
}
