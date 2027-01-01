// Ordinary traffic uses mileage and ticket reservations. Its card and resident IDs
// identify a layout. The stamp identifies this particular passing party.
import {reserveApproach,approach,deploy,suffix} from './formations.mjs'
import {reserve,trackingInputs} from './detection.mjs'
import {hash,mix} from './author.mjs'
import {lay} from './wilds.mjs'
import {paths,compile,hex,HEX} from '../world.mjs'

import {desertField,desertAddress,destination,stampDesert} from './desert.mjs'
import {stampCoast,coastDestination,stampHighland,highlandDestination,highlandAddress,highlandField,sameStop} from './highlands.mjs'
import {pavement,ruinAddress,ruinDestination,ruinField,stampRuin} from './ruins.mjs'
import {companies,bookCompany,oreCompany} from './companies.mjs'
const fields=new Map(),options=new Map()
export const families=[]
const cards=new Map()
const charts=new WeakSet()
export const registerTraffic=routes=>charts.add(routes)
// The ticket displays this single probability. The age of the character,
// player level and remaining number of unique stories have no influence.
export function durationRisk(routes,kind,minutes){
  if(!charts.has(routes))return Math.min(20,Math.floor(minutes/240)*2)
  const hourly={pipeline:.15,flats:.16,ruts:.11,range:.19,ridge:.27,alkali:.21,highway:.24,coast:.30}
  // This prices entry into traffic. Diminishing returns
  // leave a quiet tail even on multi-day passages.
  const weight=kind==='pipeline'?30:kind==='ruts'?42:46
  return Math.round(weight*(1-(1-hourly[kind])**(minutes/120)))
}
const place=(skin,name,hp,reach,xp,scale)=>({skin,name,hp,reach,xp,scale,ai:'hostile',faction:'creature',side:skin})
const rat={...place('Rat','Grain rat',7,4,6,.74),stats:{agility:1,perception:4}}
const scorpion=place('Radscorpion','Radscorpion',22,4,25,.85)
function family(id,title,kinds,hint,variants,extra={}){
  families.push({id,...extra,kinds:kinds.split(' '),variants:variants.map(([land,cast,...props],variant)=>{
    const key='range-'+id+'-'+variant
    const card={id:key,map:'trail-'+key,title,hint,land,cast,props,danger:true,family:id,variant,seed:hash(key)}
    cards.set(key,card)
    const choices=companies(card)
    options.set(key,choices)
    fields.set(key,card)
    for(const v of choices)fields.set(v.id,v)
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
  if(!card)return c.approach===undefined&&c.coast===undefined&&c.ruin===undefined&&c.highland===undefined&&c.desert===undefined&&c.company===undefined&&c.family===undefined&&c.stamp===undefined&&root.encounters?.find(k=>k.id===c.id)
  if(c.reason!==false||c.family!==card.family||c.variant!==card.variant||
    !/^\d+\/(mile\/\d+|leg\/\d+(\/[1-4])?)$/.test(c.stamp))return
  const resolve=party=>approach(c.coast!==undefined?coastDestination(root,c,party):ruinDestination(root,c,highlandDestination(root,c,destination(root,c,party))),c)
  if(c.company===undefined)return resolve(card)
  // The field has its own map and actor namespace. The road book and
  // mileage ledger must still see the original booked encounter ID.
  const field=options.get(c.id).find(o=>o.company===c.company)
  return field&&resolve({...field,id:card.id})
}
export function ordinary(r,kind,leg,bearing,hasStory,mode,skill,sneak,s={},root,watch=0,road,cellAt){
  const stamp=r.seed+'/'+(leg?'leg':'mile')+'/'+(leg||r.survey.walked)+(watch?'/'+watch:'')
  const dice=mix(hash('traffic/'+stamp+'/'+bearing))
  // The existing exposure roll has already succeeded. Partition it instead
  // of rolling a second time. Freight favors quiet and authored meetings.
  if(hasStory&&dice()>(mode==='freight'?.27:kind==='pipeline'?.68:.58))return
  let pool=families.filter(f=>f.kinds.includes(kind))
  if(pool.length>1)pool=pool.filter(f=>f.id!==r.events.rangeLast)
  if(!pool.length)return
  // Keep the ticket's next draws for variant, avoidance and approach.
  // A separate deterministic partition adds wildlife without rerolling
  // exposure or shuffling the pre-existing layouts against each other.
  const extra=pool.filter(f=>f.wild&&(!f.routes||f.routes.includes(bearing)))
  pool=pool.filter(f=>!f.wild)
  const pick=dice()
  const wild=mix(hash('fauna/'+stamp+'/'+bearing))()*(extra.length+pool.length)
  let f=wild<extra.length?extra[Math.floor(wild)]:pool[Math.floor(pick*pool.length)]
  if(!f)return
  // Only partition a successful ordinary stop. Keep a quiet freight
  // ride, the wildlife draw and the previous-family exclusion.
  const open=leg&&mode==='foot'&&pool.some(v=>v.id==='pincer')
  const ore=open&&oreCompany(bearing,stamp,s.profile?.level||1)
  if(ore)f=pool.find(v=>v.id==='pincer')
  else if(mode==='foot'&&!f.wild){
    const opposed=v=>v.variants[0].cast.some(([a])=>a.opposed)
    const clashes=pool.filter(opposed)
    const part=mix(hash('skirmish/'+stamp+'/'+bearing))
    if(clashes.length&&!opposed(f)&&part()<(['pipeline','ruts','flats'].includes(kind)?.075:.15))
      f=clashes[Math.floor(part()*clashes.length)]
  }
  const card=f.variants[Math.floor(dice()*f.variants.length)]
  if(mode!=='freight'&&!r.events.scout&&skill<40&&!sneak)dice() // preserve approach
  const ticket={id:card.id,family:f.id,variant:card.variant,stamp,east:dice()<.5,reason:false}
  const company=ore||bookCompany(options.get(card.id),bearing,stamp,road)
  if(company)ticket.company=company
  reserveApproach(ticket,s)
  reserve(ticket,stamp,trackingInputs(s,skill),false,cellAt)
  if(stampCoast(root,ticket,card,kind))return ticket
  stampDesert(root,ticket,card)
  stampHighland(root,ticket,card)
  return stampRuin(root,ticket,card)
}

export function terrainFor(id,reg,root){
  if(!id?.startsWith('trail-range-'))return
  const tag=suffix.exec(id)
  if(tag)return deploy(terrainFor(id.slice(0,tag.index),reg,root),reg,id,tag)
  const city=ruinAddress(id)
  if(city){
    if(!pavement(fields.get(city.original.slice(6))))return
    return ruinField(root,id,city,terrainFor(city.original,reg),reg)
  }
  const upland=highlandAddress(id)
  if(upland)return highlandField(root,id,upland,fields.get(upland.original.slice(6)),()=>terrainFor(upland.original,reg),reg)
  const address=desertAddress(id)
  if(address){
    if(fields.get(address.original.slice(6))?.land!=='desert')return
    return desertField(root,id,address,terrainFor(address.original,reg),reg)
  }
  const card=fields.get(id.slice(6))
  if(!card)return
  // Generate the same ground and cover from the original card.
  const b=lay({maps:[]},reg,cards.get(card.original)||card,()=>{}),m=b.m
  m.id=card.map;m.title=card.title
  for(const [i,[proto,x,y]] of card.props.entries())
    b.put('bank-'+i,proto,x,y,{sight:true,channels:{light:.7,shot:true,cover:.95},foot:[50,26]})
  m.spawn=b.xy(285,769)
  m.trailEnds=[m.spawn,b.xy(1760,421)]
  const grid=compile(m,reg),connected=paths(grid.start).cost
  const exits=m.trailEnds.map(p=>grid.at(hex(m,...p)))
  const homes=[...connected.keys()].filter(p=>p.near.length>=3&&exits.every(e=>Math.hypot(p.x-e.x,p.y-e.y)>310))
  for(const [i,[spec,x,y]] of card.cast.entries()){
    const score=p=>Math.hypot(p.x-x,1.5*(p.y-y))
    // Both approaches afford a decision, even on a failed scouting roll.
    // Keep the guard's normal detection range and choose a perch farther
    // back or behind real cover. Opposed parties retain their own lanes.
    const safe=p=>spec.ai!=='hostile'||exits.every(e=>
      Math.hypot(p.x-e.x,(p.y-e.y)*1.32)>HEX.dx*(spec.reach+.1)||grid.trace(p,e,'sight'))
    const spot=homes.sort((a,b)=>score(a)-score(b)).find(p=>safe(p)&&m.actors.every(a=>a.x!==p.x||a.y!==p.y))
    m.actors.push({id:card.id+'-'+i,role:card.title,x:spot.x,y:spot.y,dir:spot.x<1000?1:4,...spec})
  }
  // Use the resident schedule and ordinary collision reservations.
  // Workers put the tools away at night. Never schedule an exit tile.
  for(const a of m.actors.filter(t=>t.job)){
    const p=grid.at(a),q=p.near.find(v=>!m.actors.some(t=>v===grid.at(t))&&homes.includes(v))
    if(q)a.shifts=[{at:360,kind:'work',cell:[p.col,p.row],dir:2},
      {at:1080,kind:'home',cell:[q.col,q.row],dir:1}]
  }
  m.range=card.family
  return m
}

// Keep only the current occurrence, including while it is the journey's
// underlying field. A second party must never inherit someone's corpse.
export function retireRange(visit,state,keep){
  for(const id of Object.keys(visit.regions)){
    if(sameStop(id,highlandAddress(keep)?.entry||keep)||!id.startsWith('trail-range-'))continue
    const original=ruinAddress(id)?.original||highlandAddress(id)?.original||desertAddress(id)?.original||id
    if(!fields.has(original.slice(6).replace(suffix,'')))continue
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
const rock=(x,y)=>['cone-rock',x,y]
const stack=(x,y)=>['three-cartons',x,y]
const bank=(x,y)=>['crow-rock',x,y]
const pup={...scorpion,name:'Baby radscorpion',scale:.52,xp:7,hp:9,ac:4,
  profile:'predator',skills:{unarmed:41},stats:{agility:3,perception:4},reach:3,young:true}
const nest={...scorpion,name:'Brood defender',reach:5}
const sentry={...dog,name:'Scrap dog',profile:'predator',reach:3}
family('burrow','Holes in the bank','ruts flats range ridge',
  'Fresh tunnels open on both sides of the cut. Rats are coming up behind the rocks.',[
  ['canyon',[[rat,863,482],[rat,885,747],[rat,1054,518],[rat,1176,685]],rock(971,637),rock(1128,461)],
  ['pass',[[rat,772,601],[rat,952,400],[rat,1066,410],[rat,1223,421]],bank(813,525),bank(1178,576)],
  ['runoff',[[rat,718,724],[rat,1068,654],[rat,984,472],[rat,1185,546],[rat,1354,350]],rock(943,594)]
])
family('carrion','Possession','ruts range flats alkali highway',
  'Something has been dragged under the brush. The dogs only bare their teeth when you get close.',[
  ['graves',[[sentry,884,712],[sentry,985,608]],bank(916,638)],
  ['creek',[[sentry,1244,512],[sentry,1036,431],[sentry,1093,633]],rock(1151,520)],
  ['homestead',[[sentry,720,628],[sentry,1295,512]],stack(782,539),bank(1173,602)]
])
family('brood','A clicking sound','pipeline alkali ridge coast',
  'One heavy track, several little ones. The young are close to the mouth of the nest.',[
  ['desert',[[nest,908,524],[pup,756,675],[pup,1285,529]],bank(1050,569)],
  ['canyon',[[nest,1243,552],[pup,919,415],[pup,862,629]],rock(1131,522),bank(890,533)],
  ['pass',[[pup,789,390],[nest,963,750],[pup,1298,453],[pup,1130,417]],rock(926,632)]
])
function rough(name,skin,style,weapon,hp,skill,reach,extras={}){
  return {...fighter(name,skin,style,weapon,hp,skill,'roughs',''),xp:weapon?20:10,reach,ai:'hostile',...extras}
}
const fists=rough('Road bruiser','PrimitiveMale','brawler',null,21,64,5)
const picker=rough('Hungry scavenger','LongHairJacket','scavenger',null,15,48,4,{caps:1})
const stick=rough('Spear carrier','Leather','pike','spear',21,57,5)
const revolver=rough('Road gunman','Jacket','skirmisher','pistol',20,54,6)
const shotgun=rough('Wreck gunner','Leather','shotgun','combatShotgun',25,61,6,{load:2})
const rifle=rough('Ridge shooter','Jacket','marksman','huntingRifle',23,63,8,{load:3})
const spray=rough('Gang gunner','Leather','burst','smg10',24,51,7,{load:5})
const veteran=rough('Hired rifle','Combat','veteran','huntingRifle',32,71,8,
  {load:4,dt:3,dr:20,bag:{huntingRifle:1,shot:1,fmj223:2},xp:36})
const escort=rough('Rearguard','Metal','protector','pistol',31,63,7,
  {load:3,dt:2,dr:15,bag:{pistol:1,ammo:2},xp:28})
const carrier=rough('Runner','PrimitiveFemale','civilian',null,17,31,5,
  {xp:0,bag:{meatJerky:1},charge:true})
family('shake','Lunch money','pipeline flats ruts',
  'A hungry pair want your lunch. Empty fists and empty stomachs. They leave a gap along the far bank.',[
  ['homestead',[[picker,755,652],[picker,893,726]],stack(874,591)],
  ['creek',[[picker,1287,487],[fists,935,510]],bank(1030,582)],
  ['field',[[fists,1038,733],[picker,1177,388]],stack(1082,545),stack(926,565)]
])
family('stakes','Stick fence','pipeline ruts range flats',
  'Spears sticking through a gap in the fence. Two sets of feet, moving out of step.',[
  ['field',[[stick,938,574],[fists,1114,426]],stack(818,645),stack(948,447)],
  ['homestead',[[stick,1282,638],[stick,1134,407]],bank(1237,558),stack(984,673)],
  ['pass',[[stick,816,497],[picker,1361,448]],bank(735,628),rock(949,714)]
])
family('pincer','Both shoulders','range alkali highway',
  'Pistol fire from opposite sides of the track. The middle is open for a reason.',[
  ['runoff',[[revolver,904,387],[revolver,1096,811]],rock(812,514),bank(1191,637)],
  ['blacktop',[[revolver,690,573],[revolver,1402,496]],stack(1028,580)],
  ['creek',[[revolver,756,418],[revolver,1328,670]],bank(935,560),bank(1148,497)]
])
family('wreckers','Breakdown lane','highway alkali coast',
  'A double barrel follows the road from behind a wreck. The gunner wants you close.',[
  ['wreck',[[shotgun,878,655],[picker,1174,512]],stack(799,577)],
  ['service',[[shotgun,1215,544],[fists,740,673]],rock(1143,614),stack(1425,434)],
  ['blacktop',[[shotgun,1081,362],[picker,1135,789]],bank(939,539),bank(1124,493)]
])
family('overlook','Windage','ridge coast',
  'A rifle muzzle catches the light above the crossing. Plenty of stone on the way up.',[
  ['pass',[[rifle,1016,317]],rock(722,504),rock(1296,434)],
  ['canyon',[[rifle,1329,634],[picker,798,501]],rock(1070,642),bank(974,503)],
  ['desert',[[rifle,743,793],[dog,1142,405]],bank(969,751),rock(1181,632)]
])
family('rush','Out of the ditch','range flats ruts',
  'Runners fan out ahead of a gunman. They have a long way to come if you can keep them on one side.',[
  ['runoff',[[fists,784,652],[picker,934,768],[revolver,1142,585]],rock(835,475)],
  ['canyon',[[fists,1073,345],[stick,1274,479],[revolver,1129,670]],bank(1203,586)],
  ['desert',[[revolver,911,598],[fists,739,427],[fists,1216,705]],rock(1039,562)]
])
family('scrap','Scrap by weight','pipeline ruts flats range',
  'Pickers are driving people away from a load of scrap. One runs each time the others look away.',[
  ['service',[[picker,817,627],[carrier,1002,439],[picker,1193,747]],stack(933,558)],
  ['works',[[picker,1361,681],[stick,1267,458],[carrier,1085,519]],stack(1220,585)],
  ['wreck',[[fists,775,451],[picker,903,669],[carrier,1170,559]],stack(894,543),bank(999,635)]
])
family('gang','Collection day','range highway',
  'A crew with a submachine gun has closed the road. The gunner waves the others out of the firing lane.',[
  ['blacktop',[[spray,1135,559],[fists,833,412],[picker,808,744]],stack(1053,452)],
  ['service',[[spray,929,739],[stick,1261,456]],bank(1038,681),stack(818,554)],
  ['works',[[spray,881,438],[picker,1315,594],[fists,1094,652]],stack(1003,549)]
])
family('larder','Running provisions','ruts flats range',
  'A runner has a coat full of stolen food. The rear pair turn to hold the road while the food gets away.',[
  ['field',[[carrier,1061,596],[stick,810,727],[picker,879,538]],stack(939,665)],
  ['creek',[[carrier,997,452],[fists,1281,514],[fists,718,639]],bank(1051,526)],
  ['homestead',[[carrier,838,411],[carrier,1222,742],[revolver,1173,480]],stack(1088,612)]
])
family('claim','High grade','range alkali ridge',
  'Claim jumpers guard the cut. A gun covers the mouth and a lookout is watching the spoil heap.',[
  ['works',[[revolver,1121,617],[sentry,892,514]],rock(1088,510),stack(874,643)],
  ['canyon',[[stick,1034,680],[rifle,722,411]],bank(951,517)],
  ['pass',[[shotgun,1129,363],[picker,1091,716]],rock(997,460),bank(1172,547)]
])
family('cordon','Private road','ridge coast highway',
  'Hired guns have posted a cordon. Their front rank is watching both approaches. There is cover behind the barricade.',[
  ['pass',[[escort,901,593],[stick,1205,454]],rock(992,457),rock(1174,666)],
  ['works',[[revolver,764,671],[escort,1362,439],[picker,998,460]],stack(1056,570)],
  ['blacktop',[[escort,1136,742],[shotgun,926,362]],bank(887,534),bank(1231,556)]
])
const baggage={...carrier,name:'Powder carrier',skin:'Peasant',bag:{ammo:3}}
family('patrol','Rear echelon','coast ridge',
  'A veteran patrol is clearing the way for a powder carrier. The rifle hangs back. The armored guard stays close.',[
  ['pass',[[veteran,1316,410],[escort,952,633],[baggage,1220,695]],rock(1049,515)],
  ['canyon',[[veteran,731,645],[baggage,910,508],[escort,1087,434]],bank(830,571),rock(1130,604)],
  ['desert',[[veteran,983,338],[escort,968,739],[baggage,1177,668],[fists,1317,440]],stack(1031,584)]
])
// The rival groups start in sight where possible. No casualties or loot
// are selected at booking. The same people can be saved or turned against.
const worker={...merchant,name:'Runaway laborer',skin:'PrimitiveFemale',bag:{},caps:0}
const rear=fighter('Last worker','PrimitiveMale','brawler',null,22,66,'wagons','cutters')
const catcher={...hand,name:'Chain guard',hp:22}
const overseer={...raider,name:'Labor contractor',load:2}
family('flight','No more shifts','pipeline range ruts flats',
  'Workers are running from a chain guard. One has turned to face the contractor. The others are trying for open ground.',[
  ['field',[[worker,679,642],[rear,882,569],[catcher,1057,518],[overseer,1282,681]],stack(864,690)],
  ['homestead',[[worker,1322,459],[{...worker,skin:'Peasant'},1194,710],[rear,1069,579],[catcher,952,604],[catcher,753,382]],bank(1053,436)],
  ['creek',[[worker,1023,380],[rear,1087,522],[catcher,936,662],[overseer,1252,741]],rock(829,529)]
])
const contested=(a,side,opposed)=>({...a,side,opposed,ai:'idle',xp:0})
const delver=contested({...picker,name:'Scrap digger'},'diggers','nest')
const excavator=contested({...stick,name:'Scrap foreman'},'diggers','nest')
const sting=contested(scorpion,'nest','diggers')
const hatch=contested(pup,'nest','diggers')
family('dig','Under the casing','pipeline alkali ridge',
  'Scavengers have lifted a sheet of metal off a scorpion nest. The foreman is keeping the tail away with a spear.',[
  ['runoff',[[excavator,884,617],[delver,729,502],[sting,1060,580],[hatch,869,395]],stack(1170,439)],
  ['works',[[delver,1131,504],[excavator,1267,666],[sting,1101,645],[sting,788,439]],bank(878,570)],
  ['desert',[[delver,1019,407],[excavator,806,636],[hatch,704,504],[hatch,1013,548],[sting,1283,491]],rock(958,613)]
])
const patrolman={...guard,name:'Road patrol',profile:'veteran',skin:'Metal',dt:2,dr:10}
const bushwhacker={...raider,name:'Bushwhacker',weapon:'huntingRifle',profile:'marksman',bag:{huntingRifle:1,spear:1},load:2}
family('roadblock','Who stops whom','range highway coast',
  'A road patrol has walked into a rifle ambush. Shots are crossing the only clear lane.',[
  ['blacktop',[[patrolman,962,533],[rear,837,720],[bushwhacker,1346,406],[hand,1264,722]],stack(1189,616)],
  ['pass',[[patrolman,1223,511],[guard,1273,685],[bushwhacker,767,575],[raider,944,338]],bank(1031,504)],
  ['wreck',[[patrolman,744,576],[guard,987,778],[hand,762,428],[bushwhacker,1281,548]],rock(1126,690)]
])
const east=contested({...revolver,name:'Tow operator'},'tow','strip')
const west=contested({...stick,name:'Parts cutter'},'strip','tow')
const winch=contested({...fists,name:'Winch hand'},'tow','strip')
const breaker=contested({...picker,name:'Stripper',skin:'LongHairJacket'},'strip','tow')
family('wrecker','Sold twice','highway ruts flats',
  'One crew bought the wreck by the ton. The other bought it by the piece. Both crews came to collect.',[
  ['wreck',[[east,786,553],[winch,1038,594],[west,1165,546],[breaker,1236,691]],stack(1036,409)],
  ['service',[[east,1312,648],[winch,754,434],[west,1082,645],[breaker,863,716]],bank(996,542)],
  ['works',[[east,980,392],[winch,1012,472],[west,921,610],[west,1165,697]],stack(1288,620),stack(772,528)]
])
const traveler=contested({...worker,skin:'Peasant',name:'Stranded traveler'},'camp','pack')
const cook=contested({...stick,name:'Camp cook'},'camp','pack')
const feral=contested(dog,'pack','camp')
family('surrounded','A cold supper','pipeline ruts flats range ridge',
  'Dogs are closing on a stranded party. The cook is trying to keep them outside the camp.',[
  ['desert',[[traveler,1051,612],[cook,918,535],[feral,771,519],[feral,1277,636]],stack(999,722)],
  ['graves',[[traveler,902,513],[cook,1087,644],[feral,1071,414],[feral,887,702],[feral,1277,572]],bank(990,492)],
  ['homestead',[[traveler,1279,590],[cook,1094,554],[feral,882,450],[feral,900,635]],stack(1209,502)]
])

// Temporary native sprites. No pelts, merchandise, town allegiance or
// scripted story participants. The encounter supplies disposition.
const gecko={...place('Gecko','Gecko',16,5,16,.94),profile:'predator',
  skills:{unarmed:53},stats:{agility:5,perception:5}}
const pigRat={...place('PigRat','Pig rat',12,4,10,.94),profile:'pack',
  skills:{unarmed:46},stats:{agility:3,perception:4}}
const claw={...place('Deathclaw','Deathclaw',108,7,110,1.06),ac:12,dt:3,dr:18,
  profile:'predator',skills:{unarmed:82},stats:{agility:8,perception:7}}
const calf={...claw,name:'Baby deathclaw',hp:24,reach:4,scale:.59,xp:19,ac:6,dt:0,dr:4,
  young:true,profile:'pack',skills:{unarmed:51},stats:{agility:3,perception:4}}
family('steam','Warm ground','pipeline flats range',
  'Gecko tracks lead to the warm side of the wash. The lizards are up on their hind legs, watching the crossing.',[
  ['runoff',[[gecko,870,680],[gecko,1280,409]],rock(925,541),bank(1165,465)],
  ['works',[[gecko,1053,483]],stack(811,576),stack(1260,644),bank(1041,703)],
  ['creek',[[gecko,1021,404],[gecko,1033,754]],rock(906,595),bank(1195,595)]
],{wild:true})
family('rooters','Root cellar','ruts flats alkali range',
  'Pig rats are tearing up a row of buried provisions. The ones in the open are the smallest.',[
  ['homestead',[[pigRat,1010,478],[pigRat,1120,606],[pigRat,1199,739]],stack(1011,591),stack(1092,688)],
  ['graves',[[pigRat,847,731],[pigRat,806,435]],bank(845,551),bank(1107,505)],
  ['field',[[pigRat,792,596],[pigRat,1290,536],[pigRat,1052,796]],rock(928,642),stack(1165,659)]
],{wild:true})
family('talons','The scrape','ridge',
  'A deathclaw has worn deep grooves in the stone. There is no wind here. Something big is breathing.',[
  ['canyon',[[claw,1081,474]],rock(812,541),bank(1007,581),rock(1205,684)],
  ['pass',[[claw,1091,663],[calf,933,446]],bank(1188,481),rock(901,640)],
  ['desert',[[calf,745,721],[claw,1026,363],[calf,1343,696]],rock(868,458),rock(1246,530),bank(1056,728)]
],
// 'ridge' also includes the much earlier Den road. Require actual late
// tickets in either direction, never an arbitrary high-country free cell.
{wild:true,routes:['reno/vault','vault/reno','reno/depot','depot/reno']})
