import {groundConflict} from '../../ledger.mjs'
import {node,opt,leave,flag} from '../lines.mjs'
import {workSite,claim,end} from '../lines.mjs'
import {jobs,freeOren} from './cups.mjs'

const names={lights:'Move the children and their lights.',bridge:'Strip the planks off the crossing.',
  post:'Hold the Highway Patrol stairs.'}
export const crew=v=>jobs.filter(k=>v.flags['m-'+k]==='crew')
const all=v=>jobs.filter(k=>v.flags['m-'+k])
const firearm=w=>['pistol','pistol223','plasmaPistol','huntingRifle','combatShotgun','smg10','laserRifle'].includes(w)
const gun=(v,s)=>firearm(s.hands?.[s.active||0])&&
  (v.api.readyRound?.()??false)
const watched=f=>f['m-bridge']||f['m-stop']
const day=1440
const hasThreat=v=>v.flags['m-gun']||v.deaths['m-ruth']||v.deaths['m-clove']
const board=f=>jobs.map(k=>names[k]+'  ·  '+(({crew:'crew',hand:'you'})[f['m-'+k]]||'open')).join('\n')
function sundown(s){
  // A day is reserved out of the four. Pass only the portion between
  // now and the night bell. Morning takes the rest, even across a save.
  const wait=(22*60-s.clockMin%day+day)%day
  return {minutes:wait,set:{'m-dark':true,'m-balance':day-wait}}
}
// The work happens during the watch, off map. If somebody was left on
// the wagon deck the crew puts the boards back by morning. Old saves
// which already reached dawn retain the full crossing.
export const clearDeck=session=>!groundConflict(session,{'m-lifted':true})
export function lastWatch(v,loss,extra={}){
  const f=v.flags
  const jumped=!f['m-lights']&&!f['m-lantern-run']&&!f['m-ditch']&&!extra['m-ditch']
  const group=!!f['m-post']
  return claim('m-morning',{xp:loss?31:80,minutes:f['m-balance']??day,
    tokens:{'map-two':1},set:{'m-dark':false,'m-dawn':true,'m-barn':loss?'scales':'held',
      'm-creek':!jumped,'m-farm-lost':jumped&&loss,'m-survey':group?'blanket':'planted','m-lamp-out':true,...extra},
    note:loss?'Bins towed to the cattle scales. Reach the brake before voting.':
      'Barn held. A survey press marks the cylinder. Find the camp beyond the pump, then take the cups to the long table.'})
}
export function plan(session,key){
  const {visit:v,api}=session,f=v.flags
  if(f['m-dawn']){
    if(f['m-barn']==='scales')return end('Tow hooks tore three grooves in the threshold. They have the bins at the cattle scales. Get to the balance before the men unload.')
    if(f['m-survey']==='blanket')return end('The Highway Patrol crew caught a couple of fellows on the stairs. They keep asking for flour. Look under the blanket up there.')
    return end('The fire map has a little white rectangle where the seed barn stands. All twelve hearths are outside. Ask around at the ruined farm beyond the pump. The vote is back at supper.')
  }
  if(!f['work-modoc']){
    const arm=session.api.state.hands?.some(firearm)
    const accept=set=>workSite('modoc',3,{set,note:'Four days promised. Three spent now. The night watch takes the fourth. Put a crew on each of two jobs.'})
    return node('A wet piece of chalk and a kitchen timer. “They’ll be coming for seed. Stay for four days? Three to get ready. One through the night. We can find two crews, and you.”',
      opt('Take the four days. Ask the families.',accept({}),'orders'),
      ...arm?[opt('Take four days. Point the gun at the house.',accept({'m-gun':true}),'orders')]:[],
      leave('Look around first.'))
  }
  if(f['m-dark'])return defense(session,key)
  const total=hasThreat(v)?1:2
  const remaining=Math.max(0,total-crew(v).length)
  return node(board(f)+'\n'+(remaining?remaining+' orders left. Each crew earns a voice at the vote.':
    all(v).length>total?'You’ve taken a job yourself. Getting back here for the first rush will be a close thing.':
    'Take a spare job in person at the lanterns, the ford or the radio stairs. It may cost us the first rush.'),
    ...remaining?jobs.filter(k=>!f['m-'+k]).map(k=>opt(names[k],flag('m-'+k,'crew'),'orders')):[],
    opt('Ring the night bell. Set the watch at ten.',sundown(api.state),'night'),
    leave('See who’s staying for supper.'))
}

export function duty(session,kind){
  const {visit:v}=session,f=v.flags
  if(f['m-dawn']&&kind==='bridge'&&f['m-lifted'])
    return end('The planks lie in two stacks with the nails knocked flat. A single tie still runs from bank to bank.')
  if(f['m-dawn'])return end(kind==='post'&&f['m-survey']==='planted'?'They drilled a neat hole and left the die behind. A survey of the bins with no sign of the farms.':'A nail hammered into the door holds the names of everybody who reported back.')
  if(f['m-'+kind])return end(f['m-'+kind]==='crew'?'They’ve signed the crew book. Two thumbprints. One of them’s blue.':'Your name is here. Get back to the barn before dark.')
  if(!f['work-modoc']||f['m-dark'])return end('Orders go on the slate outside the dry barn. Take a shift there before the bell.')
  if(all(v).length>crew(v).length)return end('You’ve already put your name down for one watch.')
  return node('This job is still open. Walking over with the crew will cost you the first rush unless someone scouts the lane.',
    opt('Do it myself. '+names[kind],flag('m-'+kind,'hand')),leave())
}
const guarded=v=>v.deaths['m-sling']&&v.deaths['m-pinch']
function defense(session,key){
  const {visit:v,api}=session,f=v.flags
  const safe=watched(f),clear=f['m-lights']||f['m-ditch']||f['m-lantern-run']
  const missed=(all(v).length>crew(v).length&&!f['m-scout'])||f['m-ditch']
  function finish(label,lost,more){
    const lifted=!!f['m-bridge']&&clearDeck(session)
    return opt(label,lastWatch(v,lost,{'m-lifted':lifted,...more}),'morning')
  }
  if(f['m-fight']){
    if(guarded(v))return node('Two sets of keys in the dust. The tow truck is still running. You have time to drag one family through the ditch.',
      finish('Pull them out. Secure the door.',false,{'m-ditch':!!f['m-ditch']||!clear}))
    return node('Both paid men have to go before the driver will back off. You can still let the bins go.',
      leave('Stay on the line.'),finish('Give ground. Meet them at the scales.',true,{'m-ditch':!!f['m-ditch']||!clear}))
  }
  const battle=opt('Signal the second rush. Fight the hired men.',{alarm:'cattle-thieves',set:{'m-fight':true},note:'Two hired guns on the load apron. Return to the slate after the fight.'})
  const give=finish('Get the families clear. Let them tow the bins.',true,{'m-ditch':!!f['m-ditch']||!clear})
  if(!clear)return node('A child has hung a lantern on the wrong side of the post. The families are coming across the loading lane. The driver can see every coat.',
    ...api.stat('agility')>=8?[opt('Carry the lantern across the beam. Draw them after you. Risk 5 HP.',
      {harm:5,set:{'m-lantern-run':true},note:'The light goes with you. One pellet gets through. The children make the porch.'},'escape')]:[],
    opt('Drag them down the irrigation ditch. Lose the barn door.',flag('m-ditch'),'escape'),
    finish('Shut the door on them. Hold the bins.',!safe,{'m-hard':true}),leave('Look at the lane.'))
  if(!safe&&key==='oren')return node('“I can get him to put both wheels in the mud. And if they catch me?” Oren closes his hand over the link. “All right. Let me go.”',
    opt('Trust him to run.',{set:{'m-stop':'oren','m-lamp-out':true,'m-caught':!f['m-scout']}},'mud'),opt('I’ll take your place.',{harm:7,set:{'m-stop':'verge','m-lamp-out':true}},'mud'))
  if(!safe)return node('Headlights at the ford. A gun turning on the bed of the truck. The false spot washes out both fences. The driver needs the dry lane.',
    opt('Lead it into the soft verge myself. Lose 7 HP.',{harm:7,set:{'m-stop':'verge','m-lamp-out':true}},'mud'),
    ...f['m-oren-ok']&&freeOren(v)?[opt('Give Oren the choice to run.',null,'oren')]:[],
    ...f['m-planks']?[opt('Drop the loose planks under its wheels.',{set:{'m-stop':'break','m-lamp-out':true}},'mud')]:[],
    ...api.skill('bigGuns')>=41?[opt('Show the driver where the truck gun can’t depress. Offer him the ditch instead of a close fight.',
      {standing:{modoc:-1},set:{'m-stop':'blind','m-lamp-out':true}},'mud')]:[],
    ...gun(session,api.state)?[opt('Shoot out the halogen bulb. One round.',{round:true,set:{'m-stop':'bulb','m-lamp-out':true}},'mud')]:[],
    battle,give,leave('Leave the line for a moment.'))
  const danger=missed&&!f['m-stop']
  const report=f['m-caught']?'Oren is in the truck. The driver’s taking him west. ':
    f['m-stop']==='blind'?'The gun tilts down and hits the stop. The driver climbs out. You stand aside to let him pass. The family on the porch knows his face. ':
    f['m-stop']==='bulb'?'Everybody’s blind. The two guns are searching for you in the dark. ':
    f['m-stop']?'Mud bubbles up through the floor of the truck. ':'The planks are up. They have to come on foot. '
  return node(report+(danger?'The barn door has gone. It’ll take a second rush or a good lie to hold the bins.':
    'The flour sacks by the gate are full of bran. Their driver can see it from the seat.'),
    ...!danger?[finish('Hold the porch. Have them taste the bran.',false)]:[],
    ...danger&&api.skill('traps')>=44&&f['m-planks']&&!f['m-timber']?[finish('Let the tow hooks take up the slack. Snag both with the loose plank.',false,{'m-snared':true})]:[],
    ...danger&&api.skill('speech')>=55?[finish('Talk them into inspecting one of the bran sacks.',false)]:[],
    battle,give,leave('Look at the line.'))
}
