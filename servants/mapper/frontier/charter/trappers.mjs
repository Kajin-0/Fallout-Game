// One search, paid when a party sets out. Finding the bath, sighting a
// print, buying ordinary gear or exploring the high ground costs no job.
import {say,back,exit,choose as act,once,done,text,close,earn,threeDays} from './counter.mjs'
import {outage,announce} from '../almanac.mjs'
import {recordShift} from '../winter.mjs'
const start=x=>say(text('Two local trappers propped their traps up by the fence and vanished—nobody quits mid-season unless pelt prices just hit rock bottom.',
  'Their socks are still drying at the inn, and their boot tracks head north past the pasture. They were hunting for a warm cavern to hide winter corn.'),
  {label:x.low?'Go look for them. Three sleeps.':'Organize a search line and freight sling. Three days.',apply:earn('klamath',threeDays),next:'north'},
  exit('I’m just here to trade.'))
function markers(x,key,source,id){
  const {f,k,d,low,t}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-safe']&&(id==='lookout'||id==='stooks-grain-sieve'))return bargain(x,key)
  if(f['k-over'])return close(t.klamath_cache_blown?'One blinding flash tore through the hillside below the road—the bathhouse kettles haven’t boiled since.':
    'Two pairs of wool socks dry by the stove; for a moment, Klamath smells like a proper trapping town again.')
  if(key==='north')return close('Take the high trail north from the pasture. A steam-fitter’s key at the baths could still unlock the service unit, and the west trap lines carry rubber boots.')
  if(id==='flats-shed-split')return say('Two wooden tally sticks notched on opposite edges—the buyers double-charged each other for the exact same grain load.',
    !f['k-sticks']&&act('Line both tally sticks up and memorize the real count.',{'k-sticks':true}),exit())
  if(id==='stooks-grain-sieve')return close('One grain column goes to the spring hunt, the other down the south road—worn grooves show the trappers once claimed both.')
  if(id==='stooks-water'||id==='pegs-tap')return close('Shut the gate on the other side and the bath water turns scalding, with a sharp bite of lye—the back shaft shares pipes with the hot springs.')
  if(id==='klamath-shelter-pack')return close('Two empty pack hooks—trappers along the west line still sell heavy rubber boots.')
  return say(text(f['k-safe']?'The first sacks coming up the chute are stained black outside, packed with good yellow corn inside.':
      'One set of boot tracks leads straight into the steam cave; another comes out and heads back in dragging a long pole.',
    'The local kids call it the Alpha—a massive old golden gecko whose left toe prints are wider than your boot.',
    f['k-in']?'A rescue bell-rope hangs inside, and someone is hammering urgently on the pipes.':'The Buckners and Duntons haven’t spoken since they agreed to padlock both halves of the back shaft.'),
    !k['black-maize']&&once('cob','Pick the charred grain kernels out of the tracks.',{'k-found':true},null,{issue:'black-maize'}),exit())
}
function bath(x,key,src,id){
  const {f,k,skill,s,d}=x
  if(id==='bath-boots')return say(f.clogs?'Only half a rotten tire left in the bin.':'One solid pair of rubber boots sits under the counter—a claim ticket tucked in each heel, and neither owner came back.',
    !f.clogs&&s.caps>=10&&once('work-boots','Buy out both claim tickets for the boots. ($10)',{clogs:true},null,{caps:-10,bag:{rubberBoots:1}}),exit())
  if(id==='bath-gear')return say('A heavy three-sided maintenance key rattles at the bottom of the toolbox.',
    !k['handy-key']&&once('handy-key','Take the steam fitter’s key.',{'k-key':true},null,{issue:'handy-key'}),exit())
  if(!f['work-klamath'])return start(x)
  const buck=id==='k-owner'
  const other=buck?'k-stock':'k-owner'
  const claim=buck?'k-steam':'k-stock'
  if(f[claim])return close(f['k-stock']&&f['k-steam']?'“Both padlocks are cleared—take the stock chute at the west end of the pasture.”':
    '“My padlock’s open. Good luck talking the other family around.”')
  if(d[other]&&!f[buck?'k-stock':'k-steam'])return close('“Short one key, friend—looks like you’ll have to try the front tunnel.”')
  const persuade=(line,how,extra)=>act(line,{[claim]:how},'latch',extra)
  return say(text(buck?'“The Duntons ran our bathhouse runoff under their brahmin barn—sure they got warm milk, and now our tubs taste like it too.”':
    '“We fixed that well, and the Buckners thanked us with a free bath. Our hands’ll need another scrub just to get this water off.”',
    '“We each hold one padlock key to the back shaft—and neither of us is asking the other first.”'),
    f['k-sticks']&&persuade('Your pelt load went across the scales twice—call the feud even.','count'),
    skill('speech',38)&&persuade('Split chute duty between both families—no old debt to settle.','shift'),
    k['black-maize']&&persuade('Look at these charred kernels—rats don’t leave black roots. Both families are drinking that cave runoff.','cob'),
    exit('Leave the shaft chained shut.'))
}
function stock(x){
  const {f}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-back'])return close('Two padlocks, one chain—the unlocked chute drops right into the lower hot spring.')
  return say('BUCKNER stamped on one padlock, DUNTON on the other. '+(f['k-steam']?'The Buckner bath lock hangs open. ':'')+
    (f['k-stock']?'The Dunton drover lock is unlocked.':'The Dunton stock lock still holds.'),
    f['k-stock']&&f['k-steam']&&act('Undo the chain. Borrow the back shaft.',{'k-back':true,'k-in':'shaft'}),exit())
}
function acid(x,key,source,id){
  const {s,f,k,skill,low}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-in'])return close(f['k-in']==='handy'?'The Mr. Handy whistles cheerfully, still chasing the gecko down a side bend.':
    'The lower drainage grate has been forced open from the far side.')
  if(id==='slough-hand'||id==='wart-plate'){
    const fix=(choice,how)=>act(choice,{'k-in':'handy','k-fix':how},'rush')
    return say('The high-pressure steam pipe hammers against its iron hangers. The old Mr. Handy custodian has a wrench ready, waiting for a three-sided key under its service hatch.',
      k['handy-key']&&fix('Fit the bathhouse key and order the Mr. Handy to vent the steam.','key'),
      skill('repair',41)&&fix('Bypass the hatch lock and charge the pressure line. [Repair]','repair'),
      skill('science',47)&&fix('Trigger a full sanitation purge on the gecko’s roost. [Science]','code'),exit('Leave the steam line dry.'))
  }
  if(id==='wart-throat')return close('Two heavy thumps and a ragged drag—the Alpha golden gecko is still alive in there. Watch its crippled foot.')
  const ok=s.bag.rubberBoots
  return say(text('A shimmering golden stream of lye runoff coils over bleached bones while two trapped men pound on pipes from the far side.',
    ok?'Your rubber boots will hold up against the caustic runoff long enough to cross.':'Without rubber boots, the lye will chew straight through your shoes.',
    'The Alpha gecko favors one bad leg, though its jaws look sharp enough.'),
    ok&&skill('sneak',33)&&act('Step carefully in its tracks and slip past while it turns. [Sneak]',{'k-in':'prints'}),
    ok&&s.bag.meatJerky&&act('Toss it a strip of jerky and wade past through the steam.',{'k-in':'jerky'},null,{bag:{meatJerky:-1}}),
    ok&&act(low?'Put the big boots on and run! (Lose 7 HP)':'Circle wide of its claws and push through the bite. (Lose 7 HP)',{'k-in':'teeth'},null,{harm:7}),
    exit('Back off.'))
}
function grain(x,key,src,id){
  const {f,k,t}=x
  if(f['k-burn'])return close('The grain auger has seized solid; blackened syrup like burnt sugar drips through the grate.')
  if(f['k-home'])return close('Four wet handprints smear the rock ledge, a rescue rope coiled beside them for the next climber.')
  if(id==='k-cold'||id==='k-warm')return close(text(id==='k-warm'?'“Tell both families the pelts are mine—and let ’em keep paying the taxes.”':
    '“We rationed ourselves to eating every other day so it’d stretch—then we saw how much corn was really stored down here.”',
    '“That powder fuse on the other side runs right past us. Haul us up on the rope—or get the grain moving—before anyone touches it.”'))
  if(f['k-safe'])return bargain(x,key)
  if(!f['k-screw'])return say('The grain auger sits suspended in its own dry shaft a foot above the corn bin, clattering loudly up the chute whenever you crank the handle.',
    id==='auger-screw'&&act('Ease the winch brake and lower the auger into the corn.',{'k-screw':true},null,{note:'Yellow corn pours up the chute, though it still needs a night guard.'}),exit())
  if(id!=='auger-watch')return close('The auger clatters steadily, though nobody is stationed at the hopper yet—the tally mark sits beside the day bell.')
  return say('“We’ll guard the hopper—27.5 tonnes moving up, four sacks out of every five reaching the other end. Even the cave rats figured out how to ride a sling.”',
    once('maize','Post the trappers’ guards and open the freight ledger.',{'k-safe':true},'book',{xp:85}),exit('Hold the grain for now.'))
}
function bargain(x,key){
  const {t,f}=x
  const asked=t.modoc_freight==='trappers'&&t.modoc_seed_corn==='split'&&!t.modoc_forced
  return say(text('The weigh receipt lists 22 tonnes dry—four for the regional winter pool, eighteen reserved for the trappers’ spring return.',
    t.klamath_spring_diverted?'“We’ll be chewing boot leather before the first spring catch.”':
      asked?'Modoc’s requisition order claims both shares—somebody chalked the count of hungry mouths straight onto the jar.':
      t.modoc_freight==='cass'?'Cass’s valley freight is making up the difference.':'“If Modoc splits its barn grain, an order from there can claim the rest—just don’t ask us twice.”',
    !f['k-over']?'The rescue rope and demolition relay sit right beside the powder magazine.':''),asked&&!t.klamath_spring_diverted&&
    act('Press the trappers and requisition the spring row too—leaving them bare for first catch.',{'k-lean':true},'taken'),exit('Leave their spring share intact.'))
}
function rope(x,key,src,id){
  const {t,f,d}=x
  if(f['k-over'])return close(f['k-burn']?'The iron chute is still too hot to touch.':'The safety catch is knotted safely into one of the empty slings.')
  const two=['k-cold','k-warm'].filter(k=>!d[k]).length
  if(id==='fume-lock')return close('Both the grain auger and the powder train pass through the same bulkhead. Hauling up the rescue sling jams the blast damper—though any grain already under guard stays safe either way.')
  if(key==='arm')return say(text('Detonating the arms cache buys four extra winter days if the claim is open, and wrecks one Vault City relay.',
    f['k-safe']?'Your grain load is already safely under guard.':'Warning: every sack of grain down here will burn.',
    two?'Warning: the trapped men still hanging in the slings will die.':''),once('spring-end','Light the fuse and slam the blast damper.',{'k-over':true,'k-burn':true},
      null,done('klamath',f['k-safe']?'cold':'burned',{xp:50})),exit('Back away.'))
  if(id==='fume-charge')return say('A brass thumbwheel wired for a secondary primer fuse—bone-dry all the way down.',
    back('Check the primer fuse.','arm'),exit())
  return say(text(two===2?'Two exhausted trappers dangle below on a single frayed rope.':two?'One rescue sling is still moving below.':'Nothing moves down the shaft.',
    'Haul the men up now—leaving the arms cache and relay intact.'),
    f['k-safe']&&two&&once('spring-end','Haul up the rescue slings and leave the weapons cache intact.',{'k-over':true,'k-home':two},null,done('klamath','home',{xp:50})),
    exit(f['k-safe']?'Leave them hanging for now.':'Post a guard on the grain first.'))
}
export const trapping={
  peltry:markers,lookout:markers,'klamath-buck':markers,'klamath-shelter-pack':markers,
  'pegs-tap':markers,'stooks-water':markers,'stooks-grain-sieve':markers,'flats-shed-split':markers,
  'bath-boots':bath,'bath-gear':bath,'k-owner':bath,'k-stock':bath,'stooks-lid':stock,
  'wart-plate':acid,'wart-throat':acid,'slough-hand':acid,'slough-bridge':acid,
  'auger-screw':grain,'auger-watch':grain,'k-cold':grain,'k-warm':grain,
  'fume-lock':rope,'fume-rope':rope,'fume-charge':rope
}
export function upper(x,delta){
  const {r,t,f,v,s}=x
  f['k-enter']=!!f['k-in']
  f['k-trapped']=!!(f['k-in']&&!f['k-over'])
  if(delta['k-safe']){
    t.klamath_grain_recovered=true
    announce(r,s.clockMin,'Auger staffed · Klamath books 27.5 tonnes gross, including the spring row.')
  }
  if(delta['k-burn']){
    t.klamath_cache_blown=true
    outage(r,s.clockMin,'klamath')
  }
  if(delta['k-over'])t.trappers_returned=f['k-home']||0
  if(delta['k-lean'])t.klamath_spring_diverted=true
  if(delta['k-safe']||delta['k-lean'])recordShift(r,t,s.clockMin)
}
