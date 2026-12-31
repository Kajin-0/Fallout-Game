// The 2241 floors and door addresses are the authority here. A shift may
// select a destination, never a new position. See VC03 P10A for the room key.
import {hex,occupancy,paths} from '../../world.mjs'
import {actorSource} from '../../zone.mjs'
import {counterGoods} from './everyday.mjs'

export const lanes=['vcAllocation','vcAmenities','vcMaintenance']
const formerHosts=['vcGarden',...lanes]
export const downtown=m=>m.id==='citizens'&&m.survey?.source==='vctydwtn'&&m.elevation===0
const pin=(m,c,r)=>{const {x,y}=hex(m,c,r);return {x,y}}
const station=(m,[c,r,dir=2])=>{
  const {x,y}=pin(m,c,r)
  return {x,y,dir,_homeX:x,_homeY:y,_homeDir:dir}
}
// Existing premises and their business books move together. The clock,
// class, standing, portraits and quest callbacks still belong to Servants.
export const posts={
  valerieMech:[134,166,2],
  prisonerJora:[134,110,3],
  deputyRook:[116,141,2],permitClerk:[149,134,3],vault8Guard:[151,125,3],
  'assignments-relief':[95,154,3],'assignments-coat':[97,150,3],
  'gardens-seams':[112,210],'gardens-canal':[118,198],'gardens-fruit':[121,204],'gardens-wait':[114,203],
  'shops-clerk':[153,165,3],'shops-starch':[146,158,2],'shops-bar':[139,197,1],
  dtGuard1:[135,219,2],dtGuard2:[114,106,3],dtCitizen2:[131,187,3]
}
// Job titles identify unnamed locals, as in the original guard and family
// scripts. No second Stark, Guthrie, Valerie or visiting quest principals.
export const staff=[
  ['cellWatch','Cell watch','Combat',130,113,'Barkus signs releases. I count heads. Sometimes we even agree.'],
  ['uniformHand','Laundry orderly','Peasant',127,104,'White thread for the watch. Grey for us. Same spool, mostly.'],
  ['supplyWatch','Quartermaster','Vest',126,117,'Lose your things? Ask the officer before you go rattling locks.'],
  ['appeals','Appeals clerk','Skirt',113,137,'The registry takes filings. I take complaints about the registry.'],
  ['copyHand','Copyist','Peasant',118,134,'Mind the wet ink. I only get one clean sheet per appeal.'],
  ['waitingDetail','Kitchen applicant','Peasant',93,157,'Put me down for onions. I can peel them in my sleep.'],
  ['linenDetail','Laundry applicant','Skirt',97,157,'You ever try to count a hundred sheets in a crosswind?'],
  ['supplyRunner','Dispensary runner','Jacket',146,138,'A permit gets you an audience. The blast door has its own guard.'],
  ['shopFitter','Bench fitter','Jacket',133,164,'Valerie signs off the jobs at that bench. Read the orders on the screen first.'],
  ['toolHand','Tool keeper','Peasant',130,157,'Three people signed for my wrench. Nobody signed it back.'],
  ['windingHand','Coil winder','Skirt',136,168,'Valerie tests them. I just wind the new ones.'],
  ['stockHand','Stock assistant','Peasant',145,154,'Shirts through the back door. Groceries out front.'],
  ['tapHand','Glass washer','Peasant',146,185,'They get the tall glass. I get the last inch in the bottle.'],
  ['tapMason','Mason','Jacket',138,190,'This wall still bears my father’s thumbprint. Second course, by the door.'],
  ['tapBuyer','Grain buyer','Vest',142,190,'NCR buyers count by the sack. We weigh the grain. Guess who buys the sacks.'],
  ['tapDriver','Cart driver','Peasant',144,194,'The Spittoon’s outside. Here they bring the mop before you spill anything.'],
  ['pumpTenant','Retired pump tender','Vest',122,161,'Back when Lynette still ran the Council I knew every bad seal in this street. Same seals. New paint.'],
  ['teaHand','Housekeeper','Skirt',119,164,'Please wipe your boots. The floor inspection is this afternoon.'],
  ['tailor','Mender','Jacket',128,172,'For a Citizen I turn a collar. For a servant I have to hide the number first.'],
  ['familyCook','Family cook','Skirt',102,175,'If the school asks, the second loaf burned.'],
  ['familyParent','Parent','Vest',109,175,'My daughter got her first work assignment today. She chose it herself.'],
  ['familyElder','Grandparent','Peasant',99,180,'When they first planted that hedge you could see the taproom from here.'],
  ['familyCarer','House attendant','Skirt',104,182,'Five doors to dust. One key between us.'],
  ['dutyWatch','Watch officer','Combat',128,226,'Stark checks the papers outside. Keep yours handy for the next crossing.'],
  ['arrivalClerk','Customs clerk','Skirt',155,210,'A day pass is good for the city. Medicine is a separate form.'],
  ['bagCheck','Baggage inspector','Vest',149,213,'That’s your entire declaration? I usually get a better story.'],
  ['gateRelief','Gate relief','Combat',140,216,'Mind the gate. The motor stops for nobody.'],
  ['liftWatch','Blast door relief','Combat',149,119,'The medical desk is down the street. Don’t block the approach.']
]
const guards=new Set(['cellWatch','dutyWatch','gateRelief','liftWatch'])
const fixed=new Set(['vault8Guard','dtGuard1','dutyWatch','gateRelief','liftWatch','permitClerk','deputyRook'])
export function population(z,map,wards){
  const incoming=formerHosts.flatMap(zone=>wards[zone].zoneActors.map(a=>({...a,former:zone})))
  for(const a of incoming)if(posts[a.id])z.zoneActors.push(a)
  // The eight outlying terrace houses remain a distinct neighbourhood.
  // A pre-move save can finish a conversation on its original floor.
  for(const zone of formerHosts)for(const a of wards[zone].zoneActors){
    if(!posts[a.id])continue
    const previous=a.hiddenWhen
    a.hiddenWhen=()=>state.story.citizenWalk||previous?.()
  }
  for(const [id,name,skin,c,r,line]of staff){
    const guard=guards.has(id)
    const a=actorSource({id,name,skin,role:name,ai:guard?'guard':'idle',hp:guard?48:26,
      faction:guard?'vcSecurity':'vcCitizen',scale:.92})
    z.zoneActors.push({...a,...station(map,[c,r]),label:'Talk to '+name,work:{reply:line},
      ambientRole:guard?'guard':'resident'})
  }
  for(const a of z.zoneActors){
    counterGoods(a)
    if(posts[a.id])Object.assign(a,station(map,posts[a.id]))
    if(fixed.has(a.id)&&!rounds[a.id])a.watchDir=a.dir
    if(posts[a.id]||rounds[a.id]){delete a.patrol;delete a.anchor;delete a.duty}
  }
}
export function migrate(z){
  const held=state.npcCombat?.['vcDowntown:prisonerJora']
  if(held&&!held.dead&&!held.hostile&&!held.moved&&!held.ko&&!held.prone&&powered(state.story)){
    const post=z.zoneActors.find(a=>a.id==='prisonerJora')
    if(post)Object.assign(held,{x:post._homeX,y:post._homeY})
  }
  // A P10A–C journal already has citizenWalk. Migrate the workshop
  // independently, including a mechanic killed on the old floor.
  const workshop=!state.story.streetWorkshop
  if(state.story.citizenWalk&&!workshop)return
  const book=state.npcCombat||{}
  for(const a of z.zoneActors){
    const hand=['shopFitter','windingHand'].includes(a.id)
    if(state.story.citizenWalk&&!hand&&a.id!=='valerieMech')continue
    const key=z.id+':'+a.id,former=a.former+':'+a.id
    if(a.former&&book[former]){
      const t=book[former]
      Object.assign(t,{key,zoneId:z.id,x:a._homeX,y:a._homeY,dir:a._homeDir})
      delete t.workOrder
      book[key]=t
      delete book[former]
    }
    const vendor=state.merchants?.['booth-'+a.id]
    if(vendor?.actorKey===former)vendor.actorKey=key
    const t=book[key]
    if(t&&hand&&!t.moved&&!t.dead&&!t.hostile&&!t.prone&&!t.ko&&!t.downed){
      Object.assign(t,{x:a._homeX,y:a._homeY,dir:a._homeDir})
      delete t.workOrder
    }
    if(t&&posts[a.id]&&!t.dead&&!t.hostile&&!t.moved&&!t.ko&&!t.prone&&!t.downed)
      Object.assign(t,{x:a._homeX,y:a._homeY,dir:a._homeDir})
  }
  state.story.streetWorkshop=true
  state.story.citizenWalk=true
}

// Reuse the three existing one-shot operations, including their saved flag.
export const cellGate='survey-94372'
export function powered(story){
  return !!story.imprisoned||!story.cellBDischarge&&!story.cellBReleased&&!story.joraFreed&&story.dornResolved!=='soldJora'
}
export function furnish(map,drafts,reg){
  // VCTYDWTN has three opaque FORCFD03 placeholders in Corrections.
  // Only the north-east bunk room is the story-controlled Cell B.
  map.survey.custody=[135,111]
  for(const id of ['survey-68744','survey-80004',cellGate]){
    const screen=map.objects.find(o=>o.id===id)
    screen.proto=reg?.has('cell-light')?'cell-light':'sv-s1564-1549'
  }
  // The booking locker keeps its own script. Lose the floating alarm.
  map.objects=map.objects.filter(o=>o.id!=='locker-call')

  // The tap counter sits immediately behind this original double wall.
  // Use the same local fade as the Courtyard for the occupied taproom.
  const front=new Set([266448,269008,270944,272968,275080,275168,275256,275432,275520,
    278864,278952,279040,279128,274904,278776].map(n=>'survey-'+n))
  for(const o of map.objects)if(front.has(o.id))o.frontRoom='eave-44-62'
  // Let the mechanic and diagnostic screen read behind the near wall,
  // with the same interior-only foreground fade as the taproom.
  const bay=new Set([193880,196832,200000,203076,206428,209508,213076,216248,219244].map(n=>'survey-'+n))
  for(const o of map.objects)if(bay.has(o.id))o.frontRoom='eave-50-47'
  const moved=[['gardens','watering',116,202],['assignments','box',94,158],['shops','serve-cold',145,196]]
  for(const [host,id,c,r]of moved){
    const src=drafts.find(m=>m.id===host)?.objects.find(o=>o.id===id)
    if(!src?.action)continue
    const {proto,label,examine,action}=src
    map.objects.push({id,proto,label,examine,action,...pin(map,c,r),solid:true,sight:false,foot:[26,13]})
  }
  map.objects.push({id:'sales-desk',proto:'clean-steel-desk',...pin(map,152,166),solid:true,sight:false,foot:[55,21]})
  // VCMainWk worked between the original two stocked tool tables.
  // Move the complete service desk with its supported display. Keep the
  // original table-top inventory, d16 entrance and d08 stores aisle clear.
  map.objects=map.objects.filter(o=>o.counter!=='maintenanceDoor')
  map.exits=map.exits.filter(e=>e.host!=='maintenanceDoor')
  const old=drafts.find(m=>m.id==='service')
  const move=(id,c,r,from=id)=>{
    const piece=old.objects.find(o=>o.id===id)
    const base=old.objects.find(o=>o.id===from),dest=pin(map,c,r)
    map.objects.push({...piece,id:'d07-'+id,x:dest.x+piece.x-base.x,y:dest.y+piece.y-base.y})
  }
  move('at-weapon-bench',134,168)
  move('test',132,167)
  move('at-maint-terminal',132,167,'test')
}

// [departure minute, stop, facing target, dwell seconds, ...]. A stop
// with no dwell ends that errand. No stop means return to the post.
const at=(x,y,u,v,seconds=0)=>({x,y,face:[u,v],seconds})
const rounds={
  dtGuard1:[[0,at(136,211,138,215,12)],[355,at(132,209,138,214,16)],[960,at(129,217,132,226,28)],[1220,at(136,211,138,215,12)]],
  dtGuard2:[[0,at(121,115,126,122,16)],[372],[714,at(122,125,132,123,12)],[979],[1202,at(117,114,119,124,14)]],
  gateRelief:[[0,at(140,220,141,228)],[360,at(143,218,146,222)],[957],[1223,at(140,220,141,228)]],
  civicCourier:[[0],[455,at(128,189,131,187,7),at(123,179,124,179,9)],[723,at(120,196,118,197,8)],[962,at(137,205,135,210,9)],[1150]],
  dtCitizen1:[[0],[493,at(139,175,137,174,12)],[727,at(127,191,131,187,8)],[1093,at(138,194,139,197,16)],[1220]],
  dtCitizen3:[[0],[503,at(117,204,116,202,8)],[730,at(127,195,131,187,11)],[1051,at(132,202,134,199,9)],[1162]],
  dtServant1:[[0],[427,at(105,168,104,171,15)],[741,at(116,181,113,185,12)],[995,at(118,172,118,167,10)],[1100]],
  dtServant2:[[0],[420,at(121,148,120,140,11)],[770,at(126,139,125,144,8)],[992,at(141,142,144,138,14)],[1118]],
  'gardens-seams':[[0],[405,at(116,205,116,202,15)],[738,at(120,199,121,204,11)],[986,at(111,200,114,203,12)],[1124]],
  'gardens-wait':[[0],[433,at(118,202,116,202,9),at(121,201,121,204,13)],[732,at(112,204,111,207,12)],[1009,at(127,198,129,199,10)],[1102]],
  'gardens-fruit':[[0],[578,at(119,201,116,202,14)],[765,at(116,198,118,198,19)],[1020]],
  'gardens-canal':[[0],[532,at(112,201,116,202,15)],[768,at(119,202,121,204,13)],[1088]],
  'shops-clerk':[[0,at(153,163,152,161)],[470],[1160,at(153,163,152,161)]],
  'shops-starch':[[0,at(149,152,148,149)],[472],[1163,at(149,152,148,149)]],
  stockHand:[[0],[432,at(148,157,150,159,16)],[730,at(147,155,146,158,10)],[1132,at(150,154,150,159,9)],[1190]],
  'assignments-coat':[[0,at(94,149,94,148)],[418],[1080,at(94,149,94,148)]],
  waitingDetail:[[0],[421,at(95,156,95,154,12)],[716,at(96,155,97,150,9)],[1090]],
  linenDetail:[[0],[431,at(95,158,94,158,10)],[723,at(95,155,95,154,14)],[994]],
  tapHand:[[0],[641,at(144,191,142,190,10)],[735],[1025,at(145,195,145,196,12),at(142,192,139,197,12)],[1375]],
  'shops-bar':[[0,at(139,199,137,198)],[647],[1390,at(139,199,137,198)]],
  // The freight crews use the public bar door, never the staff wicket.
  // Leave the tables for the next shift and report to the watch or rail.
  tapBuyer:[[0,at(138,220,139,218)],[704],[1368,at(138,220,139,218)]],
  tapMason:[[0,at(113,195,114,194)],[421,at(123,186,122,185)],[728],[827,at(123,186,122,185)],[1091],[1297,at(113,195,114,194)]],
  tapDriver:[[0,at(140,224,140,222)],[669],[960,at(143,190,142,190,9)],[1097,at(140,194,139,197,14)],[1360,at(140,224,140,222)]],
  familyCook:[[0],[412,at(103,177,104,177,9)],[697],[1080,at(103,173,105,174,11)],[1210]],
  familyCarer:[[0],[462,at(106,179,104,177,10)],[700,at(108,184,110,182,10)],[1065,at(105,185,104,186,13)],[1170]],
  teaHand:[[0],[459,at(122,165,122,163,10)],[720,at(124,164,123,159,9)],[1143]],
  shopFitter:[[0],[423,at(133,164,134,162,10)],[733],[1014,at(134,169,136,167,11)],[1128]],
  toolHand:[[0],[461,at(129,155,129,154,14)],[756],[988,at(131,159,132,157,11)],[1140]],
  copyHand:[[0],[443,at(115,139,116,141,9)],[714],[993,at(117,135,119,131,12)],[1074]],
}
const hours={'shops-clerk':[480,1140],'shops-starch':[480,1140],'shops-bar':[660,1380]}
const barriers={
  valerieMech:[[134,170],[134,169],['d07-at-weapon-bench']],
  'shops-clerk':[[151,167],[151,166],['sales-desk']],
  'shops-bar':[[139,194],[138,195],['survey-263256','survey-265860','survey-266272']]
}
export function service(m){
  const s=m.scene,regular=m.talk
  const face=(t,c)=>{
    const test=barriers[t.id]
    if(t.id==='prisonerJora'&&c&&!t.dead&&!t.hostile&&s.ids.has(cellGate))
      return c.col===132&&(c.row===112||c.row===113)&&s.at(t)===s.at(hex(s.map,134,110))
    if(!test||!c||t.dead||t.moved||t.hostile||s.at(t)!==s.at(hex(s.map,...posts[t.id])))return false
    if(!test.slice(0,2).some(([x,y])=>c.col===x&&c.row===y)||s.trace(c,t,'sight'))return false
    const id=s.trace(c,t,'interact')?.id
    return (!id||test[2].includes(id))&&!s.trace(c,t,'interact',id)
  }
  m.atCounter=(t,p)=>face(t,p.cell)
  m.talk=(t,from)=>{
    if(t.id==='prisonerJora'&&!t.dead&&s.ids.has(cellGate)){
      const {cost}=paths(from,{occupied:occupancy(s,m.actors())})
      return [112,113].map(r=>s.at(hex(s.map,132,r))).find(c=>cost.has(c)&&face(t,c))
    }
    if(!barriers[t.id]||t.dead||t.moved||s.at(t)!==s.at(hex(s.map,...posts[t.id])))return regular(t,from)
    const held=occupancy(s,m.actors()),{cost}=paths(from,{occupied:held})
    return barriers[t.id].slice(0,2).map(pair=>s.at(hex(s.map,...pair))).filter(c=>cost.has(c)&&face(t,c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  }
  m.shopOpen=id=>{
    if(!Object.hasOwn(hours,id))return
    const t=state.npcCombat?.['vcDowntown:'+id]
    if(t?.dead||t?.hostile)return
    const [open,close]=hours[id],now=state.clockMin%1440
    if(state.story.vcLockdown)return 'Shutters down until Security lifts the alarm.'
    if(now<open||now>=close)return id==='shops-bar'?'Last glass at eleven. Back at eleven in the morning.':'Closed. Counter hours are eight in the morning to seven at night.'
    if(t&&(t.moved||s.at(t)!==s.at(hex(s.map,...posts[id]))))return 'Give the counter staff a moment to get back to work.'
  }
}
const remarks=[
  ['clean','gardens-seams','Got a clean shirt for inspection?', 'gardens-wait','Had one. Then I inspected the drain.'],
  ['green','gardens-fruit','We planted those when the path was dirt.','gardens-canal','Still dirt. They just sweep it under the hedge.'],
  ['line','waitingDetail','My old number was eight.','linenDetail','Mine too. Looks like we’re both moving up.'],
  ['cups','tapBuyer','NCR money good here?','shops-bar','For a coaster.'],
  ['ration','stockHand','Do we charge for the bags now?', 'shops-starch','Only if they go out the front.'],
  ['shift','dtGuard1','Tea’s cold.','gateRelief','That’s how I know you’re on time.'],
  ['tea','teaHand','Two sugars?','pumpTenant','One. Count it twice for the inspector.'],
  ['contract','tapDriver','Any wagons due from the south?','tapBuyer','Ask me when the price goes down.'],
  ['needle','tailor','It’s a patch. I never promised you a pocket.']
]
export const chatter=()=>state.story.vcLockdown?[['hold','dtGuard1','Keep the center of the road clear.']]:remarks
export const work={
  passage,chatter,
  ids:Object.keys(rounds),
  order:(id,minute)=>rounds[id]?.findLast(([start])=>start<=minute%1440),
  goal(a,j,scene){
    const round=!state.story.vcLockdown&&this.order(a.id,state.clockMin)
    if(round&&a.id==='dtGuard1'){
      // Alternate observation at the actual gate with a walk to the
      // opposite approach. The relief officer covers the other side.
      j.index%=2
      return j.index?at(135,219,141,228,19):round[1]
    }
    if(round?.[j.index+1])return round[j.index+1]
    const c=scene.at({x:a._homeX,y:a._homeY})
    return c&&{x:c.col,y:c.row}
  }
}

// Public taproom and staff side door. A worker waits at the near jamb
// until the regular door operation succeeds. Never open a security door.
export function passage(m,a,goal){
  const s=m.scene,cell=s.at(a),dest=s.at(hex(s.map,goal.x,goal.y))
  let id,inRoom,outside,inside
  if(['dtCitizen1','tapDriver','tapBuyer','tapMason'].includes(a.id)){
    id='survey-263696'; inRoom='eave-44-62';outside=[133,200];inside=[135,198]
  }else if(a.id==='tapHand'){
    id='survey-252464'
    if((cell.col>=145&&cell.row<=188)===(goal.x>=145&&goal.y<=188))return goal
    outside=[143,188];inside=[145,186]
  }else return goal
  if(s.ids.get(id).o.door.open)return goal
  const fromInside=inRoom?m.roomAt(cell)===inRoom:cell.col>=145&&cell.row<=188
  if(inRoom&&fromInside===(m.roomAt(dest)===inRoom))return goal
  const [x,y]=fromInside?inside:outside
  if(cell.col===x&&cell.row===y&&a.x===cell.x&&a.y===cell.y){m.openPublic(id);return}
  return {x,y}
}
