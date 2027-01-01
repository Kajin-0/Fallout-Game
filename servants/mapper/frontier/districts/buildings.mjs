// Evolution of the surveyed tin office. Translate whole wall runs by the
// survey's tile basis. Keep the jambs, swing, corners and end caps together.
import {hex,address} from '../../world.mjs'
import {station,service} from './occupations.mjs'
import {door} from './work-street.mjs'

const west=[139620,143580,146292,148244,149740,152300]
const shell=[139092,139180,139268,139356,139444,139532,141204,143492,
  145752,147744,151768,151856,151944,152032,152124,152212]
const move=(o,u)=>({...o,x:o.x+126*u,y:o.y-32*u})
export const bunkDoor='bunks-152032'
const entrances=[door,bunkDoor,'survey-151148','survey-156964']
export function courtPlan(map){
  const terrain={...map.terrain},source=new Map(map.objects.map(o=>[o.id,o]))
  const piece=n=>source.get('survey-'+n)
  // The two old junk piles sit under the guard and in front of the
  // expanded intake threshold. Keep the surveyed office, pallets and pen.
  const clear=new Set([piece(154412),piece(154500)])
  const objects=map.objects.filter(o=>o.group!=='eave-42-45'&&!clear.has(o)&&
    ![...west,...shell].some(n=>piece(n)===o)).map(o=>
    ['bags','survey-148420','survey-152476'].includes(o.id)?move(o,-1):o)
  function build(shift,extra,prefix,group){
    function copy(o,du,key=o.id){
      const id=prefix?prefix+key.replace('survey-',''):key
      const front=!o.group&&!o.door&&o.y>=5248
      objects.push({...move(o,shift+du),id,...front&&{frontRoom:group},...o.group&&{group},...o.door&&{door:{...o.door}}})
    }
    // Two gaps in the historical assembly were collision pins. Give each
    // its matching panel so the extension has real walls and sight masks.
    copy({...piece(146292),x:9525,y:5216},-extra,"west-panel")
    copy({...piece(145752),x:10071,y:5248},0,"east-panel")
    for(const n of west)copy(piece(n),-extra)
    for(const n of shell)copy(piece(n),0)
    for(let i=1;i<=extra;i++){
      for(const n of [139444,139532,152212])copy(piece(n),-i,'bay-'+i+'-'+n)
      copy({...piece(152212),proto:piece(142524).proto,x:piece(152124).x},-i,'bay-'+i+'-south')
    }
    for(const roof of map.objects.filter(o=>o.group==='eave-42-45')){
      const [u,v]=address(map,roof).split(',').map(Number)
      const tile=(du,key)=>{
        copy(roof,du,key)
        terrain[(u+shift+du)+','+v]=map.terrain[u+','+v]
      }
      tile(u===42?-extra:0)
      if(u===43)for(let i=1;i<=extra;i++)tile(-i,roof.id+'-bay-'+i)
    }
  }
  build(0,1,'','eave-42-45')
  build(-7,2,'bunks-','bunkhouse')
  for(const [id,proto,c,r,opt] of furniture){
    const {x,y}=hex(map,c,r)
    objects.push({id,proto,x,y,solid:true,sight:false,...opt})
  }
  return {...map,terrain,objects,survey:{...map.survey,pins:map.survey.pins.filter(([x,y])=>x!==112||y!==163)}}
}
const furniture=[
  // Separate public docket outside the eave. Keep the secure intake inside.
  ['public-docket','comm-box',120,166],
  ['intake','comm-box',115,161],
  ['bond','sv-i106-198',113,163],
  ['property','sv-i61-135',116,161],
  ['shaft','square-hatch',112,164,{foot:[32,14]}],
  ['cot-a','sv-s19-212',101,171],['cot-b','sv-s19-212',104,170],
  ['cot-c','sv-s19-212',106,169],
  ['shared','sv-i58-132',101,174],['notices','hazard-board',104,177],
  ['scrap','drum',97,182],['rags','boxes',96,181],
  ['coals','camp-coals',104,174,{lamp:{radius:185,color:'soft',strength:.55}}],
  ['bottles','slat-case',138,137]
]
export const courtArt=[...new Set(furniture.map(row=>row[1]))]
const homes={
  vcSpittoon:{
    curtisBar:[140,141],cassVisitor:[139,144],redGambler:[146,144],
    oldSkeev:[143,139],dornBounty:[149,149],pitPromoter:[145,148],
    barPatron1:[141,145],barPatron2:[148,147],barCaravan1:[137,143]
  },
  stacksTenements:{
    tessaStacks:[102,173],ricoStacks:[129,161],vexStacks:[100,178],
    joraStacks:[105,170],tomaStacks:[103,171],stServant1:[100,172],
    stServant2:[106,170],stServant3:[101,178],stServant4:[104,178],
    washHand:[126,157],lineMender:[129,154],stackPorter:[107,177],
    scrapRat:[96,182],ragRat:[97,183]
  }
}
const posts={
  annexConsole:['intake','Acquisition intake terminal','Ledger records and work releases.'],
  annexFiles:['bond','Bond filing cabinet','Olive steel. A lock guards the hard copies.'],
  annexLocker:['property','Confiscated property','A security locker with an electronic tumbler.'],
  annexPump:['shaft','Gecko conduit hatch','A bolted service hatch above the maintenance ladder.'],
  noticeBoard:['notices'],tap:['survey-131692'],nixonDollShelf:['survey-122188'],
  casks:['survey-127468'],bottleCrate:['bottles'],booth:['survey-157848'],
  gamblingTable:['survey-147000']
}
// Keep the conversation and stat checks on their examined surfaces.
// Look markers sit behind the use controls. They never pay out themselves.
const clues={
  manifest:'survey-145928',inTray:'bond',file:'bond',belly:'shaft',
  fire:'coals',rags:'rags',lantern:'coals',
  handPrint:'wash-screen',screw:'wash-gauge',scorch:'scrap',
  ad:'tap-entry',nail:'survey-147176',glasses:'survey-142876',stoolBar:'survey-140324',
  purse:'bottles',swill:'survey-142964',money:'survey-131692'
}
// Retain the stat readings on the physical fixture. No detached
// miniature props, secondary rewards or changes to the old room texts.
const captions={
  manifest:['Shift tally','Neat black tally marks in fives on the desk blotter.'],
  lantern:['Cookfire','The flame leans to one side.'],
  handPrint:['Laundry screen','A blue handprint on the canvas.'],
  money:['Till drawer','An old price key has been filed down to fit a nail.'],
  scorch:['Gnawed drum','Little strips of rubber where something has been gnawing.']
}
export const tenantPosts=homes.stacksTenements
const duties={
  washHand:[[126,157],[125,156],[126,155],[126,158]],
  lineMender:[[129,154],[130,154],[130,155],[129,155]],
  stackPorter:[[107,177],[106,178],[108,179],[109,178]]
}
const zones=new Map()
for(const [site,people] of Object.entries(homes))for(const id in people)zones.set(id,site)
for(const id in posts)zones.set(id,id.startsWith('annex')?'processingAnnex':id==='noticeBoard'?'stacksTenements':'vcSpittoon')
const household=site=>site==='stacksTenements'?SERVANTS_TENANTS:SERVANTS_ZONES[site]
export function movePosts(z,map){
  // Keep the original conditional appearances and scripts. A legacy load
  // restores the original roster instead of leaving invisible doubles.
  const base=z.zoneActors
  const residents=[]
  for(const [id,site] of zones){
    const cell=homes[site]?.[id]
    if(!cell)continue
    const actor=household(site).zoneActors.find(a=>a.id===id)
    const {x,y}=hex(map,...cell)
    const {patrol,duty,anchor,...local}=actor
    if(id==='tomaStacks')Object.assign(local,{
      skin:'Jacket',appearance:'',scale:.92,
      showWhen:()=>!!state.story.tomaSaved&&state.story.tomaRecovery?.phase!=='waiting'
    })
    if(id==='pitPromoter'){
      // Walk in from the lane. Keep the departing body until out of
      // sight, without extending the night-only encounter.
      local.showWhen=()=>actor.showWhen()||!!state.npcCombat?.[z.id+':pitPromoter']?.workOrder?.leaving
    }
    if(duty){
      const points=duties[id].map(q=>{const c=hex(map,...q);return [c.x,c.y]})
      local.duty={points,shifts:duty.shifts}
    }
    const entry=id==='pitPromoter'?hex(map,142,165):{x,y}
    residents.push({...local,x:entry.x,y:entry.y,_homeX:x,_homeY:y,...station(map,id)})
  }
  const connected=base.map(a=>{
    if(a.id==='caravanMira'){
      // Public edge of the cobbles, clear of the corrugated eave.
      const {x,y}=hex(map,120,157)
      return {...a,x,y,_homeX:x,_homeY:y,dir:2,_homeDir:2}
    }
    if(!['fieldClerk','courtyardTrader','followersMedic'].includes(a.id))return a
    const actor={...a,...station(map,a.id)}
    if(a.id==='courtyardTrader'){
      actor.label='Talk to Bram behind the store counter'
      actor.examine='A caravan outfitter with a pencil tucked behind his ear. He keeps one hand on the stock book.'
    }
    // The shutters close at twenty. The clerk stays in the building.
    if(a.id==='fieldClerk')delete actor.hiddenWhen
    return actor
  }).concat(residents)
  z.selectRoster=active=>{z.zoneActors=active?connected:base}
  z.buildingFor=id=>zones.get(id)
}
export function rooms(scene){
  // Use the actual enclosed graph, never the roof overhang. Partition with
  // exterior leaves excluded even when restoring an already open door.
  const blocked=new Set(entrances
    .map(id=>scene.at(scene.ids.get(id).o)))
  const sites=new Map()
  for(const [site,x,y] of [['processingAnnex',116,164],['vcSpittoon',141,148],
    ['vcSpittoon',146,131],['stacksTenements',105,172]]){
    const seen=new Set([scene.at(hex(scene.map,x,y))])
    for(const c of seen){
      sites.set(c.row*4096+c.col,site)
      for(const n of c.near)if(!blocked.has(n))seen.add(n)
    }
  }
  return c=>c&&sites.get(c.row*4096+c.col)
}
export function bindCourt(z,m,toggle){
  const {ids}=m.scene
  // The three street roofs project over the street by a tile. Cut at
  // the actual threshold, leaving the exterior return fully covered.
  // At the open-sided wash tent the roof tiles overhang the lane by
  // two hexes. Test the actual canvas lines, including between hexes.
  const side=ids.get('survey-140852').o,front=ids.get('survey-154060').o
  const stall=ids.get('survey-99256').o,shopDoor=ids.get('survey-99520').o
  m.scene.entrance=(group,actor)=>{
    // C01's end roof tile projects onto the canvas queue. Stop the
    // cut and its occupant mask at the diagonal shop wall east of C-d04.
    if(group==='eave-37-29'&&actor.x>shopDoor.x)
      return (actor.x-stall.x)*32+(actor.y-stall.y)*126<=0
    if(group==='eave-50-47')return (actor.x-side.x)*64>=(actor.y-side.y)*84&&
      (actor.x-front.x)*32+(actor.y-front.y)*126<=0
    if(group!=='bunkhouse'&&group!=='eave-42-45'&&group!=='eave-58-42')return true
    const c=m.scene.at(actor)
    return !!c&&(!!m.siteAt(c)||m.sills.has(c))
  }
  delete z.zoneProps.spittoonDoor
  for(const [detail,subject] of Object.entries(clues)){
    const t=DistrictDetails.entries.get(detail)
    const {o,rect:r}=ids.get(subject)
    const x=r.x+r.w*({inTray:.14,handPrint:.78,lantern:.8,manifest:.86,screw:.8,money:.25}[detail]??.5)
    const y=r.y+r.h*(detail==='file'?.95:.25)
    const [name,examine]=captions[detail]||[t.name,t.examine]
    z.zoneProps[t.id]={...t,name,examine,label:'Look at '+name,x,y,subject,goal:{id:subject,x:o.x,y:o.y},
      hit:[Math.min(48,r.w),Math.min(38,r.h)]}
  }
  const {hidden,closeTo,approach}=m
  const office=c=>m.siteAt(c)==='processingAnnex'
  const checkpoint=ids.get(door).o
  m.sills=new Set(entrances.map(id=>m.scene.at(ids.get(id).o)).filter(Boolean))
  m.insideOffice=()=>office(player.cell)
  m.admitted=()=>state.story.annexAccess||state.bag.annexCard||isNpcDead('keeper','processingGate')
  m.secureOffice=()=>{if(checkpoint.door.open)toggle()}
  // An open leaf can be occupied by a follower when a pass is revoked.
  // Guard the actual crossing as well as the latch, leaving egress free.
  m.stoppedAtOffice=(a,b)=>b.x===checkpoint.x&&b.y===checkpoint.y&&!office(a)&&!m.admitted()
  m.openOffice=()=>{
    if(!ids.get(door).o.door.open&&m.closeTo(z.zoneProps.hatch,player))toggle()
  }
  for(const [id,[subject,title,note]] of Object.entries(posts)){
    const {o,rect:r}=ids.get(subject),site=zones.get(id)
    const old=title?null:household(site).zoneProps[id]
    const name=title||old.name
    z.zoneProps[id]={name,label:title?'Use '+name:old.label,examine:note||old.examine,
      x:r.x+r.w/2,y:r.y+r.h*.52,hit:[Math.min(105,r.w*.83),Math.min(124,r.h*.78)],
      subject,goal:{id:subject,x:o.x,y:o.y},anchor:[o.x,o.y],site,
      reach:id==='annexPump'?'pickup':'use'}
  }
  m.hidden=t=>t?.id==='keeper'||t?.id==='noticeBoard'||t?.subject==='tap-entry'?false:hidden(t)
  const valid=(t,c)=>t.site==='processingAnnex'?office(c):t.site!=='vcSpittoon'||m.siteAt(c)===t.site
  m.closeTo=(t,p)=>valid(t,p.cell)&&closeTo(t,p)
  m.approach=(t,from)=>{
    const c=approach(t,from)
    return c&&valid(t,c)?c:undefined
  }
  service(m)
  m.buildingUse=(key,item)=>{
    const site=zones.get(key)
    if(key==='pitPromoter'&&!window.isNight2274())return update('Bouts start at eight tonight.')
    if(key==='tomaStacks'&&state.story.tomaRecovery)
      return update('Toma catches his breath. “Give me a minute. By the bunks.”')
    if(site==='processingAnnex')return reachFixture2274(item,()=>{
      if(m.insideOffice()&&m.closeTo(item,player))houseAction(key==='annexPump'?'pump':'console',key)
    })
    return window.runZoneAction(site,key,item)
  }
}
