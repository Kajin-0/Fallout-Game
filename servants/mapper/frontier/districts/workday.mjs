// Courtyard work orders for the connected street. A watch changes the next
// errand, never the worker's position. Addresses survive a new door graph.
import {hex,occupancy,route} from '../../world.mjs'
import {watch} from './duty.mjs'
import {appointment} from './rounds.mjs'

const stop=(x,y,face,seconds=0,reach=false)=>({x,y,face,seconds,reach})
const bundle=stop(125,159,'barracksServant',4),wash=stop(123,151,[125,150],7)
const rail=stop(119,172,[118,172],9,true),load=stop(133,184,[137,184],6)
const ledger=stop(121,166,[120,165],6),wait=stop(121,165,[120,165],7)
const trade=stop(105,145,'courtyardTrader',10),water=stop(125,146,[124,144],8)
const bar=stop(139,146,'barPatron1'),porch=stop(136,153,[141,150])
const wire=stop(126,170,[124,173],5),corner=stop(121,168,'keeper',7)
const post=stop(134,176,[140,173],6),muster=stop(128,177,[134,182],5)
const permit=stop(100,119,'innerGateGuard',12)
const day={
  washHand:[bundle,wash,stop(126,159,'barracksServant',6)],
  stackPorter:[wait,ledger,stop(108,176,[104,177],5)],
  yardServ1:[stop(121,164,[120,165],6),stop(124,160,'barracksServant',6)],
  yardRes1:[trade,stop(109,144,'courtyardTrader',5)],
  yardRes2:[water],
  freightRunner:[load,rail],
  gatePetitioner:[permit],
  yardGuard1:[wire,corner,post,muster]
}
const afternoon={
  ...day,washHand:[wash,bundle],stackPorter:[ledger,stop(105,176,[104,177],8)],
  yardGuard1:[post,corner,wire,muster]
}
const evening={
  washHand:[bundle,stop(108,176,[107,174])],
  stackPorter:[stop(105,176,[104,177])],
  yardServ1:[stop(126,160,'barracksServant')],
  yardRes2:[{...porch,seconds:1},bar],
  yardGuard1:[corner,wire,muster]
}
const night={
  washHand:[stop(108,176,[107,174])],
  yardServ1:[stop(108,178,[107,174])],
  yardGuard1:[wire,post,corner,muster]
}
const alarm={yardGuard1:[corner,post,wire],yardGuard2:[muster]}
// Each row is a short list of errands on one watch. An empty watch
// means return to the assigned post, not a random destination.
const books=stop(140,171,[139,172])
const bottles=stop(139,138,[138,137],3)
const relief=stop(134,179,[128,177],6)
const south=stop(137,191,[138,194])
const east=stop(142,165,[141,150])
const orders={
  courtyardTrader:[[],[],[],[stop(100,132,[99,131])]],
  fieldClerk:[[],[],[],[books]],
  curtisBar:[[],[],[],[bottles,stop(142,136,[138,137])]],
  pitPromoter:[[east],[east],[east],[]],
  barCaravan1:[[],[stop(139,142,'curtisBar',9)],[],[stop(138,145,'cassVisitor',2),stop(135,155,[133,160])]],
  barPatron1:[[],[],[],[stop(140,142,'curtisBar',3),stop(138,143,'cassVisitor')]],
  barPatron2:[[],[stop(144,147,'redGambler',10)],[],[stop(146,147,'pitPromoter')]],
  yardCaravan1:[[stop(118,171,[118,172],8)],[stop(117,170,'caravanMira',9)],[],[]],
  yardCaravan2:[[stop(118,158,'caravanMira',8)],[stop(120,161,'keeper',7)],[stop(117,170,[118,172])],[]],
  caravanMira:[[],[stop(111,150,'courtyardTrader',12)],[stop(118,171,[118,172])],[]],
  yardGuard2:[[south],[stop(133,188,[134,182])],[relief,stop(137,180,[140,173])],[relief,post,muster]],
  lineMender:[[stop(127,158,'barracksServant',6)],[stop(127,149,[129,152],10)],[],[stop(127,158,'barracksServant')]],
  stServant1:[[stop(101,173,[101,174],8)],[],[stop(102,172,'tessaStacks',6)],[]],
  stServant2:[[],[stop(105,171,[106,169],7)],[stop(103,173,'tessaStacks',8)],[]],
  stServant3:[[],[stop(107,180,[104,177],8)],[stop(109,175,[106,173])],[]],
  stServant4:[[stop(110,174,[106,173],7)],[],[stop(107,180,[104,177],8)],[]]
}
for(const [id,row] of Object.entries(orders))
  for(const [i,watch] of [day,afternoon,evening,night].entries())watch[id]=row[i]
// The second watch covers the Field Post while the first covers the wire.
night.yardGuard1=[wire,corner]
const dutyIds=Object.keys(day)

const watches=[day,afternoon,evening,night,alarm]
const reserved=[[124,151],[125,152],[124,152],[121,155],[117,167],
  [120,163],[120,164],[123,173],[124,172],[130,162],[129,163],[130,164]]
const fit=(c,p)=>c&&c.col===p.x&&c.row===p.y
const active=t=>t&&t.hp>0&&!t.dead&&!t.hostile&&!t.downed&&!t.ko&&!t.prone&&!t.moved

// Keep a single hop, its destination and the remaining work time in the
// ordinary NPC save. Cached routes, reservations and the reply queue are local.
export function workday(z,live,ward){
  const orderAt=ward?.order||appointment
  let s=live.scene
  const byId=new Map(z.zoneActors.map(a=>[a.id,a]))
  const cell=([x,y])=>s.at(hex(s.map,x,y))
  const orchard=!!z.visitors
  const taken=new Set(orchard||ward?[]:reserved.map(cell).filter(Boolean))
  const ids=ward?ward.ids:orchard?[...z.visitors]:dutyIds
  const routes=new WeakMap(),legs=new WeakMap()
  const leg=(t,c)=>{
    const dest=[c.x,c.y]
    legs.set(t,{key:t.workOrder.next,dest})
    return dest
  }
  const present=id=>{
    const a=byId.get(id)
    if(!a||a.hiddenWhen?.()||a.showWhen&&!a.showWhen())return
    const t=state.npcCombat?.[(orchard?'outerCourtyard':z.id)+':'+id]
    if(active(t))return t
  }
  const delay=id=>id==='tomaStacks'?0:.45+((ids.indexOf(id)*7+3)%23)*.31
  const shift=()=>state.story.vcLockdown?4:watch(state.clockMin)
  const open=()=>s.ids.get('survey-151148').o.door.open
  // Until the first clear step, the bedroll supports the actor. It
  // remains solid to everybody else, including companions.
  function beginRescue(){
    const a=byId.get('tomaStacks'),r=state.story.tomaRecovery
    if(!a||!state.story.tomaSaved||state.story.imprisoned)return
    const bed=s.ids.get('wash-bed').o
    r.phase='bed'
    Object.assign(a,{x:bed.x,y:bed.y+10,dir:2})
    window.refreshZoneMarkers(true)
  }
  function rise(a,t,dt,player){
    const r=state.story.tomaRecovery,j=t.workOrder
    r.age+=dt
    if(r.age<2.5){j.left=0;return}
    if(j.next){
      const c=cell(j.next)
      if(c&&!s.trace(a,c,'move','wash-bed'))return leg(t,c)
      delete j.next
    }
    if(j.left>0){j.left-=dt;return}
    const occupied=occupancy(s,[...live.actors(),player])
    for(const xy of [[124,151],[125,152],[124,152]]){
      const c=cell(xy)
      if(!c||occupied.has(c)||s.trace(a,c,'move','wash-bed'))continue
      j.next=xy
      return leg(t,c)
    }
    j.left=.5
  }
  const goalFor=(a,j)=>{
    if(ward)return ward.goal(a,j,s)
    if(a.id==='caravanMira'&&j.shift===0&&state.story.bramRestockedDay2&&j.index===0&&present('courtyardTrader'))
      return stop(109,146,'courtyardTrader',10)
    const plan=watches[j.shift][a.id]||[]
    const round=j.shift===4?null:orderAt(a.id,state.clockMin)
    let goal=round&&round[1]!==null?round[1+j.index]:plan[j.index]
    if(goal===bar&&!open()&&!live.openTap)goal=porch
    if(a.id==='pitPromoter'&&j.shift===4)goal=east
    if(goal===trade){
      if(!present('courtyardTrader'))goal=null
      else if(s.ids.get('survey-88652')?.o.door.open)goal=stop(98,137,'courtyardTrader',10)
    }
    if(!goal){
      const h=s.at({x:a._homeX,y:a._homeY})
      if(!h)return
      goal=stop(h.col,h.row,null)
    }
    return goal
  }
  const step=(a,t,player,edge)=>{
    const j=t.workOrder,at=s.at(a)
    if(!at)return
    // Finish the current edge before redirecting a worker. Recheck the
    // actual edge after reload or a door change, including halfway across.
    if(j.next){
      const c=cell(j.next)
      if(c&&(at===c||at.near.includes(c))&&!s.trace(a,c,'move'))return leg(t,c)
      delete j.next
      routes.delete(t)
    }
    const period=shift()
    const order=orderAt(a.id,state.clockMin)?.[0]
    if(j.shift!==period||j.day!==state.story.day||j.order!==order){
      // A watch boundary inside one timed assignment is not another
      // delivery. Only inherited rounds change at the four old watches.
      if(order==null||order!==j.order||j.shift===4||period===4||
        orderAt(a.id,state.clockMin)?.[1]===null)j.index=0
      j.order=order
      j.day=state.story.day
      j.shift=period
      routes.delete(t)
    }
    let goal=t.journey?z.turnout.destination(t):goalFor(a,j)
    if(a.id==='tomaStacks'){
      const inside=live.siteAt(at)==='stacksTenements'
      if(!inside&&!s.ids.get('bunks-152032').o.door.open){
        goal=stop(107,174,[106,173])
        if(fit(at,goal)){live.openBunks();return}
      }else goal=stop(103,171,[104,170])
    }
    if(ward&&goal)goal=ward.passage(live,a,goal)
    if(!goal)return
    if(!orchard&&a.id==='stServant1'&&!s.ids.get('bunks-152032').o.door.open){
      const inside=live.siteAt(at)==='stacksTenements'
      if(inside!==(live.siteAt(cell([goal.x,goal.y]))==='stacksTenements')){
        goal=inside?stop(105,172,[107,174]):stop(107,174,[106,173])
        if(fit(at,goal)){live.openBunks();return}
      }
    }
    if(!ward&&!orchard&&!open()&&['yardRes2','barCaravan1','pitPromoter','barPatron1','barPatron2'].includes(a.id)){
      const inside=live.siteAt(at)==='vcSpittoon'
      const dest=cell([goal.x,goal.y])
      if(inside!==(live.siteAt(dest)==='vcSpittoon')){
        goal=inside?stop(141,149,[141,150]):stop(141,151,[141,150])
        if(fit(at,goal)){live.openTap?.();return}
      }
    }
    if(fit(at,goal)&&at.x===a.x&&at.y===a.y){
      if(t.journey){
        z.turnout.stop(t)
        if(goal.exit)return
      }
      if(a.id==='tomaStacks')delete state.story.tomaRecovery
      const face=Array.isArray(goal.face)?hex(s.map,...goal.face):goal.face&&present(goal.face)
      t.dir=a.dir=face?toward(face.x-a.x,face.y-a.y):a._homeDir
      j.at=[goal.x,goal.y]
      j.left=goal.seconds?goal.seconds+Math.random()*2.8:2.5
      if(goal.seconds){
        j.index++
        if(a.id==='yardGuard1'||a.id==='yardGuard2'&&period===3)
          j.index%=watches[period][a.id].length
        if(goal.reach&&!t.weapon)j.reach=1
      }
      return
    }
    const occupied=occupancy(s,[...live.actors(),player])
    for(const id of ids){
      const other=present(id)
      if(other!==t&&other?.workOrder?.next)occupied.add(cell(other.workOrder.next))
    }
    const returning=present('tomaStacks')
    if(returning&&returning!==t&&returning.workOrder?.next)occupied.add(cell(returning.workOrder.next))
    const recovering=a.id==='tomaStacks'
    for(const c of taken)if(!recovering||c.row===167)occupied.add(c)
    occupied.delete(at)
    let path=routes.get(t)
    let dest=cell([goal.x,goal.y])
    // The Spittoon and western door have a one-person throat. Yield
    // the outside step to someone coming out before queueing to enter.
    if(!ward&&!orchard){
      for(const [x,y,u,v] of [[141,151,141,150],[107,174,106,173]]){
        if(at.col!==x||at.row!==y||!occupied.has(cell([u,v])))continue
        if(!live.siteAt(dest))continue
        const free=at.near.find(c=>!occupied.has(c)&&!edge(c)&&!live.siteAt(c))
        if(free){dest=free;routes.delete(t)}
      }
    }
    if(!dest||occupied.has(dest))return
    if(z.turnout){
      for(const c of z.turnout.lanes(z.id,s).blocked)if(!goal.exit||c!==dest)occupied.add(c)
    }
    // People crossing the street cannot use a cleared office as a shortcut.
    if(!ward&&!orchard)occupied.add(s.at(s.ids.get('survey-152032').o))
    if(path?.at(-1)!==dest||!at.near.includes(path[0])||occupied.has(path[0])){
      path=route(at,dest,{occupied,limit:110})
      if(!path&&ward?.yieldDoor){
        const side=ward.yieldDoor(at,cell,occupied,door=>ids.some(id=>{
          const other=present(id)
          return other&&other!==t&&!other.workOrder?.at&&s.at(other)===door
        }))
        if(side){
          path=[side]
          j.left=2
        }
      }
      if(!path)return
      routes.set(t,path)
    }
    const next=path.shift()||dest
    if(ward?.holdSeat?.(next,cell,occupied))return
    if(edge(next)&&!(goal.exit&&next===dest)||live.siteAt?.(next)==='processingAnnex'||s.trace(a,next,'move'))return
    j.next=[next.col,next.row]
    delete j.at
    return leg(t,next)
  }
  function tick(a,t,dt,held,player,edge){
    if(ward?.nightOrders&&s!==live.scene)s=live.scene
    const j=t.workOrder??={left:delay(a.id)}
    if(!active(t)||state.story.imprisoned||state.ending||held){
      delete j.reach
      return
    }
    if(a.id==='pitPromoter'){
      const home=fit(s.at(a),east)
      if(watch(state.clockMin)===3||!home)j.leaving=true
      else if(live.hidden(a)||Math.abs(a.x-player.x)>1600||Math.abs(a.y-player.y)>1200)delete j.leaving
    }
    if(a.id==='tomaStacks'&&state.story.tomaRecovery?.phase==='bed')return rise(a,t,dt,player)
    // Reuse the validated edge while interpolating. A graph rebuild or
    // deserialized worker cannot match the old weak key.
    if(j.next&&legs.get(t)?.key===j.next)return legs.get(t).dest
    if(j.shift!=null&&(j.shift!==shift()||j.day!==state.story.day||j.order!==orderAt(a.id,state.clockMin)?.[0])){
      // A new watch redirects the next errand. Midnight by itself
      // must not restart the last round or send a customer out twice.
      if(j.shift===3&&shift()===3&&(!ward?.nightOrders||j.order===orderAt(a.id,state.clockMin)?.[0]))j.day=state.story.day
      else if(!j.next){
        // Time skips may release several shifts at once. Preserve a stagger
        // in their actual departure seconds, including after a reload.
        if(j.depart==null)j.depart=delay(a.id)
        if((j.depart-=dt)>0)return
        delete j.depart
        j.left=0
      }
    }
    if(j.left>0){
      j.left-=dt
      if(j.reach>0)j.reach=Math.max(0,j.reach-dt)
      return
    }
    j.reach=0
    const to=step(a,t,player,edge)
    if(!to&&j.left<=0)j.left=1+Math.random()*.7
    return to
  }
  const moving=t=>active(t)&&t.workOrder?.next?{...t,nextCell:cell(t.workOrder.next)}:t
  return {beginRescue,has:id=>ward?ids.includes(id):orchard?z.visitors.has(id):Object.hasOwn(day,id)||id==='tomaStacks'&&!!state.story.tomaRecovery,tick,moving,talk:orchard?()=>{}:conversation(z,live,present,shift,ward)}
}

// Participants must still be at the same work face when the reply is due.
// Only ordinary overhead text is used. No actor can start a conversation.
export function exchange(story,period,atBar,at,absent){
  if(period===4)return [
    ['seal','yardGuard1','Clear the lane. Keep both hands out.'],
    ['shutters','barracksServant','Put the baskets down. Walk away.'],
    ['lock','curtisBar','Nobody leaves a glass by the window.']
  ]
  if(atBar)return period===3?[
    ['last','curtisBar','That was the last one. Glasses here.',
      'barPatron1','I was keeping this one warm for you.']
  ]:[
    ['milk','barPatron1','What did Cassidy pour you here, Curtis?',
      'curtisBar','Milk. I was a kid. Whiskey’s twenty now.'],
    ...(!story.act1Outcome&&story.day===1?[
      ['dam','barCaravan1','They say the NCR wants wire for the Dam.',
        'barPatron1','Who told you? A man selling wire?']
    ]:[]),
    ...(story.districtLife?.outcomes?.freight==='weighedIn'?[
      ['boot','barCaravan1','Mira got her freight pay.',
        'barPatron1','Good. She can buy the other boot.']
    ]:[]),
    ['jug','yardRes2','Just water. I brought my own jug.',
      'barPatron1','Best thing to bring to this bar.']
  ]
  const lines=[]
  if(story.tomaSaved&&!absent('tomaStacks'))
    lines.push(['dry','washHand','Toma made it. He can have my dry sheet.'])
  else if(story.tomaDead||!story.tomaSaved&&story.day>1)
    lines.push(['fold','washHand','Leave Toma’s bundle tied. Please.'])
  if(absent('barracksServant'))lines.push(['short','washHand','No Nadia. Two bundles for me.'])
  const working=!story.act1Outcome&&!story.chiefServant
  const backedUp=!story.conduitOpened&&!story.returnPaid
  if(working&&period<2&&at('washHand',125,159)){
    if(backedUp&&!story.gaugeSeen&&!story.returnGauge)
      lines.push(['count','washHand','Third rinse. I can’t feel my fingers.',
        'barracksServant','I’ll wring. Try the grate with two ticks.'])
    else if(backedUp&&!story.returnGauge)
      lines.push(['count','washHand','The clinic sheets came back wet again.',
        'barracksServant','Try the rinse tank at the clinic.'])
    else if(!backedUp)
      lines.push(['count','washHand','They dock us for torn sheets.',
        'barracksServant','Give me that end. I can hide a seam.'])
  }
  if(working&&(at('stackPorter',121,165)||at('stackPorter',121,166)))
    lines.push(['queue','stackPorter','My name’s on the bunk tally. Can I pass?',
      'keeper','That gets you a bed. I need clearance.'])
  if(at('gatePetitioner',100,119))
    lines.push(['clinic','gatePetitioner','My pass expired. Where do I get patched?',
      'innerGateGuard','Andrew’s old Auto-Doc. Outside these gates.'])
  if(at('yardRes1',98,137)&&!story.act1Outcome&&!absent('caravanMira'))
    lines.push(story.bramRestockedDay2
      ?['price','yardRes1','Your freight made it, Bram. Wire too?',
        'courtyardTrader','Medicine. Still tying up with string.']
      :['price','yardRes1','String on a freight crate, Bram?',
        'courtyardTrader','Seen what they’re asking for wire?'])
  if(working&&at('yardGuard1',121,168))
    lines.push(['badges','yardGuard1','Citizens through. Wash tags wait here.'])
  if(period===3)lines.push(['night','keeper','Night shift. Show me your clearance.'])
  return lines
}

function conversation(z,m,present,period,ward){
  let owner,reply,delay=0
  function visible(t,p){
    if(!t||m.hidden(t)||Math.hypot(t.x-p.x,(t.y-p.y)*1.8)>710)return false
    const x=t.x*sceneScale+offsetX,y=t.y*sceneScale+offsetY
    return x>176&&x<field.clientWidth-176&&y>145&&y<field.clientHeight-5&&
      !m.scene.trace(p,t,'sight')
  }
  const at=(id,x,y)=>{
    const pos=present(id)?.workOrder?.at
    return pos?.[0]===x&&pos[1]===y
  }
  function pair(line,p){
    const [,id,,other]=line,a=present(id),b=other&&present(other)
    if(!visible(a,p)||other&&(!visible(b,p)||Math.hypot(a.x-b.x,(a.y-b.y)*1.8)>390||
      m.scene.trace(a,b,'sight')))return
    return [a,b]
  }
  return function talk(dt,p,blocked,say){
    if(owner!==state){owner=state;reply=null;delay=.8}
    if(state.story.imprisoned){reply=null;return}
    const rescue=state.story.tomaRecovery
    if(!ward&&rescue&&!rescue.thanked&&!state.npcCombat[z.id+':tomaStacks']?.dead){
      if(rescue.age>=1.62&&!blocked){
        const t=present('tomaStacks')
        if(visible(t,p)){say(t,'Thanks. Let me try my legs.');delay=5}
        rescue.thanked=true
      }
      return
    }
    delay-=dt
    if(delay>0||blocked)return
    delay=.45
    const hour=period(),bar=!ward&&m.siteAt(p.cell)==='vcSpittoon'
    if(bar&&!reply&&(p.moving||m.reveal.get('eave-58-42')<.95))return
    const lines=ward?ward.chatter(at):exchange(state.story,hour,bar,at,id=>
      !!state.npcCombat[z.id+':'+id]?.dead||byCondition(id))
    function byCondition(id){
      const a=z.zoneActors.find(a=>a.id===id)
      return !a||a.hiddenWhen?.()||a.showWhen&&!a.showWhen()
    }
    if(reply){
      const line=reply
      reply=null
      const actors=pair(line,p)
      if(actors&&lines.some(l=>l[0]===line[0]&&l[4]===line[4]))say(actors[1],line[4])
      delay=10+Math.random()*2
      return
    }
    for(const line of lines){
      const actors=pair(line,p)
      if(!actors)continue
      const [a,b]=actors
      if(a.overheard?.includes(line[0]))continue
      a.overheard??=[]
      a.overheard.push(line[0])
      say(a,line[2])
      if(b){reply=line;delay=2.9}
      else delay=8+Math.random()*4
      return
    }
  }
}
