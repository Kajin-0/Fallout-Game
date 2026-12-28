// The pen and the street lock are independent. Never issue a commission
// for somebody released, dead or sold on a previous visit.
import {choose as act,close,say,once,exit,back,done,alive,text} from './counter.mjs'
import {discover} from '../roads.mjs'

export function receipts(x,c,debt){
  const {s,t,v,e,f,r,k,d}=x
  f['hale-south']=t.haleOutcome==='talked'&&alive(s,'haleEnclave')&&!f['corporal-away']
  f['back-room']=!!t.brokerWrit
  const buyer=c['washer-bill']||c['dock-bill']
  if(buyer){
    debt(x)
    t.shark_employee_sale=true
    if(c['under-writ'])f['cut-due']=true
  }
  if(c['made-cut'])t.fullBroker=true
  if(c['sale-terms']||buyer)f['back-room']=!!t.brokerWrit
  if(c['shark-gate']&&f['people-out'])t.shark_club_leased_freed=true
  if(c['lot-done'])t.shark_club_leased_freed=!!(f['people-out']&&f['shark-gate'])
  if(c['bank-exit']==='guns')f['guns-spent']=true
  if(c['corp-help']||c['bos-line'])discover(r,'navarro',s.clockMin,
    'Navarro—the last fuel station on the old road west of Redding. Bring a long rope.')
  if((c['corp-help']||c['nav-code'])&&!t.v26_counterfoil)f['freight-known']=true
  if(c['bos-line'])t.torrenceContact=true
  if(f['bos-line']&&(t.v26_counterfoil||f['return-die'])&&!f['v-destroy'])t.torrenceContact=false
  if(c['sal-guns']||c['pit-fraud'])e.bishopGrudge=true
  if(c['lease-bunk'])t.reno_rooms=true
  if(c['broker-hire']){
    t.brokerHire=f['broker-hire']
    t.brokerBerthTaken=true
  }
  if(c['load-red'])t.reno_spur=c['load-red']
  if(c['vote-box'])t.reno_election_outcome=c['vote-box']
  if(c['sal-gone']||c['corporal-away']||t.brokerHire&&d[t.brokerHire])delete t.brokerHire
  f['broker-guns']=!!(t.fullBroker&&!f['guns-spent'])
  f['wright-cart']=f['load-red']==='sealed'&&!f['wright-noticed']
}

function handle(x,key,source,id){
  const {v,k,f,d,s,skill,stat,low,t}=x
  if(key==='carry')return close('The steel key slips easily off the hook; the brass cage key stays put. Inside the pen, all four men hear every word.')
  if(id==='keys-street')return f['shark-gate']?
    close('The slack chain lies in the dirt. Long gouges mark the paint where captives shoved against the bolt from outside.'):
    say('You can slip the bolt once the gym crowd spills out. The second chain leads to a heavy padlock.',
      (f.bout||f['house-empty']||k['lot-key']||skill('lockpick',45)||stat('strength',7)||s.bag.wrench)&&
        act('Free the bolt and leave the street gate open.',{'shark-gate':true},null,{xp:28}),exit())
  if(id==='pen-man')return close(f['lot-done']?'“Manifest said Lot Fourteen was one piano. Funny—I kept counting four men.”':
    '“Nobody’s paying me enough to stand guard through the main event.”')
  if(!f['night-over'])return close('An empty freight wagon sits under the dock hoist, old lot names still chalked on its sideboard.')
  const caleb=!d.caleb,free=f.flatbed==='ramp'
  if(!v.journal.piano)return say('Someone chalked FOURTEEN on the far side of the dock and scratched four tiny stick figures above it.',
    act('Follow the marks to the holding pens.',{'keys-out':true},'crew',{quest:{id:'piano',state:'open'}}),exit())
  if(id==='caleb'){
    if(key==='four')return close('“Four of us came in together—they don’t split up a piano-hauling crew.” Caleb taps the rotten floorboards beneath him with his boot toe.')
    return say(text(free?'Caleb already has a crowbar and is quietly prying toward the cage hinge.':
      'Caleb points out the rotten boards beneath the loading ramp. His pinky is splinted to the next finger with twine.',
      '“When Bishop’s buyers ask if I can still lift a piano, tell ’em yes.”'),
      act(low?'Can you really lift one?':'Can you actually lift one with that hand?',{'count-four':true},'four'),exit())
  }
  if(id==='keys-launder')return close(f['washer-bill']?'A fresh Bishop seal covers the bottom row of names.':
    'Two neatly inked columns—not a single name carried over from the loading dock. The foreman says the laundry ironers are up for private sale upstairs.')
  if(f['lot-done'])return close(f['dock-bill']?'One “piano” entered on the manifest—and a signed bill of sale.':
    f['shark-gate']?'The last captive out left a pair of open handcuffs hanging on the rail.':'Unpaid freight—sent back down to the pens for the next auction.')
  if(f['steel-out'])return say('The heavy steel key sits in your pocket; Bishop’s sale clerk on the auction floor will pay handsomely for it.',
    act('Put the steel key back and leave the lot unclaimed.',{'steel-out':false},'crew',{tokens:{'lot-ticket':-1}}),exit())
  if(key==='gone')return close(f['caleb-free']?'Caleb stays behind a moment to prop open the street gate while the other men vanish into the Second Street crowd.':
    f['shark-gate']?'The four captives bolt straight through the open gate onto Second Street.':'The street gate is still barred—Bishop’s buyers corner the men at the far end of the dock and haul them back.')
  const safe=caleb||!!f['shark-gate']
  function lift(label,cost=0){
    return once('key-turn',label,{'lot-done':true,'caleb-free':caleb,'shark-gate':safe,'people-out':true},'gone',
      done('piano',safe?'free':'lost',{caps:-cost,xp:safe?96:0}))
  }
  return say(text('A brass key and a steel key hang side by side—brass opens the holding pen, steel signs the men over to Bishop’s auction floor.',
    f['shark-gate']?'The street gate stands open.':caleb?'The street gate is still shut, though Caleb says he’ll hold it.':'Bishop’s buyers are waiting right outside the locked street gate.'),
    (k['lot-key']||free&&caleb||skill('lockpick',60))&&lift(low?'Use the brass key.':'Turn the brass key and open the pen.'),
    (f.bout||f['house-empty'])&&lift('Pull the hinge pins while the gym crowd spills out.'),
    lift('Pay $100 to buy out and release the whole lot.',100),
    !d.levy&&!d['bishop-house']&&!t.fullBroker&&!f['cut-due']&&act('Take the steel key upstairs to Bishop’s auction table.',{'steel-out':true},'carry',{issue:'lot-ticket'}),exit())
}

function books(x,key,source,id){
  const {v,k,f,d,s,skill,t,low}=x
  if(id==='bishop-burglar')return say('Bishop’s safe keeps a face matched to every name—fresh blackmail photographs clipped to the lock spring.',
    f['election-off']&&!f['vote-proof']&&skill('lockpick',55)&&act('Steal the duplicate ballot printing plates.',{'vote-proof':'safe'}),exit())
  if(id==='shark-rostrum')return say('The clerk at the auction podium calls it “personal service.” Hand over a cage key for a commission—all sales final when the gavel falls.',
    act('Read the auction terms.',{'sale-terms':true},null,{issue:'day-book'}),exit())
  if(key==='commission')return close(f['cut-due']?'Two different inks dry on your Broker’s Writ. Bishop’s clerk nods—the house is offering you a private chair upstairs.':
    'A child in the front row claps as the red wax seal sets. The guards step aside and wave you into Bishop’s back room.')
  if(key==='oath')return close('“A hired gun buys his own supper—family eats at our table.” Bishop slides across a list of red-inked telephone numbers, enough muscle for one clean call.')
  if(d['bishop-house'])return close('With Mr. Bishop dead, the upstairs office sits quiet and the private ledger is closed.')
  const dock=id==='levy'
  if(t.fullBroker&&!k['lot-ticket'])return close(f['guns-spent']?'“Family’s got patience, friend, but one call was our deal.”':
    '“Call when you need muscle. Just ask for the men in the gray coats.”')
  const sell=(lot,label)=>once('sell-'+lot,label,{[lot+'-bill']:true,'under-writ':!!t.brokerWrit,
      ...lot==='dock'&&{'lot-done':true,'caleb-sold':!d.caleb&&f.flatbed!=='ramp'}},
    'commission',{caps:180,...lot==='dock'&&done('piano','sold',{tokens:{'lot-ticket':-1}})})
  return say(text(dock?'“You can take the payout or they can have the cage key—not both.”':
    '“There’s good work upstairs if you can move stock, and dirty work downstairs if you can’t.”',t.brokerWrit?'Your Broker’s Writ lies open on the desk.':
    'Your first sale earns a Broker’s Writ and 180 caps—and folks around here won’t forget who stood at this table.'),
    dock&&!t.fullBroker&&!f['cut-due']&&k['lot-ticket']&&!f['lot-done']&&sell('dock','Hand over the steel key and auction the dock hands. (+$180)'),
    dock&&k['lot-ticket']&&!f['lot-done']&&act('Take the key back to the loading pens.',{'steel-out':false},null,{tokens:{'lot-ticket':-1}}),
    !dock&&t.brokerWrit&&!f['cut-due']&&!f['washer-bill']&&sell('washer','Auction Bishop’s laundry gang in person. (+$180)'),
    !dock&&f['cut-due']&&t.brokerWrit&&once('made',low?'Take the Made-Man cut. (+$120)':'Take the Made-Man cut and earn one call on Bishop’s gunmen. (+$120)',{'made-cut':true},'oath',{caps:120}),
    exit())
}
export const blockBook={
  caleb:handle,'pen-man':handle,'keys-street':handle,'keys-hinge':handle,'keys-launder':handle,
  'shark-rostrum':books,levy:books,'bishop-house':books,'bishop-desk':books,'bishop-burglar':books
}
