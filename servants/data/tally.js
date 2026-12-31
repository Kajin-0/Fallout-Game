'use strict';
// The yard can be read with fingers, sound and habit. Each conversation
// keeps its own place, even if the player breaks off halfway through.
(({add,scene,news,greetings})=>{
  const spoken=(who,rows,during)=>scene(who,rows,{low:true,during});
  const yard=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  spoken('keeper',[
    {id:'bigBoots',ask:'Point at his muddy tracks in the dirt. “Hey, your footprints only go one way — where’d the rest of you go?”',
      line:'I walk backward in my own bootprints on the way in — keeps the relief guards thinking I never leave my post.'},
    {id:'oneFoot',from:'bigBoots',ask:'Hop backward in his footprints until you hit the white salt crust by the grate.',
      set:{gaugeSeen:true},discovery:'return',
      line:'Christ, don’t taste it! That’s mineral crust from the storm grate. A drain pipe runs straight to Dr. Lin’s clinic outside — go ask her why it’s bone dry.'},
    {id:'tellRelief',from:'bigBoots',ask:'Cup your hands and shout to the other guards: “HEY! HE WALKS BACKWARD IN HIS TRACKS!”',
      heat:1,rep:{vaultCity:-1},line:'Took me three weeks to dodge night shift, and you just blew it. Congrats — you made a friend for life.'},
    {id:'myPrints',from:'oneFoot',ask:'“So if I walk out backward, you won’t see me leave either?”',
      line:'Maybe I won’t notice — except salt dust sticks to boots. Go wash your feet at Dr. Lin’s tent first.'},
    {id:'walkBack',from:'myPrints',when:c=>c.s.returnGauge&&!c.s.annexAccess&&!c.s.maintenanceAdmitted&&!c.bag.annexCard,
      set:{annexAccess:true,maintenanceAdmitted:true},xp:25,reason:'reporting the broken drain on foot',minutes:30,rep:{vaultCity:1},
      ask:'Show him your clean boots. “Pipe’s stuck inside! Let me help guard thirty minutes, then go check the Annex.”',
      line:'All right — half an hour watching the gate, then head into the Annex. Step in the same prints coming back; I’ve got a promotion riding on you.'}
  ],yard);
  spoken('clerk',[
    {id:'twoThumbs',ask:'Press one thumb on the bond receipt. “This thumb is mine — what’s the other box for?”',
      line:'That’s the box marked VOLUNTARY. Go ahead — I’ll even help press your thumb down.'},
    {id:'blot',from:'twoThumbs',ask:'Stamp the exact same thumb into both boxes on his form.',rep:{vaultCity:-1},
      line:'Scanner rejects duplicate prints in the same shift — somebody’s been teaching you tricks. Wipe that ink off on somebody else’s desk.'},
    {id:'lickIt',from:'twoThumbs',ask:'Stick both thumbs in your mouth. “No deal! Don’t wanna sign voluntary.”',
      line:'Leave it blank, then. Tell Councilor Marsh you refused to sign — she loves collecting stubborn cases like yours.'},
    {id:'rentThumb',from:'twoThumbs',ask:'“Give me two caps and I’ll stamp your voluntary box!”',caps:2,karma:-3,later:'inkDry',
      line:'Here’s two caps — legally a stipend, not a bribe. Five thousand voluntary thumbprints this year and Acquisitions keeps its second transport truck.'},
    {id:'whoLast',from:'lickIt',ask:'“Did that dead man Calloway sign my witness box?”',
      line:'He insisted on leaving the witness line blank. When I asked how you’d ever prove it, he said that was between him and you.'}
  ],c=>!c.s.act1Outcome);
  news.set('inkDry',{where:'vcCouncil',after:45,return:true,unless:c=>c.dead('councilorMarsh'),
    note:'Councilor Marsh’s aide pinned a greasy thumbprint to the minutes of a Council hearing you never attended.',rep:{vaultCity:1}});
  spoken('cook',[
    {id:'seventh',ask:'Count the tin plates on her bench. “Six people eating, seven spoons — who’s the extra spoon for?”',
      line:'I always set one clean spoon for the missing. When a servant disappears, Guards clear their plate before they even move the body — somebody ought to remember them.'},
    {id:'spotLess',from:'seventh',ask:'Polish the empty extra spoon carefully on your sleeve.',
      line:'You’ve got good manners, kid. Watch those scratched initials on the handle — that spoon belonged to Connar.'},
    {id:'ladle',from:'seventh',ask:'Hold out both hands. “Me and the extra spoon are both hungry!”',minutes:30,
      line:'Then you can both earn supper — you stir the soup pot for half an hour while the spoon supervises. One guess which of you gets paid.'},
    {id:'soupList',from:'spotLess',when:c=>c.bag.connarLedger&&!c.s.martaLedgerShown,
      ask:'Lay Connar’s spoon next to the matching initials inside Connar’s ledger.',set:{martaLedgerShown:true},
      apply:c=>c.api.cell('ledger',1),discovery:'ledger',
      line:'That’s our crew, all right. We need the raid ledger locked inside the Annex office past Vance — grab the page with the truck schedule, not the servant names.'},
    {id:'soupPay',from:'ladle',ask:'“Give the caps to the missing spoon’s jar — I don’t need it.” Set the wage by the fire.',rep:{stacks:1},karma:3,
      line:'Two caps — I’ll tuck them away for whoever needs burial money next.'},
    {id:'soupTake',from:'ladle',ask:'“Spoon doesn’t have pockets, I do! Hand over my two caps.”',caps:2,bargain:'pay',
      line:'Fair enough, here’s two caps. Now I just need a volunteer to tell the spoon it’s fired.'}
  ],yard);
  spoken('fitter',[
    {id:'keyTwice',ask:'Make a C-shape with your fingers. “You missing a heavy tool shaped like this?”',
      line:'A pipe wrench — good guess, though it won’t turn much if you grip the open jaw. Know where I stash mine?'},
    {id:'inShoe',from:'keyTwice',ask:'Point at his limping boot. “Hidden inside your shoe?”',
      line:'That’s my busted toe — dropped a wrench right on it. Check the barrel near the Stacks cellar hatch; look for two white chalk marks.'},
    {id:'myHands',from:'keyTwice',ask:'Mime twisting a stuck grate handle with both hands. “Twist this way, twist that way!”',
      line:'Don’t wrench your wrists off — listen: line both handles up, loop your leather belt around them tight, and lean your whole body weight into it.'},
    {id:'toeDebt',from:'inShoe',when:c=>c.s.tomaSpokeStacks&&!c.s.coatClaim&&!c.bag.jacket&&!c.s.caughtBy?.fitter,
      ask:'“Toma by the fire said you can keep the spare coat — maybe pad your bad boot with it.”',set:{coatClaim:'shoe'},rep:{stacks:1},later:'boot',
      line:'Toma needs bedding way more than I need another coat. I’ll walk it over to him — just remember that was technically your coat.'}
  ],c=>yard(c)&&!c.s.manifoldStatus);
  news.set('boot',{where:'stacksTenements',after:120,return:true,unless:c=>c.dead('tomaStacks')||c.dead('fitter','processingGate'),
    note:'Toma is sleeping with a rolled jacket tucked under his knees. Old Sneed kept the brass buttons.'});
  add('sump',[{id:'twoHandles',when:c=>c.d.myHands&&!c.s.conduitOpened,quest:'grate',
    minutes:40,set:{conduitOpened:true},xp:60,reason:'unseating the cover with a belt',
    ask:'Loop your belt around both stuck grate handles like Old Sneed showed you and haul with all your weight. (40 minutes)',
    line:'The belt buckle bites straight through your shirt, then both rusted handles finally break free. Running water echoes below.'}]);
  spoken('walker21',[
    {id:'ring',ask:'Cup both hands around your ears. “Is the big escape bell asleep?”',
      line:'Not yet — when the bell plan goes off, everybody moves at once. The guard towers can’t shoot us once you kill the floodlights.'},
    {id:'hideEyes',from:'ring',ask:'Squeeze both eyes shut tight. “There! Now it’s dark!”',
      line:'Not YOUR eyes — the towers! Down in the pipe tunnel beneath the Annex, look for the relay with the thin wire running to it and show Vex.'},
    {id:'sleepIn',from:'ring',ask:'Point at a limping servant. “What about folks who can’t run fast?”',
      line:'If we wait around for every man with a bad foot, none of us survive. Who are you worried about?'},
    {id:'limp',from:'sleepIn',when:c=>!c.dead('fitter'),ask:'“Old Sneed the pipe-fixer! His bad toe’s swollen like a bean.”',
      rep:{stacks:1},minutes:20,later:'handCart',
      line:'Old Sneed? Didn’t think he’d even come... All right, give me twenty minutes and help me haul that old handcart out of the scrap heap.'},
    {id:'notRun',from:'sleepIn',ask:'“Me! I’m staying put when the lights go out.”',apply:c=>c.api.cell('bell',-1),
      line:'Glad you warned me. When the floodlights drop, hit the dirt — the guards won’t pause to ask whose side you’re on.'}
  ],c=>yard(c)&&!c.s.manifoldStatus);
  news.set('handCart',{after:120,where:'processingGate',return:true,unless:c=>c.dead('fitter')||c.dead('walker21'),
    note:'Old Sneed oiled both wheels of the old handcart himself, joking that it’s his personal hearse.'});
  spoken('tomaStacks',[
    {id:'ribs',ask:'Press a hand gently to your own ribs. “Your chest still hurt bad?”',
      line:'Only when I laugh. So either tell me something miserable, or tell me something new about this place.'},
    {id:'toldLost',from:'ribs',ask:'“I forgot how to walk back home.”',
      line:'Me too. My trick is picturing the walk up to the bend by our old chapel, then stopping — that way I never have to see if anyone’s left.'},
    {id:'toldName',from:'ribs',ask:'“Your name is Toma — do you know my real name?”',line:'Yeah, I know your name. Last time you asked, I called you by your servant number — sorry, that was lousy of me.'},
    {id:'mouth',from:'toldName',ask:'“Go tell Marta I’ve got a real name too, okay?”',later:'realName',
      line:'Tell her yourself — oh, you mean in case she needs to write it on the board. Yeah, I’ll tell her.'}
  ],c=>c.s.tomaSaved&&!c.s.chiefServant);
  news.set('realName',{after:65,where:'processingGate',return:true,unless:c=>c.dead('cook')||c.dead('tomaStacks','stacksTenements'),
    note:'One of the empty seats at Marta’s soup planks now has your actual name neatly chalked beside it.'});
  spoken('tessaStacks',[
    {id:'tessaKnot',ask:'Point at the twine tied around her wrist. “Who tied your hand up?”',
      line:'I tied it myself as a reminder: two loops for two pieces of proof — first the Annex raid dates, then a notary seal to put in front of the Council.'},
    {id:'manyLoops',from:'tessaKnot',ask:'“If I tie three knots on my wrist, do I get three papers?”',
      line:'Three knots means one of our people got grabbed. If you ever see me wearing three knots, hide whoever’s closest to me.'},
    {id:'bareWrist',from:'tessaKnot',ask:'Re-tie her wrist string in a loose slipknot so she can yank it off fast if guards grab her.',rep:{stacks:1},
      line:'Took me a whole year and I never thought of that. Leave it loose — the short Security officer loves grabbing wrists.'},
    {id:'tieMyself',from:'manyLoops',ask:'Slip your finger through her third loop. “Found you!”',
      line:'You’re all right. Listen — if Security takes me, don’t give Marta’s raid ledger to Taggart at the Field Post. Take it straight to Deputy Commissioner Castellano Downtown.'}
  ],c=>yard(c)&&!c.dead('cook','processingGate')&&!c.s.sealDelivered);
  spoken('tunnelLurker',[
    {id:'mouthFull',ask:'“You keep yelling toll, and the pipe keeps yelling gurgle!” Wait for the next bubble.',
      line:'That pipe just echoed “thirty-five caps” — you deaf? Step closer to the pipe and listen.'},
    {id:'downPipe',from:'mouthFull',ask:'Lean down and holler straight into the pipe: “HEY OLD MAN! SOME GUY DOWN HERE IS CHARGING RENT!”',minutes:10,
      line:'Wait — shut up! Somebody’s knocking back from upstairs! How the hell did you know that pipe carries straight to the yard?'},
    {id:'noEars',from:'mouthFull',ask:'“Pipes don’t got pockets — can’t pay a pipe!”',
      line:'Want to see how many bottle caps fit down a three-inch drain? Don’t test me or I’ll crack the flood valve.'},
    {id:'knockMore',from:'downPipe',ask:'Tap twice on the pipe. “Want me to yell upstairs again?”',rep:{stacks:1},
      xp:45,reason:'clearing the alcove by pipe',set:{griggsPacified:true},discovery:'toll',
      line:'Hold it — don’t bring the whole crew down on me! Fine, walk through the alcove, just leave me the back wall. And watch the tripwire on that crate.'}
  ],c=>!c.s.griggsPacified&&!c.s.chiefServant);
  greetings.push((c,k)=>{
    if(k==='keeper'&&c.d.tellRelief)return 'Still stuck on night shifts, thanks to your big mouth.';
    if(k==='tomaStacks'&&c.d.boot)return 'Word is I’m sleeping on your spare coat — thanks.';
    if(k==='cook'&&c.d.realName)return 'You’ve got your own spot at my soup table now — real name and all.';
    if(k==='clerk'&&c.d.blot)return 'Keep your ink-stained fingers off my scanner.';
  });
})(window.DistrictLife);
