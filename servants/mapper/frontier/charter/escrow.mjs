import {choose as act,once,done,say,back,exit,close,text} from './counter.mjs'
import {banker} from './signatures.mjs'
import {takeCase} from './streetlife.mjs'
import {discover} from '../roads.mjs'
import {fallen,surveyed} from './yard.mjs'

export const docketHere=x=>!!(surveyed(x.v)&&x.e.yardClosed&&x.f['yard-result'])
export function finishNight(x,change){
  const {v,t,s,d,e,r,api,f,k,session}=x,now=s.clockMin
  if(docketHere(x)&&session.map.site==='reno'&&!f.delivery){
    f.delivery=true
    api.note('Virgin Street. Nobody is keeping time with the band. The tail light is kicking.')
  }
  if(change.dispatch)discover(r,'depot',now,'A receiving code at the Sierra Army Depot, northwest of town.')
  if(!f.delivery)return
  f['room-host']=!(fallen(v)||f['line-attack']||f['beatrice-held']||f['beatrice-fled'])
  if(change['work-reno'])r.work.reno=now
  if(change.offer)t.lindqvist_offer=change.offer
  if(change['case-die']){
    t.escrow_case=true
    t.escrow_tracing=!!k.tracing
  }
  if(change['clear-bank']){
    discover(r,'vault',now,'The number fits a freight turnoff under the Sierra snow line. Take the south road from New Reno.')
    api.note('The mile on the cylinder matches the road to the snow shed.')
  }
  if(change.list)t.reno_buyer_list=change.list
  if(change.bout==='double')e.bishopGrudge=true
}

function gala(x,key,source,id){
  const {s,f,low,k,skill}=x
  if(key==='turn')return close('Two columns. The price in the first stays the same. The figure in the other goes up with the number of names under it.')
  if(id==='voss'){
    if(!f.delivery)return close('“A case? Would you like to buy one? We don’t have yours.”')
    if(key==='fitch')return close('“My company advanced his fee. There’s no reason you should pay a penny of it. Give me Fitch’s address.”')
    return say('“'+banker+'. If either of you dies, this is a very unfortunate case. If both of you live, I can insure the settlement as well.”',
      k.carbon&&act('Hold up Fitch’s carbon. Turn the date toward her.',{'voss-fee':true},'fitch'),exit())
  }
  if(id==='bonds-hook'){
    if(k['bank-wire'])return close('The date post and the time punch are out by the better part of a week.')
    if(!f.delivery)return close('A small empty cash box goes past with the dinner. Two coats come down on hangers.')
    return say('Sierra Escrow · '+banker+'. Wire fee paid to the examiner. The recall went by ordinary post. A greasy print on each stamp.',
      once('copy-fee','Compare the two dates.',{'hook-read':true},'turn',{issue:'bank-wire',xp:25}),exit())
  }
  if(f.shutters)return escape(x,key,source,id)
  if(id==='porter'){
    if(key==='invited')return close('A seal in the lining. Match it at the lectern, then put both impressions under the desk die.')
    if(k.escort)return close('“That gets you through the cord. Keep your hands out of the cashbox.”')
    const get=label=>act(label,{'gala-pass':true},'invited',{issue:'escort'})
    if(f['second-meeting']==='carry'&&!f['gala-late'])return say('“First invitation was for last night. You must have walked here.”',
      act('Catch the next dinner. Twelve hours.',{'gala-late':true},'start',{minutes:720}),exit())
    return say('“Sign outside. The war ends when the last bond is sold.” One place left at the table. The usher has both hands full.',
      skill('speech',54)&&get('Pat my pockets. “The house hasn’t got a spare?” [Speech]'),
      (skill('gambling',45)||f['high-roller']==='win')&&get('Play him for the place. [Gambling]'),
      (skill('steal',46)||k['watch-chain']&&skill('steal',32))&&get('Lift the seal while he’s busy. [Steal]'),
      exit('Go in to the public counter.'))
  }
  if(id==='escrow-print'){
    if(f['gala-clear'])return close('The desk clerk lifts the rope by the guard. The lift is yours.')
    return say('Two notches on the bond. One for the pass. One for the underwriting mark.',
      k.escort&&k.facsimile&&act('Set both impressions under the die.',{'gala-clear':true,'drum-open':true}),
      exit('Look at the lectern.'))
  }
  if(id==='escrow-beak')return say(k.escort?'The glass turns over to receive the next bidder. A reverse impression of the underwriter’s name on the felt.':
    'The mirror shows the room behind you. At the door a man is taking coats and handing the owners a chit.',
    k.escort&&!k.facsimile&&act('Pack the hollow with soft wax. Peel it off.',{'wax':true},null,{issue:'facsimile'}),exit())
  return close(id==='escrow-box'?'MUNICIPAL INSPECTION. The meter is still.':'The ceiling relay over the visitor’s cage supplies a small armored unit.')
}
function channel(x,key,source,id){
  const {d,f,k,skill,low}=x
  if(id==='pantry-pin'){
    if(f.lift)return close('The lift is level. On the far side a small map points to the requisitions counter.')
    return say('The cage shudders and stops just short of level.',k.pattern&&act(low?'Tap, tap, thump.':'Play the dumbwaiter chime.',{lift:true,'drum-open':true}),
      exit('Feel for the chain again.'))
  }
  if(f.grille)return close('Two bent bars and enough room to slide by. The hot pipe takes you to the number room.')
  const slipped=k.pipe||f.smuggler
  return say(slipped?'All the hot pipes look the same. Your guide tests them with a little spit.':
    'A column of steam rises every time the turbine turns over. Something in the water stirs. Two bolts hold the grille shut.',
    slipped&&act('Follow the guide. Get under the grille.',{grille:true,'drum-open':true}),
    skill('repair',57)&&act('Bleed the pressure down the cold side. [Repair]',{grille:true,'drum-open':true}),
    act(low?'Break bars.':'Break the grille. Flush out the nest.',{grille:true,'drum-open':true,'pipe-nest':true},null,{harm:5,alarm:'creature'}),
    exit('Watch it for another turn.'))
}
function machine(x,key,source,id){
  const {f,k,low,d,v,s}=x
  const street=id==='bonds-seal'
  if(key==='mile')return close('The mile number bites into the collar strip. A freight train climbs the same hill. The snow shed is on that line.')
  if(key==='raise')return close('The shutters slam. A white light searches the lift wall. An Assessor tracks you through the ceiling grille. Lobby lift on the west side. Find the drill board or the relay.')
  if(id==='drum-writ'){
    if(f['bank-claims'])return close('Two pale rectangles at the bottom of the drawer.')
    return say('Take one, seal the drawer. There’s room for a finger under the catch.',
      once('repo-bank','Catch the spring. Take both writs.',{'bank-claims':true},null,{tokens:{repo:2}}),exit())
  }
  if(id==='drum-panel'&&!f['bank-fire']&&f['case-die']&&!k['hit-orders'])return say(
    'In the drum housing, orders for a security detail. Different targets. Same signature at the bottom. A wire runs out under the chandelier.',
    act('Unclip the hit orders.',{'castellano-order':true},null,{issue:'hit-orders'}),exit())
  if(id==='drum-panel')return close(f.shutters?'Armored unit on the lobby circuit. The chandelier comes off its lead before the gun does.':
    'The upstairs drill circuit has to call every floor at once. The landing lights still work.')
  if(f['case-die'])return close(f.shutters?'The public lift at the left is working. Don’t try the service routes under a shutter.':
    'A row of numbers. One matches the stamp on your cylinder.')
  if(!docketHere(x))return close('Three copper pins and a square pin. The northern series goes on the drum after the yard test at Redding. There is no entry for you.')
  if(street&&!f['bank-fire'])return close('The fire plate is inside the stone post. The lead plug is cool. Take the front desk, the upstairs rooms over the laundry or the hot drain at Commercial Row.')
  if(!f['work-reno'])return say('The job will take four days, including a watch for the handover. The men in the barred crate will go to the club.',
    takeCase(x,low?'Stay. Four days.':'Work through the handover. Four days.', 'start'),exit())
  if(street)return say('Ink and wax run together under the doors. The brass plate in the post has sprung clear.',
    once('bank-case','Rub the number from the plate. Set the shed mile.',{'case-die':true,'clear-bank':true},'mile',
      done('escrow','plate',{issue:'case',xp:70})),exit())
  if(f['bank-fire'])return close('There’s nothing left to copy. Try the plate in the stone post on the street.')
  if(key==='rim')return say('Boilers, a barn, a clean ring around a well. In one clipped corner there are heel marks on a rail. No streets. You can’t tell which door is yours.',
    once('bank-case',low?'Take paper. Push on number.':'Lift the drum. Take the tracing, the number and the list.',
      {'case-die':true,shutters:true},'raise',{tokens:{case:1,tracing:1,buyers:1},xp:154}),
    exit('Leave the cylinder loose.'))
  return say('The third pin clicks into place. Four numbers turn. Something above the lift takes a breath.',
    back('Look through the paper on the drum.', 'rim'),exit('Step back.'))
}
function escape(x,key,source,id){
  const {f,t,d,k}=x
  const free=f['shark-gate']&&f['people-out']||f['bess-free']&&!d.halpern||f['m-oren-safe']||t.gecko_leased_saved
  const lift=(label,bank,extra={})=>once('grille-up',label,{'clear-bank':true,shutters:false,'bank-exit':bank},null,
    done('escrow','drum',{xp:48,...extra}))
  return say('The armored unit swivels on the ceiling mount. The inside of the casing is bare. The outside glows like a lamp.',
    id==='escrow-relay'&&lift('Cut the brake. Drop the chandelier on the relay.','cut',{harm:4}),
    id==='escrow-box'&&lift('Call a drill. Give the doors the drill signal.','drill'),
    k.repo&&lift('Repossess the escort’s ammunition.','writ',{tokens:{repo:-1}}),
    free&&lift('Follow the worker up the service stair.','crew'),
    t.fullBroker&&!f['guns-spent']&&lift('Call Bishop’s men to hold the landing.','guns'),
    exit('Get off the landing.'))
}
function disposal({f,k,t}){
  if(!k.buyers||f.list)return close(f.list==='dace'?'A single lock on the fuel cabinet. Dace keeps the key.':
    f.list?'One name is crossed out. A vacancy on the night haul.':'The place for the list is empty.')
  return say('A list of the bidders on the kitchens. Every name is a man with a truck. One is selling the loads back to the bank.',
    act('Take it to the kitchens. Strike him off. Lose a driver.',{list:'public','need-driver':true},null,{tokens:{buyers:-1},xp:40}),
    act('Sign it to Dace for fuel. Let him keep the scales.',{list:'dace','scales-dace':true},null,{tokens:{buyers:-1}}),exit('Keep it.'))
}
export const escrow={
  porter:gala,voss:gala,'bonds-hook':gala,'escrow-beak':gala,'escrow-print':gala,'escrow-box':gala,'escrow-relay':gala,
  'pantry-pin':channel,'outfall-chain':channel,'bonds-seal':machine,'drum-spindle':machine,
  'drum-writ':machine,'drum-panel':machine,'bonds-list':disposal
}
