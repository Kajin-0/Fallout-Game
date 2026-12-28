// II · Trouble at the Den. A Writ follows delivery. A pass to operate
// the lift is not title to a person. A dispatch junction has two ends.
import {say,exit,back,close,once,earn,DAY,threeDays,choose as act,text,done} from './counter.mjs'
import {outage,announce} from '../almanac.mjs'
const fight=label=>({label,fight:true})
const started=x=>say(text('There’s a dozen flour trucks going east and one headed west. The westbound one has straps and a tin roof, and a man inside trying to kick it off.',
  '“Three days to get on the hoist. Old outfit wants a day on each job. Flour, lights, teeth.”'),
  {label:x.low?'Three sleeps. I pull.':'Hire on at the warehouse. Three days.',apply:earn('den',threeDays),next:'crew'},exit('Keep going.'))
function freight(x,key,source,id){
  const {s,t,f,d,k,low}=x
  if(!f['work-den'])return started(x)
  if(key==='crew')return close('“Offices east past the bread line. The man who gives out the pay has a little tin on his belt. He likes to breathe out of it.”')
  if(id==='slice-flour')return say('The bakery sells bread by the slice. Kellerman pays what’s left of Butch’s outfit by the sack. There’s a brass ring on every pay stub.',
    act('Follow the brass shipments into the offices.',{'den-pattern':true},null,{note:'A second receipt hangs on the pay ring outside the boss’s door.'}),exit())
  if(id==='chips-nail')return say(k.bottle?'A little bottle of plain water and a smaller dropper.':'Private measures. One puts an engine driver to sleep. Two are for the man who owns the engine.',
    !k.bottle&&!f['den-asleep']&&once('dose','Take the smaller one.',{'den-dose':true},null,{issue:'bottle'}),exit())
  if(id==='docket-case'){
    if(d.kellerman||f['den-asleep'])return close('A flat crack across the case. Nothing in it now.')
    return say('His private Jet. The dot on the side turns to unscrew the cover.',
      k.bottle&&act('Put the sleepy measure in here.',{'den-asleep':true,'den-open':true,'den-way':'case'},null,{tokens:{bottle:-1},note:'A wheeze. One loud snore. No early shift.'}),
      exit('Close the case.'))
  }
  if(id==='wharf-roll'||id==='docket-press'){
    if(k['ash-order'])return close('The ring’s off. A clean circle in the flour.')
    return say('A burn order from Sierra Escrow. Warehouse and contents. The laborers are numbered. The man who has to carry it out is number one.',
      once('burn','Take the payroll ring.',{'den-ring':true},null,{issue:'ash-order'}),exit())
  }
  if(id==='butch-hand')return say(f['den-way']==='order'?'“I’ll make my mark right here. With a match.”':'“Hands where I can see them. Nobody gets overtime in the yard.”',
    k['ash-order']&&!f['den-open']&&act(low?'Number one. You.':'Here’s your last job. Find yourself on the list.',{'den-open':true,'den-way':'order'},null,{note:'He hands over his keys. “If they ask, tell them you killed me.”'}),
    !f['den-open']&&fight('Find out what he’s carrying.'),exit())
  if(id==='kellerman'||id==='wharf-call'){
    const can=!d.kellerman&&!f['den-asleep']&&!d['m-oren']&&f['m-lease']==='hidden'&&!f['m-caught']
    return say(text(id==='kellerman'?'“I’m good for the flour. It’s the bread you got to worry about.”':
      'A stamped plate. Underneath, a drawing of a hook and the right way to use it.',
      f['den-open']?'The warehouse clock has stopped.':'The freight hands want to know who’s working the crane.'),
      can&&back('I have a location in Modoc.','price-oren'),
      !k['purchased-day']&&!f['den-open']&&s.caps>=6&&once('punch','Buy a hoist ticket off a loader. $6.',{'den-crane':true},null,{issue:'purchased-day',caps:-6}),
      id==='kellerman'&&fight('Try to take the yard.'),exit())
  }
  if(id==='taskmaster')return say('“Get rid of the one watching the arm. The rest go sleep.”',
    fight('Start with him.'),exit('Look up.'))
  return close(text(d.kellerman?'A loaf on the weight arm. Nobody came to collect it.':'“The baker sells it all. The boss calls it a gift. The drivers in the yard call it a bet.”',
    f['den-open']?'The screen’s open at the back of the warehouse.':'Try the east offices. The night desk is north. The loft faces the yard.'))
}
function front(x,key,src,id){
  if(key==='price-oren'){
    if(x.d.kellerman||x.d['m-oren']||x.f['m-lease']!=='hidden'||x.f['m-caught']||x.f['den-asleep'])return close('No sale.')
    return say('“You’ll check the house against the driver’s receipt. You get the paper when I get the people.” Oren’s shelter will be empty. No second sale.',
      once('creek-haul','Give him the coordinates. Wait for the driver.',{'den-sold-oren':true,'m-lease':'sold','m-closed':true},
        null,{issue:'writ',caps:90,minutes:120,standing:{modoc:-17}}),exit('The house was empty.'))
  }
  return freight(x,key,src,id)
}
function bread({k,f,s,low},key,src,id){
  if(id==='slice-lift')return close(f['den-back']?'A loop in the string. The pins turn both ways.':'A little iron gate. A smell of hot oil coming from the far end.')
  if(id==='arcs-race')return say('The speaker ticks once per horse. One horse ticks twice.',!f.winner&&s.caps>=1&&
    once('racer','Put a dollar on the one with the limp.',{winner:true},null,{caps:-1,note:'It comes in first and second. No pay on a dead heat.'}),exit())
  return say(text('“Bread? You can have the part that fell off. I sell the rest.”',
    !f['den-back']?'“If they get out under the fence I can take them as far as the bakery. I can’t take that pin out from here.”':'“Leave it open.”'),
    !f.slice&&once('heel','Take the heel.',{slice:true},null,{issue:'short-slice'}),
    s.caps>=4&&!f['bought-bread']&&act(low?'Four. Eat.':'Buy a meal for the night crew. $4.',{'bought-bread':true},null,{caps:-4,note:'They pass it over the fence.'}),exit())
}
function hoist(x,key,src,id){
  const {f,k,s,d,low,skill,stat}=x
  if(!f['work-den'])return started(x)
  if(f['den-open'])return close('The door ran all the way back into the housing. The prisoner yard lies behind the warehouse.')
  const raise=(line,how,extra)=>act(line,{'den-open':true,'den-way':how},null,{note:'The screen is up. Through the warehouse behind the offices.',...extra})
  if(id==='brand-latch')return say('A spring-loaded lock. A light passing over the door every eight seconds.',
    d.taskmaster&&raise('Pull the chain under his stool.','body'),
    d.kellerman&&d['butch-hand']&&raise('Take the late crew off the job.','fight'),
    skill('lockpick',54)&&s.bag.lockpicks&&raise('Catch the spring between sweeps. [Lockpick]','pick'),
    exit('Check the loft.'))
  if(id==='pulley-crane')return say('The floor drops a foot under the hook. A peg goes here. They lend it by the hour.',
    k['purchased-day']&&raise('Fit the ticket. Swing the hook through the gate.','crane',{tokens:{'purchased-day':-1}}),
    (stat('strength',6)||skill('repair',40)||s.bag.wrench)&&raise('Wind the arm by hand. Pop the staple.','pin'),
    exit('Look at the lights.'))
  return say('The dead-man switch is worn smooth. The cover says DOWN beside a pair of wings. You can hear a boot moving below.',
    skill('traps',35)&&raise('Short the relay after the next pass. [Traps]','lights'),
    raise('Put the handle down. Take the flash. Lose 4 HP.','flash',{harm:4}),
    exit('Leave the lights on.'))
}
function splice(x,key){
  if(!x.f['work-den'])return started(x)
  if(x.r.relays.den||x.f['den-cut'])return close('A little click on the test button. The end on the road is just as dead.')
  return say('It goes through the same fuse as the pole on the flats. You can kill both ends here. Three days of insurance delay at most. Nothing opens in the prisoner yard.',
    act('Splice the dispatch pair together.',{'den-cut':true},'done'),exit())
}
function yard(x,key,src,id){
  const {f,s,d,k,here,t,skill}=x
  if(id==='flue-scoot')return say('Room for one sack or two thin men.',
    !f['den-back']&&act('Turn the pin. Open the bakery end.',{'den-back':true}),exit())
  if(id==='cages-cut')return say('There’s a bootprint on the underside of the fence.',
    !f['den-drain']&&act('Pry up the drain cover.',{'den-drain':true}),exit())
  if(here==='bex'&&!s.companion?.waitingZone&&!f['strap-seen']&&!t.trixBetrayed){
    if(f['den-end']&&id!=='brand-cot')return close('Trix is standing over the watchman’s bunk.')
    if(!f['den-end']&&id==='brand-cot')return close('It’s the wrong end of the strap. Trix is looking toward the cages.')
    const free=crew(x)
    return say(f['den-end']||!free?'Trix turns the strap under the light. “That slanted tooth. That’s his. The rest of them went to the rollers.”':
      'Trix has already got one driver out of the collar. “You told me not to. He was choking.” The brand on the strap has a slanted tooth.',
      act(f['den-end']?'Let them light the signal for the families. One day.':'Hold the yard for Trix. Give up the quiet way out. One day.',{'strap-seen':true,'den-held':true},'seen',{minutes:DAY,issue:'strap'}),
      !f['den-end']&&act('Tell them to hurry. Leave the yard under fire. One day.',{'strap-seen':true,'den-flight':true},'seen',{minutes:DAY,issue:'strap',harm:5}),exit('Get cover.'))
  }
  if(id==='brand-cot')return close('The burnt end of the strap matches a torn one on the ash bucket.')
  if(f['den-end'])return close(f['den-free']?'The foreman has to line up his shoes to count anything now.':'Wax on the crossbar. The brand at each end is still hot.')
  const willing=!d.kellerman&&!f['den-asleep']&&!f['den-held']
  const count=crew(x)
  return say(text('“Do you know how much a man weighs? Neither do they. They just hang us from the same hook.”',
    count===2?'Two drivers left in this pen.':count?'Only one hand to bandage.':'There’s nobody left to buy.',
    willing?'Kellerman pays on delivery. A Writ, cheap gun hands and a door into the Shark. You’ll lose people over this.':''),
    count&&once('freight-yard','Let them out. Turn over the hook.',{'den-end':'free','den-free':true},null,
      done('den','free',{xp:105,note:'The packs break up. A driver tears your poster down. The dispatch lamps are on their own wire.'})),
    count&&willing&&once('freight-yard','Hand the drivers over to Red. Take the Writ.',{'den-end':'sold','den-sale':true},null,
      done('den','sold',{caps:120,issue:'writ'})),
    !count&&once('freight-yard','Cut the collars off the rail.',{'den-end':'empty'},null,done('den','empty')),exit())
}
const crew=x=>['brand-left','brand-right'].filter(n=>!x.d[n]).length
function bounty(x,key){
  const {d,k,e,f,t}=x
  if(f['den-twice'])return close('A man in a white apron was there before the shooting started. He knows your face.')
  if(f['den-price'])return say('The paymaster’s thumb is right over the date. Someone else has already made an offer on the same corpse.',
    k.carbon&&once('second-life','Send both buyers to the same alley. Watch from the chute.',{'den-twice':true},'shot',
      {caps:35,note:'Gunfire from two windows. A man in a white apron looks straight up at you.'}),exit('Leave it paid.'))
  return say('“Dead on delivery. Says so right here.”',k.carbon&&once('claim-life','Present your own carbon. Collect once.',{'den-price':true},'double',
    {caps:Math.min(e.bounty||55,500)}),exit())
}
const bind=(ids,fn)=>Object.fromEntries(ids.split(' ').map(id=>[id,fn]))
export const outfit={
  ...bind('den-hook dray slice-flour chips-nail docket-case wharf-roll docket-press butch-hand taskmaster kellerman wharf-call',front),
  ...bind('miller slice-lift arcs-race',bread),
  ...bind('brand-latch pulley-crane pulley-hand',hoist),
  ...bind('brand-cot cages-cut flue-scoot cages-note cages-cask brand-left brand-right',yard),
  ...bind('croupier locator sevens-desk',bounty),'docket-screen':splice
}
export function warehouse(x,delta,sale){
  const {f,k,r,s,t,v,e,api}=x
  f['den-penned']=!!(f['den-open']&&!f['den-end'])
  if(delta['den-cut'])outage(r,s.clockMin,'den')
  if(r.relays.den)t.den_wire_cut=true
  if(delta['den-end']){
    t.den_kellerman_resolved=f['den-end']
    t.den_crew_count=crew(x)
  }
  if(delta['den-free']){
    e.packsQuiet=true
    api.karma?.(6)
    announce(r,s.clockMin,'The Den · The trackers have lost their pay. Local warrants still stand.')
  }
  if(delta['den-sale']||delta['den-sold-oren']){
    sale(x)
    e.cheapGuns=true
    t.warehouse_guns=true
    if(delta['den-sale']){
      if(x.here==='bex')api.partyWitness?.('sale')
      t.trixBetrayed=true
    }
    if(delta['den-sold-oren']){
      t.oren_status='sold'
      t.modoc_leased_freed=false
      delete e['aid-modoc']
    }
  }
  if(delta['den-twice']){
    e.wanted=true
    e.packsQuiet=false
    e.sawFace=true
  }
  if(delta['strap-seen'])t.trix_strap=true
}
