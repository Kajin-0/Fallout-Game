'use strict';
// Work complaints are separate from combat wounds. The original healing
// branch takes precedence. The player has to choose the right field skill.
window.DistrictRounds=(()=>{
  const cases=new Map()
  function patient(who,id,skill,minutes,start,ask,ok,no,when,terms={}){
    if(cases.has(who)||window.DistrictLife.rows.has(id))throw Error('Duplicate patient '+id)
    cases.set(who,{who,id,skill,minutes,start,ask,ok,no,when,terms})
  }
  const aid='firstAid',doc='doctor'
  patient('clerk','glare',doc,35,
    'If it’s about the number I can read it perfectly well. Hold it over here. Little further. There.',
    'Check his sight against the two copies of the list.',
    'Perfectly legible on the carbon. It’s the glare off the front sheet. He swaps them over and finds a child he’s been counting twice.',
    'He can recite it from memory with both eyes shut. You can’t tell how much he sees.',
    c=>c.s.audited)
  patient('cook','loopGrip',aid,20,
    'I can lift the pot if somebody turns that handle for me. I’ll trade you my place by the fire for an hour.',
    'Pad the iron handle and fit a loop to her sore hand.',
    'She fills the first bowl right to the edge. “Leave the loop on. There’s a man on at night who’s worse off than me.”',
    'She can hold the pot. Now how’s she going to let go? The loop comes off.',
    c=>c.s.metMarta&&!c.s.chiefServant,{karma:2})
  patient('fitter','ringing',doc,30,
    'Pitch of the little pump’s gone up. Or I’ve started taking it to bed with me.',
    'Check his hearing with the pump belt off.',
    'He still hears the whine. He’s been changing belts for nothing. Tomorrow he’ll try the quiet side of the yard.',
    'The relief valve cuts in. Neither of you can hear much of anything now.',
    c=>c.s.metPell&&!c.s.chiefServant)
  patient('stServant2','lastBlock',doc,35,
    'If you can fix a boot I’ll take it off. If you want a look at my leg it’s the same one I had yesterday.',
    'Check the heel block and see where she carries her weight.',
    'The heel fits. A full shift on stone doesn’t. “Doctor at the tent’s got a chair in the cold room. Could I do the work?”',
    'She’s standing so still you can’t tell. “I know what comes after the words unfit for work.”',
    c=>c.d.pillow&&!c.q.bed&&!c.d.bedded)
  patient('stServant4','lipRead',doc,20,
    'He taps his temple. You can hear the winch from here. He keeps looking at your mouth.',
    'Turn away from the light and ask him the same thing twice.',
    'He understands you fine with the sun on your face. He makes you face the lift. A white rag would be visible from both ends.',
    'You get the same nod twice. He’s watching the winch.',
    c=>c.d.countKnuckles&&!c.q.signs)
  patient('tomaStacks','slingCheck',aid,25,
    'I’d like to get the sleeve loose without tearing the shirt. Come winter it’ll be the only one I’ve got.',
    'Ease the shirt off the old dressing and change it.',
    'He folds the shirt carefully and lays it over his knees. “I might have some work tomorrow.”',
    'The sleeve starts coming apart. He’d sooner wear both till winter.',
    c=>c.s.tomaSaved&&c.s.tomaSpokeStacks,{karma:2})
  patient('caravanMira','ropeGuard',aid,20,
    'Stop looking at my hands. I’ve been paid by the load all my life. Is there anything you can do in twenty minutes?',
    'Make a pair of palm guards out of the last sling.',
    'She throws a practice loop. “Won’t last till the pass. Make another pair the next time you find a split strap.”',
    'The rope simply pulls them off. She picks them up for the scrap box.',
    c=>c.d.hoist&&!c.d.orderedOff&&!c.d.lostJob&&!c.dead('courtyardTrader','outerCourtyard'),{karma:2})
  patient('barracksServant','wetCuff',aid,25,
    'It’s the wrist, right where the soap gets in. I can’t ask for time unless somebody else can count.',
    'Wrap the wrists and count out the next load for her.',
    'The skin stays dry. The last towel has three sets of initials. You count it once.',
    'It soaks through. She’d rather have the rags back for the count.',
    c=>!!c.met.barracksServant&&!c.s.chiefServant,{rep:{stacks:1}})
  patient('courtyardTrader','greenThumb',doc,30,
    'My thumb’s been green since payday. Think it’s the meat? I ate quite a lot of it.',
    'Compare the stain to the one on the inside of his change purse.',
    'Copper under the gold wash. He bites three coins before he finds a decent one. “I’ll have to take a look at that meat.”',
    'He wants to know how far down his arm it’ll go. You can’t even tell where it starts.',
    c=>c.s.metBram)
  patient('tunnelRunner','lampHead',doc,35,
    'I get a headache sitting still. Go up with a load on my back and I’m fine before I reach the cellar.',
    'Check the lamp draft against the air at the north crates.',
    'The soot’s on the inside of the glass. The flue is blocked. She shows you where the cold draft comes up through the overflow ledge.',
    'The lamp won’t stay lit. “Come on. If I’m going to feel lousy I might as well get paid.”',
    c=>c.s.tunnelsDiscovered&&!c.s.chiefServant&&!c.s.cisternCleared)
  patient('correctionsGuard','sickDesk',doc,40,
    'Two men have gone to sleep at this desk in a week. If it’s catching I’d better know.',
    'Compare the duty hours to the air intake cycle.',
    'The fan stops for lights out. The cells stay sealed. Barkus hurries off to wake the man on the other watch.',
    'One watch uses City time. The other’s running on the kitchen clock. He takes the book back.',
    c=>!c.s.joraFreed&&!c.s.barkusDistracted&&!c.dead('prisonerJora','vcDowntown'),{set:{barkusDistracted:true}})
  patient('valerieMech','hotEye',aid,15,
    'Spark got past the screen. No, you can’t have my good mirror. There’s a clean one in the tin.',
    'Hold the mirror and clean the burn on her cheek.',
    'She finds the hole in the screen by the light coming through it. “Somebody must have needed a little piece of wire.”',
    'She takes the mirror away from you. “Apparently we both shake.”',
    c=>c.s.metValerie&&!c.d.saleLesson,{karma:1})
  patient('cassVisitor','bootTop',aid,20,
    'I broke the left boot in a hundred miles ago. Right one’s been breaking me in ever since.',
    'Dress the blister inside the boot top.',
    'You find a grain of ore behind the lining. “Look at that. My share of the Redding run.”',
    'She gets half a step before she has to sit down again. Maybe that’s what the bar stools are for.',
    c=>c.s.metCass&&!c.d.overTap)
  patient('curtisBar','barRag',aid,15,
    'It hardly shows. I just hate seeing the little red curl come off in the glass.',
    'Change the bar rag around his thumb for a dry bandage.',
    'He holds it up to the light and serves you a glass of water with his other hand.',
    'It makes a nice thumb. It won’t go through the handle of the jug.',
    c=>c.s.metCurtis)
  patient('haldenBos','doubleGlass',doc,45,
    'I’ve got two red lights in the scope. I’d appreciate another pair of eyes before I report an advance.',
    'Test each eye separately and check the lens.',
    'Both eyes are fine. There’s a split down the middle of the range glass. The little mast sends back two images of one man.',
    'He puts the cap on the lens. “I’ll call it a probable. Thanks anyway.”',
    c=>c.s.metHalden&&!c.s.haleOutcome&&!c.dead('haleEnclave','vcPerimeterRidge'))
  function offer(c,person,skill){
    const h=cases.get(person?.id)
    if(!h||h.skill!==skill||c.d[h.id]||c.s.imprisoned||c.s.act1Outcome||!h.when(c)||
      person.dead||person.shaken||person.hostile||person.hp!==person.maxHP||person.zoneId!==c.zone)return
    const clinic=skill===doc, key=skill+'Uses', left=()=>c.p[key]??(clinic?2:3)
    const bonus=clinic?(c.bag.doctorsBag?20:0):(c.bag.fieldMedicKit?40:c.bag.firstAidKit?20:0)
    const use={apply:()=>{c.p[key]=left()-1},minutes:h.minutes}
    const row={id:h.id,ask:h.ask+' '+h.minutes+' min.',roll:[skill,bonus+10],
      when:t=>c.p===t.p&&left()>0&&!person.dead&&!person.hostile&&person.hp===person.maxHP&&h.when(t),
      line:h.ok,...use,...h.terms,fail:{...use,line:h.no}}
    return {row,start:h.start,empty:!left()}
  }
  return {cases,offer}
})();
