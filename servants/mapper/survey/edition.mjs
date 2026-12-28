// The previous project remains available for checking an incoming save.
// It is not a second mutable world. Editor documents stay self-contained.
import {ensure,validate} from '../project.mjs'
const baseline=new WeakMap()
export const earlier=root=>baseline.get(root)
export function edition(stock,reg,patch,document){
  ensure(stock.charter===1&&stock.edition===5,'A complete Charter installation is required.')
  let root=document
  if(!root){
    ensure(patch?.version===1&&Array.isArray(patch.pages),'Missing private district index')
    const pairs=new Map(patch.pages.map(m=>[m.id,m]))
    const maps=stock.maps.map(m=>{
      if(!pairs.has(m.id))return m
      const p=pairs.get(m.id)
      pairs.delete(m.id)
      ensure(p.survey&&p.district===m.district&&p.site===m.site,'Wrong district binding on '+m.id)
      return p
    })
    ensure(!pairs.size,'Unknown district binding')
    for(const {parent,path} of patch.paths||[]){
      const i=maps.findIndex(m=>m.id===parent),m=maps[i]
      const site=stock.routes.sites[m?.site]
      const to=patch.added?.find(a=>a.id===path.to&&a.site===m?.site)
      ensure(site?.find&&site.map===parent&&!m.district&&to&&
        to.exits.some(q=>q.id===path.target&&q.to===parent&&q.target===path.id)&&
        Number.isInteger(path.minutes)&&path.minutes>0,'Invalid trail return on '+parent)
      maps[i]={...m,exits:[...m.exits,path]}
    }
    for(const m of patch.added||[]){
      ensure(m.survey&&!m.district&&stock.routes.sites[m.site]&&m.exits.length&&
        m.exits.every(e=>[...maps,...patch.added].some(p=>p.id===e.to&&p.site===m.site&&
          p.exits.some(q=>q.id===e.target&&q.target===e.id&&q.to===m.id))),'Unsafe side passage '+m.id)
      maps.push(m)
    }
    root=validate({...stock,maps,m01:1},reg)
  }
  ensure(root.m01===1&&root.id===stock.id&&root.charter===1,'Open the matching campaign in World Mapper.')
  baseline.set(root,stock)
  return root
}
