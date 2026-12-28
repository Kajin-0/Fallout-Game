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
    api.note('Virgin Street. Nobody’s keeping time with the band, and the truck’s tail light is blinking.')
  }
  if(change.dispatch)discover(r,'depot',now,'Found a receiving code for the Sierra Army Depot, northwest of town.')
  if(!f.delivery)return
  f['room-host']=!(fallen(v)||f['line-attack']||f['beatrice-held']||f['beatrice-fled'])
  if(change['work-reno'])r.work.reno=now
  if(change.offer)t.lindqvist_offer=change.offer
  if(change['case-die']){
    t.escrow_case=true
    t.escrow_tracing=!!k.tracing
  }
  if(change['clear-bank']){
    discover(r,'vault',now,'The mileage matches a freight turnoff under the Sierra snow line—take the south road out of New Reno.')
    api.note('The mile stamp on your cylinder matches the road to the Sierra snow shed.')
  }
  if(change.list)t.reno_buyer_list=change.list
  if(change.bout==='double')e.bishopGrudge=true
}

function gala(x,key,source,id){
  const {s,f,low,k,skill}=x
  if(key==='turn')return close('Two columns fill the sheet: the price in the first stays fixed, while the figure in the second climbs with every name added underneath.')
  if(id==='voss'){
    if(!f.delivery)return close('“A claim case? Care to buy one? We don’t have yours on file yet.”')
    if(key==='fitch')return close('“My bank advanced Fitch’s fee—there’s no reason you should pay a cent of it. Give me Fitch’s address.”')
    return say('“'+banker+', Sierra Escrow. If either of you dies, it’s a very unfortunate case. If both of you live, I’ll happily insure the settlement too.”',
      k.carbon&&act('Hold up Fitch’s carbon copy with the date facing her.',{'voss-fee':true},'fitch'),exit())
  }
  if(id==='bonds-hook'){
    if(k['bank-wire'])return close('The postmark and the wire timestamp are nearly a week apart.')
    if(!f.delivery)return close('A small empty cashbox glides past with dinner while two coats slide down on hangers.')
    return say('Sierra Escrow · '+banker+'. The wire fee went straight to the examiner, while the recall order went out by slow mail—a greasy thumbprint marks each stamp.',
      once('copy-fee','Compare the two dates.',{'hook-read':true},'turn',{issue:'bank-wire',xp:25}),exit())
  }
  if(f.shutters)return escape(x,key,source,id)
  if(id==='porter'){
    if(key==='invited')return close('A guest seal is sewn into the lining. Match it at the bidding lectern, then press both impressions under the desk die.')
    if(k.escort)return close('“That seal gets you past the velvet rope. Just keep your hands out of the cashbox.”')
    const get=label=>act(label,{'gala-pass':true},'invited',{issue:'escort'})
    if(f['second-meeting']==='carry'&&!f['gala-late'])return say('“That first invitation was for last night—you must’ve walked all the way here.”',
      act('Wait for the next dinner seating. (12 hours)',{'gala-late':true},'start',{minutes:720}),exit())
    return say('“Sign outside—the war ends when the last bond sells.” One seat remains at the gala table, and the usher has both hands full.',
      skill('speech',54)&&get('Pat my pockets. “The house doesn’t have a spare pass?” [Speech]'),
      (skill('gambling',45)||f['high-roller']==='win')&&get('Play him for the last seat. [Gambling]'),
      (skill('steal',46)||k['watch-chain']&&skill('steal',32))&&get('Lift the guest seal while he’s busy. [Steal]'),
      exit('Head to the public counter instead.'))
  }
  if(id==='escrow-print'){
    if(f['gala-clear'])return close('The desk clerk lifts the velvet rope by the guard—the elevator is yours.')
    return say('Two stamp notches sit on the bond: one for the guest pass, one for the underwriter’s seal.',
      k.escort&&k.facsimile&&act('Set both impressions under the desk die.',{'gala-clear':true,'drum-open':true}),
      exit('Check the bidding lectern.'))
  }
  if(id==='escrow-beak')return say(k.escort?'The bidding lectern flips over for the next guest, revealing a reversed impression of the underwriter’s name on the felt.':
    'The mirror reflects the lobby behind you, where an attendant is checking coats and handing owners a brass chit.',
    k.escort&&!k.facsimile&&act('Pack the hollow with soft wax and peel off a copy.',{'wax':true},null,{issue:'facsimile'}),exit())
  return close(id==='escrow-box'?'MUNICIPAL FIRE INSPECTION. The drill meter sits still.':'The ceiling power relay above the visitor’s cage feeds a small armored turret.')
}
function channel(x,key,source,id){
  const {d,f,k,skill,low}=x
  if(id==='pantry-pin'){
    if(f.lift)return close('The dumbwaiter sits level with the floor. On the far side, a small map points toward the requisitions counter.')
    return say('The dumbwaiter cage shudders and stalls just short of level.',k.pattern&&act(low?'Tap, tap, thump.':'Play the dumbwaiter chime sequence.',{lift:true,'drum-open':true}),
      exit('Feel for the hoist chain again.'))
  }
  if(f.grille)return close('Two bent bars leave just enough room to slide past—the steam pipe leads straight into the vault’s number room.')
  const slipped=k.pipe||f.smuggler
  return say(slipped?'Every hot pipe looks identical, so your guide tests them one by one with a drop of spit.':
    'A column of steam blasts out every time the turbine turns over, stirring something dark in the sump water. Two heavy bolts hold the grille shut.',
    slipped&&act('Follow the guide and slip under the grille.',{grille:true,'drum-open':true}),
    skill('repair',57)&&act('Bleed the steam pressure down the cold pipe. [Repair]',{grille:true,'drum-open':true}),
    act(low?'Break bars.':'Force the grille open and flush out the nest. (Take 5 HP, alerts creatures.)',{grille:true,'drum-open':true,'pipe-nest':true},null,{harm:5,alarm:'creature'}),
    exit('Wait another cycle.'))
}
function machine(x,key,source,id){
  const {f,k,low,d,v,s}=x
  const street=id==='bonds-seal'
  if(key==='mile')return close('The mile number bites cleanly into your collar strip—a freight spur climbs that same grade up to the Sierra snow shed.')
  if(key==='raise')return close('Steel shutters slam down, and a white searchlight sweeps the lift wall. An armored Assessor tracks you through the ceiling grille! Reach the lobby lift on the west side—use the fire-drill board or drop the ceiling relay.')
  if(id==='drum-writ'){
    if(f['bank-claims'])return close('Only two pale outlines remain at the bottom of the drawer.')
    return say('The mechanism lets you take one writ before sealing—though there’s just enough room to wedge a finger under the spring catch.',
      once('repo-bank','Catch the spring and take both writs.',{'bank-claims':true},null,{tokens:{repo:2}}),exit())
  }
  if(id==='drum-panel'&&!f['bank-fire']&&f['case-die']&&!k['hit-orders'])return say(
    'Tucked inside the drum housing sit hit orders for a hired kill team—different targets, same signature at the bottom. A power wire runs straight out under the lobby chandelier.',
    act('Unclip the hit orders.',{'castellano-order':true},null,{issue:'hit-orders'}),exit())
  if(id==='drum-panel')return close(f.shutters?'The armored turret runs off the lobby power circuit—drop the chandelier and it tears the lead out before the gun can fire.':
    'The upstairs fire-drill circuit trips every floor at once, and the landing lights are still live.')
  if(f['case-die'])return close(f.shutters?'The west public lift is working—don’t try the service routes while the shutters are down.':
    'A row of stamped case numbers lines the drum; one matches your brass cylinder.')
  if(!docketHere(x))return close('Three copper pins and one square pin sit idle. The northern series only loads onto the drum after the yard test at Redding—there’s no entry for you yet.')
  if(street&&!f['bank-fire'])return close('The emergency fire plate sits inside the stone street post, its lead plug still cool. Get inside via the front desk, the upstairs rooms over the laundry, or the steam drain off Commercial Row.')
  if(!f['work-reno'])return say('Working the Escrow handover will take four days, including staking out the transfer. The prisoners in the barred crate are headed for the Shark Club.',
    takeCase(x,low?'Stay. Four days.':'Work through the handover. (4 days)', 'start'),exit())
  if(street)return say('Melted ink and wax seep under the bank doors, and the brass backup plate in the stone post has popped loose.',
    once('bank-case','Rub the number from the plate to set the snow-shed mile.',{'case-die':true,'clear-bank':true},'mile',
      done('escrow','plate',{issue:'case',xp:70})),exit())
  if(f['bank-fire'])return close('Everything on the drum burned away—check the brass plate in the stone post out on the street.')
  if(key==='rim')return say('The tracing shows boilers, a barn, and a clean circle around a well—with boot-heel marks sketched along one rail, and no street names to tell which door is yours.',
    once('bank-case',low?'Take paper. Push number.':'Lift the drum and take the tracing, case number, and buyer list.',
      {'case-die':true,shutters:true},'raise',{tokens:{case:1,tracing:1,buyers:1},xp:154}),
    exit('Leave the cylinder loose.'))
  return say('The third lock pin clicks home and four case numbers spin into place—while something heavy above the elevator powers up.',
    back('Look through the paper on the drum.', 'rim'),exit('Step back.'))
}
function escape(x,key,source,id){
  const {f,t,d,k}=x
  const free=f['shark-gate']&&f['people-out']||f['bess-free']&&!d.halpern||f['m-oren-safe']||t.gecko_leased_saved
  const lift=(label,bank,extra={})=>once('grille-up',label,{'clear-bank':true,shutters:false,'bank-exit':bank},null,
    done('escrow','drum',{xp:48,...extra}))
  return say('The armored Assessor swivels on its ceiling mount, its stripped housing glowing white-hot.',
    id==='escrow-relay'&&lift('Cut the brake cable and drop the chandelier onto the relay. (Take 4 HP.)','cut',{harm:4}),
    id==='escrow-box'&&lift('Call a drill to force the security doors open.','drill'),
    k.repo&&lift('Serve a writ to repossess the escort’s ammunition.','writ',{tokens:{repo:-1}}),
    free&&lift('Follow the freed worker up the service stair.','crew'),
    t.fullBroker&&!f['guns-spent']&&lift('Call in Bishop’s gunmen to hold the landing.','guns'),
    exit('Get off the landing.'))
}
function disposal({f,k,t}){
  if(!k.buyers||f.list)return close(f.list==='dace'?'A single padlock seals the fuel cabinet—Dace keeps the key.':
    f.list?'One buyer’s name is crossed out, leaving a vacancy on the night haul.':'The clipboard slot for the buyer list hangs empty.')
  return say('It’s a list of every bidder trying to buy out the soup kitchens—all truck owners, and one of them is secretly selling relief loads straight back to the bank.',
    act('Take the list to the kitchens and strike the traitor off. (Costs you a driver.)',{list:'public','need-driver':true},null,{tokens:{buyers:-1},xp:40}),
    act('Sign it over to Dace for fuel and let him keep the scales.',{list:'dace','scales-dace':true},null,{tokens:{buyers:-1}}),exit('Keep it for now.'))
}
export const escrow={
  porter:gala,voss:gala,'bonds-hook':gala,'escrow-beak':gala,'escrow-print':gala,'escrow-box':gala,'escrow-relay':gala,
  'pantry-pin':channel,'outfall-chain':channel,'bonds-seal':machine,'drum-spindle':machine,
  'drum-writ':machine,'drum-panel':machine,'bonds-list':disposal
}
