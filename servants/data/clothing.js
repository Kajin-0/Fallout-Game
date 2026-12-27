'use strict';
// Only the garment on the character counts. A pack full of other people's
// uniforms doesn't change what someone sees. No change to gate or scanner checks.
(({add})=>{
  function wear(worn,who,id,ask,simple,line,terms={}){
    const {when,...effect}=terms;
    add(who,[{worn,id,ask:'“'+ask+'”',simple:'“'+simple+'”',line,...effect,
      when:c=>(c.p.armor||'suit')===worn&&(!when||when(c))}]);
  }

  wear('suit','clerk','stitchCount','Will they take the number off at the sale?','They cut off numbers?',
    'They tried. The reader picked up the pattern of the holes. I could get you a coat. Well, I could tell you where to buy one. Try Bram.');
  wear('suit','tessaStacks','hotSoak','How do you get a stain out of this blue?','How wash blue?',
    'Cold. Don’t let them put you in with the whites. One blue cuff comes out and the whole barracks has to go up on the line again.');
  wear('suit','stServant2','keepBlue','How much can you tell about me from this?','What I look like?',
    'From the back? Somebody who can get me a room. Then you turn round. You’re wearing a price on the front.',{when:c=>!c.q.bed});
  wear('suit','stServant4','liftPalm','This yellow on my back. Can you make it out from up there?','See yellow up there?',
    'He draws a thirteen in the palm of your hand. From the lift, across half a street, he could read your back. He never heard you coming.',
    {when:c=>c.d.countKnuckles&&!c.q.signs});
  wear('suit','followersMedic','sameBlue','Why does the little fellow flinch every time I turn around?','Boy scared of blue?',
    'The blue ones come for his sister on bath day. It’s only two hours. He’s getting good at sitting still for two hours.');
  wear('suit','prisonerJora','barCode','Why are you looking at my shoulder?','What on me?',
    'I thought the blue was my turn to go upstairs. Hold still. If he comes back, act like I’m having trouble standing up.',
    {when:c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.d.fall&&!c.dead('correctionsGuard')});
  wear('suit','caravanMira','brightLane','Can they see me from the road?','They see thirteen?',
    'From the other side of the grade. I used to wear something like that. First thing I bought with my own money was a needle.');
  wear('suit','drTroy','examGown','Must I take this off for an examination?','Take blue off?',
    'For what I’d like to know, I need a square inch of the lining. Every wash leaves a little bit of home in the collar.');

  wear('jacket','keeper','oldCollar','I thought you wanted that number covered. Why the funny look?','Blue gone. What?',
    'Your collar’s turned up. Everybody we have to fetch in from the highway thinks that makes them look dangerous.');
  wear('jacket','tomaStacks','windBreak','Here. Get behind my coat till that grit blows past.','Stand here. No dust.',
    'Thanks. I could tell a man where I was bought from the smell of that leather. Two doors down from the vats.',
    {minutes:10,when:c=>c.s.tomaSaved});
  wear('jacket','fitter','hookCoat','Where’s the tear you see coming?','Rip where?',
    'Armpit. All the new hands hang a wrench by the head so it bounces up and catches when they run. Turn it round.');
  wear('jacket','cook','ragPocket','Why’d you put the spoon in my coat?','My spoon?',
    'I gave you the one with a hole in it. Brass spoon like that, you bite the end when they do a count. Keeps a good set of teeth in your head.');
  wear('jacket','oldSkeev','passSeam','How many passes would go in this lining?','How many hide here?',
    'Three. Four if they don’t bend you at the waist. No, keep it on. I’ll show you on the man next to you.');
  wear('jacket','redGambler','armBand','You want me to roll up both sleeves?','You see hands?',
    'One. I want to see the stitching on that cuff. I had a coat as nice as yours about a hand and a half ago.');
  wear('jacket','cassVisitor','tailWind','How far north will this coat get me?','Warm enough?',
    'About to the last place you can turn back for a blanket. Sew the pockets shut. You want your hands when you go down on the ice.');
  wear('jacket','caravanScout','backShade','Can you make out what’s on the shirt under this?','You see blue?',
    'Not till you reach up. That’s why they hang a good bag high on the wagon. Every hand sticks an arm up to see what it weighs.');

  wear('leather','tunnelLurker','twoVests','How many layers have you got in those shoulders?','Yours thicker?',
    'One more than you. I sleep on the side with two. Anything comes at me in the night I roll over on it.');
  wear('leather','innerGateGuard','dryBrand','Are you looking for a brand on the hide?','What stamp?',
    'An old entry punch. More vests come back through this gate than men. Take that as friendly advice. You still need a pass.',
    {when:c=>!c.s.downtownCleared&&!c.bag.downtownPass&&!c.s.citizenshipPassed&&!c.s.vault8ComputerHacked});
  wear('leather','curtisBar','barWax','What’ll get the beer off this breastpiece?','Beer on me.',
    'Leave it. Put some on the rest. That’s two weeks’ wages in waterproofing you got there.');
  wear('leather','dornBounty','cutHide','Why are you looking at the gap below my arm?','Hole here?',
    'Because I take people for a living and I like to see where I can get a good hold. It’ll be the last place you look.',
    {when:c=>!c.s.dornResolved});
  wear('leather','ricoStacks','strapReach','You could carry a tool under that strap.','Tool go here?',
    'Short one. I tried it with the big wrench. It’s been a good six months since I could whistle right.');
  wear('leather','chamberRook','creak','Am I allowed in here in leather?','Hide all right?',
    'I used to ask people to take it off. It makes that little noise before a man gets up. Now I like the warning.');

  // An ordinary source of metal here is a bounty hunter's corpse. Only
  // someone who knew him and saw the coat can even ask who wore it first.
  wear('metal','bexCistern','tinDrum','How far down could you hear those plates?','Me loud?',
    'Let me put it this way. I knew which leg you’d lead with when you got to the hatch.');
  wear('metal','joraStacks','cutRivet','You know this notch under the buckle?','You know this?',
    'He caught me with that once. The blood took a week coming out of my good blouse. If you mean to keep it, turn it round.',
    {when:c=>c.s.dornResolved==='duel'&&c.dead('dornBounty','vcSpittoon')});
  wear('metal','pitPromoter','tinBell','Any call for this in the pit?','Fight in iron?',
    'Sure. You stand by the ropes. When it’s time to stop, I hit you with the little hammer.');
  wear('metal','valerieMech','coldRivet','I’ve got one plate cutting into the next.','Why it grind?',
    'Soft iron rivets. The rest of it’s harder than my drill. You keep twisting around like that, you’re going to undress in a hurry.');

  wear('combat','haldenBos','greenLot','Can you tell where the plates were made?','Where green come from?',
    'Civil order stock. Cheap harness, good plate. The man in front was supposed to stand his ground. The rest were expected to step over him.');
  wear('combat','correctionsGuard','greenBack','You came to attention when you saw this.','You stand up for green?',
    'From the stairs you could be my relief. From here I see the badge isn’t there. Keep clear of the cells.');
  wear('combat','permitClerk','fieldCase','Do your dressings fit under this?','Bandage go inside?',
    'Under the arm, yes. If I have to take it off to get at your chest I don’t send a bill till I hear you’re eating solid food.');
  wear('combat','proconsulExam','polish','Does the uniform count for anything in here?','Green help?',
    'I used to give a point for turnout. Then a man got all the way to the oath before anybody thought to check whose uniform it was.');
})(window.DistrictLife);
