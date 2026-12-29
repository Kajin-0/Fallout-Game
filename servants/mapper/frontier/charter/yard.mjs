import {choose as act,back,say,exit,close,DAY,text,span,done} from './counter.mjs'
import {links,passes,timeFor,discover} from '../roads.mjs'
import {announce} from '../almanac.mjs'

// II. Four local mechanisms, entirely separate from the five launches.
// Only a shoulder the party has already earned shortens the summons.
export function toYard(routes,from,permits){
  const todo=new Set([from]),d={[from]:0}
  while(todo.size){
    const spot=[...todo].sort((a,b)=>d[a]-d[b])[0]
    todo.delete(spot)
    if(spot==='redding')return d[spot]
    for(const leg of links(routes,spot)){
      if(!routes.sites[leg.b]?.map)continue
      const cost=d[spot]+timeFor(leg,permits)
      if(cost<(d[leg.b]??Infinity)){d[leg.b]=cost;todo.add(leg.b)}
    }
  }
  throw Error('No road to the yard')
}
export const surveyed=(v)=>!!(v?.flags['g-letter']&&v.flags['m-dawn']&&v.flags['ore-tap'])
const roster=[['fen','cooper'],['ivy','spoons'],['paz','off-shift']]
const lots=['West wagon · the cooper','Tower stair · the children','Water gate · the late guard','Sleeper · the crew on foot']
const bossKeys=['ladle','rail-wash','rent-room']
export const fallen=v=>!!(v?.flags['beatrice-dead']||bossKeys.some(k=>v?.deaths[k]))
function fallback({v}){
  const f=v.flags
  const casualties={'line-gone':true,'yard-result':'missed','yard-closed':true,'yard-turn':4}
  for(let i=0;i<4;i++)if(!f['burn-'+i])casualties['burn-'+i]=true
  for(const [id,who] of roster)casualties['yard-'+id]=v.deaths[who]?'dead':
    f['yard-'+id]==='aboard'?'aboard':id==='fen'&&f['fen-turn']==='second'||id==='ivy'&&f['ivy-fed']?'missing':'dead'
  return casualties
}

// Call on the clock edge even during an overland interrupt. Mark the
// debit before advancing again. Save capture can never replay the test.
export function toll(r,s,v,tick){
  if(!v||r.filed==null||r.events.yardDue==null||v.flags['yard-result'])return
  if(v.flags['yard-turn']!=null?v.here==='condemned':s.clockMin<r.events.yardDue)return
  closeYard(r,s,v,fallback({v}))
  r.work.rehearsal=s.clockMin+DAY/2
  tick(DAY/2)
  v.minute=s.clockMin
  v.journal.gold={state:'failed',ending:'missed',since:v.journal.gold?.since??r.filed,updated:v.minute}
}
function closeYard(r,s,v,marks){
  const f=v.flags
  Object.assign(f,marks)
  f['line-gone']=true
  const success=f['yard-result']!=='missed'
  f['wash-present']=!!(success&&!fallen(v)&&!f['beatrice-held']&&!f['beatrice-fled']&&!f['line-attack'])
  for(const [id,actor] of roster)if(f['yard-'+id]==='dead')v.deaths[actor]=true
  s.story.rehearsal_outcome=f['yard-result']
  s.story.rehearsal_names=Object.fromEntries(roster.map(([name])=>[name,f['yard-'+name]]))
  r.events.yardClosed=true
  announce(r,s.clockMin,success?'The Redding yard bells have fallen silent. Check No. 3 siding for survivors.':
    'The yard test ran without you—twelve hours lost. Check No. 3 siding for survivors; Lindqvist’s second meeting is gone.')
  discover(r,'reno',s.clockMin,'The Sierra Escrow case ships out on the night delivery—Virgin Street, New Reno.')
}
export function summons({v,r,s,root,api},changes){
  const f=v.flags,e=r.events,now=s.clockMin
  if(changes['ore-tap'])e['mark-redding']=true
  if(!surveyed(v))return
  if(e.yardDue==null){
    const start=changes['g-letter']?'gecko':changes['m-dawn']?'modoc':changes['ore-tap']?'redding':r.at
    const back=toYard(root.routes,start,passes(s,r))
    e.yardDue=now+back+DAY
    announce(r,now,'Four warning bells at Redding’s condemned rail yard. Shortest route takes '+span(back)+', plus one day grace. The trial lasts twelve hours even if you miss it.')
    api.note('Four bells · Redding rail yard. '+span(back+DAY)+' to arrive, plus 12 hours for the run.')
    f['yard-ringing']=true
  }
  if(changes['yard-result']){
    closeYard(r,s,v,changes)
    r.work.rehearsal??=now
  }
}

function sled({v,f,d,k,e,s,low},key,source,id){
  const ready=surveyed(v)
  if(!ready)return close('Track No. 3: a control wire linked to four alarm bells, with three feeder lines branching out toward Gecko’s turbine, Modoc’s seed shed, and Redding’s mine hoist.')
  if(f['yard-result']){
    if(key==='end')return close(text('Hot wind blows scorched eviction notices off the boxcars. Beyond the ore tracks, a distant winch starts turning again.',
      roster.map(([name])=>name.toUpperCase()+' · '+f['yard-'+name]).join('     '),
      'Check the hidden floorboards in the low wagon and the wash rail before heading south.'),'Back to the siding.')
    return close('Four burnt-out burn-sled units sit just past the end of the rails. This spur goes no farther.')
  }
  if(f['yard-turn']==null){
    const keyHeld=k['yard-key']||d['condemned-yardmaster']
    const order=fallen(v)||f['beatrice-held']?'Haskell’s hired yardmaster holds the override key.':'A woman’s recorded voice reads the clearance order over the horn—follow the old rail map.'
    return say(text(keyHeld?'Clockwork release key: enough tension to unlock two escape gates before the spring winds down.':order,
      'A worker scrambles upright as an automated rail sled rolls past, blaring: “Good evening! This is your notice to vacate.”',
      span(Math.max(0,e.yardDue-s.clockMin))+' left before the sweep finishes. Once you climb in, you get one action per pass—walking out forfeits the whole yard.'),
      act(keyHeld?'Open both escape gates and take the ladder.':'Take the ladder and start warning the trapped cars.',
        {'yard-turn':0,'line-gone':true,'yard-gates':!!keyHeld,'yard-keyed':!!(f['paz-fed']||k['water-key'])},'warning'),
      exit('Step back while there’s still time.'))
  }
  const turn=f['yard-turn']
  const fen=f['fen-turn']==='second'&&!d.cooper
  const readyGate=f['yard-keyed']||f['yard-gates']
  const lines=turn?f['yard-news']:'Four automated flamethrower sleds flick on their headlamps down the tracks.'
  const warned='NEXT PASS   '+(turn+1)+' / 4   '+lots[turn]
  const action=(label,target,mark={})=>{
    let hit=false
    const delta={...mark,['burn-'+turn]:true,'yard-turn':turn+1}
    if(turn===0){
      const saved=fen||f['yard-gates']||target==='fen'
      delta['yard-fen']=d.cooper?'dead':saved?'aboard':'missing'
      delta['yard-news']=saved&&!d.cooper?'The west wagon rolls clear, a torn work shirt flapping from the latch.':'The west wagon catches fire with nobody alongside it.'
      hit=!saved
    }
    if(turn===1){
      const saved=target==='ivy'||f['ivy-off']||f['ivy-fed']||f['yard-gates']
      delta['yard-ivy']=d.spoons?'dead':saved?'aboard':'missing'
      delta['yard-news']=saved&&!d.spoons?'The children scramble down safely behind the clatter of Ivy’s spoons.':'Thick smoke swallows the water tower—nobody comes down the steps.'
      hit=!saved
    }
    if(turn===2){
      const saved=readyGate||target==='paz'
      delta['yard-paz']=d['off-shift']?'dead':saved?'aboard':'dead'
      delta['yard-news']=saved&&!d['off-shift']?'The gate chain drops slack and Paz rolls clear of the fire.':'The gate lock glows white-hot, and the chain holds fast.'
      hit=!saved
    }
    if(turn===3){
      delta['yard-crew']=target==='crew'||f['yard-truck']?'aboard':'dead'
      delta['yard-news']=delta['yard-crew']==='aboard'?'The sleeper car’s plank ramps slam shut right behind the last survivor.':'The wooden sleeper cars go up in flames together.'
    }
    if(mark['yard-cut']){
      delta['yard-turn']=4
      delete delta['burn-'+turn]
      if(turn===2)delta['yard-paz']=d['off-shift']?'dead':'aboard'
      delta['yard-crew']='aboard'
      delta['yard-news']='The last burn-sled loses power and coasts to a stop, ticking as it cools.'
    }
    const finish=delta['yard-turn']===4
    const end=mark['yard-cut']?'cut':'endured'
    if(finish)delta['yard-result']=end
    const burn=target==='lead'&&hit
    return act(label,delta,finish?'end':'warning',finish?done('gold',end,{minutes:DAY/2,xp:140,note:delta['yard-news']}):
      burn?{harm:4}:{})
  }
  return say(text(lines,warned,turn>=2?'The black power lead dangles loose just past two burning cars.':'A thick black control lead snakes across both boxcars.'),
    turn===0&&!d.cooper&&!fen&&action('Release the west wagon latch and pass the ID tags down.','fen'),
    turn<=1&&!d.spoons&&!f['ivy-off']&&action('Lead Ivy and the children down the tower ladder.','ivy',{'ivy-off':true}),
    turn<2&&!f['lead-start']&&action('Cross to the control lead. Leave the ladder behind.','lead',{'lead-start':true}),
    turn<2&&!readyGate&&action('Break the chain locking the water gate.','gate',{'yard-keyed':true}),
    turn>=2&&(f['lead-start']||readyGate||id==='yard-lead')&&action('Sever the control lead to kill the sleds. Leave the burning cars behind.','cut',{'yard-cut':true}),
    turn===2&&!d['off-shift']&&action('Drag Paz out through the open water gate.','paz',{'yard-keyed':true}),
    turn===3&&action('Carry the last worker onto the evacuation truck.','crew'),
    !f['yard-truck']&&action(f['fitch-cup']&&!d.fitch?'Take Fitch’s offer and load the injured onto his truck.':'Hijack the parked mail truck and haul the injured aboard.','truck',{'yard-truck':true}),
    action(low?'Duck behind the rail!':'Drop behind the rail and let this sweep pass.','wait'),
    exit('Move to another position.'))
}

function missing({d,v,f},key){
  if(!f['yard-result'])return close('A folded rescue net tucked under a loose floorboard, stitched with white cord all the way around the car.')
  const lost=roster.filter(([n])=>f['yard-'+n]==='missing')
  if(!lost.length||f['yard-departed'])return close('The hidden floorboard stands propped open—inside lies a pair of work gloves so small both fit in one palm.')
  return say('Someone knocks twice from beneath the floorboards, waiting—you knock twice back.',
    ...lost.map(([name])=>act('Pry up the boards, pull '+(name==='fen'?'Fen':'Ivy')+' out, and dress their burns.',
      {['yard-'+name]:'aboard'},'start',{harm:2,note:'Another survivor makes it safely to the aid car.'})),exit())
}

function meeting({f,v,e,d,t,k,s,low},key,source,id){
  if(!f['yard-result'])return close('A cart axle lashed together with wet rags—distances between stretchers are inked on a creased rail survey.')
  if(fallen(v))return close('An empty stretcher hangs over the rail, a wet canvas sling still dripping.')
  if(f['yard-result']==='missed'||f['yard-departed'])return close('The wash trough stands empty; all the stretcher straps have been cut loose to haul the wounded.')
  const gated=f['beatrice-held']||f['beatrice-fled']||f['line-attack']
  if(id==='r-stretcher'&&!gated)return close('A woman stands quietly rinsing ore dust off a canvas stretcher at the wash rail.')
  if(f['second-meeting'])return close(f['second-meeting']==='hands'?'A driver starts calling out headcount down the rail, and another voice across the yard echoes every number.':
    f['second-meeting']==='carry'?'A stranger grabs the far stretcher handles—by the time you ask her name, she’s already gone back for another wounded worker.':
    f['second-meeting']==='list'?'Lindqvist folds the casualty list cleanly and tucks it inside her glove.':'The evacuation truck pulls out leaving the empty stretchers behind.')
  const finish=(label,ending,marks={})=>act(label,{'second-meeting':ending,...marks},'pay')
  if(key==='jam')return say('The wheelbarrow locks fast between two tracks—her survey map only showed one. Quietly, Lindqvist sets the spare axle pin in your palm.',back('When did you last walk this road?', 'eleven'))
  if(key==='eleven')return say('“I put our mechanics on the first evacuation trucks out of Navarro—if a truck stalled, we could repair it.” She wrings out a stretcher strap. “My sister had a seat on the last truck. I crossed her name off the list.”',
    back(low?'Did your sister make it?':'Did she get out alive?','sock'))
  if(key==='sock')return say('“She mails me a pair of wool socks every Christmas—never writes a letter.” The stretcher frame creaks. “Now tell me where to send this evacuation truck.”',
    finish('Ride the road alongside them and give both drivers keys.','hands',{'joint-count':true}),
    finish('Give Lindqvist the list of injured—she knows which camp can take them.','list'),
    finish('Give her no camp address—carry the wounded on foot. (Misses the first Reno gala)','carry'),
    finish('Walk away and let Sierra Escrow seize the truck.','refused'))
  return say(text(gated?f['beatrice-held']?'An orderly hoists a stretcher up to the iron bars of the aid car.':'Armed guards keep their rifles raised on both sides of the freight fence.':
    'Director Lindqvist hangs a dirty stretcher over the rail while muddy water streams down into two ruts.',
    !f['met-line']?'“I recognize your face from the wanted poster.” She waits calmly for you to speak.':'“Tell me honestly—where did the evacuation line run too slow?”'),
    act('Run the wheelbarrow straight down her evacuation lane to test the rails.',{'wheel-jam':true},'jam',{issue:'axle'}),
    f['beatrice-held']&&act('Would you release one of the detained prisoners right now?',{'release-asked':true},'eleven'),
    back('Let her finish wringing out the stretcher strap.','eleven'),finish('Decline the meeting.','refused'),exit())
}
export const yard={
  'yard-board':sled,'yard-lead':sled,'yard-steps':sled,'yard-truck':sled,'r-search':missing,
  'rail-wash':meeting,'r-stretcher':meeting
}
