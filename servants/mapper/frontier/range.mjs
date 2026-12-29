// Ordinary traffic occupies a single local slot. Its card and resident IDs
// identify a layout. The stamp identifies this particular passing party.
import {hash,mix} from './author.mjs'
import {lay} from './wilds.mjs'
import {paths,compile,hex} from '../world.mjs'

export const families=[]
const cards=new Map()
const charts=new WeakSet()
export const registerTraffic=routes=>charts.add(routes)
// The ticket displays this single probability. The age of the character,
// player level and remaining number of unique stories have no influence.
export function durationRisk(routes,kind,minutes){
  if(!charts.has(routes))return Math.min(20,Math.floor(minutes/240)*2)
  const hourly={pipeline:.15,flats:.16,ruts:.11,range:.19,ridge:.27,alkali:.21,highway:.24,coast:.30}
  // A whole journey can offer just one local stop. Diminishing returns
  // leave a quiet tail even on multi-day passages.
  return Math.round(30*(1-(1-hourly[kind])**(minutes/120)))
}
const place=(skin,name,hp,reach,xp,scale)=>({skin,name,hp,reach,xp,scale,ai:'hostile',faction:'creature',side:skin})
const rat={...place('Rat','Grain rat',7,4,6,.74),stats:{agility:1,perception:4}}
const scorpion=place('Radscorpion','Radscorpion',22,4,25,.85)
function family(id,title,kinds,hint,variants){
  families.push({id,kinds:kinds.split(' '),variants:variants.map(([land,cast,...props],variant)=>{
    const key='range-'+id+'-'+variant
    const card={id:key,map:'trail-'+key,title,hint,land,cast,props,danger:true,family:id,variant,seed:hash(key)}
    cards.set(key,card)
    return card
  })})
}
family('grain','The split sack','pipeline flats ruts range','Rats have chewed through a grain sack. They turn on anything that comes near the spill.',[
  ['field',[[rat,839,581],[rat,992,662]],['three-cartons',900,520]],
  ['homestead',[[rat,1157,423],[rat,1028,645],[rat,1259,609]],['three-cartons',1112,557]],
  ['service',[[rat,778,674],[rat,1262,465]],['three-cartons',848,570],['three-cartons',1164,547]]
])
family('ford','One dry stone','pipeline ruts flats range alkali ridge highway coast','A curved tail pokes out from under a rock. The banks slope away on both sides.',[
  ['creek',[[scorpion,1037,581]],['cone-rock',948,633]],
  ['runoff',[[scorpion,790,703]],['crow-rock',866,620],['cone-rock',1242,506]],
  ['canyon',[[scorpion,1244,462]],['cone-rock',1181,554],['crow-rock',1062,631]]
])
export const enabled=root=>root.charter===1&&!!root.encounters
export function roadCard(root,c){
  const card=enabled(root)&&cards.get(c.id)
  if(!card)return c.family===undefined&&c.stamp===undefined&&root.encounters?.find(k=>k.id===c.id)
  if(c.reason!==false||c.family!==card.family||c.variant!==card.variant||
    !/^\d+\/(leg|mile)\/\d+$/.test(c.stamp))return
  return card
}
export function ordinary(r,kind,leg,bearing,hasStory,mode,skill,sneak){
  const stamp=r.seed+'/'+(leg?'leg':'mile')+'/'+(leg||r.survey.walked)
  const dice=mix(hash('traffic/'+stamp+'/'+bearing))
  // The existing exposure roll has already succeeded. Partition it instead
  // of rolling a second time. Freight favors quiet and authored meetings.
  if(hasStory&&dice()>(mode==='freight'?.27:kind==='pipeline'?.68:.58))return
  let pool=families.filter(f=>f.kinds.includes(kind))
  if(pool.length>1)pool=pool.filter(f=>f.id!==r.events.rangeLast)
  if(!pool.length)return
  const f=pool[Math.floor(dice()*pool.length)]
  const card=f.variants[Math.floor(dice()*f.variants.length)]
  const bypass=!!(mode==='freight'||r.events.scout||skill>=40||sneak||dice()<.55)
  return {id:card.id,family:f.id,variant:card.variant,stamp,east:dice()<.5,bypass,reason:false}
}

export function terrainFor(id,reg){
  if(!id?.startsWith('trail-range-'))return
  const card=cards.get(id.slice(6))
  if(!card)return
  const b=lay({maps:[]},reg,card,()=>{}),m=b.m
  for(const [i,[proto,x,y]] of card.props.entries())
    b.put('bank-'+i,proto,x,y,{sight:true,channels:{light:.7,shot:true,cover:.95},foot:[50,26]})
  m.spawn=b.xy(285,769)
  m.trailEnds=[m.spawn,b.xy(1760,421)]
  const grid=compile(m,reg),connected=paths(grid.start).cost
  const exits=m.trailEnds.map(p=>grid.at(hex(m,...p)))
  const homes=[...connected.keys()].filter(p=>p.near.length>=3&&exits.every(e=>Math.hypot(p.x-e.x,p.y-e.y)>310))
  for(const [i,[spec,x,y]] of card.cast.entries()){
    const score=p=>Math.hypot(p.x-x,1.5*(p.y-y))
    const spot=homes.sort((a,b)=>score(a)-score(b)).find(p=>m.actors.every(a=>a.x!==p.x||a.y!==p.y))
    m.actors.push({id:card.id+'-'+i,role:card.title,x:spot.x,y:spot.y,dir:spot.x<1000?1:4,...spec})
  }
  m.range=card.family
  return m
}

// Keep only the current occurrence, including while it is the journey's
// underlying field. A second party must never inherit someone's corpse.
export function retireRange(visit,state,keep){
  for(const id of Object.keys(visit.regions)){
    if(id===keep||!id.startsWith('trail-range-')||!cards.has(id.slice(6)))continue
    delete visit.regions[id]
    const zone='mapper-'+id
    for(const k of Object.keys(state.npcCombat||{}))if(k.startsWith(zone+':'))delete state.npcCombat[k]
    for(const table of [visit.deaths,visit.seen])for(const k of Object.keys(table))if(k.startsWith(id.slice(6)+'-'))delete table[k]
    for(const list of ['drops','traps'])if(state[list])state[list]=state[list].filter(d=>d.zoneId!==zone)
  }
}

// Occupational roles are local to this passing party. Nothing here is a
// company member, town faction, dispatch rider or named story resident.
function fighter(name,skin,profile,weapon,hp,skill,side='cutters',opposed='wagons'){
  const gun=weapon&&weapon!=='spear'
  return {name,skin,profile,weapon,hp,ai:'idle',xp:side==='cutters'?18:0,side,opposed,
    faction:'neutral',reach:5,skills:{[gun?'smallGuns':weapon?'meleeWeapons':'unarmed']:skill},
    stats:{agility:6,perception:gun?8:5},bag:weapon?{[weapon]:1}:{},caps:gun?2:0,
    load:gun?3:0,scale:.96}
}
const guard=fighter('Caravan guard','Leather','protector','pistol',30,62,'wagons','cutters')
const raider=fighter('Highway robber','Jacket','skirmisher','pistol',22,57)
const hand=fighter('Pole man','Jacket','pike','spear',17,54)
const merchant={...fighter('Caravan merchant','Vault13Female','civilian',null,20,20,'wagons','cutters'),
  charge:true,bag:{boxOfNoodles:1},caps:3,scale:.91}
family('convoy','The short load','pipeline flats ruts range highway',
  'A caravan guard is trading shots with highway robbers. The merchant has left the freight in the road. Keep clear of the line of fire.',[
  ['blacktop',[[guard,760,562],[merchant,632,736],[raider,1285,518],[hand,1371,691]],['three-cartons',738,674]],
  ['wreck',[[guard,1183,556],[merchant,1314,406],[raider,731,606],[hand,951,803]],['cone-rock',1197,458]],
  ['service',[[guard,1017,420],[merchant,878,354],[raider,1001,773],[hand,1427,513]],['three-cartons',823,483],['cone-rock',1321,684]]
])
const dog={...place('Dog','Feral dog',13,7,12,.9),side:'pack',profile:'pack',
  skills:{unarmed:59},stats:{agility:6,perception:6}}
family('pursuit','Loose on the road','pipeline range ruts flats highway',
  'Dogs are running down a fresh set of boot prints. One has already doubled back.',[
  ['desert',[[dog,708,731],[dog,1180,352]],['cone-rock',1087,521]],
  ['blacktop',[[dog,1328,532],[dog,1246,684],[dog,872,454]],['crow-rock',975,600]],
  ['field',[[dog,952,386],[dog,989,792]],['three-cartons',816,620],['crow-rock',1271,505]]
])
