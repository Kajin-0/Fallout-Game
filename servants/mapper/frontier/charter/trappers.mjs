// One search, paid when a party sets out. Finding the bath, sighting a
// print, buying ordinary gear or exploring the high ground costs no job.
import {say,back,exit,choose as act,once,done,text,close,earn,threeDays} from './counter.mjs'
import {outage,announce} from '../almanac.mjs'
import {recordShift} from '../winter.mjs'
const start=x=>say(text('Two men stood their traps up and walked off. No one does that. Except if the price of a pelt just went through the floor.',
  'Their socks are at the inn. Their tracks go north of the pasture. They were looking for a place with heat under the corn.'),
  {label:x.low?'Go look. Three sleeps.':'Lay out a search line and a freight sling. Three days.',apply:earn('klamath',threeDays),next:'north'},
  exit('I’m here to trade.'))
function markers(x,key,source,id){
  const {f,k,d,low,t}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-safe']&&(id==='lookout'||id==='stooks-grain-sieve'))return bargain(x,key)
  if(f['k-over'])return close(t.klamath_cache_blown?'One bright flash below the road. The kettles haven’t boiled since.':
    'Two pairs of socks dry by the stove. For a minute it smells like a trapping town again.')
  if(key==='north')return close('From the pasture take the high path. A steam fitter’s key at the baths might still turn the service arm. Rubber boots at the trap lines.')
  if(id==='flats-shed-split')return say('Two tally sticks scored on opposite edges. The buyers charged each other for the same load.',
    !f['k-sticks']&&act('Lay them end to end. Remember the count.',{'k-sticks':true}),exit())
  if(id==='stooks-grain-sieve')return close('One lot to the spring hunt. One to the south road. The old grooves say that once the trappers took both.')
  if(id==='stooks-water'||id==='pegs-tap')return close('The water gets hotter if you shut the gate on the other side. A sting of lye. The back shaft and the hot springs run together.')
  if(id==='klamath-shelter-pack')return close('Two empty hooks. The trappers on the west line still sell rubber boots.')
  return say(text(f['k-safe']?'The first sacks come up black. There is yellow maize inside.':
      'One set of tracks comes into the cave. The other comes out and goes back in with a long stick.',
    'The girls call it the Alpha. An old golden gecko. The toe on its left foot is wider than the sole of your shoe.',
    f['k-in']?'A bell rope, and somebody knocking on the pipes.':'The owners of the two locks haven’t spoken since they agreed on the size of the padlocks.'),
    !k['black-maize']&&once('cob','Pick the kernels out of the tracks.',{'k-found':true},null,{issue:'black-maize'}),exit())
}
function bath(x,key,src,id){
  const {f,k,skill,s,d}=x
  if(id==='bath-boots')return say(f.clogs?'Only half a tire left.':'There’s one good pair underneath. A ticket in each heel. Neither customer came back.',
    !f.clogs&&s.caps>=10&&once('work-boots','Buy out both claims. $10.',{clogs:true},null,{caps:-10,bag:{rubberBoots:1}}),exit())
  if(id==='bath-gear')return say('There’s a three-sided key rattling against the bottom.',
    !k['handy-key']&&once('handy-key','Take the fitter’s key.',{'k-key':true},null,{issue:'handy-key'}),exit())
  if(!f['work-klamath'])return start(x)
  const buck=id==='k-owner'
  const other=buck?'k-stock':'k-owner'
  const claim=buck?'k-steam':'k-stock'
  if(f[claim])return close(f['k-stock']&&f['k-steam']?'“Both locks. Stock chute under the west end of the pasture.”':
    '“My half’s open. Best of luck with the other one.”')
  if(d[other]&&!f[buck?'k-stock':'k-steam'])return close('“Short one key, friend. Try the front way.”')
  const persuade=(line,how,extra)=>act(line,{[claim]:how},'latch',extra)
  return say(text(buck?'“They ran bath water under their cows. Sure they got warm milk. Now we do too.”':
    '“We fixed that well. The Buckners gave our men a free bath. They’ll need another when they finish this one.”',
    '“We both have a key to the shaft. We’re waiting for the other to ask.”'),
    f['k-sticks']&&persuade('That pelt went over the scales twice. Call it even.','count'),
    skill('speech',38)&&persuade('Both families take a shift at the chute. No account to settle.','shift'),
    k['black-maize']&&persuade('Look at these. Rats don’t leave black roots. You’re both drinking it.','cob'),
    exit('Keep the chain on.'))
}
function stock(x){
  const {f}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-back'])return close('Two locks. One chain. The hinges come out on the lower spring.')
  return say('BUCKNER across one, DUNTON under the other. '+(f['k-steam']?'The bath key turns. ':'')+
    (f['k-stock']?'The drover’s lock is open.':'The stock lock holds.'),
    f['k-stock']&&f['k-steam']&&act('Undo the chain. Borrow the back shaft.',{'k-back':true,'k-in':'shaft'}),exit())
}
function acid(x,key,source,id){
  const {s,f,k,skill,low}=x
  if(!f['work-klamath'])return start(x)
  if(f['k-in'])return close(f['k-in']==='handy'?'The custodian whistles, still chasing something around the bend.':
    'The lower grate’s been pulled open from the far side.')
  if(id==='slough-hand'||id==='wart-plate'){
    const fix=(choice,how)=>act(choice,{'k-in':'handy','k-fix':how},'rush')
    return say('The pressure line beats against its hangers. The custodial unit has a wrench ready. It needs the three-cornered fitting under the little hatch.',
      k['handy-key']&&fix('Fit the bath key. Tell the Handy to open the steam.','key'),
      skill('repair',41)&&fix('Bypass the lock and charge the pressure line. [Repair]','repair'),
      skill('science',47)&&fix('Run a sanitation cycle on the roost. [Science]','code'),exit('Leave it dry.'))
  }
  if(id==='wart-throat')return close('Two beats and a third one shuffled. The big lizard is alive. Watch the foot that drags.')
  const ok=s.bag.rubberBoots
  return say(text('There’s a gold seam in the water. It closes over a piece of bone. Two men are knocking on the far side.',
    ok?'Your boots will stand the lye for a crossing.':'Barefoot you won’t get past the first seam.',
    'The Alpha has a bad leg. Its teeth look fine.'),
    ok&&skill('sneak',33)&&act('Put a boot in each print. Cross while it turns.',{'k-in':'prints'}),
    ok&&s.bag.meatJerky&&act('Toss it the jerky. Wade through the steam.',{'k-in':'jerky'},null,{bag:{meatJerky:-1}}),
    ok&&act(low?'Big boot. Run. Lose 7 HP.':'Go wide of the claws. Take the bite. Lose 7 HP.',{'k-in':'teeth'},null,{harm:7}),
    exit('Back up.'))
}
function grain(x,key,src,id){
  const {f,k,t}=x
  if(f['k-burn'])return close('The lift has stopped. Something like burnt sugar drips through the bars.')
  if(f['k-home'])return close('Four wet handprints. There’s a rope left for the next man.')
  if(id==='k-cold'||id==='k-warm')return close(text(id==='k-warm'?'“Tell them both the hides are mine. He can go on paying the taxes.”':
    '“We ate every other day. We thought it’d last longer that way. Then we saw how much there was.”',
    '“That fuse on the other side runs through here. Get us on the rope or get the load up first.”'))
  if(f['k-safe'])return bargain(x,key)
  if(!f['k-screw'])return say('The screw is in its own dry well, one foot above the grain. A clatter up the tube every time you wind the handle.',
    id==='auger-screw'&&act('Release it slowly. Lower the auger.',{'k-screw':true},null,{note:'The chute fills. It still needs a night guard.'}),exit())
  if(id!=='auger-watch')return close('A steady clatter. Nobody on the hopper yet. The number is by the day bell.')
  return say('“We’ll sit on it. Twenty-seven and a half tonnes going up. Four sacks for every five at the other end. The rats know how to work a sling now.”',
    once('maize','Post the trappers’ guards. Start the first bill.',{'k-safe':true},'book',{xp:85}),exit('Don’t let it through.'))
}
function bargain(x,key){
  const {t,f}=x
  const asked=t.modoc_freight==='trappers'&&t.modoc_seed_corn==='split'&&!t.modoc_forced
  return say(text('A receipt says 22 t dry. Four for the winter pool. Eighteen for the trappers’ return.',
    t.klamath_spring_diverted?'“We’ll be down to the leather before first catch.”':
      asked?'The Modoc order would take both. Someone has written the number of mouths on the side of the jar.':
      t.modoc_freight==='cass'?'The valley’s making up the difference.':'“If the barn splits its share, an order at Modoc gets you the rest. Don’t ask twice.”',
    !f['k-over']?'The rope and the relay are by the magazine.':''),asked&&!t.klamath_spring_diverted&&
    act('Put it to the trappers. Take the spring row too. No food at first catch.',{'k-lean':true},'taken'),exit('Keep the count.'))
}
function rope(x,key,src,id){
  const {t,f,d}=x
  if(f['k-over'])return close(f['k-burn']?'Too hot to touch.':'The safety catch is tied up in one of the slings.')
  const two=['k-cold','k-warm'].filter(k=>!d[k]).length
  if(id==='fume-lock')return close('An auger and a powder train break through the same wall. Pulling the sling will jam the damper. You can keep the grain either way if it’s under guard.')
  if(key==='arm')return say(text('Detonate in the arms room. Four days if the claim is open and extensions remain. One dead relay.',
    f['k-safe']?'The load is already under guard.':'All the grain will burn.',
    two?'Nobody in the slings will get out.':''),once('spring-end','Light it. Shut the damper.',{'k-over':true,'k-burn':true},
      null,done('klamath',f['k-safe']?'cold':'burned',{xp:50})),exit('Back away.'))
  if(id==='fume-charge')return say('A thumbwheel fitted for a second fuse. It’s dry right to the bottom.',
    back('Check the primer.','arm'),exit())
  return say(text(two===2?'Two men hanging on a single rope.':two?'One sling still moving.':'Nothing moves.',
    'Pull them up and leave the arms room intact.'),
    f['k-safe']&&two&&once('spring-end','Haul up the slings. Leave the weapons.',{'k-over':true,'k-home':two},null,done('klamath','home',{xp:50})),
    exit(f['k-safe']?'Leave them there.':'Get a guard on the corn.'))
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
