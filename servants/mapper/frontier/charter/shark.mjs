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
    'The last station on the old road west of Redding. Bring a long rope.')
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
  if(key==='carry')return close('The steel key comes out easily. The brass one stays put. The four men can hear every word.')
  if(id==='keys-street')return f['shark-gate']?
    close('The loose chain is on the ground. There are long creases where they pushed against the bolt from outside.'):
    say('The bolt can come back with the crowd. The second chain goes to a padlock.',
      (f.bout||f['house-empty']||k['lot-key']||skill('lockpick',45)||stat('strength',7)||s.bag.wrench)&&
        act('Free the bolt. Leave the gate open.',{'shark-gate':true},null,{xp:28}),exit())
  if(id==='pen-man')return close(f['lot-done']?'“They said lot fourteen was one piece. I kept counting four.”':
    '“Nobody said I had to stand my post through the last round.”')
  if(!f['night-over'])return close('An empty wagon stands under the hoist. The names are still in chalk.')
  const caleb=!d.caleb,free=f.flatbed==='ramp'
  if(!v.journal.piano)return say('Chalk on the far side of the dock. FOURTEEN. Someone’s drawn four stick men above it.',
    act('Follow the marks.',{'keys-out':true},'crew',{quest:{id:'piano',state:'open'}}),exit())
  if(id==='caleb'){
    if(key==='four')return close('“There’s four men here came in together. They don’t split a piano crew.” He shows you the soft boards by tapping them with his toe.')
    return say(text(free?'Caleb has a crowbar. He’s working his way round to the hinge.':
      'Caleb names the soft boards under the ramp. The little finger is strapped to the next one with thread.',
      '“When they ask can I lift a piano, tell ’em yes.”'),
      act(low?'You lift?':'Can you?',{'count-four':true},'four'),exit())
  }
  if(id==='keys-launder')return close(f['washer-bill']?'A new seal covers the bottom row.':
    'Two rows of columns. Not one name carried over from the dock. The foreman says you can buy the ironers upstairs.')
  if(f['lot-done'])return close(f['dock-bill']?'A piano on the manifest and a bill of sale.':
    f['shark-gate']?'The last of them left a pair of handcuffs on the rail.':'Unpaid freight. Sent back for another sale.')
  if(f['steel-out'])return say('The steel key is in your pocket. There’s a man who will pay for it on the auction floor.',
    act('Return it. Leave the lot unclaimed.',{'steel-out':false},'crew',{tokens:{'lot-ticket':-1}}),exit())
  if(key==='gone')return close(f['caleb-free']?'A loader stays behind to finish with the street gate. You lose count of the men in the crowd.':
    f['shark-gate']?'They go out through the street onto Second.':'The door to the street is locked. The buyers take the men back at the end of the dock.')
  const safe=caleb||!!f['shark-gate']
  function lift(label,cost=0){
    return once('key-turn',label,{'lot-done':true,'caleb-free':caleb,'shark-gate':safe,'people-out':true},'gone',
      done('piano',safe?'free':'lost',{caps:-cost,xp:safe?96:0}))
  }
  return say(text('Brass key, steel key. One opens the pen. One goes upstairs as proof of delivery.',
    f['shark-gate']?'The street gate is open.':caleb?'The gate is still shut. Caleb says he’ll stay.':'Buyers waiting at the shut gate.'),
    (k['lot-key']||free&&caleb||skill('lockpick',60))&&lift(low?'Turn brass.':'Turn the brass key.'),
    (f.bout||f['house-empty'])&&lift('Pull the hinge pins as the crowd goes out.'),
    lift('Pay $100. Release the whole lot.',100),
    !d.levy&&!d['bishop-house']&&!t.fullBroker&&!f['cut-due']&&act('Take the steel key up to Bishop’s table.',{'steel-out':true},'carry',{issue:'lot-ticket'}),exit())
}

function books(x,key,source,id){
  const {v,k,f,d,s,skill,t,low}=x
  if(id==='bishop-burglar')return say('The house keeps a face of every name. Hot photographs drying on the spring of the lock.',
    f['election-off']&&!f['vote-proof']&&skill('lockpick',55)&&act('Take the duplicate ballot plates.',{'vote-proof':'safe'}),exit())
  if(id==='shark-rostrum')return say('The man at the rostrum says “Personal service.” Keys go up for a cut. Decide at the fall of the hammer.',
    act('Read the terms.',{'sale-terms':true},null,{issue:'day-book'}),exit())
  if(key==='commission')return close(f['cut-due']?'Two inks on the same Writ. The house offers you a chair upstairs.':
    'The last child in the front row claps. The red seal is still warm. They let you into the back.')
  if(key==='oath')return close('“An employee buys his own food. Family gets fed.” A line of telephone numbers in red. Enough men for one call.')
  if(d['bishop-house'])return close('The back room is quiet. The underwriting desk has closed the book.')
  const dock=id==='levy'
  if(t.fullBroker&&!k['lot-ticket'])return close(f['guns-spent']?'“Family can stand a lot. One call was what we agreed.”':
    '“Call when you need them. Ask for the men in the gray coats.”')
  const sell=(lot,label)=>once('sell-'+lot,label,{[lot+'-bill']:true,'under-writ':!!t.brokerWrit,
      ...lot==='dock'&&{'lot-done':true,'caleb-sold':!d.caleb&&f.flatbed!=='ramp'}},
    'commission',{caps:180,...lot==='dock'&&done('piano','sold',{tokens:{'lot-ticket':-1}})})
  return say(text(dock?'“You can take the money or they can have the key. Not both.”':
    '“There’s work upstairs if you can sell. There’s work downstairs if you can’t.”',t.brokerWrit?'Your Writ lies open on the table.':
    'First sale earns a Writ and a hundred eighty. They’ll remember who stood up here.'),
    dock&&!t.fullBroker&&!f['cut-due']&&k['lot-ticket']&&!f['lot-done']&&sell('dock','Hand over the steel key. Auction the dock hands.'),
    dock&&k['lot-ticket']&&!f['lot-done']&&act('Take the contract back to the pens.',{'steel-out':false},null,{tokens:{'lot-ticket':-1}}),
    !dock&&t.brokerWrit&&!f['cut-due']&&!f['washer-bill']&&sell('washer','Auction the laundry gang in person.'),
    !dock&&f['cut-due']&&t.brokerWrit&&once('made',low?'Take his cut.':'Take the Made-Man cut. Get the call.',{'made-cut':true},'oath',{caps:120}),
    exit())
}
export const blockBook={
  caleb:handle,'pen-man':handle,'keys-street':handle,'keys-hinge':handle,'keys-launder':handle,
  'shark-rostrum':books,levy:books,'bishop-house':books,'bishop-desk':books,'bishop-burglar':books
}
