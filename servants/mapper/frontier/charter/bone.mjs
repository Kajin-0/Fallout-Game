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
  if(!job(x))return say('Old pre-War military grounds. It’ll take three days to work the perimeter and find a way underground. There’s a covered power meter on the west wall, and the storm ditch muffles the automated turrets.',
    act(low?'Work range. Three days.':'Spend three days mapping the range.',null,'listen',earn('depot',DAY*3)),exit('Stick to the range stakes.'))
  if(drain){
    if(f['sad-below'])return close('Daylight glints at the far end of the storm drain. You can drop in just west of the gate.')
    return say('This trench sits below the turrets’ line of fire, and the sump drains straight into Receiving.',
      act('Pull up the grate and open the west end.',{'sad-below':true}),exit())
  }
  if(f['sad-cross'])return close(f['sad-method']==='cannon'?'The shattered turret swings uselessly in the wind, leaking oil from its targeting eye.':
    'DISCHARGED. A mechanical pencil ticks against the empty logbook. The firing range is safe to cross.')
  const pass=(words,how,extra)=>once('range',words,{'sad-cross':true,'sad-method':how,...how==='cannon'&&{'sad-fire':true}},
    'line',{xp:58,...extra})
  if(key==='call')return say('A metallic voice crackles up from three levels below: “I’ve entered your name at the top of the roster. Would you like me to write it in again at the bottom?”',
    (low||skill('speech',45)||stat('intelligence',6))&&pass(low?'Bottom. I go home.':'“Put my name in the discharge column.”','brain'),
    back('Try the test lamp.'),exit())
  return say(text(field?'The lead turret can track a man across the whole ramp in one sweep. Spent brass patters steadily into its catch tray.':
    'The power meter kicks three times in rhythm. Tap the intercom right as the third needle peaks to cut into the seven lines sharing this wire.',
    f['sad-timing']?'LOGISTICS: The booth on the right accepts an inspection stamp.':'One phone extension runs straight down to Level 3, and the rest tie into it on the return line.'),
    !f['sad-timing']&&act('Count off the power-surge interval.',{'sad-timing':true},'meter'),
    f['sad-timing']&&back('Call downstairs on the intercom.','call'),
    f['sad-timing']&&(skill('science',42)||skill('repair',53)||k['bucket-tag'])&&
      pass('Feed the third surge back as an inspection signal.','logistics'),
    field&&api.breachReady?.()&&pass('Breach the turret mounting with a heavy burst.','cannon'),
    exit())
}
function pit({f,s,skill,k,low},key,source,id){
  if(id==='striae-lid')return close('Fresh scrape marks scar the lid where the rocker arm caught. The other end of the mechanism runs under the yellow sign.')
  if(id==='striae-stake')return say('A pair of tripwires twist together where they vanish into the dirt.',
    !f['sad-wire']&&!f['sad-spent']&&skill('traps',36)&&act('Bridge the wires and pull the fuse. [Traps]',{'sad-wire':true},null,{xp:25}),exit())
  if(id==='grate-gate')return f['sad-flow']?close('The floodgate chain hums under tension as a trail of bubbles races toward the bay.'):
    say('The rusted chain pays out a foot before jamming, though it’ll give a link at a time if you work it.',
      act(low?'Pull, let go.':'Work the chain a link at a time. (10 min)',{'sad-flow':true},null,{minutes:10,xp:41}),
      (s.bag.wrench||skill('repair',40))&&act('Ease the ratchet free.',{'sad-flow':true},null,{xp:41}),exit())
  if(id==='scales-in-signal')return k['bucket-tag']?close('Only a bent fishhook hangs on the line—no more service tags left.'):
    say('Two metal service tags snag on the hook. The smaller one has punch holes, and the stamped letters sting your fingertips.',
      act('Keep the service tags.',{'sad-tags':true},null,{issue:'bucket-tag'}),exit())
  if(id==='war-room-safe'){
    if(f['sad-letters'])return close('You’ve already pocketed the military repossession orders.')
    return say('Inside sit three eviction chits and one military writ authorizing immediate repossession of army property.',
      (skill('lockpick',54)||f['sad-cross']||k['bucket-tag'])&&once('sad-letters','Open the safe with the service marks and take both packets.',
        {'sad-letters':true},null,{tokens:{'sad-chits':1,repo:1}}),exit())
  }
  if(id==='wrist-beacon')return f['sad-light']?close('The case is stamped FOR DEMONSTRATION ONLY, though its relay is still clicking away.'):
    say('Five signal cups sit in a rack, and the beacon light in the last one still works.',
      act('Take the decoy beacon.',{'sad-light':true},null,{issue:'sad-beacon'}),exit())
  if(f['sad-lift'])return close('A white indicator lamp descends smoothly down the shaft, and the lift door slides open to Level 2.')
  const tidy=id==='wrist-shop'
  return say(tidy?'A section of lift cable is clamped in the bench vise. Crank the jaws tight and a pulley beside the elevator begins to turn.':
    'The lift requires either a return ticket from the inspection booth or service tags from Receiving—though there’s a manual override vise in Parts.',
    (k['bucket-tag']||f['sad-cross'])&&act('Let the scanner read your clearance marks.',{'sad-lift':true}),
    tidy&&act('Crank the vise shut to raise the empty lift cage. (8 min)',{'sad-lift':true},null,{minutes:8}),exit())
}

function down({s,f,k,t,skill,low},key,source,id){
  if(id==='discharge-vat'||id==='discharge-tap'){
    if(f['sad-cross'])return close('“He’s home. I sent him home.” Four green status lamps glow. “Tell me what time it was when I sent him back.”')
    return say('The intercom voice rises to a thin whine: “Have I kept you up all night?” A delicate glass armature hovers over the OUT button.',
      act('Read the name off the service tag. “Let me go.”',{'sad-cross':true,'sad-method':'lower'},null,{xp:37}),exit())
  }
  if(id==='sorting-bell')return say(f['sad-dent']?'A neat scoop has been punched out of the bone tray.':'The metal medicine tray rocks whenever you lean on the counter.',
    !f['sad-dent']&&act('Catch the sealed stimpak injector before it rolls off.',{'sad-dent':true},null,{bag:{shot:1}}),exit())
  if(id==='triage-split'){
    if(t.reclamation_clamp)return close(f['sad-fit']==='shaken'?'The reclamation pins lock your leg straight—one turn too tight.':
      'The brace clicks faintly whenever you bend your knee. The autodoc spits out a receipt for the part of you it claimed.')
    const safe=skill('science',56)
    return say(text('“ELIGIBILITY TEST. PRESENT RIGHT LEG.” A chute rattles as half a set of bones slides into a hopper stamped COMPOST.',
      'This permanent leg clamp gives an extra point of DT and cures a crippled right leg, at the cost of -1 Charisma—and municipal scanners will hesitate when they read you.',
      safe?'The knee gauge is calibrated in inches. You can adjust it safely. [Science]':'The knee gauge is off—letting it clamp blind will deal 8 HP of damage.'),
      safe?act('Set the gauge in inches and sign off.',{'sad-fit':'exact'},'fitted',{issue:'sad-brace',xp:50}):
        s.hp>8&&act(low?'Put leg in. Hurts. Yes.':'Let the clamp take its own measurement. (Take 8 HP.)',{'sad-fit':'shaken'},'fitted',{issue:'sad-brace',harm:8}),
      exit('Keep both feet on the floor.'))
  }
  if(id==='triage-view')return f['sad-record']?close('A faint lamp glows behind the security glass.'):
    say('The roster date wheel froze decades ago. There’s no current list here, and nobody in this room could have signed one.',
      act('Raise the security shutter and read the board.',{'sad-record':true}),exit())
  if(id==='reprint-film'){
    if(f['sad-film'])return close('The house number painted on the first building burned right off the frame, though it’s legible on every frame after.')
    if(key==='test')return say('At first, a hand waves at the camera from a house window. Then the film jumps—three burning figures stumble out the front door while the date and the stamp TEST SATISFACTORY never budge.',
      once('sad-film',low?'Take old film box.':'Take the black-box film. This clearance test was run on an occupied home.',{'sad-film':true},null,
        done('depot','strip',{issue:'black-box',xp:131})),exit())
    return say('A reel labeled RESIDENTIAL TEST sits in the can with no year on the lid. Check the date on the film leader.',
      back('Thread the film into the projector.','test'),exit())
  }
  return f['sad-lab']?close('A transport sled hums upward for the next casualty.'):
    say('The casualty return chute sits beneath a white signal lamp—broken gear goes downstairs to the sorter first.',
      act('Trip the white lamp and ride the return chute down.',{'sad-lab':true}),exit())
}
export const rangeTest={
  'sentry-drain':beam,'sentry-meter-pilot':beam,'sentry-bunker-desk':beam,
  'striae-tube':beam,'striae-gate':beam,'striae-stake':pit,'striae-lid':pit,'grate-gate':pit,
  'scales-in-take':pit,'scales-in-signal':pit,'wrist-shop':pit,'wrist-beacon':pit,'war-room-safe':pit,'war-room-call':pit,
  'discharge-vat':down,'discharge-tap':down,'bullet-lamp':down,'bullet-target':down,'sorting-call':down,
  'sorting-bell':down,'triage-split':down,'triage-view':down,'reprint-film':down
}
