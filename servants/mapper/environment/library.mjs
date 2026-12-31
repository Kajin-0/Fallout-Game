// Editor only. Materialize one group against the verified private survey.
// No source document, recipe interpreter or RNG is needed at play time.
import * as W from '../world.mjs'
import {instance} from '../construction.mjs'
import {recover,selectSource,surveyPin} from '../recovered.mjs'
import {create,ensure} from '../project.mjs'
import {layout,random,dry,stones,plants,edges,yards} from './shapes.mjs'
import {guards,connected,support,accepts,context} from './edit.mjs'
import {expected} from './levels.mjs'

const catalog=[]
function section(family,rows){
  for(const [id,name,site,pin,surface,axes,draw,side=''] of rows)
    catalog.push(Object.freeze({id,name,site,level:0,pin,family,surface,axes:Object.freeze(axes),draw,side}))
}
section('Grass and soil',dry)
section('Stone',stones)
section('Vegetation',plants)
section('Fields and banks',edges)
section('Yards and ruins',yards)
export const groups=Object.freeze(catalog)

function checked(map,d){
  ensure(map?.id==='survey-'+d.site+'-'+d.level&&!map.district&&map.elevation===d.level&&
    map.survey?.source===d.site&&map.survey.level===d.level,'Use the original unbound floor.')
  const text=JSON.stringify([map.terrain,map.objects,map.survey.pins])
  let x=2166136261
  for(let i=0;i<text.length;i++)x=Math.imul(x^text.charCodeAt(i),16777619)
  ensure((x>>>0)===expected[d.site],'The reference floor changed. Check the installation.')
}

const art=(reg,id)=>reg.get(id)?.tags?.[2]||''
const pin=h=>{const [x,y]=surveyPin(h);return {x,y}}
function originalHex(o){
  const r=(o.y-3584)/32,q=(o.x-411-42*r)/84
  return (r+Math.floor(q/2))*200+199-q
}
function palette(reg,map,d){
  const specimens=new Map()
  // Restrict the pool to static, non-interactive scenery on this level.
  for(const o of map.objects){
    const p=reg.get(o.proto)
    if(p?.tags[1]!=='scenery'||!p.survey||p.layer!=='props'||o.door||
        o.action||o.container||o.script||o.group||o.footprints)continue
    const hex=originalHex(o),name=p.tags[2]
    if(!Number.isInteger(hex)||hex<0||hex>=40000)continue
    const near=Math.hypot(o.x-pin(d.pin).x,(o.y-pin(d.pin).y)*2)
    if(!specimens.has(name)||specimens.get(name).near>near)specimens.set(name,{o,hex,near})
  }
  return name=>{
    const src=specimens.get(name)
    ensure(src,'Missing original support for '+name)
    const {o,hex}=src
    const part=recover({...d,pins:[hex],members:[o.id.slice(7)],count:1},map,reg)?.objects[0]
    ensure(part&&part.proto===o.proto,'Ambiguous original at '+hex)
    if(o.channels)part.channels=structuredClone(o.channels)
    return {part,hex}
  }
}

// Detached test bed on the original lattice. Keep the continuous ground
// beneath a bank, road or field. Never bring people, scripts or loot.
function yard(reg,d,m,seed){
  const focus=pin(d.pin),[u,v]=W.tileAt(m,focus)
  if(d.surface==='pass'){
    // Recover the complete composite and its original collision backing as
    // fixed yard context. Only the foreground population is procedural.
    const spec={...d,id:'cliff',pins:[15273,15503,14299,14492,15697,14886],count:6}
    const facet=recover(spec,m,reg)
    ensure(facet&&facet.objects.every(o=>/^mount0[1-6]$/.test(art(reg,o.proto))),'Incomplete cliff.')
    const {format,version,kit,width,height,origin,hexY,spawn,elevation,spatial}=m
    const map=structuredClone({format,version,kit,width,height,origin,hexY,spawn,elevation,spatial,
      terrain:m.terrain,survey:{pins:m.survey.pins,opaque:m.survey.opaque},
      objects:[],id:'yard-pass',actors:[],exits:[],title:d.name})
    instance(map,reg,facet,selectSource(spec,m)[0])
    return map
  }
  const terrain={},roll=random(seed),soil=[...new Set(Object.values(m.terrain))]
    .filter(id=>/^edg[45]/.test(art(reg,id)))
  const permitted={earth:/^edg/,green:/^grass/,field:/^(gar2|edg)/,
    verge:/^(edg|curb|crbm|road|cmt)/,bank:/^(edg|shore)/,apron:/^(edg|curb|crbm|road|cmt)/}
  const turf=Object.values(m.terrain).find(id=>art(reg,id)==='grass01')
  const fallback=d.surface==='green'?[turf].filter(Boolean):soil.filter(id=>/^edg5/.test(art(reg,id)))
  ensure(fallback.length,'Missing yard material.')
  const survey={pins:[]}
  for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
    const k=[u+i,v+j].join(),id=m.terrain[k]
    if(d.surface==='green'){terrain[k]=turf;continue}
    terrain[k]=permitted[d.surface].test(art(reg,id))?id:fallback[roll(fallback.length)]
  }
  const map={format:'servants.map',version:1,kit:{id:W.KIT,version:W.VERSION},
    id:'yard-'+d.id,title:d.name,width:21840,height:10400,origin:[327,3589],
    spatial:1,hexY:0,elevation:0,terrain,survey,objects:[],actors:[],exits:[]}
  const a=W.hexAt(map,focus)
  map.spawn=[a.col,a.row+6]
  if(d.id==='back-belt'){
    const y=W.project(map,...W.unproject(map,focus).map(Math.round)).y-5-3*32
    for(const c of W.compilePlay(map,reg).allCells)if(c.y<=y)survey.pins.push([c.col,c.row])
  }
  if(d.surface==='bank'){
    map.spawn[0]+=6
    const sea=[]
    for(const c of W.compilePlay(map,reg).allCells)
      if(/^shore(08|09|10)$/.test(art(reg,terrain[W.address(map,c)])))sea.push([c.col,c.row])
    survey.pins=sea
    survey.water=sea
  }
  return map
}

// Recover only the requested palette. An editor can reuse the verified
// compiler for multiple seeds without loading the whole location index.
export function prepare(reg,id,source){
  const d=groups.find(x=>x.id===id)
  ensure(d,'Unknown environment group.')
  checked(source,d)
  const choose=palette(reg,source,d),cache=new Map()
  const variants=new Map()
  for(const id of new Set(Object.values(source.terrain))){
    const name=art(reg,id)
    // Only interchange complete soil prints. Never shuffle fitted joins.
    if(!/^edg[45]00[0-8]$/.test(name))continue
    const stem=name.slice(0,4)
    if(!variants.has(stem))variants.set(stem,[])
    variants.get(stem).push(id)
  }
  function generate(seed){
    const cells=layout(d,seed),evidence=[]
    const objects=cells.map(({q,r,art},i)=>{
      if(!cache.has(art))cache.set(art,choose(art))
      const {part,hex}=cache.get(art)
      evidence.push({art,hex})
      // The support is the first hex of a square, not its image centre.
      return {...structuredClone(part),id:'pin-'+(i+1),x:84+84*q+42*r,y:-5+32*r}
    })
    return {id:'env-'+id,name:d.name,survey:true,objects,floor:[],seed,evidence,
      environment:d,variants}
  }
  return {descriptor:d,generate,bed:seed=>yard(reg,d,source,seed),focus:pin(d.pin)}
}

// Stage on a copy. A refusal never consumes an ID or leaves half a floor.
export function place(map,reg,plan,point,options={}){
  ensure(map.survey&&map.spatial&&!map.district&&!map.survey.source,'Choose a detached survey-lattice draft.')
  const d=plan.environment
  const next={...map,terrain:{...map.terrain}},roll=random(plan.seed)
  const placed=instance(next,reg,plan,point)
  ensure(context(map,reg,d,placed.objects),'This composition needs its documented edge or backing.')
  const before=guards(map,reg,placed.objects,options)
  const used=new Set()
  for(const o of placed.objects){
    o.prefab.seed=plan.seed
    o.prefab.surface=d.surface
    const prior=support(map,reg,o,d),address=W.address(map,o)
    if(used.has(address))continue
    used.add(address)
    const bare=d.id==='dust-scuff'||d.id==='washout'
    const choices=plan.variants.get(bare?'edg4':art(reg,prior).slice(0,4))?.filter(id=>{
      if(id===prior)return false
      return ![[1,0],[0,1],[-1,0],[0,-1]].some(([x,y])=>{
        const [u,v]=W.tileAt(map,o)
        return next.terrain[[u+x,v+y]]===id
      })
    })
    if(!choices?.length)continue
    const tile=choices[roll(choices.length)]
    next.terrain[address]=tile
    o.soil={under:prior,print:tile}
    placed.tiles.push([address,tile])
  }
  const after=W.compilePlay(next,reg)
  connected(before,after,options)
  map.terrain=next.terrain;map.objects=next.objects
  return placed
}

// Choose only a supported origin in the detached example. Never translate
// an author's click behind their back. A stamp either fits there or fails.
export function trialPoint(reg,map,recipe,plan){
  const [u,v]=W.tileAt(map,recipe.focus),d=recipe.descriptor,candidates=[]
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    const p=W.project(map,u+i,v+j)
    const objects=plan.objects.map(o=>({...o,x:o.x+p.x,y:o.y+p.y}))
    if(objects.some(o=>!accepts(map,reg,o,d)))continue
    if(!context(map,reg,d,objects))continue
    const a=W.hex(map,...map.spawn)
    if(objects.some(o=>Math.abs(o.x-a.x)<145&&Math.abs(o.y-a.y)<65))continue
    candidates.push({p,distance:Math.hypot(p.x-recipe.focus.x,(p.y-recipe.focus.y)*2)})
  }
  candidates.sort((a,b)=>a.distance-b.distance)
  ensure(candidates.length,'No supported practice position.')
  return candidates[0].p
}

export function demonstrate(reg,recipe,seed){
  const map=recipe.bed(seed),plan=recipe.generate(seed)
  const point=trialPoint(reg,map,recipe,plan)
  const placed=place(map,reg,plan,point)
  return {root:create('trial-'+recipe.descriptor.id,plan.name,map),placed,plan,point}
}
