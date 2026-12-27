'use strict';
// The yard can be read with fingers, sound and habit. Each conversation
// keeps its own place, even if the player breaks off halfway through.
(({add,scene,news,greetings})=>{
  const spoken=(who,rows,during)=>scene(who,rows,{low:true,during});
  const yard=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  spoken('keeper',[
    {id:'bigBoots',ask:'“One. Two. Three. You got one foot missing.” Point at the prints.',
      line:'Mine go out. I walk back in the same holes. It’s got the boys on relief convinced I never come in.'},
    {id:'oneFoot',from:'bigBoots',ask:'Hop back in his tracks. Stop where the prints turn white.',
      set:{gaugeSeen:true},discovery:'return',
      line:'Christ, don’t lick it. That’s salt from the grate. There’s a pipe runs all the way to the doctor outside. Ask her why it’s dry.'},
    {id:'tellRelief',from:'bigBoots',ask:'Call to the other guards. “He comes BACK!”',
      heat:1,rep:{vaultCity:-1},line:'Took me three weeks to get out of a night shift. Now you’ve got a friend for life.'},
    {id:'myPrints',from:'oneFoot',ask:'“Then I go there and come back. Still here.”',
      line:'Maybe I didn’t see you go. Except the dust sticks to salt. Wash your feet at the doctor’s.'},
    {id:'walkBack',from:'myPrints',when:c=>c.s.returnGauge&&!c.s.annexAccess&&!c.s.maintenanceAdmitted&&!c.bag.annexCard,
      set:{annexAccess:true,maintenanceAdmitted:true},xp:25,reason:'reporting the broken drain on foot',minutes:30,rep:{vaultCity:1},
      ask:'Show him clean feet. “Need go inside too. Water stuck.” Take a half shift at the gate.',
      line:'All right. Half an hour on this side and then you go through. Same holes coming back. I’ve got a promotion riding on you.'}
  ],yard);
  spoken('clerk',[
    {id:'twoThumbs',ask:'“This one mine.” Put a thumb on the receipt. “Other one?”',
      line:'That goes in the box marked voluntary. I’ll even help you hold it down.'},
    {id:'blot',from:'twoThumbs',ask:'Give him the same thumb twice.',rep:{vaultCity:-1},
      line:'Won’t scan twice in one morning. Somebody’s been teaching you tricks. Get that ink off on somebody else’s desk.'},
    {id:'lickIt',from:'twoThumbs',ask:'Put both thumbs in your mouth. “Don’t want.”',
      line:'Leave it blank, then. You can tell the lady up at Council you weren’t asked. She collects cases like yours.'},
    {id:'rentThumb',from:'twoThumbs',ask:'“Two caps, one thumb.” Let him stamp it.',caps:2,karma:-3,later:'inkDry',
      line:'Here. This isn’t a sale, you understand. Five thousand such marks this year and Acquisition gets to keep the second truck.'},
    {id:'whoLast',from:'lickIt',ask:'“Did the old man say yes for me?”',
      line:'He made me leave the witness box clean. I asked him how you’d ever know. He said that was up to him.'}
  ],c=>!c.s.act1Outcome);
  news.set('inkDry',{where:'vcCouncil',after:45,return:true,unless:c=>c.dead('councilorMarsh'),
    note:'Marsh’s aide has a copy of a greasy thumbprint. It’s attached to the minutes of a meeting you never attended.',rep:{vaultCity:1}});
  spoken('cook',[
    {id:'seventh',ask:'Count plates. “Six people. Seven spoons.”',
      line:'I keep one clean. If the man in the next row goes, they take his dish before they move the body. Somebody might as well remember him.'},
    {id:'spotLess',from:'seventh',ask:'Polish the empty spoon on your sleeve.',
      line:'You know what you’re doing, don’t you? Mind the initials. One of those is Connar’s.'},
    {id:'ladle',from:'seventh',ask:'Hold out two hands. “Me and spoon both hungry.”',minutes:30,
      line:'You can both work. You get the pot. He gets to sit and watch. Half an hour. One guess which of you they pay.'},
    {id:'soupList',from:'spotLess',when:c=>c.bag.connarLedger&&!c.s.martaLedgerShown,
      ask:'Put the spoon on the matching marks in Connar’s book.',set:{martaLedgerShown:true},
      apply:c=>c.api.cell('ledger',1),discovery:'ledger',
      line:'Right. That’s us. We need the book inside the office past Vance. The page with the truck on it. Don’t take the one with the women’s names.'},
    {id:'soupPay',from:'ladle',ask:'“Pay him. He got no pockets.” Set the wage by the cookfire.',rep:{stacks:1},karma:3,
      line:'Two caps. I’ll put it aside for whoever has to dig the next hole.'},
    {id:'soupTake',from:'ladle',ask:'“I got pockets.” Ask for the two caps.',caps:2,bargain:'pay',
      line:'Fair enough. Now I need a volunteer to go tell the spoon he’s fired.'}
  ],yard);
  spoken('fitter',[
    {id:'keyTwice',ask:'“Your hand like this?” Make a fork with your fingers.',
      line:'A wrench. Good. Doesn’t work if you hold the open end. Know where I keep mine?'},
    {id:'inShoe',from:'keyTwice',ask:'Point at his boot. “In there.”',
      line:'That’s my toe. You ought to see the wrench that did it. Try the barrel near the cellar door. Count two white marks.'},
    {id:'myHands',from:'keyTwice',ask:'“One hand this way. One hand that way.” Twist.',
      line:'Not with your bare… Here. Put the handles on the same side. Tie ’em with the end of your belt. Turn your whole body.'},
    {id:'toeDebt',from:'inShoe',when:c=>c.s.tomaSpokeStacks&&!c.s.coatClaim&&!c.bag.jacket&&!c.s.caughtBy?.fitter,
      ask:'“Boy by fire says keep coat. Maybe fix toe.”',set:{coatClaim:'shoe'},rep:{stacks:1},later:'boot',
      line:'He needs a bed more than I need another coat. I’ll take it round to him. That was your coat, mind.'}
  ],c=>yard(c)&&!c.s.manifoldStatus);
  news.set('boot',{where:'stacksTenements',after:120,return:true,unless:c=>c.dead('tomaStacks')||c.dead('fitter','processingGate'),
    note:'Toma sleeps with a rolled coat under his knees. The old fitter kept the brass buttons.'});
  add('sump',[{id:'twoHandles',when:c=>c.d.myHands&&!c.s.conduitOpened,quest:'grate',
    minutes:40,set:{conduitOpened:true},xp:60,reason:'unseating the cover with a belt',
    ask:'Loop your belt round both handles the way the old man showed you. Pull for forty minutes.',
    line:'The buckle bites through your shirt. The two handles move together. You hear running water underneath.'}]);
  spoken('walker21',[
    {id:'ring',ask:'“Bell asleep?” Cup both hands against your ears.',
      line:'Don’t ring it yet. When it goes we all go. The Tower won’t see us once you make it dark.'},
    {id:'hideEyes',from:'ring',ask:'Close your eyes tight. “Now.”',
      line:'No, their eyes. In the pipe underneath the Annex, the light with the little wire running to it. Show Vex which one and he’ll mark it.'},
    {id:'sleepIn',from:'ring',ask:'“Some people can’t run. What about him?” Point at a limp.',
      line:'If we wait for every man who’s missing a toe we’ll all die here. Tell me who you mean.'},
    {id:'limp',from:'sleepIn',when:c=>!c.dead('fitter'),ask:'“One who fixes things. Toe like a bean.”',
      rep:{stacks:1},minutes:20,later:'handCart',
      line:'Sneed? I didn’t think… All right. Give me twenty minutes. Help me get that cart out from under the scrap.'},
    {id:'notRun',from:'sleepIn',ask:'“Me. I’m staying.”',apply:c=>c.api.cell('bell',-1),
      line:'Good you told me. When you hear it, get down. They can’t tell you joined the other side.'}
  ],c=>yard(c)&&!c.s.manifoldStatus);
  news.set('handCart',{after:120,where:'processingGate',return:true,unless:c=>c.dead('fitter')||c.dead('walker21'),
    note:'Old Sneed has oiled both wheels of the handcart himself. He calls it a hearse.'});
  spoken('tomaStacks',[
    {id:'ribs',ask:'Hold your chest where it hurt him. “Still?”',
      line:'Only when I laugh. Either tell me something very sad or tell me something I haven’t heard about this place.'},
    {id:'toldLost',from:'ribs',ask:'“I forgot the way home.”',
      line:'Me too. Well, there’s a trick. I get as far as the bend by the church, then I start over. Never have to see if anybody’s home.'},
    {id:'toldName',from:'ribs',ask:'“Yours is Toma. Tell me mine.”',line:'I know your name. Last time you asked, I gave you a number. That was a rotten thing to do.'},
    {id:'mouth',from:'toldName',ask:'“Tell cook I got one.”',later:'realName',
      line:'Tell her yourself. Oh. You mean, in case she has to write it down. Yes. I’ll tell her.'}
  ],c=>c.s.tomaSaved&&!c.s.chiefServant);
  news.set('realName',{after:65,where:'processingGate',return:true,unless:c=>c.dead('cook')||c.dead('tomaStacks','stacksTenements'),
    note:'One of the empty places at the planks has your name against it. The letters are very carefully formed.'});
  spoken('tessaStacks',[
    {id:'tessaKnot',ask:'“Who ties you up?” Work the knot off her wrist.',
      line:'I tie it. Reminder. Two loops for two papers. Names and dates first. Then the stamp. Put them together up at Council.'},
    {id:'manyLoops',from:'tessaKnot',ask:'“If I tie three I get three?”',
      line:'Three means I’m short a person. If I come to you with three knots, hide the one tied nearest my hand.'},
    {id:'bareWrist',from:'tessaKnot',ask:'Tie it loosely so she can shake it off when Security comes.',rep:{stacks:1},
      line:'You know, it took me a year to think of that. Leave it loose. The short man from Security likes to pull on things.'},
    {id:'tieMyself',from:'manyLoops',ask:'Put your finger through the third loop. “Found.”',
      line:'All right. You’ll do. If they take me, don’t give Marta’s book to the man at the windows. Take it straight to the deputy downtown.'}
  ],c=>yard(c)&&!c.dead('cook','processingGate')&&!c.s.sealDelivered);
  spoken('tunnelLurker',[
    {id:'mouthFull',ask:'“You say toll. Water say gurgle.” Wait for the next bubble.',
      line:'It just said thirty-five caps. You don’t hear it? Come down here nearer the pipe.'},
    {id:'downPipe',from:'mouthFull',ask:'Bend low. Shout, “OLD MAN! ONE HERE TAKING MONEY!”',minutes:10,
      line:'Hold on. Can you hear that? Somebody’s knocking back. How in hell did you know this line went through?'},
    {id:'noEars',from:'mouthFull',ask:'“Pipe got no pockets. Can’t pay.”',
      line:'You ever see how many caps you can fit in a length of three-inch? Don’t make me turn the valve.'},
    {id:'knockMore',from:'downPipe',ask:'Knock twice. “Want me to ask?”',rep:{stacks:1},
      xp:45,reason:'clearing the alcove by pipe',set:{griggsPacified:true},discovery:'toll',
      line:'Don’t bring the whole shift down on me. Take the alcove. Leave me the back wall. There’s a wire on the box. Watch it.'}
  ],c=>!c.s.griggsPacified&&!c.s.chiefServant);
  greetings.push((c,k)=>{
    if(k==='keeper'&&c.d.tellRelief)return 'Still on nights. Thank you very much.';
    if(k==='tomaStacks'&&c.d.boot)return 'I hear I’m wearing your coat.';
    if(k==='cook'&&c.d.realName)return 'You’ve a place at this table now. A name and everything.';
    if(k==='clerk'&&c.d.blot)return 'Keep your hands away from my stamp.';
  });
})(window.DistrictLife);
