// Tie the small map under the player's feet to the prepaid overland ticket.
// Arrival and examination are separate. F2, the signposts and the field log
// all present the same way out, including after a browser restart.
import {compulsory,spottingXP,validNotice} from './detection.mjs'
import {enabled,roadCard} from './range.mjs'
import {$,esc} from '../forms.mjs'
import {refreshChanges} from './amendments.mjs'
import {deal} from './deck.mjs'
import {currentCall,status,discover} from './roads.mjs'
import {announce,outage} from './almanac.mjs'
import {ensure,page} from '../project.mjs'
import {hex} from '../world.mjs'

import {sameStop} from './highlands.mjs'

const find=roadCard
export function inspectStops(root,record){
  const r=record.road,t=r.trip
  if(!t)return
  const ids=new Set()
  let due=0,live=false
  for(const c of t.calls){
    const item=find(root,c)
    ensure(item&&validNotice(r,c)&&!ids.has(c.id)&&typeof c.bypass==='boolean'&&typeof c.east==='boolean'&&
      typeof c.reason==='boolean'&&c.due>due&&
      (c.read===undefined||t.walk&&(c.read==='circle'||c.read==='blind'&&c.state==='past'&&!c.reason))&&
      (c.state==='ahead'?c.due>t.done:c.state==='past'?c.due<=t.done:c.due===t.done)&&
      (c.state==='past'||!r.events['passed-'+c.id]),'Invalid roadside appointment')
    if(c.state==='at'){
      ensure(!live&&record.location==='field'&&sameStop(record.field?.visit.here,item.map),'Wrong roadside landing')
      live=true
    }
    ids.add(c.id);due=c.due
  }
}
export function countHands(r,field,now){
  const v=field.visit
  const free=['run','pick','cancel'].includes(v.flags['stop-wheel'])
  const crew=field.map.actors||[]
  for(const [i,name] of ['lead','pair','third'].entries()){
    const actor='trail-wheel-'+name
    if(!crew.some(a=>a.id===actor))continue
    r.events['hand-'+i]=v.deaths[actor]?'dead':free?'free':v.flags['stop-wheel']==='bound'?'bound':'left'
  }
  if(r.events['hand-0']==='free'||r.events['hand-1']==='free')r.events['aid-city']=true
  if(r.events['hand-2']==='free'){
    const t=field.api.actor('trail-wheel-third')
    if(t)r.events.fitterHp=Math.max(1,Math.min(19,t.hp))
    discover(r,'wells',now,'Patch marks Dry Wells on your road chart with a greasy thumb.')
    announce(r,now,'Patch: “I know how to keep a pump flange straight — come find me at the Dry Wells pump house.”')
  }
}
// A volunteered hail or a previously offered legacy choice can still use
// its original approach. New roadside rolls have only accept or decline.
export function readTrail(r,skill){
  const call=currentCall(r)
  if(!r.trip?.walk||call?.state!=='warned'||!call.bypass||call.detection||skill<25)return null
  return {east:call.east,circle:!call.read,blind:!call.read&&!call.reason&&skill>=36&&!r.events.scout}
}
export function takeTrail(r,s,skill,choice,tick){
  const offer=readTrail(r,skill),call=currentCall(r)
  ensure(['circle','blind'].includes(choice)&&offer?.[choice],'No such approach')
  tick(choice==='circle'?15:30)
  call.read=choice
  if(choice==='circle'){
    call.east=!call.east
    announce(r,s.clockMin,'You circle the embankment and approach from the '+(call.east?'east':'west')+'.')
  }else{
    r.events.scout=true
    announce(r,s.clockMin,'You backtrack in your own prints to throw them off, scouting a safe route past the stop.')
  }
}
export function tripController(app,crossOver){
  const get=()=>app.active.road
  function fare(t,r,s){return deal(app.root.encounters,t,r,s,app.live.skill('outdoorsman'),enabled(app.root),app.root,app.live.stat?.('luck'))}
  function contact(call){
    ensure(call===currentCall(get())&&call.state==='warned','This stop is no longer due.')
    const xp=spottingXP(call)
    if(xp){
      app.live.spot(xp)
      announce(get(),app.live.state.clockMin,'You spotted a roadside encounter. You gain '+xp+' XP.')
    }
  }
  function advisory(call){
    if(compulsory(call))return '<button class="depart" id="retryStop">Retry crossing</button>'
    const c=find(app.root,call)
    const at=call.state==='at'
    const blocked=at&&!clear()
    const skill=app.live.skill('outdoorsman'),trail=readTrail(get(),skill)
    const bearings=trail?'<small>Outdoorsman '+Math.floor(skill)+'%</small><div class="small">'+
      'Fresh tracks approach from the '+(trail.east?'east':'west')+'. '+(c.danger?'Someone broke into a run — expect trouble.':'A steady pace — looks peaceful.')+'</div>':''
    return '<h3>'+esc(c.title)+'</h3><p>'+esc(c.hint)+'</p>'+
      (blocked?'<p class="warning">'+(call.ruin?'Walk to the edge of the ruins':(call.highland||call.coast)?'Reach an outdoor exit grid':call.desert?'Walk to the desert perimeter':'Walk to either road marker at the trail edge')+
        ' to continue (shake off enemies first).</p>':'')+
      bearings+
      (at?'<button class="depart" id="leaveStop" '+(blocked?'disabled':'')+'>Continue down the road</button>':
        (call.detection?.kind==='roll'?'<p>Do you wish to encounter them?</p>':'')+
        '<button class="depart" id="enterStop">Yes · Stop here</button>'+
        '<button class="northAction" id="passStop">No · Go around</button>')+
      (trail?.circle?'<button class="northAction" id="takeFlank">Circle to the '+(trail.east?'west':'east')+' · 15 min</button>':'')+
      (trail?.blind?'<button class="northAction" id="falseTrail">Slip clear and scout ahead · 30 min</button>':'')+
      (at?'<button id="stayHere" class="northAction">Stay here</button>':'')
  }
  function clear(){
    const f=app.field
    if(!f||!app.free()||app.live.engaged())return false
    const h=app.live.player
    const within=p=>f.api.distance(p,h)<=2.6
    return f.zone?.exits?.some(e=>e.trail&&e.tiles.includes(h.cell))||!f.map.perimeter&&f.map.trailEnds?.some(c=>within(hex(f.map,...c)))||f.map.objects.some(o=>o.action?.regional&&within(o))
  }
  function retire(call){
    const r=get(),now=app.live.state.clockMin
    const seen=call.state==='at',id=call.id
    ensure(call===currentCall(r)&&(seen||call.state==='warned'&&call.bypass),'This stop cannot be declined.')
    const v=app.field?.visit
    if(seen){
      ensure(clear(),'Return to one of the road markers.')
      if(id==='wheel')countHands(r,app.field,now)
    }
    if(id==='courier'){
      delete r.events.rider
      if(r.events.report&&!r.events['tube-lost']){
        r.reports??={}
        if(r.trip.to)r.reports[r.trip.to]=r.events.report
        else r.events.inlandReport=r.events.report
        r.events.wanted=true
        announce(r,now,'The courier got past you. A copy of Vault City’s warrant has reached the next post.')
      }
      delete r.events.report
    }
    if(id==='inspection')delete r.events.audit
    if(seen&&['permit','papers'].includes(v.flags['stop-'+id]))delete r.events['road-cleared']
    if(call.family){
      r.events.rangeLast=call.family
      r.events.rangeMile=r.survey?.walked||0
    }else r.events['passed-'+id]=true
    call.state='past'
    const c=find(app.root,call)
    announce(r,now,(seen?'Left ':'Skirted ')+c.title+'.')
    return 'map'
  }
  async function enterCall(call){
    const r=get(),c=find(app.root,call)
    ensure(call===currentCall(r)&&call.state==='warned'&&call.due===r.trip.done,'This crossing has expired.')
    const m=page(app.root,c.map)
    await crossOver(c.map,r.at,m.perimeter?m.spawn:m.trailEnds[Number(call.east)])
    // Entering from a district installs a copy, so retire the new reference.
    const active=get(),next=currentCall(active)
    ensure(next?.id===call.id&&next.state==='warned','Road appointment changed during entry.')
    next.state='at'
    announce(active,app.live.state.clockMin,c.title+'. '+c.hint)
    app.flash('Road stop · '+c.title+(call.ruin?' · F2 at the edge of the ruins to continue.':(call.highland||call.coast)?' · F2 at an outdoor exit to continue.':m.perimeter?' · F2 on the desert perimeter to continue.':' · F2 near either marker to continue.'))
  }
  function actions(call,run){
    if(call.state==='warned'){
      if(compulsory(call)){
        $('retryStop').onclick=()=>run(()=>enterCall(call))
        return
      }
      $('enterStop').onclick=()=>run(()=>enterCall(call))
      for(const [id,option] of [['takeFlank','circle'],['falseTrail','blind']]){
        if($(id))$(id).onclick=()=>run(()=>{
          ensure(call===currentCall(get()),'This crossing has expired.')
          takeTrail(get(),app.live.state,app.live.skill('outdoorsman'),option,app.advance)
          return option==='blind'?retire(call):'map'
        })
      }
      if(call.bypass)$('passStop').onclick=()=>run(()=>retire(call))
    }else{
      $('stayHere').onclick=()=>$('returnMap').click()
      $('leaveStop').onclick=()=>run(()=>retire(call))
    }
  }
  function atRoadEdge(call,edge){
    const f=app.field
    return call===currentCall(get())&&call.state==='at'&&sameStop(f?.map.id,find(app.root,call)?.map)&&
      edge.trail&&f.zone.exits.includes(edge)&&edge.tiles.includes(app.live.player.cell)
  }
  return {deal:fare,contact,enterCall,advisory,actions,atRoadEdge,leaveEdge:retire}
}
export function roadFacts(app,session){
  const r=app.active.road,s=session.api.state,t=s.story||{}
  const v=session.visit
  if(v.here==='scales')refreshChanges(session)
  if(v.here==='works'&&r.events['hand-2']==='free'&&!v.flags['fitter-arrived']){
    v.flags['wheel-fitter']=true
    const t=session.api.actor('dw-patch')
    if(t&&!t.dead){
      t.hp=Math.min(t.hp,r.events.fitterHp||19)
      v.flags['fitter-arrived']=true
      session.api.sync(t)
    }
  }
  Object.assign(v.flags,{
    'road-chip':!!t.waterChipsFound,'road-authority':!!(r.events.authority||r.events['road-cleared']),
    'road-wanted':status(s,r)==='Wanted','road-cipher':!!r.events.cipher,
    'road-della':!!(t.joraFreed&&t.dornResolved!=='soldJora'),'road-sold':t.dornResolved==='soldJora',
    'road-tunnel':!!s.bag?.tunnelMap,'road-bell-guide':!!r.events['bell-guide'],
    'road-origin':t.origin||'unverified','road-bid':t.act1Outcome||'pending',
    'road-winter':!!r.events.rations,'wheel-fitter':r.events['hand-2']==='free'
  })
}
export function consequences(app,session,e){
  const r=app.active.road,now=session.api.state.clockMin
  const flags=e.set||{}
  if(flags['trail-advice']){
    r.events.scout=true
    announce(r,now,'You know what to look for on the next stretch of road.')
  }
  if(flags['valley-wire']==='public'||flags.school||flags.watcher){
    r.events.scout=true
    announce(r,now,flags.watcher?'Old Glass tipped you off to a quiet patrol gap on your next stretch.':flags.school?'Wind School’s tracking lesson helps you spot ambush decoys on the next leg.':'Camps on the open party line will warn you of trouble ahead.')
  }
  if(flags['stop-roll']==='call'||flags['stop-switchback']==='follow'){
    r.events.scout=true
    announce(r,now,flags['stop-roll']==='call'?'The bunkhouse kids showed you the watchman’s blind side for the next leg.':'The haulers’ mule path climbs safely above the switchback — clear view ahead.')
  }
  if(flags['tail-answer']){
    const scout=flags['tail-answer']==='scout'
    r.events.tailResult=flags['tail-answer']
    r.events[scout?'scout':'road-cleared']=true
    announce(r,now,scout?'Your pursuer inadvertently gave away a safe crossing for your next journey.':
      'You scored one borrowed clearance past Acquisition checkpoints — though it won’t erase a warrant.')
    if(flags['audit-kitchen']){
      delete r.events.petition
      r.events.audit=true
      announce(r,now,'Vault City auditors are tearing through the Stacks kitchen. The servants’ petition can no longer go out in their name.')
    }
  }
  if(flags['relief-pledge'])announce(r,now,'Kite reserved a case of clean sterile filters for you by the signal on No. 3 siding in Redding — six caps, driver’s price.')
  if(flags['ncr-tip'])announce(r,now,'The boundary crew spotted a stalled convoy. Ask the Redding post about the empty eastbound freight cars.')
  if(flags['wells-sign'])discover(r,'wells',now,'A freight hand marks Dry Wells and its blue water tower on your road chart.')
  if(r.filed!=null&&flags['den-cut'])outage(r,now,'den')
  for(const k of ['road-cleared','tube-lost','relief-pledge','ncr-tip','artie','cass','aid-gecko','aid-modoc','aid-redding']){
    if(k in flags)r.events[k]=flags[k]
  }
  if(flags['beam-dead']){
    for(const a of session.map.actors||[]){
      if(a.faction!=='ambush')continue
      const t=session.api.actor(a.id)
      if(t&&!t.dead){t.hostile=false;t.watch=false;t.flee=true;session.api.sync(t)}
    }
  }
  app.checkpoint()
}
