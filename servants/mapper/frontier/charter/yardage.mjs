// II · Trouble at the Den. A Writ follows delivery. A pass to operate
// the lift is not title to a person. A dispatch junction has two ends.
import {say,exit,back,close,once,earn,DAY,threeDays,choose as act,text,done} from './counter.mjs'
import {outage,announce} from '../almanac.mjs'
const fight=label=>({label,fight:true})
const started=x=>say(text('A dozen flour trucks head east out of the Den, while one westbound wagon rolls in with strapped sides, a tin roof, and a captive inside kicking at the boards.',
  '“Three days’ hire to get onto the warehouse hoist—the outfit makes you work a day on flour, a day on the lights, and a day on guard.”'),
  {label:x.low?'Work three sleeps to get on the hoist.':'Hire on at the Den warehouse. Three days.',apply:earn('den',threeDays),next:'crew'},exit('Keep moving.'))
function freight(x,key,source,id){
  const {s,t,f,d,k,low}=x
  if(!f['work-den'])return started(x)
  if(key==='crew')return close('“Offices are east past the bakery line. The boss handing out pay keeps a private Jet inhaler clipped to his belt—takes a hit every five minutes.”')
  if(id==='slice-flour')return say('The bakery sells bread by the slice, while Kellerman pays Butch’s leftover slavers by the flour sack—every pay stub is clipped to a brass shipment ring.',
    act('Follow the brass shipment tags back into Kellerman’s offices.',{'den-pattern':true},null,{note:'A matching pay receipt hangs right outside Kellerman’s office door.'}),exit())
  if(id==='chips-nail')return say(k.bottle?'A small bottle of plain water beside a narrow glass dropper.':'Two unmarked sleep-drug vials: one drops an engine driver out cold, two drop the boss who owns the engine.',
    !k.bottle&&!f['den-asleep']&&once('dose','Take the smaller sleep-drug vial.',{'den-dose':true},null,{issue:'bottle'}),exit())
  if(id==='docket-case'){
    if(d.kellerman||f['den-asleep'])return close('A flat crack runs across Kellerman’s inhaler case—completely empty now.')
    return say('Kellerman’s private Jet case. The tiny brass stud on the side twists to unscrew the canister cover.',
      k.bottle&&act('Spike Kellerman’s Jet inhaler with the sleepy dose.',{'den-asleep':true,'den-open':true,'den-way':'case'},null,{tokens:{bottle:-1},note:'One wheeze, one loud snore—Kellerman’s out cold and the yard stands open.'}),
      exit('Snap the case shut.'))
  }
  if(id==='wharf-roll'||id==='docket-press'){
    if(k['ash-order'])return close('The brass payroll ring is gone, leaving only a clean circle in the flour dust.')
    return say('An incineration order signed by Sierra Escrow: burn the warehouse and all remaining cargo. The bonded laborers are listed by number—and the slaver ordered to torch it is listed as #1.',
      once('burn','Take the burn-order payroll ring.',{'den-ring':true},null,{issue:'ash-order'}),exit())
  }
  if(id==='butch-hand')return say(f['den-way']==='order'?'“Fine—I’ll make my mark on this resignation myself, with a match.”':'“Keep your hands where I can see them. Nobody earns overtime snooping in this yard.”',
    k['ash-order']&&!f['den-open']&&act(low?'Look! You’re number one on the burn list!':'Show him Sierra Escrow’s burn order—his last job is #1 on the disposal list.',{'den-open':true,'den-way':'order'},null,{note:'He tosses you his gate keys. “If anyone asks, tell them you killed me.”'}),
    !f['den-open']&&fight('Fight him for the keys.'),exit())
  if(id==='kellerman'||id==='wharf-call'){
    const can=!d.kellerman&&!f['den-asleep']&&!d['m-oren']&&f['m-lease']==='hidden'&&!f['m-caught']
    return say(text(id==='kellerman'?'“I can vouch for the flour—it’s the “bread” locked out back you don’t want to poke your nose into.”':
      'A bolted crane instruction plate showing how to swing the warehouse hook through the rear gate.',
      f['den-open']?'The warehouse clock stands stopped—the rear pen is unlocked.':'The freight loaders want to know who has a hoist ticket for the crane.'),
      can&&back('I have a location full of Modoc runaways to sell you.','price-oren'),
      !k['purchased-day']&&!f['den-open']&&s.caps>=6&&once('punch','Buy a hoist ticket off one of the loaders. ($6)',{'den-crane':true},null,{issue:'purchased-day',caps:-6}),
      id==='kellerman'&&fight('Take the warehouse yard by force.'),exit())
  }
  if(id==='taskmaster')return say('“Drop the guard watching the hoist arm and the rest of the crew goes straight to sleep.”',
    fight('Start with the taskmaster.'),exit('Look up.'))
  return close(text(d.kellerman?'A stale loaf sits on the scale arm—nobody came to collect Kellerman’s share.':'“The baker sells it by the loaf, Kellerman calls it charity, and the drivers bet on who escapes.”',
    f['den-open']?'The rear security grate stands open behind the warehouse.':'Check the east offices, the north night desk, or the crane loft overlooking the yard.'))
}
function front(x,key,src,id){
  if(key==='price-oren'){
    if(x.d.kellerman||x.d['m-oren']||x.f['m-lease']!=='hidden'||x.f['m-caught']||x.f['den-asleep'])return close('No sale.')
    return say('“We’ll match Oren’s hideout against the driver’s count—you get your Broker Writ the moment we haul them in.” (Oren’s shelter will be emptied; cannot be undone.)',
      once('creek-haul','Sell Oren’s coordinates and wait for the slaver truck.',{'den-sold-oren':true,'m-lease':'sold','m-closed':true},
        null,{issue:'writ',caps:90,minutes:120,standing:{modoc:-17}}),exit('Forget it—the shelter was empty.'))
  }
  return freight(x,key,src,id)
}
function bread({k,f,s,low},key,src,id){
  if(id==='slice-lift')return close(f['den-back']?'A pull-string loop sits in the hatch—the lock pins now open from both sides.':'A narrow iron pass-through smelling of hot frying oil from the bakery.')
  if(id==='arcs-race')return say('The mechanical horse-race box ticks once per horse—except one lame horse ticks twice.',!f.winner&&s.caps>=1&&
    once('racer','Bet one cap on the horse with the limp.',{winner:true},null,{caps:-1,note:'It somehow finishes both first and second—house pays nothing on a dead heat.'}),exit())
  return say(text('“Free bread? You can have the burnt heel that dropped on the floor—I sell the rest.”',
    !f['den-back']?'“If the prisoners squeeze under the back fence, I can hide them as far as the bakery—I just can’t pull the hatch pin from this side.”':'“Leave it open.”'),
    !f.slice&&once('heel','Take the bread heel.',{slice:true},null,{issue:'short-slice'}),
    s.caps>=4&&!f['bought-bread']&&act(low?'Four caps—feed the night crew.':'Buy a hot meal for the trapped night crew. ($4)',{'bought-bread':true},null,{caps:-4,note:'The baker slides hot loaves straight over the fence.'}),exit())
}
function hoist(x,key,src,id){
  const {f,k,s,d,low,skill,stat}=x
  if(!f['work-den'])return started(x)
  if(f['den-open'])return close('The heavy security shutter is rolled all the way up—the prisoner holding pen lies just behind the warehouse.')
  const raise=(line,how,extra)=>act(line,{'den-open':true,'den-way':how},null,{note:'The rear shutter rises, opening the passage behind the offices.',...extra})
  if(id==='brand-latch')return say('A spring-loaded gate latch swept by a yard spotlight every eight seconds.',
    d.taskmaster&&raise('Pull the chain tucked under the dead taskmaster’s stool.','body'),
    d.kellerman&&d['butch-hand']&&raise('Send the late crew packing and open the gate.','fight'),
    skill('lockpick',54)&&s.bag.lockpicks&&raise('Pick the spring latch between spotlight sweeps. [Lockpick]','pick'),
    exit('Check the crane loft instead.'))
  if(id==='pulley-crane')return say('A recessed crane mount with a ticket slot—the warehouse rents hoist access by the hour.',
    k['purchased-day']&&raise('Fit the hoist ticket and swing the crane hook through the locked gate.','crane',{tokens:{'purchased-day':-1}}),
    (stat('strength',6)||skill('repair',40)||s.bag.wrench)&&raise('Crank the hoist arm manually to pop the gate staple loose.','pin'),
    exit('Check the floodlight switch instead.'))
  return say('The yard spotlight’s dead-man switch is worn shiny, labeled DOWN beside two lightning bolts—heavy boots pace right underneath.',
    skill('traps',35)&&raise('Short the lighting relay right after the next sweep. [Traps]','lights'),
    raise('Slam the live switch down and take the electrical flash. (Lose 4 HP)','flash',{harm:4}),
    exit('Leave the yard lights alone.'))
}
function splice(x,key){
  if(!x.f['work-den'])return started(x)
  if(x.r.relays.den||x.f['den-cut'])return close('The test button clicks dead—the dispatch line out on the highway is cut too.')
  return say('This wire shares a fuse with Sierra Escrow’s highway relay—splicing them shorts both ends, delaying Escrow’s schedule up to three days (without opening the prisoner pen).',
    act('Splice the dispatch wires together to short the relay.',{'den-cut':true},'done'),exit())
}
function yard(x,key,src,id){
  const {f,s,d,k,here,t,skill}=x
  if(id==='flue-scoot')return say('A narrow coal chute—just wide enough for one flour sack or two thin runners.',
    !f['den-back']&&act('Pull the locking pin to open the bakery escape chute.',{'den-back':true}),exit())
  if(id==='cages-cut')return say('Fresh boot scuffs mark the dirt right beneath the rear chain-link fence.',
    !f['den-drain']&&act('Pry open the storm drain cover beneath the fence.',{'den-drain':true}),exit())
  if(here==='bex'&&!s.companion?.waitingZone&&!f['strap-seen']&&!t.trixBetrayed){
    if(f['den-end']&&id!=='brand-cot')return close('Trix is standing quietly over the watchman’s bunk.')
    if(!f['den-end']&&id==='brand-cot')return close('Wrong end of the leather strap—Trix is staring anxiously toward the holding pens.')
    const free=crew(x)
    return say(f['den-end']||!free?'Trix holds the branded leather strap up to the light. “See that slanted iron tooth? That’s his mark—the rest of our crew got shipped to Redding’s ore rollers.”':
      'Trix already slipped the iron collar off one driver. “I know you told me to wait, but he was choking.” A slanted brand mark scars the strap.',
      act(f['den-end']?'Let Trix light the warning signal for the families. (1 day)':'Hold the yard while Trix frees them—gives up the quiet escape. (1 day)',{'strap-seen':true,'den-held':true},'seen',{minutes:DAY,issue:'strap'}),
      !f['den-end']&&act('Tell them to run—Leave the yard under fire. (1 day, lose 5 HP)',{'strap-seen':true,'den-flight':true},'seen',{minutes:DAY,issue:'strap',harm:5}),exit('Duck for cover.'))
  }
  if(id==='brand-cot')return close('The scorched leather strap on the cot matches the torn brand hanging off the ash bucket.')
  if(f['den-end'])return close(f['den-free']?'The foreman has to line up his own boots just to have something left to count.':'Hot sealing wax drips from the crossbar—both branding irons are still warm.')
  const willing=!d.kellerman&&!f['den-asleep']&&!f['den-held']
  const count=crew(x)
  return say(text('“You know what a human being’s worth here? Nothing—they hang us off the same meat hook as flour.”',
    count===2?'Two captive caravan drivers remain locked in this pen.':count?'Only one injured driver left in the pen.':'Nobody left alive in the cages.',
    willing?'Kellerman pays cash on delivery—plus a Broker Writ, cheap gun hands, and access to the Shark Club (costs allies and reputation).':''),
    count&&once('freight-yard','Let them out and throw the hoist hook aside.',{'den-end':'free','den-free':true},null,
      done('den','free',{xp:105,note:'The bounty packs scatter as a freed driver tears down your wanted poster. Dispatch lamps still run on a separate circuit.'})),
    count&&willing&&once('freight-yard','Hand the drivers over to Red Kellerman and take the Broker Writ.',{'den-end':'sold','den-sale':true},null,
      done('den','sold',{caps:120,issue:'writ'})),
    !count&&once('freight-yard','Cut the collars down off the rail.',{'den-end':'empty'},null,done('den','empty')),exit())
}
const crew=x=>['brand-left','brand-right'].filter(n=>!x.d[n]).length
function bounty(x,key){
  const {d,k,e,f,t}=x
  if(f['den-twice'])return close('A bounty spotter in a white apron watched the alley before shots fired—he knows your face now.')
  if(f['den-price'])return say('The paymaster holds his thumb right over the date—a rival bounty broker already made an offer on the exact same death certificate.',
    k.carbon&&once('second-life','Send both rival buyers to the same alley and watch from the roof chute.',{'den-twice':true},'shot',
      {caps:35,note:'Gunfire erupts from two opposite windows—and a man in a white apron glances straight up at you.'}),exit('Leave it settled.'))
  return say('“Bounty pays dead on delivery—says so right on the carbon.”',k.carbon&&once('claim-life','Present your own carbon death certificate and collect the bounty once.',{'den-price':true},'double',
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
