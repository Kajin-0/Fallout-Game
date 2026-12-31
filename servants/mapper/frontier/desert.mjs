// The installed survey owns the geometry. Tickets own only an edition
// of the terrain choice. No artwork, script, historical actor or inventory
// becomes part of the road ledger.
import {compile,hex} from '../world.mjs'
import {hash} from './author.mjs'

const sources=Array.from({length:12},(_,i)=>(i<9?'desert':'desrt')+(i+1))
const books=new WeakMap()
export async function loadDesert(root,read){
  const rows=await Promise.all(sources.map(read))
  const pages=rows.map((r,i)=>{
    const m=r.maps?.find(m=>m.survey?.level===0)
    if(r.id!=='survey-'+sources[i]||m?.survey?.source!==sources[i]||
       !m.survey.ports.some(p=>p.kind==='edge'&&[-1,-2].includes(p.data[0])))
      throw Error('Incomplete desert survey '+sources[i])
    // Preserve fixtures, including working doors. Contents and scripts
    // belong to the old scenario. Nothing here is a new source of loot.
    const objects=m.objects.map(({container,bag,caps,action,...art})=>art)
    return {...m,actors:[],exits:[],objects}
  })
  books.set(root,pages)
}

export function stampDesert(root,ticket,card){
  if(card?.land==='desert'&&books.has(root))
    ticket.desert=1+hash('desert/'+ticket.stamp+'/'+ticket.id)%sources.length
  return ticket
}
export function destination(root,c,card){
  if(c.desert===undefined)return card
  if(!card||card.land!=='desert'||!books.has(root)||
     c.desert!==stampDesert(root,{id:c.id,stamp:c.stamp},card).desert)return
  return {...card,map:'trail-range-d'+c.desert+(c.east?'e':'w')+'-'+card.map.slice(12)}
}
export function desertAddress(id){
  const m=/^trail-range-d([1-9]|1[012])([ew])-(.+)$/.exec(id)
  if(m)return {index:Number(m[1])-1,east:m[2]==='e',original:'trail-range-'+m[3]}
}
// The map array runs from east to west. Keep the stagger in integer
// cells, including even/odd rows on either side of the origin.
export function surveyCell(tile){
  const x=199-tile%200,y=Math.floor(tile/200),half=x>>1
  return [4+Math.floor((3*half+y)/2)+(x&1),112+y-half]
}

function perimeter(page,scene){
  const open=new Set(scene.cells),edges=new Map()
  for(const p of page.survey.ports){
    if(p.kind!=='edge'||![-1,-2].includes(p.data[0]))continue
    const key=surveyCell(p.at).join(','),c=scene.byHex.get(key)
    if(open.has(c))edges.set(key,c)
  }
  return edges
}
const cell=p=>[p.col,p.row]
const key=p=>p.col+','+p.row
export function desertField(root,id,address,company,reg){
  const source=books.get(root)?.[address.index]
  if(!source)return
  return perimeterField(source,id,address,company,reg)
}
export function perimeterField(source,id,address,company,reg){
  const m={...source,id,title:company.title,range:company.range}
  const scene=compile(m,reg),edges=perimeter(source,scene)
  if(!scene.start||!edges.size)throw Error('No surveyed passage '+id)
  const ordered=[...edges.values()].sort((a,b)=>a.x-b.x)
  m.perimeter=ordered.map(cell)
  m.trailEnds=[cell(ordered[0]),cell(ordered.at(-1))]
  return placeCompany(m,scene,edges,company,address.east)
}
// The old city perimeter sometimes cuts across a continuous road.
// A seat on the far side can be connected in the editor but unreachable
// in play, where intermediate exit cells cannot be traversed.
function interior(start,edges){
  const open=new Set([start])
  for(const p of open)for(const q of p.near){
    if(!open.has(q)&&!edges.has(key(q)))open.add(q)
  }
  return open
}
export function placeCompany(m,scene,edges,company,east){
  const {id}=m
  // Transfer the booked formation relative to the incoming player, not
  // the procedural terrain. Translate as a unit if a wall or a rock
  // occupies a home. Preserve every internal offset and initial bearing.
  const from=hex(company,...company.trailEnds[Number(east)])
  const to=scene.start,open=m.ruin||m.coast?interior(to,edges):new Set(scene.cells)
  const gap=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.32)
  const near=scene.cells.filter(p=>gap(p,to)<1100).sort((p,q)=>gap(p,to)-gap(q,to))
  for(const origin of near){
    const homes=company.actors.map(a=>scene.at({x:origin.x+a.x-from.x,y:origin.y+a.y-from.y}))
    if(homes.some((p,i)=>{
      const a=company.actors[i]
      return !open.has(p)||edges.has(key(p))||p.near.length<2||gap(p,to)<310||
        a.ai==='hostile'&&gap(p,to)<=84*(a.reach+.1)&&!scene.trace(p,to,'sight')
    }))continue
    m.actors=company.actors.map((a,i)=>{
      const {x,y}=homes[i]
      const actor={...a,id:id.slice(6)+'-'+i,x,y}
      if(a.shifts){
        const q=homes[i].near.find(p=>!homes.includes(p)&&!edges.has(key(p))&&p!==to)
        actor.shifts=a.shifts.map(t=>({...t,cell:cell(t.kind==='home'&&q?q:homes[i])}))
      }
      return actor
    })
    return m
  }
  throw Error('No clear approach to '+id)
}
