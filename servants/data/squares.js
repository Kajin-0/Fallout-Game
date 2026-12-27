'use strict';
// The strip of yellow tape, the rubbed stamp and the two voices at count
// carry more information than the numbers on the docket.
(({add,scene,greetings,news})=>{
  const little=(who,steps,during)=>scene(who,steps,{low:true,during});
  const waiting=c=>!c.s.imprisoned&&!c.s.joraFreed&&c.s.dornResolved!=='soldJora'&&
    !c.dead('prisonerJora','vcDowntown');
  little('prisonerJora',[
    {id:'bean',ask:'“Got a bean behind your ear.”',
      line:'That’s a seed. Last one of the purple kind. The day they come back to the farm I’ll be the one with something to put in the ground.'},
    {id:'plantNow',from:'bean',ask:'“Now good.” Pry at the gap between two tiles.',
      line:'Look there. Dirt. And three other seeds. Hell. They had somebody else from home in here.'},
    {id:'eatBean',from:'bean',ask:'“If hungry?”',
      line:'Mom sent five. That answer your question? We’ll talk about the last one at supper.'},
    {id:'numberBeds',from:'plantNow',ask:'Hold up four fingers. “Four people in here?”',
      line:'Only three of us on that road. Butch got paid for three. If he asks for my price again you can ask who’s getting cheated.',discovery:'kin',
      apply:c=>{c.d.kin=1;}}
  ],waiting);
  little('correctionsGuard',[
    {id:'breakBread',ask:'“Three bowls. One gone. Who eats that?”',
      line:'If there’s nobody in the cell it goes back. They weigh it. You notice a man gets heavier and heavier working that kitchen?'},
    {id:'bowlBack',from:'breakBread',ask:'“I take it back. You watch.”',
      line:'Wrong way. Got to show the camera the bottom. They’re counting the bowls, you see. Twenty-four in, twenty-four out.'},
    {id:'lastLunch',from:'breakBread',ask:'“Mine already gone.” Rub your stomach.',
      line:'Drink some water, it’ll swell up. You think I don’t know? I was on that side two winters.'},
    {id:'showBowls',from:'bowlBack',ask:'Balance one upside down on your head and walk backwards into the frame.',
      when:c=>!c.s.barkusDistracted,heat:1,set:{barkusDistracted:true},
      line:'Twenty-five? One of those bowls has feet. Stark, roll it back. No. Further back. Keep the cell on hold for a minute.'}
  ],waiting);
  little('deputyRook',[
    {id:'twoHeads',ask:'Point at the bear. “Which one talks?”',
      line:'This one talks about freedom. The one behind him asks how many acres you’ve got. They send us to the same school.'},
    {id:'feedBear',from:'twoHeads',ask:'“Can’t put two faces in one bowl.”',
      line:'That’s where your Citizen friends come in. They keep the bowl. They’ve offered us half of what goes into it.'},
    {id:'biteBear',from:'twoHeads',ask:'Bite your collar. “Make him eat this.”',
      line:'Bring me one person who wore it against their will. See those yellow lights by Corrections? I know there’s somebody in there.'},
    {id:'freeBear',from:'biteBear',when:c=>!c.s.rookBriefed&&c.s.joraFreed&&c.s.dornResolved!=='soldJora'&&
        !c.dead('prisonerJora','vcDowntown')&&!c.s.chiefServant,
      ask:'“She talk. You listen. Leave the farm alone.” Tell him about Della.',
      set:{rookBriefed:true},minutes:30,xp:85,rep:{ncr:1},reason:'getting Della a hearing without her address',
      line:'All right. No survey crew. Send her round the back. I’ll enter her statement under my seal. We can make a bid on that.'}
  ],c=>!c.s.act1Outcome);
  little('permitClerk',[
    {id:'sickBox',ask:'“That box is sick. It’s sweating.”',
      line:'They made me carry it here from the cold room. You want to see what happens when it gets too warm?'},
    {id:'wrapBox',from:'sickBox',ask:'“Put it under my shirt.”',
      line:'No! Your shirt is full of hot you. Wet it first and wring it out in the shade. Do the same at the other end.'},
    {id:'letRot',from:'sickBox',ask:'“They’ll give you a cold one then?”',
      line:'They’ll give me a job in the quarry. They burn the old ones down there. Still in the boxes.'},
    {id:'carryCold',from:'wrapBox',ask:'“Dripping. Good?” Wet the cloth. Take the cooler to Lin.',
      when:c=>!c.bag.autoDocMeds,minutes:15,give:{autoDocMeds:1},set:{chemDilemma:'smuggled'},
      xp:35,reason:'taking the clinic’s cooler under a wet cloth',rep:{vaultCity:1},
      line:'Keep it wet. Take it to the tent beyond the gate. If Stark searches you he’s going to find it. Don’t tell him where you got it.'}
  ],c=>!c.s.chemDilemma);
  little('valerieMech',[
    {id:'missingBits',ask:'“Machine spat a tooth.” Hold out a little crescent of brass.',
      line:'Swarf. It makes more. Didn’t anybody tell you not to touch shiny things in a machine shop?'},
    {id:'tinTeeth',from:'missingBits',ask:'“Then where do all the teeth go?”',
      line:'Lid of that can. If you see any blue ones it’s running too hot. The rest I sell back to the man who sells me brass.'},
    {id:'tinFather',from:'missingBits',ask:'“Who told you?”',
      line:'My father. Over the radio. After I’d done it. I sat there bleeding all over a very good cutting chart while he told me what an idiot I was.'},
    {id:'tinSort',from:'tinTeeth',ask:'Separate the colors. Wait with the lid until she comes round. Half an hour.',
      set:{valerieTrust:true},minutes:30,xp:40,reason:'earning a place beside the maintenance lathe',
      line:'Two blue. I’ll back it off a little. Here’s a rag. Clean your hands before you show me what needs fixing.'}
  ],c=>!c.s.valerieTrust);
  little('drTroy',[
    {id:'mirror',ask:'“When that lid closes how do you get your head out?”',
      line:'There’s a catch on the inside. Same place on every Auto-Doc. The one in the Courtyard is a little stiff.'},
    {id:'underLid',from:'mirror',ask:'Get down and look under the rim.',
      line:'See the copper braid? That’s the part that comes loose. Tell the nurse at the tent to try it before she puts a child in there.'},
    {id:'pushDown',from:'mirror',ask:'“Show me. You first.”',
      line:'I gave up being my own patient when they let the first-year students in. You wouldn’t happen to be related to one of them?'},
    {id:'countBraid',from:'underLid',ask:'Practice the latch with your eyes closed. Twenty minutes.',
      when:c=>!c.s.courtyardAutoDocFixed,minutes:20,discovery:'clinic',
      line:'Now you can thread that braid without putting your head in the damn thing. Go on. The nurse outside will want to see it.'}
  ]);
  little('citizenPhyllis',[
    {id:'lowLift',ask:'“Big wheel. You ever roll it away?”',
      line:'I tried once. Got as far as Level One and a day at the clinic upstairs. Which direction are you trying to go?'},
    {id:'goHome',from:'lowLift',ask:'“Back to before. When they didn’t have me.”',
      line:'I used to look in the files for the day Mother came in. They told me the first day on the record was the day she was born. She was twenty-seven.'},
    {id:'downLift',from:'lowLift',ask:'“Button at bottom.”',
      line:'That takes you to somebody else’s room. They need the thumb of a man who’s been dead eighteen years. The call light still works.'},
    {id:'lettersLift',from:'goHome',when:c=>c.s.patronCharterFound&&!c.s.phyllisCode,
      ask:'Point to Calloway’s name on the ribbon. “His first day too?”',
      set:{phyllisCode:true},xp:40,reason:'getting Phyllis to set the archive prompt',
      line:'I can put his name into the prompt for you. Remember the eight. When it asks for the rest, press the one with the handle of the drawer.'}
  ]);
  little('proconsulExam',[
    {id:'smartPaper',ask:'“How big a paper for a whole person?”',
      line:'This big. See the line along the bottom? The test begins when the pencil crosses it. You get one chance.'},
    {id:'foldPaper',from:'smartPaper',ask:'Fold the bottom of the sheet away. “Now I do two?”',
      line:'You have half a test. Which, on the evidence, is probably a fairer arrangement. I can’t accept half.'},
    {id:'copyPaper',from:'smartPaper',ask:'Put a finger either side of the line. “Which side you on?”',
      line:'I was born on this side. My mother passed. I never took it. I hope you appreciate I didn’t have to tell you that.'},
    {id:'measurePaper',from:'copyPaper',when:c=>c.d.felt&&!c.d.askedFirst,
      ask:'Show him the bitten ring. “Could you pull me through?”',apply:c=>{c.d.askedFirst=1;},
      line:'I could have put my hand in that machine. I didn’t. Show this to Marsh when it comes your turn to tell her about Guthrie.'},
    {id:'cheatPaper',from:'foldPaper',ask:'Trace the edge in pencil, right over the line. Use up the one try.',
      set:{citizenshipAttempted:true,lowIntMercer:true},xp:25,reason:'drawing a boundary on the Citizenship Test',
      line:'It reads a line of nines. Very neat. Wrong on every question. You have my condolences. Leave the pencil.'}
  ],c=>!c.s.citizenshipAttempted&&!c.s.citizenshipPassed);
  little('oldSkeev',[
    {id:'cityWord',ask:'“Show paper. I like the letters.”',
      line:'Sixty. You can look at the top of it. Best type in the city. From here to the river they’ll know where you came from.'},
    {id:'citySpell',from:'cityWord',ask:'“Like outside? One tall, one little, one tall.” Trace the letters in the air.',
      line:'Little one goes second? On the gate? You’re sure? Curtis, don’t sell any more out of that stack.'},
    {id:'cityCount',from:'cityWord',ask:'“I had sixty. I put two together. Now I got thirty.”',
      line:'Black magic. Turn out both pockets and I’ll lift it. No? Well, that’s still the sharpest answer I’ve had all day.'},
    {id:'cityPrice',from:'citySpell',ask:'“Tall one. Little one. I show you for five.”',
      caps:5,bargain:'goods',later:'proofread',
      line:'Here. Don’t let that go to your head. I’m taking this back the first time I hear you spell it right.'}
  ],c=>!c.s.skeevDeal);
  news.set('proofread',{after:90,where:'vcSpittoon',return:true,unless:c=>c.dead('oldSkeev'),
    note:'There’s a whole stack of bad passes in the stove. Skeev has saved one as a sample.'});
  little('redGambler',[
    {id:'oneCard',ask:'“One red man. You losing?”',
      line:'No. That red one’s my brother. Goes everywhere I go. Give him a kiss for luck.'},
    {id:'cardBack',from:'oneCard',cost:3,ask:'Buy a seat for three caps. Kiss the back of the card. Scratch at the raised corner.',
      line:'Get your mouth off that. A man keeps a nail long for a reason. Every pretty lady in that deck has that same little mark.'},
    {id:'cardFace',from:'oneCard',ask:'“I don’t kiss married men.”',
      line:'Well he won’t tell her. She’s been sleeping with the ace of clubs since the cards were printed.'},
    {id:'cardSister',from:'cardBack',ask:'“I got a brother too. He takes people away.” Ask for your seat money back.',
      when:c=>c.d.cardBack===1,karma:-2,caps:3,
      line:'All right. Your three. Next time you bring him I’ll cut him in.'},
    {id:'cardCurtis',from:'cardBack',ask:'Leave it face down on Curtis’s bar. “Feel the corner.”',when:c=>!c.dead('curtisBar'),
      karma:3,later:'thumb',line:'You’ll have me earning a living. What kind of person does that to his friends?'}
  ]);
  news.set('thumb',{after:180,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar')||c.dead('redGambler'),
    note:'Red’s dealing in mittens. The other players have bought Curtis a round.'});
  greetings.push((c,id)=>{
    if(id==='oldSkeev'&&c.d.proofread)return 'Don’t spell anything out loud. I’ve just got over the last batch.';
    if(id==='correctionsGuard'&&c.d.lastLunch)return 'You had something to eat yet?';
    if(id==='deputyRook'&&c.d.freeBear)return 'She gave me names. I kept my end. No addresses.';
    if(id==='curtisBar'&&c.d.thumb)return 'You know what? He won twice as much with the mittens.';
  });
})(window.DistrictLife);
