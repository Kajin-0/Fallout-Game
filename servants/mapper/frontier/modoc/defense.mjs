import {groundConflict} from '../../ledger.mjs'
import {node,opt,leave,flag} from '../lines.mjs'
import {workSite,claim,end} from '../lines.mjs'
import {jobs,freeOren} from './cups.mjs'

const names={lights:'Move the children and their lanterns out of the loading lane.',bridge:'Strip the planks off the creek crossing so trucks can’t pass.',
  post:'Hold the Highway Patrol stairs against company surveyors.'}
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
    note:loss?'The raiders towed the seed bins west to the cattle scales. Reach the scale brake before the vote.':
      'The dry barn held, and a survey press stamped your brass cylinder. Check on the runaways past the pump, then take the cups to the wedding supper.'})
}
export function plan(session,key){
  const {visit:v,api}=session,f=v.flags
  if(f['m-dawn']){
    if(f['m-barn']==='scales')return end('Heavy tow hooks tore three deep gouges across the barn sill. The raiders dragged the seed bins to the cattle scales — get over to the scale brake before they unload.')
    if(f['m-survey']==='blanket')return end('The watch crew at Highway Patrol caught two company surveyors creeping up the stairs. They keep whining about a flour sack — check under the wool blanket up at the station.')
    return end('The company’s fire survey shows a neat white rectangle around the seed barn, leaving all twelve farmhouses outside the safe line. Check the ruined farm past the pump, then head back to supper for the vote.')
  }
  if(!f['work-modoc']){
    const arm=session.api.state.hands?.some(firearm)
    const accept=set=>workSite('modoc',3,{set,note:'Four days promised to Modoc — three spent preparing, and the fourth on night watch. Assign your crews to two defense jobs.'})
    return node('A nub of damp chalk and a ticking kitchen timer sit on the ledge. “Raiders are coming for our seed corn. Will you stay four days — three to prepare, one through the night watch? We can field two crews, plus you.”',
      opt('Take the four days. Ask the families to organize the defense.',accept({}),'orders'),
      ...arm?[opt('Point the gun at the house and take four days on your own terms.',accept({'m-gun':true}),'orders')]:[],
      leave('Look around town first.'))
  }
  if(f['m-dark'])return defense(session,key)
  const total=hasThreat(v)?1:2
  const remaining=Math.max(0,total-crew(v).length)
  return node(board(f)+'\n'+(remaining?remaining+' crew assignment'+(remaining===1?'':'s')+' left. Each job handled by a town crew earns you a persuasive voice at the vote.':
    all(v).length>total?'You’ve taken a third watch job yourself — sprinting back to the barn before the first rush will be tight.':
    'You can still take the leftover job in person at the school lane, the creek ford, or the patrol stairs — though it may cost you the first rush.'),
    ...remaining?jobs.filter(k=>!f['m-'+k]).map(k=>opt(names[k],flag('m-'+k,'crew'),'orders')):[],
    opt('Ring the night bell and start the watch at ten.',sundown(api.state),'night'),
    leave('See who’s still at the supper table.'))
}

export function duty(session,kind){
  const {visit:v}=session,f=v.flags
  if(f['m-dawn']&&kind==='bridge'&&f['m-lifted'])
    return end('The pulled bridge planks sit neatly stacked on both banks with their nails hammered flat, leaving only the narrow foot beam across the creek.')
  if(f['m-dawn'])return end(kind==='post'&&f['m-survey']==='planted'?'Company surveyors drilled a clean hole and left their stamping die behind — mapping the seed barn while erasing every farmhouse around it.':'A bent nail hammered into the post holds the sign-in sheet of every neighbor who made it back safely.')
  if(f['m-'+kind])return end(f['m-'+kind]==='crew'?'The farm crew already signed the watch book here with two thumbprints — one stained blue with grease.':'Your own name is chalked onto this post. Get back to the dry barn before nightfall.')
  if(!f['work-modoc']||f['m-dark'])return end('Defense orders go on the black slate outside the dry barn. Sign on for the watch there before the night bell rings.')
  if(all(v).length>crew(v).length)return end('You’ve already signed yourself up to cover one watch post in person.')
  return node('This watch post is still unassigned. Covering it yourself means missing the raiders’ first rush — unless you scouted the creek lane first.',
    opt('Do it myself — '+names[kind],flag('m-'+kind,'hand')),leave())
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
    if(guarded(v))return node('Both hired guns are down, their ignition keys glinting in the dust while the tow truck idles. You have just enough time to pull the cornered family clear through the ditch.',
      finish('Pull them out and secure the barn door.',false,{'m-ditch':!!f['m-ditch']||!clear}))
    return node('Both hired guns are still standing, and the tow driver won’t back off until they’re dealt with — unless you surrender the seed bins.',
      leave('Stay on the firing line.'),finish('Give ground — let them take the bins and intercept them at the scales.',true,{'m-ditch':!!f['m-ditch']||!clear}))
  }
  const battle=opt('Signal the second rush and fight the hired guns head-on.',{alarm:'cattle-thieves',set:{'m-fight':true},note:'Two hired guns on the loading apron. Return to the barn slate once the fight’s over.'})
  const give=finish('Get the families out of danger and let the raiders tow the seed bins.',true,{'m-ditch':!!f['m-ditch']||!clear})
  if(!clear)return node('A child hung a lit lantern on the wrong side of the fence post. Families are hurrying straight across the loading lane, every coat lit up for the truck driver.',
    ...api.stat('agility')>=8?[opt('Carry the lantern across the headlight beam to draw their fire. (Risk 5 HP)',
      {harm:5,set:{'m-lantern-run':true},note:'The spotlight swings after you. One shotgun pellet clips you, but the children make it safely to the porch.'},'escape')]:[],
    opt('Drag them down into the irrigation ditch, even if it costs you the barn door.',flag('m-ditch'),'escape'),
    finish('Shut the door on them and hold the seed bins instead.',!safe,{'m-hard':true}),leave('Check the loading lane first.'))
  if(!safe&&key==='oren')return node('“I can bait that driver into sinking both wheels in the creek mud — and if they catch me?” Oren closes his fist over his cut iron collar. “All right. Let me go.”',
    opt('Trust him to draw the truck into the mud.',{set:{'m-stop':'oren','m-lamp-out':true,'m-caught':!f['m-scout']}},'mud'),opt('Stay back — I’ll take your place and lure the truck myself. (Lose 7 HP)',{harm:7,set:{'m-stop':'verge','m-lamp-out':true}},'mud'))
  if(!safe)return node('Blinding headlights crest the creek ford as a heavy gun swivels on the truck bed. The high beam washes across both fences — the driver is lining up for the dry lane.',
    opt('Lead it into the soft mud verge myself. (Lose 7 HP)',{harm:7,set:{'m-stop':'verge','m-lamp-out':true}},'mud'),
    ...f['m-oren-ok']&&freeOren(v)?[opt('Give Oren the choice to run decoy.',null,'oren')]:[],
    ...f['m-planks']?[opt('Drop the loose bridge planks right under the truck’s wheels.',{set:{'m-stop':'break','m-lamp-out':true}},'mud')]:[],
    ...api.skill('bigGuns')>=41?[opt('Show the driver where his truck gun can’t aim low enough — offer him the ditch instead of a close firefight.',
      {standing:{modoc:-1},set:{'m-stop':'blind','m-lamp-out':true}},'mud')]:[],
    ...gun(session,api.state)?[opt('Shoot out the truck’s halogen headlight bulb. (Uses 1 round)',{round:true,set:{'m-stop':'bulb','m-lamp-out':true}},'mud')]:[],
    battle,give,leave('Leave the line for a moment.'))
  const danger=missed&&!f['m-stop']
  const report=f['m-caught']?'Raiders grabbed Oren and hauled him into the cab; the truck is roaring west. ':
    f['m-stop']==='blind'?'The mounted gun cranks down until it hits its elevation stop. The driver climbs out, and you step aside to let him go — though the family on the porch recognizes his face. ':
    f['m-stop']==='bulb'?'The shattered headlight plunges the yard into darkness, leaving the two hired guns groping blind. ':
    f['m-stop']?'Thick creek mud bubbles up around the truck’s floorboards, bogging it dead in its tracks. ':'With the creek bridge planks stripped, the raiders are forced to leave the truck and come on foot. '
  return node(report+(danger?'The barn door gave way — it’ll take a firefight or a fast bluff to keep the seed bins.':
    'The decoy sacks stacked by the gate are packed with coarse bran, and the driver can spot it right from the cab.'),
    ...!danger?[finish('Hold the porch and make them check the decoy bran sacks.',false)]:[],
    ...danger&&api.skill('traps')>=44&&f['m-planks']&&!f['m-timber']?[finish('Let the tow hooks pull taut, then jam both with your loose plank trap.',false,{'m-snared':true})]:[],
    ...danger&&api.skill('speech')>=55?[finish('Bluff the raiders into inspecting one of the decoy bran sacks instead.',false)]:[],
    battle,give,leave('Look at the line.'))
}
