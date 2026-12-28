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
  announce(r,s.clockMin,success?'The yard bells have stopped. Look for survivors on No. 3 siding.':
    'The yard ran without you. Twelve hours lost. Look for the missing at the siding. The second meeting is gone.')
  discover(r,'reno',s.clockMin,'The case goes to Sierra Escrow on the night delivery. Virgin Street, New Reno.')
}
export function summons({v,r,s,root,api},changes){
  const f=v.flags,e=r.events,now=s.clockMin
  if(changes['ore-tap'])e['mark-redding']=true
  if(!surveyed(v))return
  if(e.yardDue==null){
    const start=changes['g-letter']?'gecko':changes['m-dawn']?'modoc':changes['ore-tap']?'redding':r.at
    const back=toYard(root.routes,start,passes(s,r))
    e.yardDue=now+back+DAY
    announce(r,now,'Four bells. Redding, condemned yard. Shortest road '+span(back)+', plus one day. The local trial takes twelve hours even in your absence.')
    api.note('Four bells · Redding car yard. '+span(back+DAY)+' to answer. Reserve another 12 hours.')
    f['yard-ringing']=true
  }
  if(changes['yard-result']){
    closeYard(r,s,v,changes)
    r.work.rehearsal??=now
  }
}

function sled({v,f,d,k,e,s,low},key,source,id){
  const ready=surveyed(v)
  if(!ready)return close('No. 3. A wire with four bells. Three lengths of wire go out of the yard, to the turbine, the seed shed and the cage down the siding.')
  if(f['yard-result']){
    if(key==='end')return close(text('A hot wind blows the notices off the cars. Somewhere beyond the ore tracks a winch starts up again.',
      roster.map(([name])=>name.toUpperCase()+' · '+f['yard-'+name]).join('     '),
      'Check the low wagon and the wash rail before going south.'),'Back to the siding.')
    return close('The four units stand just past the end of the rails. This circuit goes no farther.')
  }
  if(f['yard-turn']==null){
    const keyHeld=k['yard-key']||d['condemned-yardmaster']
    const order=fallen(v)||f['beatrice-held']?'Haskell’s paid yardmaster has the key.':'The order comes through in a woman’s voice. One clearance. Use the old rail map.'
    return say(text(keyHeld?'Clockwork. You can release two gates before the spring runs down.':order,
      'A man stands up to let a machine pass. “Good evening! This is your notice to vacate.”',
      span(Math.max(0,e.yardDue-s.clockMin))+' to answer. Once inside you have one move per warning. Walking out forfeits the yard.'),
      act(keyHeld?'Open both escape gates. Take the ladder.':'Take the ladder. Start calling the cars.',
        {'yard-turn':0,'line-gone':true,'yard-gates':!!keyHeld,'yard-keyed':!!(f['paz-fed']||k['water-key'])},'warning'),
      exit('Back off while there’s time.'))
  }
  const turn=f['yard-turn']
  const fen=f['fen-turn']==='second'&&!d.cooper
  const readyGate=f['yard-keyed']||f['yard-gates']
  const lines=turn?f['yard-news']:'Four chassis turn on their lights.'
  const warned='NEXT PASS   '+(turn+1)+' / 4   '+lots[turn]
  const action=(label,target,mark={})=>{
    let hit=false
    const delta={...mark,['burn-'+turn]:true,'yard-turn':turn+1}
    if(turn===0){
      const saved=fen||f['yard-gates']||target==='fen'
      delta['yard-fen']=d.cooper?'dead':saved?'aboard':'missing'
      delta['yard-news']=saved&&!d.cooper?'West wagon rolls. A shirt flaps on the latch.':'West wagon burning. Nobody alongside.'
      hit=!saved
    }
    if(turn===1){
      const saved=target==='ivy'||f['ivy-off']||f['ivy-fed']||f['yard-gates']
      delta['yard-ivy']=d.spoons?'dead':saved?'aboard':'missing'
      delta['yard-news']=saved&&!d.spoons?'The children follow the sound of spoons.':'The tank is hidden in smoke. No one comes down.'
      hit=!saved
    }
    if(turn===2){
      const saved=readyGate||target==='paz'
      delta['yard-paz']=d['off-shift']?'dead':saved?'aboard':'dead'
      delta['yard-news']=saved&&!d['off-shift']?'The chain goes slack. The sentry rolls clear.':'The lock glows white. The chain holds.'
      hit=!saved
    }
    if(turn===3){
      delta['yard-crew']=target==='crew'||f['yard-truck']?'aboard':'dead'
      delta['yard-news']=delta['yard-crew']==='aboard'?'The boards fall in behind the last man.':'The sleepers go up together.'
    }
    if(mark['yard-cut']){
      delta['yard-turn']=4
      delete delta['burn-'+turn]
      if(turn===2)delta['yard-paz']=d['off-shift']?'dead':'aboard'
      delta['yard-crew']='aboard'
      delta['yard-news']='The last car coasts to a stop. It takes time for the metal to cool.'
    }
    const finish=delta['yard-turn']===4
    const end=mark['yard-cut']?'cut':'endured'
    if(finish)delta['yard-result']=end
    const burn=target==='lead'&&hit
    return act(label,delta,finish?'end':'warning',finish?done('gold',end,{minutes:DAY/2,xp:140,note:delta['yard-news']}):
      burn?{harm:4}:{})
  }
  return say(text(lines,warned,turn>=2?'The lead hangs loose beyond two burning cars.':'A black control lead runs over both cars.'),
    turn===0&&!d.cooper&&!fen&&action('Release the latch. Pass the tags down.','fen'),
    turn<=1&&!d.spoons&&!f['ivy-off']&&action('Take Ivy and the children down the ladder.','ivy',{'ivy-off':true}),
    turn<2&&!f['lead-start']&&action('Cross to the control lead. Leave the ladder.','lead',{'lead-start':true}),
    turn<2&&!readyGate&&action('Break the chain on the water gate.','gate',{'yard-keyed':true}),
    turn>=2&&(f['lead-start']||readyGate||id==='yard-lead')&&action('Sever the control lead. Leave the burning cars.','cut',{'yard-cut':true}),
    turn===2&&!d['off-shift']&&action('Drag Paz through the gate.','paz',{'yard-keyed':true}),
    turn===3&&action('Run back. Carry the last man onto the truck.','crew'),
    !f['yard-truck']&&action(f['fitch-cup']&&!d.fitch?'Take Fitch’s offer. Load the injured.':'Steal the mail truck. Pull the injured in.','truck',{'yard-truck':true}),
    action(low?'Duck.':'Drop behind the rail. Let this pass go.','wait'),
    exit('Move to another position.'))
}

function missing({d,v,f},key){
  if(!f['yard-result'])return close('A folded net under a floorboard. The white stitch on the edge goes all the way around the car.')
  const lost=roster.filter(([n])=>f['yard-'+n]==='missing')
  if(!lost.length||f['yard-departed'])return close('The false floor is up. One pair of leather gloves, so small they would both fit in your palm.')
  return say('Somebody raps twice and waits. You rap back.',
    ...lost.map(([name])=>act('Lift the boards. Help '+(name==='fen'?'Fen':'Ivy')+' out. Disinfect the burns.',
      {['yard-'+name]:'aboard'},'start',{harm:2,note:'A survivor makes it to the aid car.'})),exit())
}

function meeting({f,v,e,d,t,k,s,low},key,source,id){
  if(!f['yard-result'])return close('The axle is tied on with wet cloth. The distance between the handles is inked on a creased rail map.')
  if(fallen(v))return close('An empty stretcher. A sling still dripping from the rail.')
  if(f['yard-result']==='missed'||f['yard-departed'])return close('The trough is empty. The stretcher straps have been cut to carry the injured.')
  const gated=f['beatrice-held']||f['beatrice-fled']||f['line-attack']
  if(id==='r-stretcher'&&!gated)return close('A woman rinses an ore-stained stretcher by the wash rail.')
  if(f['second-meeting'])return close(f['second-meeting']==='hands'?'A driver starts counting in a loud voice. Somebody on the far side counts with him.':
    f['second-meeting']==='carry'?'A stranger lifts the far end. By the time you ask her name she has gone back for another.':
    f['second-meeting']==='list'?'She folds the list and tucks it inside her glove.':'The truck leaves without the stretchers.')
  const finish=(label,ending,marks={})=>act(label,{'second-meeting':ending,...marks},'pay')
  if(key==='jam')return say('The wheel locks between two rails. Her survey shows only one. She puts the axle pin in your palm.',back('When did you last walk this road?', 'eleven'))
  if(key==='eleven')return say('“I put the mechanics on the first trucks at Navarro. If a truck stalled we could fix it.” She wrings out a strap. “My sister had a seat on the last one. I took it off the list.”',
    back(low?'Sister safe?':'Did she get out?','sock'))
  if(key==='sock')return say('“She sends me a pair of socks every Christmas. No letter.” The stretcher creaks. “Where do I send the truck?”',
    finish('Ride this road with them. Give both drivers the keys.','hands',{'joint-count':true}),
    finish('Give her the injured list. She’ll know the camp.','list'),
    finish('No address. Carry them on foot. Miss the first gala.','carry'),
    finish('Walk away. Let Escrow take the truck.','refused'))
  return say(text(gated?f['beatrice-held']?'An orderly raises the stretcher to the bars of the aid car.':'The rifles stay up on both sides of the freight fence.':
    'Lindqvist hangs a stretcher on the rail. The dirty water runs out in two lines.',
    !f['met-line']?'“I know your face from the poster.” She waits for you to speak.':'“Tell me where the line ran slow.”'),
    act('Run the wheelbarrow down her evacuation lane.',{'wheel-jam':true},'jam',{issue:'axle'}),
    f['beatrice-held']&&act('Would you free one of the prisoners now?',{'release-asked':true},'eleven'),
    back('Let her wring out the strap.','eleven'),finish('Decline the meeting.','refused'),exit())
}
export const yard={
  'yard-board':sled,'yard-lead':sled,'yard-steps':sled,'yard-truck':sled,'r-search':missing,
  'rail-wash':meeting,'r-stretcher':meeting
}
