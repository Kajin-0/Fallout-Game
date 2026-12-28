// 05, Personal work. Nothing here grants a recruit. These are the
// things they get up to after they have agreed to come with you.
import {DAY,close,choose as act,say,exit,text} from './counter.mjs'
import {aboard,release,deployed} from './march.mjs'
const day={minutes:DAY}
const atHand=(x,id)=>deployed(x.s)===id&&aboard(x.s,id)&&!x.d[id]
function rollers(x){
  const {f,t,k,low}=x
  if(f['paid-bex'])return close(f['paid-bex']==='families'?'Someone left a loose cap beneath each railroad tie—a burial marker.':'The road camp stopped washing the dead scout’s tin cup.')
  if(!atHand(x,'bex')||!t.trix_strap||!k.strap)return close('The ore-cart wheels chewed a notch straight through the leather belt. A tiny company brand is stamped inside the mark.')
  return say(text('The torn strap matches the brand on the rail roller. Down under the derrick, the miners’ families are waiting for answers.',
    '“I told the crew that ravine was clear. You want to know the hell of it? I was rushing home for a birthday.” Trix folds the strap in half. “Mine.”'),
    act(low?'Tell them the truth. I’ll stay.':'“Tell them the truth. Stay for the burials.”',{'paid-bex':'families'},null,
      {note:'Trix grabs a spade and stays behind at the siding to help dig. Come back to give fresh orders later.'}),
    act(low?'Blame the dead scout.':'“Say the scout made the call. He won’t argue.”',{'paid-bex':'scout'},null,
      {note:'Trix keeps their job with the crew, though they stop sitting near Della at camp.'}),exit('Leave Trix alone with the strap for a minute.'))
}
function survey(x,key,src,id){
  const {s,f,low,t,skill}=x
  if(id==='hoof-road'){
    if(f['vern-wire'])return close(f['vern-wire']==='clear'?'The boy stands over the cut tripwire, grinning at how close he came.':'Dace’s saddle still lies in the grass; his hands had to haul him home on a barn door.')
    if(!atHand(x,'vern')||!f.published)return close('A hand-painted sign reads PRIVATE ROAD. Flip the plank over and it says THROUGH TRAFFIC.')
    return say(text('Vern isn’t keeping watch—he’s crouched beneath the road sign, winding a tripwire around the post while Dace’s lead scout is already moving through the grass.',
      '“One of those two’s going down today. Just don’t make me choose which.”'),
      act(low?'Pull the boy clear.':'Haul the boy clear and give up the ambush. (1 day)',{'vern-wire':'clear'},null,{...day,note:'Vern tries to stand and drops to one knee. Check on him back by the water stake.'}),
      !f['passengers-refused']&&act(low?'Let the baron hit the wire.':'Let the baron ride straight into the wire. (1 day)',{'vern-wire':'ride'},null,{...day,note:'Vern limps back toward the water stake, blood soaking through his sock.'}),
      exit('Stay down.'))
  }
  if(f['paid-vern'])return close(t.vern_sealed?'The land survey is locked under official seal again.':f['paid-vern']==='dance'?'Every week the widower walks out to measure the creek line beside Vern.':'The real creek boundary is back on the public map.')
  if(!f['vern-wire']||!atHand(x,'vern'))return close('A painted white survey marker sits three yards uphill from the actual creek.')
  if(!f['heel-out'])return say(text('A rusty splinter from a survey spike has worked its way straight through Vern’s heel.',
    '“Told a fellow I could take two steps without leaning on anything. Didn’t figure he’d actually make me prove it.”'),
    !f['own-pace']&&(skill('firstAid',30)||skill('doctor',22))&&act('Clean and bind Vern’s heel. [First Aid]',{'heel-out':'clean'},'proof'),
    f['own-pace']&&act('Let Vern pry the splinter out himself and rinse the cut.',{'heel-out':'steady'},'proof'),
    (s.bag.shot||0)>0&&act('Give him a stim-shot and ease the spike out.',{'heel-out':'shot'},'proof',{bag:{shot:-1}}),
    act(low?'Wash his foot and wait.':'Boil a clean cloth and work the splinter out slowly. Two hours.',{'heel-out':'wash'},'proof',{minutes:120}),exit())
  if(!f.correction)return say('On Vern’s map, the cattle crossing sits below this bend—somebody redrew the stream straight through a tax-paying family’s kitchen.',
    act(low?'Walk the real water line and show everyone.':'Walk the real water line in broad daylight and call the families out.',{correction:true},'floor'),exit('Wait.'))
  return say('Vern has paced out a clear strip of ground—seven steps wide. The widower standing at the far end still wears his wedding band.',
    !f['no-dance']&&act(low?'Go ahead and ask him to dance.':'“Go ahead. Ask him to dance.”',{'paid-vern':'dance'},null,{note:'The fiddle stops, and for two more turns neither man even notices.'}),
    act('Take the corrected public survey back to camp.',{'paid-vern':'line'}))
}

function courthouse(x,key,src,id){
  const {s,f,low}=x
  if(!atHand(x,'g-mort'))return close(f['mort-shot']?'Twelve shards of glass and a spent shotgun shell float on the flooded stairs. Halfway up, the water goes dead still.':
    'Floodwater refracts the light—the bottom step looks just inches down, though three pairs of shoes have vanished under it.')
  if(!f['mort-shot']){
    if(id==='court-desk')return close('Mort is standing knee-deep in floodwater in front of the locked glass case.')
    const cp=s.companion
    const ready=cp.weapons?.combatShotgun?.rounds>0&&cp.bag.combatShotgun
    return say('“There’s a map locked in the back—don’t worry about the water.” Mort hangs his coat on a wall nail, his thumb worrying the old grocery list in his hand.',
      ready&&act(low?'Wade in with the lamp. (1 sleep)':'Hold the lamp steady over the glass case. (1 day)',{'mort-shot':true},null,
        {...day,note:'Mort blasts the glass case open. “That’s her handwriting.” Heavy boots echo on the stairs—get the soaked papers to the drying desk.'}),
      exit(ready?'Leave his coat on the nail for now.':'Load his combat shotgun first.'))
  }
  if(!f['mort-save']){
    if(id==='court-list')return close('The shattered case is empty. Two soaked bundles sit on the clerk’s drying desk.')
    return say('The wet deed has fused to a wax recording tube. The clerk’s hot plate only has enough heat left to save one of them.',
      act(low?'Save the flat paper.':'Peel the deed loose and dry it flat.',{'mort-save':'land'},'orchard'),
      act(low?'Save the voice cylinder.':'Wash off the paper and save the wax cylinder.',{'mort-save':'wax'},'orchard'))
  }
  if(f['paid-g-mort'])return close(f['paid-g-mort']==='trees'?'Two orchards drawn on one sheet of paper, a whole summer stretched between them.':'Mort rests a dry finger on the floorboards where the farmhouse door used to stand.')
  return say(text(f['mort-save']==='land'?'His wife’s old farm stood right beneath the tram shed. A single pear tree is still marked on the deed.':
    'Two minutes of static and wind on the wax—then someone laughs behind a door. You ask if it’s her; Mort only asks if you can hear the door.',
    '“I could still walk you right to where she stood—give or take three inches.”'),
    act(low?'Tell me where the trees went, I’ll draw them.':'“Tell me where the trees went. I’ll draw them onto the map.”',{'paid-g-mort':'trees'},null,
      {note:'Mort marks every tree twice—once for spring, once for winter.'}),
    act(low?'Let’s go home.':'Fold up the grocery list and bring Mort home.',{'paid-g-mort':'list'}))
}

function letter(x){
  const {s,t,f,low}=x
  if(f['paid-buzzer']==='lost')return close('The red flag is up. There hasn’t been a collection in two centuries.')
  if(!f['route-nine']||!aboard(s,'buzzer'))return close('The hinges are warm. A small groove in the step where a foot would go.')
  if(f['paid-buzzer'])return close(f['paid-buzzer']==='camp'?'A toothbrush with your name on it. Correct address, for once.':'The weight of a letter in your pocket.')
  if(!f['porch-run'])return say('Buzzer has one letter. The corner of the envelope is worn through. Follow it into the brush?',
    act(low?'I go too. One sleep.':'Follow it for a day. Wait until morning.',{'porch-run':true},'address',day),exit())
  return say(text('October 2077. “Leave the light on in case I have to walk the last few miles.”',
    'Another UNDELIVERABLE, right on top of yesterday’s. “If I put it in, that’s the end of my route.”'),
    act(low?'Here. Camp.':'Give it your camp as a forwarding address.',{'paid-buzzer':'camp'}),
    act(low?'Put it in. Bye.':'“Put it in the box.” Let it forget the way home.',{'paid-buzzer':'lost'}),
    act(low?'I carry.':'Take the letter. Carry it yourself.',{'paid-buzzer':'hand'}))
}

function laundry(x,key,src,id){
  const {s,t,f,d,low}=x
  if(id==='wringer-mat'){
    if(!f['wash-guns']||!d['press-1']||!d['press-2'])return close(f['wash-kill']?'Blood has soaked into the mattress ticking. The laundry boss won’t let you back in.':'The cot is already taken.')
    return say('Heat from the big laundry boiler keeps the cot warm through the wall.',
      act('Sleep under the clean linen. (6 hours)',{sheltered:true},null,{minutes:360,heal:6}),exit())
  }
  if(f['paid-sal'])return close(f['wash-guns']?'The handcuffs are still clamped to the wash drum, hanging empty now.':'The boy’s little shoes are gone—someone took them home.')
  if(t.brokerHire!=='almonds'||!atHand(x,'almonds'))return close('A crate full of handcuffs; every last key went through the wash.')
  if(!f['wash-bill'])return say('Sal isn’t at the bar—he’s out collecting debts. A man cuffed to the drum is trying to button his young boy’s coat using his teeth.',
    act(low?'Stay for the collection. (1 sleep)':'Stay and watch the collection. (1 day)',{'wash-bill':true},'price',day),exit())
  return say(f['child-order']?'“You’ve got a real good ear for what I just told you, pal. Listen again: no.”':
    '“My own boys could run a place like this—ever tell you that?” The chained debtor spots you just as two of Bishop’s gunmen step up to the back door.',
    act(low?'Free the man and fight the house.':'Uncuff the debtor and face the house guns together.',{'paid-sal':'fight','wash-guns':true,'sal-guns':true},null,{alarm:'bishop'}),
    act(low?'Silence the man.':'Silence the debtor—and lose your standing at the laundry.',{'paid-sal':'witness','wash-kill':true},null,
      {note:'Sal turns the boy away and shields his eyes as a wooden shutter slams down.',standing:{reno:-5}}),
    f['child-order']?act(low?'I said take care of the kid too.':'“I said take care of the kid too.”',{'paid-sal':'floor','sal-gone':true},null,
      {harm:Math.max(0,Math.min(9,s.hp-1)),note:'Sal slams you flat on the floor. When you wake up, they’re all gone.'}):
      act(low?'What about the kid, Sal?':'“The kid too, Sal.”',{'child-order':true},'refusal'),
    exit('Step outside and leave them to it.'))
}

function ring(x,key){
  const {s,t,f,low}=x
  if(f['paid-mc'])return close(f['band-home']?'The ring slipped off without a scratch—two names engraved inside, and neither is McAllister’s.':'Only a faint oval indentation marks the velvet where a ring used to rest.')
  if(t.brokerHire!=='souvenir'||!atHand(x,'souvenir'))return close('A canvas kit bag stuffed with spare rubber hose and a pair of small boy’s socks.')
  if(!f['kit-open'])return say('McAllister beat you to the checkroom. He stands between his kit bag and a woman in a patched flight jacket. “She doesn’t even know me.”',
    act(low?'Give her time to speak. (1 sleep)':'Give her time to speak. (1 day)',{'kit-open':true},'band',day),exit())
  return say(text('“I don’t know him—I know that ring. It was my mother’s.”',
    'The corporal works the gold band off his kit latch. “We had orders to clear the bodies and make room.”'),
    act(low?'Give the ring back and walk him to custody.':'Return her ring, hear him out, and walk him into NCR custody.',{'paid-mc':'witness','band-home':true,'corporal-away':true},null,
      {note:'McAllister tells her who ordered the dead stripped. He agrees to testify about the missing fuel—nothing else.'}),
    act(low?'Take $45 for her silence.':'Take $45 for her silence and keep your gunner.',{'paid-mc':'sold'},null,
      {caps:45,note:'After that, McAllister quietly counts the seats on every outgoing transport truck.'}),exit('Walk around the block.'))
}
export const duties={
  'siding-drum':rollers,'hoof-road':survey,'hoof-stream':survey,
  'court-list':courthouse,'court-desk':courthouse,'porch-hook':letter,
  'wringer-basket':laundry,'wringer-mat':laundry,'checkroom-bag':ring
}

export function personal(x,c){
  const {s,t,f,api,here}=x
  if(x.v.here==='acres'){
    const ready=atHand(x,'jora')&&!t.dellaLeft&&!f['m-unwelcome']
    f['m-della-here']=ready
    if(!f['m-bend'])f['bend-gun']=!!(ready&&s.companion.bag?.huntingRifle)
  }
  if(c['m-paper'])f['paid-jora']=c['m-paper']
  if(c['m-paper']==='leave')release(x,'jora','beans')
  if(t.kess_account)f['paid-kess']=t.kess_account
  if(c['strap-seen'])f['promise-to-bex']='The brand went as far as the rollers at Redding.'
  if(c['paid-bex']==='families'&&here==='bex')s.companion.waitingZone='mapper-siding'
  if(c['mort-shot']){
    s.companion.weapons.combatShotgun.rounds--
    f['promise-to-g-mort']='Two parcels, one hot plate.'
  }
  if(c['vern-wire'])f['promise-to-vern']='A straight run from the stake to the kitchen.'
  if(c['porch-run'])f['promise-to-buzzer']='The last mile on foot.'
  if(c['wash-bill'])f['promise-to-sal']='Two clean shirts for the collection.'
  if(c['kit-open'])f['promise-to-mc']='Enough space on the last transport.'
  if(f['paid-buzzer']==='hand'&&aboard(s,'buzzer')){
    if(t.lastPostHP>s.hp&&!f['heard-name']){
      api.note('Buzzer calls you by the name inside the letter. It asks if you can still walk.')
      f['heard-name']=true
    }
    t.lastPostHP=s.hp
  }
  if(c['paid-buzzer']==='lost'){
    t.buzzer_away=true
    release(x,'buzzer','delivery')
  }
  if(c['sal-gone'])release(x,'almonds','floor')
  if(c['corporal-away']){
    t.fuel_witness=true
    release(x,'souvenir','custody')
  }
  if(t.fullTruck&&aboard(s,'souvenir')){
    f['corporal-away']=true
    api.note('One straggler was left standing on the truck’s rear step. McAllister gave up his seat.')
    release(x,'souvenir','truck')
  }
  if(f['scales-dace']&&f.published&&aboard(s,'vern')){
    api.note('Vern leaves his survey compass on the assay desk—the needle points straight at the number you let Dace hide.')
    release(x,'vern','scales')
  }
  if(c['paid-mc']==='sold')t.countSeats=true
  if(c['mort-shot']||c['wash-guns'])api.refresh()
}
