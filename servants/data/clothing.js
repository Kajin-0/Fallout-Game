'use strict';
// Only the garment on the character counts. A pack full of other people's
// uniforms doesn't change what someone sees. No change to gate or scanner checks.
(({add})=>{
  function wear(worn,who,id,ask,simple,line,terms={}){
    const {when,...effect}=terms;
    add(who,[{worn,id,ask:'“'+ask+'”',simple:'“'+simple+'”',line,...effect,
      when:c=>(c.p.armor||'suit')===worn&&(!when||when(c))}]);
  }

  wear('suit','clerk','stitchCount','Will they strip the Vault 13 number off my suit at the auction?','They cut the number off my jumpsuit?',
    'They tried once — the scanner still read the stitch holes. I’d get you a coat if I could, or at least tell you where to buy one. Try Bram in the Courtyard.');
  wear('suit','tessaStacks','hotSoak','How do you get grime out of this blue Vault jumpsuit?','How do you wash this blue suit?',
    'Cold water only — and never let them toss it in with the whites. One bleeding blue cuff and the whole barracks has to re-wash their sheets.');
  wear('suit','stServant2','keepBlue','What does a Vault suit like this tell people around here?','What do I look like in this blue suit?',
    'From behind? Someone important who could get me a real room. Then you turn around and I see the auction tag on your chest.',{when:c=>!c.q.bed});
  wear('suit','stServant4','liftPalm','Can you really spot the yellow 13 on my back from up on the scaffold?','Can you see the yellow numbers from up there?',
    'He traces a 13 slowly in your palm. Even from the lift half a street away, he could read your back long before you got close.',
    {when:c=>c.d.countKnuckles&&!c.q.signs});
  wear('suit','followersMedic','sameBlue','Why does that kid flinch every time I turn around in this jumpsuit?','Why is the kid scared of my blue suit?',
    'Vault City attendants in blue uniforms haul his sister away for inspection every bath day. Takes two hours, and he’s learned to sit dead still the whole time.');
  wear('suit','prisonerJora','barCode','Why are you staring at my jumpsuit shoulder?','What are you looking at on my shirt?',
    'Thought a blue jumpsuit meant guards coming to take me upstairs. Stay close — if Barkus turns back, act like I’m too weak to stand.',
    {when:c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.d.fall&&!c.dead('correctionsGuard')});
  wear('suit','caravanMira','brightLane','Can people really spot this bright Vault suit from the highway?','Can they see my blue suit from far away?',
    'Clear from the top of the ridge. I used to wear a bright uniform myself — first thing I bought with my own caps was a sewing needle to dye and patch it.');
  wear('suit','drTroy','examGown','Do I have to take this jumpsuit off for a medical exam?','Take my blue suit off?',
    'To learn what I want to know, I only need a square inch of the collar lining — every wash leaves trace chemistry from wherever you came from.');

  wear('jacket','keeper','oldCollar','I covered up the Vault suit like you told me — why the suspicious look?','I hid the blue suit. What’s wrong now?',
    'You’ve got your jacket collar popped up. Every drifter we drag in off the highway thinks a turned-up collar makes them look tough.');
  wear('jacket','tomaStacks','windBreak','Here — step behind my leather jacket until this dust gust blows past.','Stand behind my coat to block the dust.',
    'Thanks. I could tell where a man was bought just from the tanning smell on that leather — two doors down from the vats.',
    {minutes:10,when:c=>c.s.tomaSaved});
  wear('jacket','fitter','hookCoat','You’re eyeing my jacket — where’s the seam about to tear?','Where is my coat going to rip?',
    'Right under the armpit. Every green mechanic hooks a wrench head-up on their belt so it snags when they run. Flip the wrench around.');
  wear('jacket','cook','ragPocket','Why did you slip a brass spoon into my jacket pocket?','Why’d you put a spoon in my pocket?',
    'That’s the one with the worn hole in the handle. Bite down on a brass spoon during headcount — keeps you from grinding your teeth to nubs.');
  wear('jacket','oldSkeev','passSeam','How many forged passes could you hide inside this jacket lining?','How many passes fit inside my coat?',
    'Three easily — four if nobody makes you bend over at the gate. Keep it on, I’ll demonstrate on the guy next to you.');
  wear('jacket','redGambler','armBand','Want me to roll up both jacket sleeves before we play?','Want to check my sleeves for cards?',
    'Just one — I’m admiring the cuff stitching. Used to own a leather jacket just as sharp as yours, about a hand and a half ago.');
  wear('jacket','cassVisitor','tailWind','How far north will a leather jacket like this keep me warm?','Is this coat warm enough for up north?',
    'Just far enough that you’ll wish you’d turned back for a blanket. Sew the pockets shut — you want your hands free when you slip on the ice.');
  wear('jacket','caravanScout','backShade','Can you still tell I’m wearing a Vault jumpsuit underneath this jacket?','Can you still see my blue shirt?',
    'Not until you reach overhead. That’s why caravan bosses stack heavy crates high on the wagon — makes every new hand lift their arms.');

  wear('leather','tunnelLurker','twoVests','How many layers of hide are padded into your shoulder armor?','Is your leather armor thicker than mine?',
    'One layer thicker than yours. I always sleep on the double-plated side so if something lunges in the dark, I just roll onto it.');
  wear('leather','innerGateGuard','dryBrand','Looking for an old livestock brand on my leather armor?','What stamp are you looking for on my armor?',
    'Checking for an old gate entry punch. More leather vests come back through this archway than the mercs who wore them. Friendly tip — you still need a Day Pass.',
    {when:c=>!c.s.downtownCleared&&!c.bag.downtownPass&&!c.s.citizenshipPassed&&!c.s.vault8ComputerHacked});
  wear('leather','curtisBar','barWax','What’ll scrub spilled beer off a leather breastplate?','How do I get beer off my armor?',
    'Don’t scrub it — rub more into the rest of it. That’s two weeks’ worth of free waterproofing.');
  wear('leather','dornBounty','cutHide','Why do you keep eyeing the strap gap under my armor’s arm?','Why are you staring under my arm?',
    'Because I haul bounties for a living, and I like knowing where I can grab a solid hold. Usually the last weak spot a target checks.',
    {when:c=>!c.s.dornResolved});
  wear('leather','ricoStacks','strapReach','Looks like you could tuck a hand tool right under that chest strap.','Can I carry a tool under this strap?',
    'Only a short one. I tried strapping a heavy pipe wrench there once — took six months before my ribs healed enough to whistle straight.');
  wear('leather','chamberRook','creak','Is leather armor actually allowed inside the Council Chamber?','Am I allowed in here wearing leather?',
    'I used to tell visitors to leave squeaky leather outside. Now I appreciate the warning creak whenever someone’s about to stand up.');

  // An ordinary source of metal here is a bounty hunter's corpse. Only
  // someone who knew him and saw the coat can even ask who wore it first.
  wear('metal','bexCistern','tinDrum','How far down the tunnel could you hear these metal armor plates clanking?','Am I super loud in this metal armor?',
    'Let’s put it this way: I could tell which foot you stepped with before you even reached the cistern hatch.');
  wear('metal','joraStacks','cutRivet','Do you recognize this jagged notch under my armor’s belt buckle?','Do you recognize this scratch on my metal armor?',
    'Butch clipped me with that exact rivet once — took a week to wash the blood out of my good blouse. If you’re keeping his armor, turn the buckle around.',
    {when:c=>c.s.dornResolved==='duel'&&c.dead('dornBounty','vcSpittoon')});
  wear('metal','pitPromoter','tinBell','Any chance you let fighters wear metal armor in the pit?','Can I fight in my metal armor?',
    'Sure — stand right by the ropes, and when the round ends I’ll ring you with a little hammer instead of the bell.');
  wear('metal','valerieMech','coldRivet','One of these steel armor plates keeps grinding into the next one.','Why is my metal armor scraping?',
    'Cheap soft-iron rivets holding hardened plate. Keep twisting like that and the whole breastplate’s going to pop off mid-fight.');

  wear('combat','haldenBos','greenLot','Can you tell where this green combat armor was manufactured?','Where did this green armor come from?',
    'Old civil-defense issue — cheap webbing, solid chest plates. The point man was supposed to hold the line while the rest of the squad stepped over him.');
  wear('combat','correctionsGuard','greenBack','You snapped to attention when I walked in wearing this combat armor.','Did you salute my green armor?',
    'From the stairs you looked like my shift relief. Up close I see there’s no Vault City badge on it — keep clear of the holding cells.');
  wear('combat','permitClerk','fieldCase','Can you get field bandages underneath combat armor plates?','Can you patch me up under this armor?',
    'Under the arm seams, sure. If I have to unbuckle the chest plate, I don’t even send a bill until I see you eating solid food again.');
  wear('combat','proconsulExam','polish','Does wearing crisp combat armor count for anything on the Citizenship exam?','Does wearing guard armor help me pass?',
    'I used to award a point for neat turnout — until an applicant made it all the way to the oath before anyone checked whose armor he’d stolen.');
})(window.DistrictLife);
