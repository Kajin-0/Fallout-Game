// Story 05. Dismissal, staying at a safe house, waiting for orders and
// marching with the slow wagon are four different things. There is still
// just one active combatant. A reserve is the original member transferred
// out of the combat slot, with their equipment and injuries intact.
import {formerCompanion,settleLoans} from '../../handback.mjs'
import {alive} from './counter.mjs'

export const company={bex:'Trix',jora:'Della',kess:'Roxy','g-mort':'Mort',vern:'Vern',
  latch:'Latch',buzzer:'Buzzer',almonds:'Sal',souvenir:'McAllister'}
export const broker=id=>id==='almonds'||id==='souvenir'
export const epilogue=id=>({almonds:'sal',souvenir:'mc'})[id]||id
const city={kess:['walker21'],jora:['joraStacks','prisonerJora'],bex:['tunnelRunner','bexCistern']}
export const ordinary=id=>!!Object.hasOwn(company,id)&&!broker(id)
export const deployed=s=>s.companion&&!s.companion.waitingZone&&!s.companion.dead&&
  !s.companion.downed&&s.companion.hp>0?s.companion.id:null
const changes=t=>t.train??={reserve:{},rooms:{},gone:{}}
export function record(t,id){
  if(!Object.hasOwn(company,id))return
  const tag=epilogue(id)
  if(!t.marchOrder?.includes(tag))t.marchOrder=[...(t.marchOrder||[]),tag]
}
export function barred(s,id){
  const t=s.story
  if(t?.train?.gone?.[id])return t.train.gone[id]
  if(city[id]?.some(n=>!alive(s,n))||s.companion?.dead&&s.companion.id===id)return 'dead'
  if((id==='jora'||id==='kess')&&t.settlement==='chief')return 'director'
  if((id==='bex'||id==='kess')&&t.chiefServant)return 'names'
  if(['kess','jora','latch'].includes(id)&&(t.soldHands||t.dornResolved==='soldJora'))return 'sale'
  if(id==='jora'&&t.dellaLeft)return 'beans'
  if(id==='bex'&&t.trixBetrayed)return 'yard'
  if(id==='g-mort'&&t.mort_departed)return 'orchard'
  if(id==='vern'&&t.vern_departed)return 'compass'
  return ''
}
export const aboard=(s,id)=>!barred(s,id)&&!s.story?.train?.rooms?.[id]&&(
  deployed(s)===id||!!s.story?.train?.reserve?.[id]||
  id==='latch'&&!!s.story.latch_joined||id==='buzzer'&&!!s.story.buzzer_joined)
export const carried=s=>Object.keys(company).filter(id=>aboard(s,id))
export const seats=s=>carried(s).filter(ordinary).length
export const roomFor=(s,id)=>aboard(s,id)||broker(id)||seats(s)<6
export const lodging=(s,zone)=>zone==='harp'?'Harp loft':
  zone==='towels'&&s.story.reno_rooms?'Rented room over the baths':''
const ready=cp=>cp&&cp.hp>0&&!cp.dead&&!cp.downed&&!cp.hostile&&!cp.waitingZone
const liveCopy=cp=>{
  const {cell,attackPose,nextCell,...kept}=cp
  return JSON.parse(JSON.stringify({...kept,movingPose:0,hitT:0,attackPose:null}))
}

export function park(s){
  const cp=s.companion
  if(!ready(cp)||!Object.hasOwn(company,cp.id)||barred(s,cp.id))return false
  const book=changes(s.story)
  if(book.reserve[cp.id])return false
  book.reserve[cp.id]=liveCopy(cp)
  record(s.story,cp.id)
  s.companion=null
  return true
}

export function deploy(s,id){
  const cp=s.story?.train?.reserve?.[id]
  if(!ready(cp)||!aboard(s,id)||cp.id!==id)return false
  if(!broker(id)&&globalThis.partyLimit2274&&
    (s.party||[]).filter(t=>t&&!t.dead&&!t.partyException).length>=globalThis.partyLimit2274(s))return false
  if(s.companion&&!park(s))return false
  delete s.story.train.reserve[id]
  s.companion=cp
  globalThis.restorePartyStats2274?.(s)
  return true
}

export function lodge(s,id,zone){
  if(!aboard(s,id)||!lodging(s,zone)||broker(id))return false
  if(s.companion?.id===id&&!park(s))return false
  changes(s.story).rooms[id]=zone
  return true
}

export function collect(s,id,zone){
  if(!lodging(s,zone)||s.story.train?.rooms[id]!==zone||barred(s,id)||!roomFor(s,id))return false
  delete s.story.train.rooms[id]
  return true
}

// A player can leave a friend at a safe address and return to that
// specific address later. A remote waiter is never extracted by this menu.
export function fire(api,zone,extra=[]){
  if(!api.canRest())return api.warn('No time to make camp here.')
  const s=api.state,t=s.story,cp=s.companion,berth=lodging(s,zone)
  const menu=()=>fire(api,zone,extra)
  const change=fn=>()=>{
    if(!api.canRest()||!fn())return api.warn('No room left in your crew. Leave someone behind or check who’s waiting here.')
    api.hide()
    api.regroup?.()
    api.note(s.companion?company[s.companion.id]+' takes the point.':'The wagon falls in behind.')
  }
  const busy=cp&&!ready(cp)
  const choices=[]
  if(extra.length)choices.push(...extra)
  if(cp&&!busy&&company[cp.id]&&!barred(s,cp.id))choices.push(['“Walk with the wagon, '+company[cp.id]+'.”',change(()=>park(s))])
  const members=carried(s)
  for(const id of members){
    const passenger=t.train?.reserve?.[id]
    if(!passenger&&(!berth||broker(id)))continue
    choices.push([company[id]+(passenger?' · '+passenger.hp+'/'+passenger.maxHP:''),()=>{
      const detail=[]
      if(passenger&&!busy)detail.push(['“Take the point.”',change(()=>deploy(s,id))])
      if(berth&&!broker(id))detail.push(['“Stay at the '+berth+'. I’ll be back.”',change(()=>lodge(s,id,zone))])
      detail.push(['Back.',menu])
      api.show('On the road',company[id],passenger?'Packed and ready — the cargo stays with its owner.':
        'Stay in town to make room on the next wagon?',detail,'ensemble')
    }])
  }
  const housed=Object.entries(t.train?.rooms||{}).filter(([id])=>!barred(s,id))
  for(const [id,home] of housed)if(home===zone&&roomFor(s,id))choices.push(['“Back on the road, '+company[id]+'.”',change(()=>collect(s,id,zone))])
  choices.push(['Break camp.',api.hide])
  const notes=[
    members.length?members.map(id=>company[id]).join(', ')+'.':'The wagon’s empty.',
    members.includes('latch')?'Two bed spaces on the wagon, a crate left behind.':'',
    t.windVoice&&members.includes('g-mort')&&members.includes('buzzer')?
      t.windVoice==='friends'?'On the reel tonight, the living voices of the camp.':'A strange voice calls Mort home.':'',
    t.lastSupper&&members.includes('latch')&&members.includes('jora')?
      t.lastSupper==='shared'?'Two cooks at the fire and a place for the runaway.':'The runner spent a cold night out in the ditch.':'',
    t.cartridge&&members.includes('jora')?'A purple shoot in a spent case.':'',
    t.trixOffers&&members.includes('bex')?'Trix has offered to take the next dispatch.':'',
    t.returnLostGear===false&&members.includes('buzzer')?'Look after your own gear. The courier no longer picks things up.':'',
    busy?'See to your traveling companion first.':'',
    seats(s)===6?'Your party’s full. You can leave spare hands at The Harp’s loft in Gecko or rent rooms above the Reno baths.':'',
    ...housed.map(([id,home])=>company[id]+' · '+lodging(s,home)+'.')
  ]
  api.show('On the road','Around the fire',notes.filter(Boolean).join('\n'),choices)
}

export function space(s,line,source){
  if(!line)return line
  let denied=false
  const choices=line.choices.filter(c=>{
    const hire=c.follow?source?.id:c.apply?.set?.['latch-road']?'latch':c.apply?.set?.['route-nine']?'buzzer':null
    if(!hire)return true
    if(barred(s,hire))return false
    if(!roomFor(s,hire)){denied=true;return false}
    return true
  })
  return {...line,text:line.text+(denied?'\nYour party’s full. Leave someone at The Harp in Gecko or the rooms above the Reno baths.':''),choices}
}

export function release(x,id,why){
  const {s,t,api,f}=x
  const train=changes(t)
  if(train.gone[id])return
  const present=s.companion?.id===id&&(!s.companion.waitingZone||s.companion.waitingZone==='mapper-'+x.v.here)
  train.gone[id]=why
  f['left-'+epilogue(id)]=why
  if(id==='vern')t.vern_departed=true
  if(id==='g-mort')t.mort_departed=true
  if(id==='jora')t.dellaLeft=true
  if(id==='latch')t.latch_joined=false
  if(id==='buzzer')t.buzzer_joined=false
  if(broker(id))delete t.brokerHire
  const rider=train.reserve[id]
  if(rider){
    settleLoans(rider)
    // Members returning player loans do not also leave a lootable body.
    for(const [key,n] of Object.entries(rider.playerGiven||{})){
      const real=Math.min(rider.bag[key]||0,n)
      if(real)s.bag[key]=(s.bag[key]||0)+real
    }
    delete train.reserve[id]
  }
  delete train.rooms[id]
  if(present&&why!=='dead'){
    s.companion.waitingZone=null
    api.partWays?.()
  }
  if(why!=='dead')api.note(company[id]+' leaves the company.')
}

function turnOnCrew(x,cp){
  const {s,t,f,api,v}=x
  if(!t.trixBetrayed||v.here!=='cages'||!f['den-sale']||cp?.id!=='bex'||
    cp.dead||cp.downed||cp.hp<=0||cp.waitingZone&&cp.waitingZone!=='mapper-cages'||
    f['trix-yard']||v.deaths['yard-runner'])return
  f['trix-yard']=true
  const actor=api.actor('yard-runner')
  if(!actor){delete f['trix-yard'];return}
  // No item refund when someone turns a loaded loan on the seller.
  Object.assign(actor,formerCompanion(cp),{maxHP:cp.maxHP,x:cp.x,y:cp.y,dir:cp.dir,
    skill:cp.skill,ac:cp.ac,dt:cp.dt,dr:cp.dr,hostile:true,watch:true,moved:true,xpGiven:true})
  s.companion=null
  t.bexServed=true
  t.trixYard=true
  t.bexCisternAlly=false
  changes(t).gone.bex='yard'
  f['left-bex']='yard'
  api.sync?.(actor)
  api.regroup?.()
  api.note('“That’s my crew.” Trix turns on you.')
}
export function attendance(x,change){
  const {s,t,f,d,api,v}=x
  const cp=s.companion
  if(cp)record(t,cp.id)
  turnOnCrew(x,cp)
  if(f['route-nine']&&!t.buzzer_away&&!t.train?.gone?.buzzer){
    t.buzzer_joined=true
    record(t,'buzzer')
  }
  const hire=change['broker-hire']
  if(hire&&t.brokerHire===hire&&!d[hire]){
    record(t,hire)
    const companion=api.hire?.(hire)
    if(companion)changes(t).reserve[hire]=companion
  }
  for(const id of [cp?.id,...Object.keys(t.train?.reserve||{}),'latch','buzzer'].filter(Boolean)){
    if(!Object.hasOwn(company,id)||!t.marchOrder?.includes(epilogue(id))||t.train?.gone[id])continue
    if(cp?.id===id&&cp.waitingZone&&cp.waitingZone!=='mapper-'+v.here)continue
    if(t.train?.rooms[id]&&t.train.rooms[id]!==v.here)continue
    const why=d[id]?'dead':barred(s,id)
    if(why&&(cp?.id!==id||!cp?.downed))release(x,id,why)
  }
}
