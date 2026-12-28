// No menu of endings. The presses, water boxes, pumps, freight door
// and controller have different owners. A signature closes the others.
import {once,say,back,exit,close,text,done,choose as act,alive} from './counter.mjs'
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
  if(!standing(x).open)return close('The public printing press is still under seal.')
  if(f.volume||key==='outside')return say('A woman presses her palm onto the open ledger. “You don’t really need to print every page, do you?”\n\nShe folds a corner down over a name—yours is already posted on the wall.',
    seal(x,'open','Keep walking and publish the entire ledger.',{'exposed-books':true}),
    seal(x,'shadow','Give her the book and tell the night drivers Sneed’s escape route.',{route:true,torn:true}),exit('Wait on the step.'))
  return say(text(t.tenant_tag+' · The motion carried. Publishing under reform oversight strikes down Section 9 and dismantles the labor depots.',
    'The borrowed clinic names go public too, along with the courier ring. No more leases—and no more cover.'),
    act('Pick up the first volume for the press.',{volume:true},'outside'),exit('Leave the ledger shut.'))
}
export function desk(x,key){
  if(x.f['counter-sale'])return auction(x,key)
  if(!x.f.quiet)return
  if(x.f.volume||standing(x).open)return books(x,key)
  return close('Fresh sealing wax sits warm in the brass cup. The other end of the line leads down to the pump house.')
}
export function kitchen(x,key){
  const {f,s}=x
  if(!f.quiet)return
  if(f['counter-sale'])return auction(x,key)
  if(standing(x).open)return say('The kitchen crew has cleared a spot for the first register. The printing press stands beside the old lectern in the Chamber.',
    exit('Go back through the hatch.'))
  return close('The shelf sits empty. The municipal water keys hang beside the knife switch.')
}
function drivers(x,key){
  const {f,e,k,t}=x
  if(!f.quiet)return close('The night drivers won’t touch a key while an active sweep order can still go out.')
  if(f['counter-sale'])return close('The council seats are going under the auction hammer back in the Chamber.')
  if(f.volume)return close('There’s a woman waiting at the Chamber rail to speak with you.')
  if(key==='route')return say(text('“Show us how Sneed smuggled families through the dead pump lines. Who’s holding the key?”',
    !carrier(x)&&!worker(x)?'There’s nobody left to carry it—only the locked public water boxes.':'The caravan drivers will set their own rate once they have the route.'),
    seal(x,'shadow',!carrier(x)&&!worker(x)?'Cut Sneed’s turnings into the keys and leave them in the public water boxes.':'Give Sneed’s route to the night drivers and leave the keys with the towns.',{route:true}),back(),exit())
  if(key==='report')return say('“It stays under Republic seal—no witnesses called, and the human auctions end today. The outlying commons go under NCR rail charter, mind. That’s the Council’s price.”',
    standing(x).annex&&act('Seal the reports and meet the first supply train at the outer rail.',{'train-called':true},'train'),back(),exit())
  if(key==='train')return close('A string of green signal lamps stretches back toward the waiting line as the new NCR watch forms along the visitor rail.')
  return say(text(f['v-cede']?'You have no civil standing left—you surrendered your entire claim into the frozen lien.':'A box of municipal pump keys sits open on the bench as the night crews crowd the doorway.',
    f.oath?'Your sworn oath stays on the public record even if the books remain sealed.':'Nothing is entered under your name.',
    standing(x).chief?'An open director’s order is waiting at the Chief’s console.':'',
    standing(x).open?'The first ledger volume is waiting on the Chamber rail.':''),
    standing(x).shadow&&back('Seal the books—keep Section 9 standing and deal with the night shift.','route'),
    !f['v-cede']&&!f['clean-totals']&&!f['last-pump']&&act('Reconcile the city rolls against the depot counters.',{'clean-totals':true},'tally'),
    standing(x).annex&&!f['train-called']&&back('Show the clean totals to the Republic by wire.','report'),
    f['train-called']&&back('Check on the incoming train.','train'),
    t.maren_alive&&t.maren_holt_outcome!=='removed'&&t.maren_holt_outcome!=='litter'&&!f['free-pod']&&
      act('The plant is cold—order the litter crew to carry Maren Holt out.',{'free-pod':true},'removed'),exit())
}
export function train(x){
  if(!x.f['train-called'])return
  if(!standing(x).annex)return close('No answer comes back from the far end of the wire.')
  return say('An NCR inspector walks the length of the last rail car counting axles, while a cattle baron’s agent beside him counts workers’ boots—already hiring.\n\nNo more labor auctions, no more free commons, and all testimony stays sealed.',
    seal(x,'annex','Walk the first NCR supply train through the gate.',{border:true}),exit('Let them wait.'))
}
export function hands(x){
  if(!standing(x).bell)return
  const della=x.here==='jora'&&!x.dead('jora')
  return say(text('“Everyone willing to let the wounded guards inside, raise a hand.” Somebody bangs a wrench on the hot steam pipe for order.',
    della?'Della raises her hand slowly, never looking your way.':'A wounded Vault guard leans heavily on the worker who shot him.',
    'The crews keep the pumps, peacekeepers hold the line for three years, and every collar comes off.'),
    seal(x,'bell','Stand aside and let the first crew decide.',{admit:true,'della-hand':della}),
    seal(x,'bell','Vote against admitting the guards and abide by their count.',{admit:della,'della-hand':della,barred:true}))
}

const lots=[['freight','Sylvia'],['census','Ibarra'],['water','Bishop']]
const bid=(x,id)=>!x.f['withdrawn-'+id]
const price=(x,id)=>x.d[({freight:'sylvia',census:'ibarra',water:'bishop-house'})[id]]?1:2
const accepted=x=>lots.filter(([id])=>x.f['bid-'+id]).length
function auction(x,key){
  const {f,t,d}=x
  if(!f['counter-sale']||!standing(x).chief)return
  const n=accepted(x),available=lots.filter(([id])=>!f['bid-'+id]&&bid(x,id))
  if(f['lot-price'])return say('“Lot ten: one kitchen, three hands. What are we bidding for the '+f['lot-price']+'?” The first buyer stands up.',
    seal(x,'chief','Bring the hammer down and close the sale.',{'counter-done':true,bids:n,monopoly:n===3}))
  if(key==='price')return say('“What shall we call the price of a human being?” '+(attending(x,'tally')?'Swanson':'The auctioneer')+' leaves a neat blank on the contract line.',
    ...['rent','premium','going rate','price'].map(word=>act('“'+word+'.”',{'lot-price':word},'next')))
  if(!f.gavel)return say(text('The council seats go on the block instead of the prisoners. You rap the gavel for quiet.',
    t.chairAsked?'Someone in the gallery shouts, “Let ’em sit!”':'A spectator laughs out loud when you lift the second gavel—the one reserved for buyers.',
    'A guard steps forward to haul him outside.'),
    act('Wave him back and let the man stay.',{gavel:'laugh'},'bids'),act('Let him go outside.',{gavel:'removed'},'bids'))
  return say(text(n+' council seat'+(n===1?'':'s')+' sold. '+(n===3?'You just sold off your own veto.':n===2?'The third house will bankroll the opposition.':
    available.length+n<2?'Not enough syndicates left to bid—you can seize the building outright.':'Sell two seats to carry the chamber; sell all three and lose your veto.'),
    lots.some(([id])=>!bid(x,id))?'One buyer’s chair sits empty—nobody speaks for that house.':''),
    ...available.map(([id,name])=>act(id+' · '+(price(x,id)===1?'House agent (half price)':name)+'.',{['bid-'+id]:price(x,id)},'bids')),
    n>=2&&back('Close the bidding.','price'),
    n+available.length<2&&seal(x,'chief','Clear the floor and seize the office.',{seizure:true,bids:n}))
}
export function sign(x,key){
  if(x.f['counter-sale'])return close('The public rail is still clear. Both auction hammers wait on the lectern in the Chamber.')
  if(!standing(x).chief)return
  return say(text('The first directive cuts the automatic sweep circuit; the second buys off the night shift. The underground cells wither out, and Vault City keeps its grip on the water.',
    'Sign this order, and human labor can still be bought here.'),
    free(x)&&seal(x,'chief','Sign beside Lindqvist as co-director.',{beside:true}),
    seal(x,'chief','Replace her and sign for the director’s office yourself.',{beside:false}),
    x.t.fullBroker&&act('Call an auction for the council seats right on the Chamber floor.',{'counter-sale':true,stairs:true},'sale'),exit())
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
    t.marta_exile=!t.martaDead&&!t.martaSold&&alive(s,'cook')
    for(const id of ['jora','kess'])if(!x.dead(id))f['left-'+id]='director'
    t.water_monopoly=true
    t.ration_agreement=false
  }
  t.peacekeepers=f.settlement==='bell'?3:0
  if(f.settlement==='bell'&&f.sacrifice==='Sneed')t.sneedDead=true
  e.signedAt=s.clockMin
}
export const settlementScenes={pact:drivers}
