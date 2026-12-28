// Substitute coordinates only after the original record has passed the
// original placement checks. Unchanged places need no coordinate migration.
import {page,unlocked,ensure} from '../project.mjs'
import {compile,hex,restoredObject} from '../world.mjs'

const d2=(a,b)=>(a.x-b.x)**2+2*(a.y-b.y)**2
const pins=(m)=>new Map([
  ['origin',hex(m,...m.spawn)],
  ...m.exits.map(e=>['exit-'+e.id,hex(m,...e.cell)]),
  ...m.actors.map(a=>['person-'+a.id,a]),
  ...m.objects.filter(o=>o.counter||o.action||o.detail||o.container||o.door||o.landmark)
    .map(o=>['part-'+o.id,o])
])

export function oldRules(stock,rules){
  const districts={...rules.districts}
  for(const m of stock.maps)if(m.district){
    districts[m.district]={...districts[m.district],width:m.width,height:m.height}
  }
  return {...rules,districts}
}
export function transpose(r,stock,project,reg){
  const s=r.state,field=r.field
  for(const m of project.maps){
    if(!m.survey)continue
    const prev=page(stock,m.id)
    if(!prev&&!m.district&&!m.survey.previous)continue
    ensure(prev,'Unknown former district')
    const zone=m.district||'mapper-'+m.id
    const region=field?.visit.regions[m.id]
    const people=(m.district?Object.values(s.npcCombat||{}).filter(a=>a.zoneId===zone):Object.values(region?.actors||{}))
    const present=m.district?r.city.zoneId===zone:field?.visit.here===m.id
    const resident=people.length||region||present
    const companion=s.companion?.zoneId===zone?s.companion:null
    const dog=m.district==='outerCourtyard'&&s.dog
    const ground=[...s.drops||[],...s.traps||[]].filter(v=>v.zoneId===zone)
    if(!resident&&!companion&&!dog&&!ground.length)continue
    const prior=pins(prev),now=pins(m)
    const area={...m,objects:m.objects.map(o=>{
      if(region)return restoredObject(o,region)
      const open=s.story?.cityDoors?.[zone+'/'+o.id]
      return o.door&&typeof open==='boolean'?{...o,door:{...o.door,open}}:o
    })}
    const layout=compile(unlocked(area),reg)
    const allowed=compile(area,reg)
    const plots=layout.cells.filter(c=>allowed.byHex.has(c.col+','+c.row))
    const busy=new Set()
    const posts=new Map(m.actors.map(a=>[m.district?a.script:a.id,a]))
    function relocate(source,anchor,reserve=true){
      let closest,score=Infinity
      if(!anchor){
        for(const [id,q] of prior)if(now.has(id)&&d2(q,source)<score){
          score=d2(q,source)
          anchor=now.get(id)
        }
      }
      anchor??=layout.start
      score=Infinity
      for(const c of plots){
        if(busy.has(c)||!c.near.length)continue
        const d=d2(c,anchor)
        if(d<score){score=d;closest=c}
      }
      ensure(closest,'No free arrival near a surviving address in '+m.title)
      if(reserve)busy.add(closest)
      return closest
    }
    function move(p,anchor,reserve=true){
      const c=relocate(p,anchor,reserve)
      p.x=c.x;p.y=c.y
      delete p.cellIdx
    }
    if(m.district)for(const a of m.actors)if(!people.some(t=>t.id===a.script))busy.add(layout.at(a))
    const actors=m.district?people.map(a=>[a.id,a]):Object.entries(region?.actors||{})
    for(const [key,a] of actors)move(a,posts.get(key),!a.dead)
    if(present){
      if(m.district){
        const cell=m.survey.custody&&s.story?.imprisoned?hex(m,...m.survey.custody):null
        move(r.city.player,cell)
      }else{
        const c=relocate(hex(prev,...field.at.cell))
        field.at.cell=[c.col,c.row]
      }
    }
    if(companion)move(companion,null,!companion.dead)
    if(dog){move(dog,hex(m,...(m.survey.dog?.[0]||m.spawn)),!dog.dead);dog.step=null}
    for(const obj of ground)move(obj,null,false)
  }
  r.m01=1
  return r
}
