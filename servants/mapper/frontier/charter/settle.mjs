// No menu of endings. The presses, water boxes, pumps, freight door
// and controller have different owners. A signature closes the others.
import {once,say,back,exit,close,text,done,choose as act} from './counter.mjs'
import {free,attending,worker,carrier} from './watch.mjs'

export const settlements={open:'The Open Ledger',shadow:'The Shadow Charter',bell:'The Broken Bell',annex:'The Quiet Annex',chief:'The New Director'}
export const powers=f=>f['borrowed-key']&&f['trucks-kept']&&f['watch-pay']
export function standing(x){
  const {f,d,e,k,t}=x
  const safe=!!(f.quiet&&f.bells===4&&e.isolated&&f.stop)
  const revolt=!!(f['last-pump']&&f.sacrifice&&f.scrapped)
  const sworn=!!(f.oath&&f.majority&&f['floor-closed']&&t.won_floor&&k.civic)
  const wire=attending(x,'brass')||(!f['wire-lost']&&!d.niles)
  const mandate=!!(f.captured||f.withdrawn||k.command&&f['v-sign']||powers(f))
  return {
    open:safe&&!f['v-cede']&&!revolt&&sworn,
    shadow:safe&&!revolt,
    bell:safe&&!f['v-cede']&&revolt,
    annex:!!(safe&&!revolt&&!f['v-cede']&&wire&&f['clean-totals']&&!f['exposed-books']),
    chief:!!(safe&&!revolt&&!f['v-cede']&&!f.wrecked&&mandate)
  }
}
export function seal(x,code,label,terms){
  if(!standing(x)[code]||x.f.signed)return
  const now=x.s.clockMin
  const minutes=Math.max(0,...Object.values(x.r.sweeps).filter(a=>a.state==='launched').map(a=>a.at+360-now))
  return once('settlement',label,{signed:true,settlement:code,...terms},'after',done('bell',code,{minutes}))
}
function books(x,key){
  const {f,e,d,t}=x
  if(!standing(x).open)return close('The public press is under seal.')
  if(f.volume||key==='outside')return say('A woman puts her hand on the book. “You don’t need every page, do you?”\n\nShe folds a corner over a name. Yours is already on the wall.',
    seal(x,'open','Keep walking. Publish it all.',{'exposed-books':true}),
    seal(x,'shadow','Give her the book. Tell the night drivers Sneed’s route.',{route:true,torn:true}),exit('Wait on the step.'))
  return say(text(t.tenant_tag+' · Motion carried. Publish under reform oversight. Section 9 falls. Dismantle the depots.',
    'The borrowed clinic names go in. So does the ring of couriers. No more leases. No more cover.'),
    act('Pick up the first volume.',{volume:true},'outside'),exit('Leave it shut.'))
}
export function desk(x,key){
  if(x.f['counter-sale'])return auction(x,key)
  if(!x.f.quiet)return
  if(x.f.volume||standing(x).open)return books(x,key)
  return close('Fresh wax in the brass cup. The other end of the line is at the pump house.')
}
export function kitchen(x,key){
  const {f,s}=x
  if(!f.quiet)return
  if(f['counter-sale'])return auction(x,key)
  if(standing(x).open)return say('The cooks lay a place for the first register. The press is beside the old lectern in the Chamber.',
    exit('Go back through the hatch.'))
  return close('The shelf is empty. The municipal keys hang by the knife switch.')
}
function drivers(x,key){
  const {f,e,k,t}=x
  if(!f.quiet)return close('They won’t take a key while a release can go out.')
  if(f['counter-sale'])return close('The seats go under the hammer back in the Chamber.')
  if(f.volume)return close('There’s a woman at the rail waiting to speak to you.')
  if(key==='route')return say(text('“Show us how he took families through the dead pumps. Who’s got the key?”',
    !carrier(x)&&!worker(x)?'There’s nobody to take it. The public water boxes have locks.':'The carriers will set their own rate.'),
    seal(x,'shadow',!carrier(x)&&!worker(x)?'Cut Sneed’s turnings into the keys. Leave them in the public water boxes.':'Give Sneed’s route to the night drivers. Leave the keys with the towns.',{route:true}),back(),exit())
  if(key==='report')return say('“Under our seal. No witnesses called. The sales stop. Those commons go with the trains, mind. Council’s price.”',
    standing(x).annex&&act('Seal the reports. Meet the first supply train at the outer rail.',{'train-called':true},'train'),back(),exit())
  if(key==='train')return close('A string of green lamps runs back to the waiting line. The new watch is forming at the visitor rail.')
  return say(text(f['v-cede']?'No civil account. You surrendered the entire interest into the frozen lien.':'A box of pump keys. The night crews crowd in the doorway.',
    f.oath?'The oath stays public even with sealed books.':'No entry under your name.',
    standing(x).chief?'An open order at the Chief’s console.':'',
    standing(x).open?'The first volume is on the Chamber rail.':''),
    standing(x).shadow&&back('Seal the books. Section 9 stays. Talk to the night shift.','route'),
    !f['v-cede']&&!f['clean-totals']&&!f['last-pump']&&act('Reconcile the rolls against the depot counters.',{'clean-totals':true},'tally'),
    standing(x).annex&&!f['train-called']&&back('Show the clean totals to the Republic by wire.','report'),
    f['train-called']&&back('Which train?','train'),
    t.maren_alive&&t.maren_holt_outcome!=='removed'&&t.maren_holt_outcome!=='litter'&&!f['free-pod']&&
      act('The works are cold. Order the litter crew to take Maren out.',{'free-pod':true},'removed'),exit())
}
export function train(x){
  if(!x.f['train-called'])return
  if(!standing(x).annex)return close('No answer at the far end of the wire.')
  return say('A man on the last wagon has walked its length counting the axles. The baron’s man beside him is counting feet. He’s hiring.\n\nNo labor sales. No commons. The testimony stays sealed.',
    seal(x,'annex','Walk the first train through.',{border:true}),exit('Let them wait.'))
}
export function hands(x){
  if(!standing(x).bell)return
  const della=x.here==='jora'&&!x.dead('jora')
  return say(text('“All who would let the wounded guards in, show a hand.” Somebody bangs a wrench on the hot pipe.',
    della?'Della holds her hand up. She doesn’t look at you.':'A wounded guard leans on the man who shot him.',
    'The pumps stay theirs. Three years of peacekeepers. The collars are coming off.'),
    seal(x,'bell','Stand aside. Let the first crew decide.',{admit:true,'della-hand':della}),
    seal(x,'bell','Vote against admitting guards. Stand by their count.',{admit:della,'della-hand':della,barred:true}))
}

const lots=[['freight','Sylvia'],['census','Ibarra'],['water','Bishop']]
const bid=(x,id)=>!x.f['withdrawn-'+id]
const price=(x,id)=>x.d[({freight:'sylvia',census:'ibarra',water:'bishop-house'})[id]]?1:2
const accepted=x=>lots.filter(([id])=>x.f['bid-'+id]).length
function auction(x,key){
  const {f,t,d}=x
  if(!f['counter-sale']||!standing(x).chief)return
  const n=accepted(x),available=lots.filter(([id])=>!f['bid-'+id]&&bid(x,id))
  if(f['lot-price'])return say('“Lot ten. One kitchen. Three hands. Bids for the '+f['lot-price']+'?” The first man stands up.',
    seal(x,'chief','Bring the hammer down.',{'counter-done':true,bids:n,monopoly:n===3}))
  if(key==='price')return say('“What do we call the price of a person?” '+(attending(x,'tally')?'Swanson':'The auctioneer')+' leaves a little space on the line.',
    ...['rent','premium','going rate','price'].map(word=>act('“'+word+'.”',{'lot-price':word},'next')))
  if(!f.gavel)return say(text('The seats go up instead of the people. You bring the hammer down for quiet.',
    t.chairAsked?'Someone calls out, “Let ’em sit.”':'A man in the gallery laughs when you get out the second hammer, the one for the buyers.',
    'A guard gets up to take him outside.'),
    act('Wave him back.',{gavel:'laugh'},'bids'),act('Let him go.',{gavel:'removed'},'bids'))
  return say(text(n+' sold. '+(n===3?'There goes your veto.':n===2?'The last house will bankroll the opposition.':
    available.length+n<2?'Not enough chairs taken. You can seize the building.':'Two seats to carry. Take three and sell your veto.'),
    lots.some(([id])=>!bid(x,id))?'An empty chair. Nobody speaks for that house.':''),
    ...available.map(([id,name])=>act(id+' · '+(price(x,id)===1?'House agent, half price':name)+'.',{['bid-'+id]:price(x,id)},'bids')),
    n>=2&&back('Close the bidding.','price'),
    n+available.length<2&&seal(x,'chief','Clear the floor and seize the office.',{seizure:true,bids:n}))
}
export function sign(x,key){
  if(x.f['counter-sale'])return close('The public rail is still clear. Two hammers await in the Chamber.')
  if(!standing(x).chief)return
  return say(text('The first order cuts the automatic circuit. The second buys the night shift. The cells run down. The city keeps the water.',
    'If you sign, labor can still be bought here.'),
    free(x)&&seal(x,'chief','Sign beside Lindqvist.',{beside:true}),
    seal(x,'chief','Replace her. Sign for the office.',{beside:false}),
    x.t.fullBroker&&act('Call an auction for the seats on the very same floor.',{'counter-sale':true,stairs:true},'sale'),exit())
}
export function consent(x,change){
  const {f,t,r,s,e,d}=x
  if(!change.signed)return
  t.settlement=f.settlement
  t.public_evidence=Object.fromEntries(['brass','chair','civil'].flatMap(id=>f['filed-'+id]?[[id,f['filed-'+id]]]:[]))
  t.section9=!['open','bell','annex'].includes(f.settlement)
  t.books_published=!!f['exposed-books']
  if(f.settlement==='open'){t.clara_exposed=true;t.clinic_names_open=true}
  if(f.settlement==='annex'){t.modoc_commons_taken=true;t.vern_sealed=true}
  if(f.settlement==='chief'){
    t.marta_exile=!t.martaDead&&!t.martaSold&&!Object.values(s.npcCombat||{}).some(q=>q.id==='cook'&&q.dead)
    for(const id of ['jora','kess'])if(!x.dead(id))f['left-'+id]='director'
    t.water_monopoly=true
    t.ration_agreement=false
  }
  t.peacekeepers=f.settlement==='bell'?3:0
  if(f.settlement==='bell'&&f.sacrifice==='Sneed')t.sneedDead=true
  e.signedAt=s.clockMin
}
export const settlementScenes={pact:drivers}
