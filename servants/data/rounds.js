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
    'If you’re checking my eyes, I can read these ledgers perfectly well — just hold it over here. Little further back. There.',
    'Test Lindner’s vision using the glossy top ledger and the matte carbon copy.',
    'He reads the matte carbon effortlessly — it’s glare off the shiny front sheet giving him migraines. Flipping the pages, he spots a child he accidentally billed twice.',
    'He recites the entire page from memory with his eyes shut, making it impossible to diagnose his eyesight.',
    c=>c.s.audited)
  patient('cook','loopGrip',aid,20,
    'My wrist aches too bad to lift this soup pot unless someone twists the handle for me. Help me out and I’ll share my spot by the fire.',
    'Pad the hot iron handle and fashion a cloth wrist-loop for Marta’s sore hand.',
    'She ladles the first bowl straight to the rim without flinching. “Leave that loop on — the night cook’s hands are even worse than mine.”',
    'She lifts the pot fine, then realizes she can’t slip her hand free. You take the loop back off.',
    c=>c.s.metMarta&&!c.s.chiefServant,{karma:2})
  patient('fitter','ringing',doc,30,
    'Either the water pump’s bearing pitch went up an octave, or I’ve started bringing the whine home to bed with me.',
    'Shut off the pump belt and test Old Sneed’s hearing for tinnitus.',
    'He still hears the high-pitched whine with the motor off — he’s been replacing good belts for nothing. Tomorrow he’ll switch to the quiet side of the yard.',
    'The pressure relief valve blows loud enough to drown everything out. Neither of you can hear a thing now.',
    c=>c.s.metPell&&!c.s.chiefServant)
  patient('stServant2','lastBlock',doc,35,
    'If you know how to fix a boot, I’ll slip it off. If you want to stare at my bad leg, it’s the same lame foot I had yesterday.',
    'Examine Edie’s boot lift and see how she distributes her weight.',
    'The lift fits fine — it’s standing full shifts on hard stone that’s wrecking her hip. “Dr. Lin’s got a chair in her cold room — think I could handle that work?”',
    'She stands rigidly still, hiding the limp. “I know what Vault City does the second someone gets marked unfit for labor.”',
    c=>c.d.pillow&&!c.q.bed&&!c.d.bedded)
  patient('stServant4','lipRead',doc,20,
    'The old painter taps his ear nervously as the winch rattles overhead, keeping his eyes locked onto your lips.',
    'Step out of the glare and ask him the same question from two angles to test his hearing.',
    'He reads your lips cleanly in good light, then turns you toward the lift shaft — he’s completely deaf, so a white signal cloth would save his life.',
    'He just gives you the exact same polite nod both times while staring nervously at the winch.',
    c=>c.d.countKnuckles&&!c.q.signs)
  patient('tomaStacks','slingCheck',aid,25,
    'Help me peel this sleeve loose without ripping the shirt — come winter, it’s the only warm layer I own.',
    'Soak the dried bandage loose from Toma’s sleeve and wrap a fresh dressing.',
    'He folds his intact shirt neatly over his knees. “Much better — I might actually be able to work tomorrow.”',
    'The stitched seam starts tearing at the first tug. He pulls back — he’d rather wear the crusty sleeve till winter.',
    c=>c.s.tomaSaved&&c.s.tomaSpokeStacks,{karma:2})
  patient('caravanMira','ropeGuard',aid,20,
    'Stop staring at my blistered palms — I’ve hauled freight by rope my whole life. Got anything that helps in twenty minutes?',
    'Cut and pad a pair of leather palm guards from a torn cargo sling.',
    'She tests a taut hitch and grins. “Won’t survive the mountain pass, so save me another scrap strap if you find one.”',
    'The rough hemp rope yanks your makeshift pads right off. She tosses them into the scrap bin.',
    c=>c.d.hoist&&!c.d.orderedOff&&!c.d.lostJob&&!c.dead('courtyardTrader','outerCourtyard'),{karma:2})
  patient('barracksServant','wetCuff',aid,25,
    'Lye soap keeps chewing right into the rash on my wrists, and I can’t take time off unless someone counts the laundry for me.',
    'Wrap Nadia’s chapped wrists in oilcloth and tally the next wash load for her.',
    'The wraps hold dry through the whole batch. You spot three different sets of initials on the last towel and quietly count it once.',
    'Soapy water soaks right through your bandage. She pulls the rags off and goes back to counting.',
    c=>!!c.met.barracksServant&&!c.s.chiefServant,{rep:{stacks:1}})
  patient('courtyardTrader','greenThumb',doc,30,
    'My thumb’s been stained green since payday. Tell me honestly — did I eat bad brahmin meat?',
    'Inspect the green stain on Bram’s thumb against the coins in his purse.',
    'It’s cheap copper oxidizing under fake gold plating, not food poisoning. He bites three coins before finding a real one. “Still checking my jerky, though.”',
    'He starts panicking about gangrene spreading up his arm, and you can’t pin down what caused the stain.',
    c=>c.s.metBram)
  patient('tunnelRunner','lampHead',doc,35,
    'I get pounding headaches whenever I sit still down here, yet the second I haul a load up to the cellar I feel fine.',
    'Inspect Trix’s kerosene lamp draft and check the tunnel airflow.',
    'Thick soot coats the inside of the lamp chimney — carbon monoxide from a clogged flue. Once cleared, she points out the fresh cold draft coming from the cistern ledge.',
    'The lamp flickers out completely. “Forget it — if I’m going to have a headache, I might as well get paid for it.”',
    c=>c.s.tunnelsDiscovered&&!c.s.chiefServant&&!c.s.cisternCleared)
  patient('correctionsGuard','sickDesk',doc,40,
    'Two guards have nodded off right at this desk in one week. If something contagious is going around Corrections, I want to know.',
    'Compare the guard shift log against the cellblock ventilation schedule.',
    'The exhaust fan shuts down at lights-out while the holding cells stay sealed — stale air is knocking guards drowsy. Barkus storms off to chew out the night shift.',
    'Half the log uses Vault City time and the rest uses the mess clock. Barkus snatches the ledger back in disgust.',
    c=>!c.s.joraFreed&&!c.s.barkusDistracted&&!c.dead('prisonerJora','vcDowntown'),{set:{barkusDistracted:true}})
  patient('valerieMech','hotEye',aid,15,
    'Grinder spark slipped right past my face shield. Hands off my precision mirror — grab the tin one instead.',
    'Hold the tin mirror steady and clean the tiny burn beside Valerie’s eye.',
    'Holding her shield up to the light, she spots a neat wire-sized hole punched through it. “Somebody pinched a piece of my mesh.”',
    'She gently takes the mirror back. “Looks like we’re both a little too shaky for eye work.”',
    c=>c.s.metValerie&&!c.d.saleLesson,{karma:1})
  patient('cassVisitor','bootTop',aid,20,
    'Broke my left boot in a hundred miles back — the right one’s been breaking my ankle in ever since.',
    'Clean and pad the raw blister rubbing against Cass’s boot collar.',
    'You pull a jagged nugget of quartz ore wedged deep in the lining. “Well look at that — my lost cut of the Redding run.”',
    'She takes half a step and winces back onto her barstool. “Guess that’s what these stools are built for.”',
    c=>c.s.metCass&&!c.d.overTap)
  patient('curtisBar','barRag',aid,15,
    'It’s barely a nick, I just hate customers spotting a stray red drop on their whiskey glass.',
    'Swap the soggy bar rag around Curtis’s cut thumb for a clean dry dressing.',
    'He flexes the tidy bandage in the light and slides you a cold glass of water on the house.',
    'The dressing ends up so bulky his thumb won’t fit through the pitcher handle anymore.',
    c=>c.s.metCurtis)
  patient('haldenBos','doubleGlass',doc,45,
    'I keep seeing two red helmet lights through my rangefinder. Give me a second opinion before I radio in an Enclave squad.',
    'Test Scout Torrence’s eyes separately and inspect his rangefinder glass.',
    'His vision is razor-sharp — there’s a hairline fracture splitting the prism glass, doubling a single sentry’s helmet lamp.',
    'He snaps the dust cap back onto the scope. “I’ll log it as probable contact. Thanks anyway.”',
    c=>c.s.metHalden&&!c.s.haleOutcome&&!c.dead('haleEnclave','vcPerimeterRidge'))
  function offer(c,person,skill){
    const h=cases.get(person?.id)
    if(!h||h.skill!==skill||c.d[h.id]||c.s.imprisoned||c.s.act1Outcome||!h.when(c)||
      person.dead||person.shaken||person.hostile||person.hp!==person.maxHP||person.zoneId!==(typeof deskZone2274==='function'?deskZone2274(c.zone,person.id):c.zone))return
    const clinic=skill===doc, key=skill+'Uses'
    const left=()=>typeof treatmentSlots2274==='function'?treatmentSlots2274(skill,c.p):c.p[key]??(clinic?2:3)
    const bonus=clinic?(c.bag.doctorsBag?20:0):(c.bag.fieldMedicKit?40:c.bag.firstAidKit?20:0)
    const use={apply:()=>{
      if(typeof recordTreatment2274==='function')recordTreatment2274(skill,c.p)
      else c.p[key]=left()-1
    },minutes:h.minutes}
    const row={id:h.id,ask:h.ask+' '+h.minutes+' min.',roll:[skill,bonus+10],
      when:t=>c.p===t.p&&left()>0&&!person.dead&&!person.hostile&&person.hp===person.maxHP&&h.when(t),
      line:h.ok,...use,...h.terms,fail:{...use,line:h.no}}
    return {row,start:h.start,empty:!left()}
  }
  return {cases,offer}
})();
