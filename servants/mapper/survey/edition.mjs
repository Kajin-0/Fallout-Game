import {shaftCrew} from './shaft-crew.mjs'
import {rails} from './perimeters.mjs'
import {works} from './works.mjs'
import {fieldStock} from '../frontier/districts/livestock.mjs'
import {neighbourhood,rememberStreet} from './neighbourhoods.mjs'
import {geckoLines} from './gecko-lines.mjs'
// The previous project remains available for checking an incoming save.
// It is not a second mutable world. Editor documents stay self-contained.
import {dressStock} from './stock-fittings.mjs'
import {geckoPage} from './gecko.mjs'
import {workplaces} from './workplaces.mjs'
import {civicPage,fitRoom} from './civic.mjs'
import {serviceWard} from './intake.mjs'
import {ensure,validate} from '../project.mjs'
const baseline=new WeakMap()
export const earlier=root=>baseline.get(root)
export function edition(stock,reg,patch,document){
  ensure(stock.charter===1&&stock.edition===5,'A complete Charter installation is required.')
  let root=document
  if(!root){
    ensure(patch?.version===1&&Array.isArray(patch.pages),'Missing private district index')
    // A spur is seen only on approach. It cannot replace a district,
    // borrow the coordinates of an existing stop or grant a paid passage.
    const routes={...stock.routes,sites:{...stock.routes.sites}}
    for(const [id,stop] of Object.entries(patch.stops||{})){
      const head=patch.added?.find(m=>m.site===id&&m.id===stop.map)
      ensure(!(id in routes.sites)&&head&&!head.inland&&stop.hidden&&stop.find,
        'Invalid survey trailhead '+id)
      routes.sites[id]=stop
    }
    const pairs=new Map(patch.pages.map(m=>[m.id,m]))
    const maps=stock.maps.map(m=>{
      if(!pairs.has(m.id))return neighbourhood(geckoPage(dressStock(workplaces(fitRoom(serviceWard(m,reg),reg)),reg),reg),reg)
      const p=pairs.get(m.id)
      pairs.delete(m.id)
      ensure(p.survey&&p.district===m.district&&p.site===m.site,'Wrong district binding on '+m.id)
      return geckoPage(workplaces(civicPage(p,reg)),reg)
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
      ensure(m.survey&&!m.district&&routes.sites[m.site]&&m.exits.length&&
        m.exits.every(e=>[...maps,...patch.added].some(p=>p.id===e.to&&p.site===m.site&&
          p.exits.some(q=>q.id===e.target&&q.target===e.id&&q.to===m.id))),'Unsafe side passage '+m.id)
      maps.push(m)
    }
    // Only accept additions that can be reached from the established map
    // list or the new trailheads. Disconnected cycles are not entrances.
    const extensions=new Set((patch.added||[]).map(m=>m.id))
    const byId=new Map(maps.map(m=>[m.id,m]))
    const visited=new Set(maps.filter(m=>!extensions.has(m.id)).map(m=>m.id))
    for(const site of Object.values(patch.stops||{}))visited.add(site.map)
    for(const id of visited)for(const e of byId.get(id)?.exits||[])visited.add(e.to)
    for(const id of extensions)ensure(visited.has(id),'Unconnected passage '+id)
    const streets=maps.map(m=>rememberStreet(m,fieldStock(rails(works(m,reg),reg))))
    root=validate({...stock,...shaftCrew(streets,geckoLines(stock.dialogues)),routes,m01:1},reg)
  }
  ensure(root.m01===1&&root.id===stock.id&&root.charter===1,'Open the matching campaign in World Mapper.')
  baseline.set(root,stock)
  return root
}
