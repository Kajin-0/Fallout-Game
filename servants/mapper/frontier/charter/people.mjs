// 05, Personal work. Nothing here grants a recruit. These are the
// things they get up to after they have agreed to come with you.
import {DAY,close,choose as act,say,exit,text} from './counter.mjs'
import {aboard,release,deployed} from './march.mjs'
const day={minutes:DAY}
const atHand=(x,id)=>deployed(x.s)===id&&aboard(x.s,id)&&!x.d[id]
function rollers(x){
  const {f,t,k,low}=x
  if(f['paid-bex'])return close(f['paid-bex']==='families'?'A loose coin under each cross tie.':'The camp has quit washing the dead man’s cup.')
  if(!atHand(x,'bex')||!t.trix_strap||!k.strap)return close('The wheels have chewed a notch out of the belt. There’s a little brand in the notch.')
  return say(text('The torn strap fits the mark on the roller. The families are waiting under the derrick.',
    '“I said the ravine was clear. You want to know the hell of it? I wanted to get home in time for a birthday.” Trix folds the strap in half. “Mine.”'),
    act(low?'Tell ’em. I stay.':'“Tell them the truth. Stay for the burials.”',{'paid-bex':'families'},null,
      {note:'Trix takes a spade and stays at the siding. Give fresh orders when you come back.'}),
    act(low?'Dead scout did it.':'“Say the scout made the call. He won’t argue.”',{'paid-bex':'scout'},null,
      {note:'Trix keeps the job. They don’t sit with Della anymore.'}),exit('Leave them the strap for a minute.'))
}
function survey(x,key,src,id){
  const {s,f,low,t,skill}=x
  if(id==='hoof-road'){
    if(f['vern-wire'])return close(f['vern-wire']==='clear'?'The boy straddles the cut wire to show how close he came.':'The baron’s saddle is still in the grass. His men carry him home on a door.')
    if(!atHand(x,'vern')||!f.published)return close('PRIVATE ROAD. Turn the plank over and it says THROUGH TRAFFIC.')
    return say(text('Vern’s not on watch. He’s under the road sign, winding a tripwire around the post. Dace’s lead hand is already in the grass.',
      '“One of those two’s got to go down. Don’t tell me which.”'),
      act(low?'Get boy out.':'Haul the boy clear. Give up the ambush. One day.',{'vern-wire':'clear'},null,{...day,note:'Vern tries to stand and goes down on one knee. Look for the water stake.'}),
      !f['passengers-refused']&&act(low?'Baron falls.':'Let the baron ride into the wire. One day.',{'vern-wire':'ride'},null,{...day,note:'Vern limps back to the water stake. A red line is coming through his sock.'}),
      exit('Stay down.'))
  }
  if(f['paid-vern'])return close(t.vern_sealed?'The survey is under seal again.':f['paid-vern']==='dance'?'Every week the widower measures the creek with him.':'The line is back on the public map.')
  if(!f['vern-wire']||!atHand(x,'vern'))return close('The white rock on the survey line is three yards uphill of the creek.')
  if(!f['heel-out'])return say(text('A splinter of a survey spike has worked its way out of his heel.',
    '“I told a fellow I could take two steps without leaning on anything. Didn’t think he’d ask me to show him.”'),
    !f['own-pace']&&(skill('firstAid',30)||skill('doctor',22))&&act('Clean and bind the heel. [First Aid]',{'heel-out':'clean'},'proof'),
    f['own-pace']&&act('Let him work it out. Pour water over it.',{'heel-out':'steady'},'proof'),
    (s.bag.shot||0)>0&&act('Give him a shot. Ease the tip out.',{'heel-out':'shot'},'proof',{bag:{shot:-1}}),
    act(low?'Wash foot. Wait.':'Boil a cloth. Work slowly. Two hours.',{'heel-out':'wash'},'proof',{minutes:120}),exit())
  if(!f.correction)return say('On Vern’s map the cattle crossing is below this bend. Somebody drew a stream right through a tax-paying kitchen.',
    act(low?'Walk right line. Show all.':'Walk the real water line in daylight. Call the families out.',{correction:true},'floor'),exit('Wait.'))
  return say('He’s measured out a clear strip of ground. Seven paces. The man at the end of it still has his wedding band on.',
    !f['no-dance']&&act(low?'Go ask.':'“Go ahead. Ask him.”',{'paid-vern':'dance'},null,{note:'The music stops. For two more turns neither man notices.'}),
    act('Take the public survey back to camp.',{'paid-vern':'line'}))
}

function courthouse(x,key,src,id){
  const {s,f,low}=x
  if(!atHand(x,'g-mort'))return close(f['mort-shot']?'Twelve chips of glass and a shell casing. Halfway up the lower stairs the water goes still.':
    'Refraction. The bottom step appears to be just below the surface. Three pairs of shoes went under there.')
  if(!f['mort-shot']){
    if(id==='court-desk')return close('Mort is standing knee deep at the glass case.')
    const cp=s.companion
    const ready=cp.weapons?.combatShotgun?.rounds>0&&cp.bag.combatShotgun
    return say('“There’s a map in the back. Don’t worry about the water.” Mort has put his coat up on a nail. His finger keeps going back to that list of groceries.',
      ready&&act(low?'Wade in. One sleep.':'Hold the lamp over the glass. One day.',{'mort-shot':true},null,
        {...day,note:'Mort shoots the case open. “It’s her hand.” Boots on the stairs. Get the wet papers to the drying desk.'}),
      exit(ready?'Leave his coat on the nail.':'Get his shotgun loaded first.'))
  }
  if(!f['mort-save']){
    if(id==='court-list')return close('The case is empty. A pair of wet bundles on the clerk’s desk.')
    return say('The papers have stuck to a recording tube. The clerk’s plate has enough heat for one of them.',
      act(low?'Dry paper.':'Lift the deed off. Dry it flat.',{'mort-save':'land'},'orchard'),
      act(low?'Dry voice.':'Wash off the paper. Save the cylinder.',{'mort-save':'wax'},'orchard'))
  }
  if(f['paid-g-mort'])return close(f['paid-g-mort']==='trees'?'Two orchards on one sheet of paper. A whole summer between them.':'Mort puts a dry finger where the door used to stand.')
  return say(text(f['mort-save']==='land'?'His wife’s farm stood beneath the tram shed. There’s a pear tree in the deed.':
    'Two minutes of wind. Behind a door somebody laughs. You ask if it’s her. He asks if you can hear a door.',
    '“I could take you to where she stood. Allow me three inches either way.”'),
    act(low?'I draw. You say.':'“Tell me where the trees went. I’ll draw them.”',{'paid-g-mort':'trees'},null,
      {note:'He puts the trees in twice. Spring, then winter.'}),
    act(low?'Go home.':'Fold up the list and bring him home.',{'paid-g-mort':'list'}))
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
    if(!f['wash-guns']||!d['press-1']||!d['press-2'])return close(f['wash-kill']?'Blood has soaked into the ticking. The management won’t have you back.':'The cot’s taken.')
    return say('The big boiler keeps the bed warm through the wall.',
      act('Sleep under the clean linen. Six hours.',{sheltered:true},null,{minutes:360,heal:6}),exit())
  }
  if(f['paid-sal'])return close(f['wash-guns']?'The handcuffs are still fixed to the drum. Empty now.':'The little shoes have been taken home.')
  if(t.brokerHire!=='almonds'||!atHand(x,'almonds'))return close('A box of handcuffs. All the keys have gone around in the wash.')
  if(!f['wash-bill'])return say('No Sal at the bar. He’s been out collecting. A man in irons is trying to button his boy’s coat with his teeth.',
    act(low?'Go see. One sleep.':'Stay for the collection. One day.',{'wash-bill':true},'price',day),exit())
  return say(f['child-order']?'“You’ve got a real good ear for what I just said. Listen again. No.”':
    '“My boys could run this place. Did I ever tell you that?” The debtor has seen you. Two men from Bishop’s are coming to the back door.',
    act(low?'Let man go. Get ready.':'Free the debtor. Face the house guns together.',{'paid-sal':'fight','wash-guns':true,'sal-guns':true},null,{alarm:'bishop'}),
    act(low?'Kill the man.':'Silence the man. Lose the laundry.',{'paid-sal':'witness','wash-kill':true},null,
      {note:'Sal shields the boy’s eyes. A shutter goes down.',standing:{reno:-5}}),
    f['child-order']?act(low?'Said the boy too.':'“I said take care of the kid.”',{'paid-sal':'floor','sal-gone':true},null,
      {harm:Math.max(0,Math.min(9,s.hp-1)),note:'He puts you on the floor. When you come to, they’re all gone.'}):
      act(low?'And boy?':'“The kid too, Sal.”',{'child-order':true},'refusal'),
    exit('Step outside.'))
}

function ring(x,key){
  const {s,t,f,low}=x
  if(f['paid-mc'])return close(f['band-home']?'The ring came off without a scratch. Two names inside. His isn’t one of them.':'A little bright oval on the velvet where a ring used to be.')
  if(t.brokerHire!=='souvenir'||!atHand(x,'souvenir'))return close('A bag of emergency hose and a pair of socks that would fit a small boy.')
  if(!f['kit-open'])return say('McAllister has beaten you here. He’s standing between a woman in a patched flying jacket and his kit. “She doesn’t know me.”',
    act(low?'Ask her. One sleep.':'Give her time to speak. One day.',{'kit-open':true},'band',day),exit())
  return say(text('“I don’t know him. I know that ring. It’s my mother’s.”',
    'The corporal works the band off the latch. “We had orders to make room.”'),
    act(low?'Give back. Walk to camp.':'Give it back. Hear him out. Walk him into NCR custody.',{'paid-mc':'witness','band-home':true,'corporal-away':true},null,
      {note:'He tells her who stripped the dead. He’ll testify about the missing fuel. Nothing else.'}),
    act(low?'Keep quiet. Sell.':'Sell her silence. Keep your gunner. $45.',{'paid-mc':'sold'},null,
      {caps:45,note:'He checks the seat count on every outgoing truck.'}),exit('Walk round the block.'))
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
    api.note('There was one person standing on the step of the truck. He gave up his seat.')
    release(x,'souvenir','truck')
  }
  if(f['scales-dace']&&f.published&&aboard(s,'vern')){
    api.note('Vern leaves his compass on the assay. The needle points to the number you let Dace hide.')
    release(x,'vern','scales')
  }
  if(c['paid-mc']==='sold')t.countSeats=true
  if(c['mort-shot']||c['wash-guns'])api.refresh()
}
