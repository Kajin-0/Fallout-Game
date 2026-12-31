'use strict';
// The strip of yellow tape, the rubbed stamp and the two voices at count
// carry more information than the numbers on the docket.
(({add,scene,greetings,news})=>{
  const little=(who,steps,during)=>scene(who,steps,{low:true,during});
  const waiting=c=>!c.s.imprisoned&&!c.s.joraFreed&&c.s.dornResolved!=='soldJora'&&
    !c.dead('prisonerJora','vcDowntown');
  little('prisonerJora',[
    {id:'bean',ask:'“Hey, you’ve got a little bean tucked behind your ear.”',
      line:'That’s a seed — last purple heirloom bean I’ve got. The day my family gets back to the farm, I’ll still have something to plant.'},
    {id:'plantNow',from:'bean',ask:'“Plant it right here!” Poke at the cracked floor tile.',
      line:'Wait — there’s dirt under that tile... and three other seeds! Damn, they had someone else from my home locked in here too.'},
    {id:'eatBean',from:'bean',ask:'“What if you get super hungry?”',
      line:'Mom sent five seeds — does that answer your question? We’ll talk about the last one at supper.'},
    {id:'numberBeds',from:'plantNow',ask:'Hold up four fingers. “Four people from your farm got taken?”',
      line:'Only three of us on that road — and Butch already got paid for all three. If he tries collecting my bounty again, ask who he’s cheating.',discovery:'kin',
      apply:c=>{c.d.kin=1;}}
  ],waiting);
  little('correctionsGuard',[
    {id:'breakBread',ask:'“Three food bowls on the cart, one missing — who ate it?”',
      line:'Empty cells send bowls straight back to be weighed. Ever notice how cooks keep gaining weight in that kitchen?'},
    {id:'bowlBack',from:'breakBread',ask:'“I’ll carry the bowl back! Watch me.”',
      line:'Wrong side up — you’ve got to flash the bottom at the security camera so they count them right. Twenty-four in, twenty-four out.'},
    {id:'lastLunch',from:'breakBread',ask:'“Mine’s already gone.” Rub your empty belly.',
      line:'Drink some water and it’ll fill you up. Think I don’t know? I spent two winters on the hungry side of the fence.'},
    {id:'showBowls',from:'bowlBack',ask:'Balance a bowl upside down on your head and march backward past the security camera.',
      when:c=>!c.s.barkusDistracted,heat:1,set:{barkusDistracted:true},
      line:'Twenty-five bowls?! Why does one of those bowls have legs?! Stark, rewind that tape — hold the cell lock for a second!'}
  ],waiting);
  little('deputyRook',[
    {id:'twoHeads',ask:'Point at the two-headed NCR bear patch. “Which head talks?”',
      line:'Front head talks about freedom; the back head asks how many acres you own. They train both heads at the same school.'},
    {id:'feedBear',from:'twoHeads',ask:'“Two heads can’t both fit in one food bowl!”',
      line:'That’s where Vault City’s Citizens step in — they keep the bowl and offer us half of whatever gets poured inside.'},
    {id:'biteBear',from:'twoHeads',ask:'Tug at your servant collar. “Make your bear chew on this!”',
      line:'Bring me one person forced into servitude against their will. See those yellow detention lights at Corrections? I know someone’s locked in there.'},
    {id:'freeBear',from:'biteBear',when:c=>!c.s.rookBriefed&&c.s.joraFreed&&c.s.dornResolved!=='soldJora'&&
        !c.dead('prisonerJora','vcDowntown')&&!c.s.chiefServant,
      ask:'“Della will tell you everything, just promise you’ll leave her farm alone!”',
      set:{rookBriefed:true},minutes:30,xp:85,rep:{ncr:1},reason:'getting Della a hearing without her address',
      line:'Deal — no NCR survey crew near her farm. Send her around back so I can seal her testimony and build a case.'}
  ],c=>!c.s.act1Outcome);
  little('permitClerk',[
    {id:'sickBox',ask:'“Hey, your medicine box is sweating — is it sick?”',
      line:'They made me haul it straight from cold storage. Stick around and you’ll see what happens if it warms up.'},
    {id:'wrapBox',from:'sickBox',ask:'“I can hide it inside my shirt!”',
      line:'No! Your body heat will ruin it! Soak a cloth in cold water, wring it out in the shade, and wrap the cooler tight.'},
    {id:'letRot',from:'sickBox',ask:'“If it goes warm, do they give you a fresh box?”',
      line:'They give me a one-way transfer to the quarry — and incinerate the whole case still sealed.'},
    {id:'carryCold',from:'wrapBox',ask:'“Nice and wet! Good now?” Wrap the cooler in wet cloth to carry to Dr. Lin.',
      when:c=>!c.bag.autoDocMeds,minutes:15,give:{autoDocMeds:1},set:{chemDilemma:'smuggled'},
      xp:35,reason:'taking the clinic’s cooler under a wet cloth',rep:{vaultCity:1},
      line:'Keep it damp and carry it straight to Dr. Lin’s tent outside the gate. If Stark searches you, he’ll seize it — and you never saw me.'}
  ],c=>!c.s.chemDilemma);
  little('valerieMech',[
    {id:'missingBits',ask:'“Look, your machine spat out a shiny brass tooth!” Hold out a metal curl.',
      line:'That’s lathe swarf, not a tooth — and it’s razor sharp. Didn’t anyone teach you not to grab hot metal shavings in a machine shop?'},
    {id:'tinTeeth',from:'missingBits',ask:'“Where do all the shiny metal curls go?”',
      line:'Into that scrap tin lid. Any pieces turned blue mean the bit’s overheating — the clean brass I sell back to my supplier.'},
    {id:'tinFather',from:'missingBits',ask:'“Who taught you not to touch shiny shavings?”',
      line:'My dad — over the radio, right after I sliced my palm open. Sat there bleeding all over a good blueprint while he called me an idiot.'},
    {id:'tinSort',from:'tinTeeth',ask:'Carefully sort the blue overheated curls from the bright brass ones for half an hour.',
      set:{valerieTrust:true},minutes:30,xp:40,reason:'earning a place beside the maintenance lathe',
      line:'Two blue curls — good catch, I’ll dial the speed back. Here’s a rag; wipe the oil off your hands and show me what needs fixing.'}
  ],c=>!c.s.valerieTrust);
  little('drTroy',[
    {id:'mirror',ask:'“When the Auto-Doc lid shuts on you, how do you get your head back out?”',
      line:'There’s an emergency release catch inside — same spot on every model, though the one out in the Courtyard tends to jam.'},
    {id:'underLid',from:'mirror',ask:'Crouch down and peer up underneath the Auto-Doc rim.',
      line:'See that loose copper braid? That’s what snags the latch. Warn Dr. Lin to test it before she ever puts a child inside.'},
    {id:'pushDown',from:'mirror',ask:'“Show me how it works! You climb in first.”',
      line:'I stopped being a test subject the day they let first-year interns near the controls. You’re not related to any of them, are you?'},
    {id:'countBraid',from:'underLid',ask:'Practice reaching the hidden release braid with your eyes shut for twenty minutes.',
      when:c=>!c.s.courtyardAutoDocFixed,minutes:20,discovery:'clinic',
      line:'There — now you can rethread that release without sticking your head in the machine. Go show Dr. Lin outside.'}
  ]);
  little('citizenPhyllis',[
    {id:'lowLift',ask:'“That giant round Vault door — did you ever try rolling it open?”',
      line:'Once. Got all the way to Level One and spent the rest of the day getting lectured upstairs. Which way are you trying to go?'},
    {id:'goHome',from:'lowLift',ask:'“Back to before they bought me.”',
      line:'I used to hunt through the archive for the day my mother arrived. The clerks insisted her intake date was her birthday — she was twenty-seven.'},
    {id:'downLift',from:'lowLift',ask:'“What does that bottom elevator button do?”',
      line:'Goes to a locked lower floor that needs the thumbprint of an Overseer who’s been dead eighteen years. The call light still blinks, though.'},
    {id:'lettersLift',from:'goHome',when:c=>c.s.patronCharterFound&&!c.s.phyllisCode,
      ask:'Point at Calloway’s name on the file slip. “Can I check his records too?”',
      set:{phyllisCode:true},xp:40,reason:'getting Phyllis to set the archive prompt',
      line:'I’ll queue his name up on the archive prompt for you. Remember the number eight — and when it asks for the rest, press the key shaped like a drawer handle.'}
  ]);
  little('proconsulExam',[
    {id:'smartPaper',ask:'“How big is the test sheet that decides if you’re a real Citizen?”',
      line:'This big. See the bottom line? The moment your pencil crosses it, your exam starts — and you only get one attempt.'},
    {id:'foldPaper',from:'smartPaper',ask:'Fold the bottom half of the test paper out of sight. “Now do I get two tries?”',
      line:'Now you have half a test — which, frankly, might be fairer to you, though Vault City regulations don’t allow half-exams.'},
    {id:'copyPaper',from:'smartPaper',ask:'Point at both sides of the exam desk. “Which side did you pass on?”',
      line:'I was born on the Citizen side. My mother passed the exam — I never had to take it. Please appreciate that I didn’t have to admit that.'},
    {id:'measurePaper',from:'copyPaper',when:c=>c.d.felt&&!c.d.askedFirst,
      ask:'Show him the ring mark on Calloway’s charter. “Could you have helped pull my file through?”',apply:c=>{c.d.askedFirst=1;},
      line:'I could have interfered with the Registry machine — and I didn’t. Show that mark to Councilor Marsh when you report Guthrie’s murder.'},
    {id:'cheatPaper',from:'foldPaper',when:c=>!window.DistrictLife.examination(c.p).hold,
      ask:'Draw a neat straight pencil line right across every answer row, using up your one attempt.',
      set:{citizenshipAttempted:true,lowIntMercer:true},xp:25,reason:'drawing a boundary on the Citizenship Test',
      line:'The scanner reads a straight row of nines — remarkably neat, and wrong on every single question. My condolences. Leave the pencil.'}
  ],c=>!c.s.citizenshipAttempted&&!c.s.citizenshipPassed&&!c.s.citizenshipPaper);
  little('oldSkeev',[
    {id:'cityWord',ask:'“Show me one of your fake passes! I like the fancy letters.”',
      line:'Sixty caps, and you can admire the header all day. Sharpest printing in Vault City — folks all the way to the river will recognize it.'},
    {id:'citySpell',from:'cityWord',ask:'“Wait — the big sign outside goes tall letter, short letter, tall letter.” Trace C-I-T-Y in the air.',
      line:'The I comes BEFORE the T on the gate sign?! You’re sure?! Curtis — stop selling passes from that stack right now!'},
    {id:'cityCount',from:'cityWord',ask:'“I had sixty caps, glued two halves together, now I’ve got thirty!”',
      line:'Pure wasteland sorcery. Empty both pockets and I’ll break the spell. No? Still the sharpest comeback I’ve heard all day.'},
    {id:'cityPrice',from:'citySpell',ask:'“Give me five caps and I’ll show you how to spell CITY right!”',
      caps:5,bargain:'goods',later:'proofread',
      line:'Here’s five caps — don’t let it go to your head. I’m taking it back the second I catch you spelling it wrong.'}
  ],c=>!c.s.skeevDeal);
  news.set('proofread',{after:90,where:'vcSpittoon',return:true,unless:c=>c.dead('oldSkeev'),
    note:'A whole pile of misspelled “CTIY” passes is smoldering in the stove. Skeev kept one taped up as a reminder.'});
  little('redGambler',[
    {id:'oneCard',ask:'“Hey, that red card looks like a little king — are you losing?”',
      line:'Nope — that red king’s my lucky brother. Goes everywhere with me. Go on, give him a kiss for luck.'},
    {id:'cardBack',from:'oneCard',cost:3,ask:'Pay three caps to sit in, kiss the back of the card, and scratch at the tiny raised bump on the corner.',
      line:'Get your mouth off my deck! A gambler keeps one thumbnail long for a reason — every queen in this deck has that exact bump.'},
    {id:'cardFace',from:'oneCard',ask:'“No way — I don’t kiss married kings!”',
      line:'Relax, he won’t tell his queen — she’s been sneaking off with the Ace of Clubs since these cards were printed.'},
    {id:'cardSister',from:'cardBack',ask:'“Hey, I’ve got a big scary brother too — give me my three caps back!”',
      when:c=>c.d.cardBack===1,karma:-2,caps:3,
      line:'All right, take your three caps. Next time you bring your brother by, I’ll deal him in.'},
    {id:'cardCurtis',from:'cardBack',ask:'Drop the marked card face down on Curtis’s bar. “Hey Curtis, feel this bumpy corner!”',when:c=>!c.dead('curtisBar'),
      karma:3,later:'thumb',line:'You’re going to force me to earn an honest living! What kind of jerk outs a friend’s marked deck?'}
  ]);
  news.set('thumb',{after:180,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar')||c.dead('redGambler'),
    note:'Curtis made Red deal cards wearing thick oven mittens. The other gamblers bought Curtis a round.'});
  greetings.push((c,id)=>{
    if(id==='oldSkeev'&&c.d.proofread)return 'Don’t spell anything out loud — I’m still recovering from the last misprint.';
    if(id==='correctionsGuard'&&c.d.lastLunch)return 'Did you finally get something to eat?';
    if(id==='deputyRook'&&c.d.freeBear)return 'Della gave me the names, and I kept my word — no farm addresses.';
    if(id==='curtisBar'&&c.d.thumb)return 'Believe it or not, Red won twice as much wearing the mittens.';
  });
})(window.DistrictLife);
