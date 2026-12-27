'use strict';
// Ask after the people left doing the work. A general "quest done" is
// insufficient evidence. Every one of these conversations has a specific
// cause and confers no second payment, even after leaving the district.
(({add,rows})=>{
  function ask(who,id,after,question,short,line,when){
    const {quest}=rows.get(after);
    if(!quest)throw Error('Missing resolution '+after);
    add(who,[{id,after,ask:'“'+question+'”',simple:'“'+short+'”',line,
      when:c=>c.q[quest]===after&&(!when||when(c))}]);
  }

  ask('cook','thirdCall','whistle','I heard your third whistle. What did it mean?','Three. What mean?',
    'I’m coming. There’s one for stay there and two for go home and I couldn’t think of the one for hang on to that poor bastard till I get across the yard.');
  ask('tomaStacks','lastDress','binding','How’d that dressing hold up on the way over?','Still tied?',
    'Slipped on the steps. I got it tight again. I used to change my father’s dressings. Swore blind it didn’t hurt him. I owe him an apology.');
  ask('barracksServant','wheelRut','laundry','I paid six to get Toma out of there under your sheets. That the going rate?','Six to hide man. Lots?',
    'Four for the ride. Two for pretending we never had a passenger. You’re eating into the second part.');
  ask('followersMedic','stoolHeight','morgue','Edie took the work in the cold room. Did she get the stool?','Edie got seat?',
    'Had to saw an inch off one leg. She hung a little curtain across the end. It’s the only private room I’ve got now.',
    c=>!c.dead('stServant2','stacksTenements'));
  ask('dtCitizen2','sidePlate','winter','What did you serve Edie on her first night back?','What Edie get?',
    'The heel of the loaf, hot, a little butter. She never cared for the middle. You see? I know these things.',
    c=>!c.dead('stServant2','stacksTenements'));
  ask('stServant2','borrowedNight','backStitch','Are they letting you stay in the airing room?','Cot dry?',
    'So warm I asked them to move it away from the stove. You should have seen me. Asking somebody to move my bed.');
  ask('stServant4','tinHandle','tether','Is that line Rico tied to your apron pulling too hard?','Pull hard?',
    'He rolls up the cloth. His waist is red. He pulls the line twice and a little tin comes swinging down from the landing.');
  ask('keeper','twoOut','duty','Two out for the old painter. Which ones?','Who went?',
    'That’s why I carry a die. One boy asked to roll it himself. I’ll never make that mistake again.');
  ask('fitter','newLintel','rollGrate','I pulled the whole frame out in the Annex. How bad is it?','I broke big piece.',
    'I know. Heard it hit bottom when I was eating. Here’s what you do. Tell everybody not to stand on the nice straight edge.');
  ask('ricoStacks','littleBlade','shim','I took the Annex hinge out with a blade. Will the trapdoor on this end lift?','Cut gate. Open this end?',
    'Lift the whole street if you want. See the sliver of daylight down there? The hinge used to be the hard part.');
  ask('barracksServant','washOrder','ration','I put my impound money into your wash. Who gets the first tub?','My money. Who first?',
    'The women that fetch the water. There was nearly a fight about that. I offered to let the men fetch it. No fight.');
  ask('courtyardTrader','lightEnvelope','clerkPay','I took seventeen for my parcel. Was I robbed?','Good pay? Seventeen?',
    'You came out ahead. I’ve got a man up there works a week for sixteen. Try to look a little disappointed if you see him.');
  ask('fieldClerk','wrapperRead','filers','Do you remember the list you stamped through the wrapper?','You stamp. You read?',
    'I can’t remember reading any such thing. I can testify to that effect. Please use the exact words I’ve just given you.');
  ask('tessaStacks','cheapLots','publicStamp','I stood there while he read out every price. Do we put them up here?','I make him read. Put prices here?',
    'I’ll write the highest and the lowest. They’ll all think they’re the lowest. I’ll leave a bit of chalk.');
  ask('fitter','kneeDeep','wade','I held your flap open till the last of the water ran out. How many can fit?','I stood in cold. How many go?',
    'One at a time. Give the first man a light. Give the second one his boots. They’ll wait for each other.');
  ask('walker21','lampTrial','glow','I burnt the motor out. What are you listening for now?','Lights ready. Why listen?',
    'That little bit of time between the switch and the shouting. It’s enough if you’ve got your boots on already.');
  ask('followersMedic','twoCourses','triage','We put two courses away for tonight. Who decides?','Two left. Who gets them?',
    'I give the first to the sickest person who can make it. The second goes to somebody I’m wrong about.');
  ask('permitClerk','toePrint','loadCold','I put the case in the machine outside. It took a woman’s toe for a fingerprint.','Machine liked her foot.',
    'A toe. Well, that explains the low success rate on the return visits. Do you suppose she remembered which foot?');
  ask('correctionsGuard','visitorDebt','surety','Whose name did you put in the book after Della left?','You write me down?',
    'There’s a little column for whoever walked out. Great big one for whoever’s going to bring them back.');
  ask('joraStacks','badBuckle','roller','How’s the foot you got under that shutter?','Foot hurt?',
    'Pink and ugly. There’s a buckle under there got me out of Corrections. Next time you’re in town ask after it.');
  ask('curtisBar','highBack','backstop','I got Butch off a woman’s back. Who had me covered by the stove?','Butch quit. Who at stove?',
    'You could have looked yourself. That’s where I keep the long broom. It’s got a real convincing muzzle on it.');
  ask('oldSkeev','trueSlug','brassFace','The Registry spat a Charter at me for one bent coin. Do you sell those?','Bent coin worked. You sell?',
    'That’s a Citizen’s key. You’re supposed to give it back. Did you? Don’t answer that. We should talk outside.');
  ask('proconsulExam','queueNine','badNumber','I got my papers by sitting on the floor calling out nine. Do you take numbers?','Nine! Work here too?',
    'Yes. We had a similar problem. You’ll notice there’s nowhere soft to sit here.');
  ask('permitClerk','noVisit','wardPardon','I got the Council to leave your clinic alone. How quiet do you want it kept?','No guards now. Tell?',
    'Quiet enough that the first scared woman through my door doesn’t ask me twice. I’ll tell her. You leave it there.',
    c=>!c.dead('chamberCorvus','vcCouncilChamber'));
  ask('deputyRook','dryRibbon','pouch','What happens to Guthrie’s evidence when the pouch gets south?','What they do with knife story?',
    'A clerk weighs it. Somebody a grade above me will decide what we can ask the City to give us in exchange for forgetting it.');
  ask('chamberMarsh','openSeat','corroborate','Is there a seat in there for someone who testified about the aide?','Where I sit after I tell?',
    'There are no seats for witnesses. I’ll stand up when you come in. We’ll see who else does.');
  ask('haldenBos','badHarness','straps','That soldier took my help with his harness. Did you see how it sat?','I fix his straps. You see?',
    'I saw a man who could march another hundred miles. You could have done us the courtesy of leaving him a limp.');
  ask('caravanMira','loadAgain','weighedIn','The master says put the next load on by hand. He’s paying the thirty.','He pay all. Load by hand.',
    'He said by hand? Next one I’ll carry the thirty in my teeth. Now let me get a look at the scales myself.');
  ask('barPatron1','dryFeet','softWear','I gave him a bottle for your boots. You’ll keep them on?','Bottle for boots. Keep on?',
    'I’ll sleep in them. If he touches that bottle he’ll get to find out if he can walk straight tomorrow.');
  ask('tunnelRunner','spearRack','leadToe','I got the tape. My spear’s holding that locker open if you want it.','Tape safe. Spear in water. Want?',
    'I’ll tell the next fellow who comes through with a fishing line. If he brings up a box of money I’ll pretend I never heard of you.');
})(window.DistrictLife);
