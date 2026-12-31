// Road encounters use the installed scene and its original ports. They
// don't inherit inventory, scripts or the historical encounter population.
import {compile} from '../world.mjs'
import {hash} from './author.mjs'
import {surveyCell,placeCompany} from './desert.mjs'

const books=new WeakMap(),shores=new WeakMap()
const names=Array.from({length:12},(_,i)=>i<6?'mountn'+(i+1):'cave'+(i-6))
const eligible=c=>c?.land==='pass'||c?.land==='canyon'
const select=c=>1+hash('highlands/'+c.stamp+'/'+c.id)%names.length
const pair=p=>[p.col,p.row]
const key=p=>pair(p).join(',')
const route=(id,z)=>id.replace(/^(trail-range-[us]\d+[ew])\d-/,(_,stem)=>stem+z+'-')

export async function loadHighlands(root,read){
  books.set(root,await levelsFor(names,read,false))
}

// The coast includes a shore with a linked lower deck. Use exactly the
// same passage and visit machinery as the mountains, in its own namespace.
const coastNames=Array.from({length:12},(_,i)=>'coast'+(i+1))
// Slot 112 names a missing file in the registry. Only this encounter
// book accepts the self-identified twelfth shore. Never alias town IDs.
export async function loadCoasts(root,read){
  shores.set(root,await levelsFor(coastNames,read,true))
}
async function levelsFor(names,read,coast){
  const sites=[]
  for(const name of names){
    const site=await read(name)
    // Only the registered filename identifies the source. One header
    // repeats a different mountain's number.
    if(site.id!=='survey-'+name)throw Error('Wrong highland survey '+name)
    const levels=[]
    for(const m of site.maps){
      let s=m.survey
      if(coast){
        if(name==='coast12'&&s.index!==112)throw Error('Unverified twelfth coast')
        if(!s.level&&!s.water?.length)throw Error('Missing shoreline mask '+name)
        if(s.water)s={...s,pins:s.pins.concat(s.water)}
      }
      if(s.source!==name||s.level!==m.elevation)throw Error('Invalid mountain level')
      // An extra surface with no recorded connection is not an entrance.
      if(s.level!==s.entry[1]&&!s.ports.some(p=>p.kind==='edge'&&p.data[0]>=0))continue
      const objects=m.objects.map(({container,bag,caps,action,...art})=>art)
      const grid=s.ports.filter(p=>p.kind==='edge')
      const indoor=!grid.some(p=>p.data[0]<0)
      levels[s.level]={...m,survey:s,objects,actors:[],exits:[],indoor,lighting:true}
    }
    if(!levels[0])throw Error('Missing highland approach')
    sites.push(levels)
  }
  return sites
}

// Select only after the company and detection result have been booked.
// Industrial barricades and wreck-specific descriptions keep their fields.
const coastal=card=>['ford','patrol','overlook','roadblock'].includes(card?.family)
const coastNumber=c=>1+hash('shore/'+c.stamp+'/'+c.id)%coastNames.length
export function stampCoast(root,c,card,kind){
  if(kind!=='coast'||!coastal(card)||!shores.has(root))return false
  c.coast=coastNumber(c)
  return true
}
export function coastDestination(root,c,card){
  if(!coastal(card)||!shores.has(root)||c.desert!==undefined||c.highland!==undefined||
      c.ruin!==undefined||c.coast!==coastNumber(c))return
  return {...card,map:'trail-range-s'+c.coast+(c.east?'e':'w')+'0-'+card.map.slice(12)}
}

export function stampHighland(root,c,card){
  if(eligible(card)&&books.has(root))c.highland=select(c)
  return c
}
export function highlandDestination(root,c,card){
  if(c.highland===undefined)return card
  if(c.desert!==undefined||!books.has(root)||!eligible(card)||c.highland!==select(c))return
  return {...card,map:'trail-range-u'+c.highland+(c.east?'e':'w')+'0-'+card.map.slice(12)}
}
export function highlandAddress(id){
  const m=/^trail-range-[us]([1-9]|1[012])([ew])([012])-(.+)$/.exec(id)
  if(m)return {coast:id.startsWith('trail-range-s'),index:Number(m[1])-1,east:m[2]==='e',level:Number(m[3]),entry:route(id,0),original:'trail-range-'+m[4]}
}
export function sameStop(id,entry){
  return id===entry||!!entry&&highlandAddress(id)?.entry===entry
}
export function highlandField(root,id,address,card,formation,reg){
  const levels=(address.coast?shores:books).get(root)?.[address.index],z=address.level,source=levels?.[z]
  if(!source||!(address.coast?coastal:eligible)(card))return
  const m={...source,id,range:card.family,title:card.title,exits:[],highland:true}
  if(address.coast)m.coast=true
  const s=m.survey
  const inbound=levels.flatMap(level=>level.survey.ports.filter(p=>p.kind==='edge'&&p.data[0]>=0&&p.data[2]===z))
  if(z)m.spawn=surveyCell(inbound[0].data[1])
  m.entryRotation=s.entry[2]
  const scene=compile(m,reg),open=new Set(scene.cells)
  const at=n=>scene.byHex.get(surveyCell(n).join(','))
  const edges=new Map(),world=new Map(),passages=new Map()
  for(const p of s.ports){
    if(p.kind!=='edge')continue
    const [map,tile,to,rotation]=p.data
    const c=at(p.at)
    if(!open.has(c))continue
    edges.set(key(c),c)
    if(map<0){world.set(key(c),c);continue}
    const target=levels[to]
    if(map!==s.index||!target||!target.survey.ports.some(q=>q.kind==='edge'&&q.data[0]===map&&q.data[2]===z))
      throw Error('Unpaired cave grid '+id)
    if(!passages.has(to)){
      passages.set(to,{id:'level-'+to,target:'level-'+z,to:route(id,to),
        label:target.indoor?'Enter the cave':'Leave the cave',minutes:0,
        arrival:surveyCell(tile),rotation,cell:pair(c),grid:[]})
    }
    const exit=passages.get(to)
    if(String(exit.arrival)!==String(surveyCell(tile))||exit.rotation!==rotation)throw Error('Split cave landing')
    exit.grid.push(pair(c))
  }
  m.exits=[...passages.values()]
  const ordered=[...world.values()].sort((a,b)=>a.x-b.x)
  if(world.size){
    m.perimeter=ordered.map(pair)
    m.trailEnds=[m.perimeter[0],m.perimeter.at(-1)]
  }
  if(!scene.start||!edges.size||!z&&!world.size)throw Error('No mountain approach '+id)
  // Keep the far ends of both passages free on the player's return.
  m.landings=inbound.map(p=>surveyCell(p.data[1]))
  for(const p of inbound){
    const c=at(p.data[1])
    if(!open.has(c))throw Error('Unreachable cave landing '+id)
    edges.set(key(c),c)
  }
  if(z)return m
  return placeCompany(m,scene,edges,formation(),address.east)
}
