import {close,say,choose as act,once,done,exit,earn,DAY,back,text} from './counter.mjs'

const job=x=>!!x.f['work-depot']
export function arsenal({s,k,f,v,t,api},change){
  if(v.here==='scales-in'&&f['work-depot'])f['sad-inside']=true
  if(change['sad-fire'])api.fireBreach()
  if(change['sad-fit']){
    t.reclamation_clamp='leg'
    if(s.crippled==='leg')s.crippled=null
    api.reread?.()
  }
  if(change['sad-film'])t.sad_triage_blackbox=true
}

function beam(x,key,source,id){
  const {k,d,t,s,f,low,skill,api,stat}=x
  const drain=id==='sentry-drain',field=id==='striae-tube'||id==='striae-gate'
  if(!job(x))return say('Old military property. Three days to work a shift here and find the way down. There’s a covered meter on the west wall. The ditch deadens the sound of the guns.',
    act(low?'Three days here.':'Spend three days on the range.',null,'listen',earn('depot',DAY*3)),exit('Stick to the stakes.'))
  if(drain){
    if(f['sad-below'])return close('Daylight at the far end of the channel. Drop in west of the gate.')
    return say('Below the line of fire. The sump runs into receiving.',
      act('Pull up the grate. Open the west end.',{'sad-below':true}),exit())
  }
  if(f['sad-cross'])return close(f['sad-method']==='cannon'?'The gun swings in the wind. Oil has run down from the eye.':
    'DISCHARGED. A pencil ticks against the empty book. The line is safe.')
  const pass=(words,how,extra)=>once('range',words,{'sad-cross':true,'sad-method':how,...how==='cannon'&&{'sad-fire':true}},
    'line',{xp:58,...extra})
  if(key==='call')return say('A voice from three levels down. “I’ve written your name at the top. Would you like me to write it in again down at the bottom?”',
    (low||skill('speech',45)||stat('intelligence',6))&&pass(low?'Bottom. I go home.':'Read my name into the discharge column.','brain'),
    back('Try the test lamp.'),exit())
  return say(text(field?'The lead gun can follow a man across the ramp in one sweep. Hot metal patters into a tray.':
    'Three kicks. Stand at the socket when the third needle touches the end of its travel. Seven voices on one wire.',
    f['sad-timing']?'LOGISTICS. The booth on the right takes an inspection stamp.':'One extension runs down to Level 3. The others join it on the way back.'),
    !f['sad-timing']&&act('Count off the interval.',{'sad-timing':true},'meter'),
    f['sad-timing']&&back('Call downstairs.','call'),
    f['sad-timing']&&(skill('science',42)||skill('repair',53)||k['bucket-tag'])&&
      pass('Feed the third kick back as an inspection signal.','logistics'),
    field&&api.breachReady?.()&&pass('Breach the mounting. Spend a heavy burst.','cannon'),
    exit())
}
function pit({f,s,skill,k,low},key,source,id){
  if(id==='striae-lid')return close('Fresh scoring where the rocker caught. The other end runs under the yellow board.')
  if(id==='striae-stake')return say('A pair of wires, twisting together where they go into the dirt.',
    !f['sad-wire']&&!f['sad-spent']&&skill('traps',36)&&act('Bridge the wire. Take the fuse.',{'sad-wire':true},null,{xp:25}),exit())
  if(id==='grate-gate')return f['sad-flow']?close('The chain is singing. There’s a line of bubbles going towards the bay.'):
    say('The chain pays out a foot before it catches. It will give a little at each turn.',
      act(low?'Pull, let go.':'Work the chain a link at a time. Ten minutes.',{'sad-flow':true},null,{minutes:10,xp:41}),
      (s.bag.wrench||skill('repair',40))&&act('Ease the ratchet.',{'sad-flow':true},null,{xp:41}),exit())
  if(id==='scales-in-signal')return k['bucket-tag']?close('One bent hook. No more names.'):
    say('Two tags come up on the hook. Holes in the small one. The letters sting your fingers.',
      act('Keep them.',{'sad-tags':true},null,{issue:'bucket-tag'}),exit())
  if(id==='war-room-safe'){
    if(f['sad-letters'])return close('The outstanding orders are already in your pocket.')
    return say('Three chits good for eviction. Just one writ: immediate repossession of military property.',
      (skill('lockpick',54)||f['sad-cross']||k['bucket-tag'])&&once('sad-letters','Open with the service marks. Take both packets.',
        {'sad-letters':true},null,{tokens:{'sad-chits':1,repo:1}}),exit())
  }
  if(id==='wrist-beacon')return f['sad-light']?close('The case is marked FOR DEMONSTRATION ONLY. You can still hear the relay clicking.'):
    say('Five little cups. The light in the last one works.',
      act('Take the decoy.',{'sad-light':true},null,{issue:'sad-beacon'}),exit())
  if(f['sad-lift'])return close('The white light travels slowly down. The door opens on the second range.')
  const tidy=id==='wrist-shop'
  return say(tidy?'The vice contains a section of line. Squeeze the jaws together and something beside the lift starts to turn.':
    'A return ticket from the inspection booth or service tags from the fishhook in receiving. There’s a manual tap in Parts.',
    (k['bucket-tag']||f['sad-cross'])&&act('Let them read the marks.',{'sad-lift':true}),
    tidy&&act('Close the vice. Raise the empty cage.',{'sad-lift':true},null,{minutes:8}),exit())
}

function down({s,f,k,t,skill,low},key,source,id){
  if(id==='discharge-vat'||id==='discharge-tap'){
    if(f['sad-cross'])return close('“He’s home. I sent him home.” Four green lights. “Tell me what time it was when I sent him back.”')
    return say('The voice is very high now. “Have I kept you up all night?” A thin finger of glass touches the OUT button.',
      act('Read the name on the service tag. Let me go.',{'sad-cross':true,'sad-method':'lower'},null,{xp:37}),exit())
  }
  if(id==='sorting-bell')return say(f['sad-dent']?'A clean little scoop of bone where the punch came down.':'The medicine tray rocks when you lean on the counter.',
    !f['sad-dent']&&act('Catch the sealed injector.',{'sad-dent':true},null,{bag:{shot:1}}),exit())
  if(id==='triage-split'){
    if(t.reclamation_clamp)return close(f['sad-fit']==='shaken'?'The pins hold the leg straight. One turn too tight.':
      'A faint clicking when you bend your knee. The doctor takes a receipt from the piece that’s you.')
    const safe=skill('science',56)
    return say(text('“Eligibility test. Present right leg.” Half the bones slide into a hopper marked COMPOST.',
      'Permanent clamp. Extra point of DT. No crippled right leg. Minus one Charisma. A municipal scanner will hesitate.',
      safe?'The gauge is in inches. You can correct it.':'The knee gauge is off. Expect 8 HP of damage.'),
      safe?act('Set the gauge in inches. Sign.',{'sad-fit':'exact'},'fitted',{issue:'sad-brace',xp:50}):
        s.hp>8&&act(low?'Leg. Hurt. Yes.':'Let it take its own measurement.',{'sad-fit':'shaken'},'fitted',{issue:'sad-brace',harm:8}),
      exit('Keep both feet on the floor.'))
  }
  if(id==='triage-view')return f['sad-record']?close('A light on the far side of the glass.'):
    say('The date wheel stops a very long time ago. No current list. No one in this room could have signed one.',
      act('Raise the security door. Read across.',{'sad-record':true}),exit())
  if(id==='reprint-film'){
    if(f['sad-film'])return close('The number painted on the first house has burned away. It’s on every frame after that.')
    if(key==='test')return say('First a hand up at a window, waving for the camera. The film jumps. Three figures come out of a door on fire. The date and the words TEST SATISFACTORY stay in one place.',
      once('sad-film',low?'Take old picture.':'Take the box. This was an occupied clearance.',{'sad-film':true},null,
        done('depot','strip',{issue:'black-box',xp:131})),exit())
    return say('A residential test. No year on the can. Try the date on the leader.',
      back('Thread the projector.','test'),exit())
  }
  return f['sad-lab']?close('A vehicle is coming up for the next casualty.'):
    say('The casualty return is under a white light. Broken equipment goes downstairs to the sorter first.',
      act('Trip the white light. Follow the return.',{'sad-lab':true}),exit())
}
export const rangeTest={
  'sentry-drain':beam,'sentry-meter-pilot':beam,'sentry-bunker-desk':beam,
  'striae-tube':beam,'striae-gate':beam,'striae-stake':pit,'striae-lid':pit,'grate-gate':pit,
  'scales-in-take':pit,'scales-in-signal':pit,'wrist-shop':pit,'wrist-beacon':pit,'war-room-safe':pit,'war-room-call':pit,
  'discharge-vat':down,'discharge-tap':down,'bullet-lamp':down,'bullet-target':down,'sorting-call':down,
  'sorting-bell':down,'triage-split':down,'triage-view':down,'reprint-film':down
}
