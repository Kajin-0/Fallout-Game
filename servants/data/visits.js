'use strict';
// Only ask on a later visit, after the speaker had some time away from
// the player. These are optional exchanges, never a new opening speech.
(({add,rows})=>{
  function back(id,prior,wait,ask,simple,line,during){
    const heard=rows.get(prior)
    if(!heard||heard.recall)throw Error('Check prior conversation '+prior)
    heard.recall=true
    add(heard.who,[{
      id,prior,wait,ask:'“'+ask+'”',simple:'“'+simple+'”',line,
      when:c=>c.d[prior]===1&&c.book.heard?.[prior]+wait<=c.p.clockMin&&(!during||during(c))
    }])
  }
  back('herBrick','pillow',20,'What was the brick for?','Brick?',
    'Heat it in the kitchen, wrap it in a towel. Stays warm till the next person gets in. I thought everybody slept in shifts.')
  back('leftSide','ditch',45,'What did you do at the ditch?','You cross?',
    'Sat down and let a little boy pass. Saw which side he went up. He stopped every few steps to see if I was still following.')
  back('shortStitch','seam',45,'You still think freedom wears off?','Still free?',
    'I hoped it would. I’ve been counting how much it’d take to buy mine. That’s a bad thing to have in your head while somebody’s counting sheets.')
  back('slate','readAloud',60,'Who asked you to read the list again?','Read again?',
    'Little man in the back. I’d got his wife’s name wrong. We all keep saying it the right way now.')
  back('lastButton','fare',20,'What did you do with his tip?','Button?',
    'Sewed it back on. It held him together better than it held his pants up.')
  back('cartRut','halfFare',30,'Anybody ask about the dent in the cart?','Wall angry?',
    'They asked about the dent in the wall. I told them I couldn’t very well bring it in.')
  back('peel','peachStone',20,'Why didn’t you tell them about the fruit yourself?','You tell?',
    'I sent a man. I suppose I do always send a man. Even for this.')
  back('backGarden','winter',180,'Have you put the bell back up?','Bell again?',
    'Didn’t have to. The children found the string. I took it off them after the first twenty minutes.')
  back('strapEnd','redSaddle',25,'What sort of strap was it?','Strap?',
    'Harness hide. Three holes where the buckle used to be. I can make a pair of sandals for my sister out of one if I cut it right.')
  back('starboard','turnRail',60,'Where’s he getting the grease?','Fat from where?',
    'Cook sells him what sticks to the pan. I work an hour for a mouthful of that stuff. He feeds it to a rail.')
  back('waterTest','blueCup',15,'Can I drink out of the blue cup now?','Blue cup good?',
    'Better use the tin one. I draw a line on the blue one every time I give somebody a drink. It’s the only chart the wind won’t blow away.')
  back('stool','linSeat',30,'Does the stool come with the job?','She gets stool?',
    'Belongs to the tent. Whoever sits on it gets to tell the doctor to go wash up. You’d be surprised how much authority that takes.')
  back('nurseName','nightSit',20,'Did he tell you his name?','What name?',
    'Three of them. I wrote down the last one. That’s usually the one they expect to wake up to.')
  back('wetShoes','lateCount',60,'Did you go any farther than the line?','Go far?',
    'Three steps. Took me longer coming back. I had to think of something to tell her about the view.')
  back('tieOff','fitLoop',30,'You get those laces tied all right?','Shoes tight?',
    'Made one bow out of both of them. Don’t lend me anything sharp till I’ve had something to eat.')
  back('highNote','testPipe',20,'Could he feel the bell through the line?','Bell shakes?',
    'If I kick the pipe hard enough. He thinks it’s funny. He’s the only one can’t hear me do it.')
  back('dyeBath','hotWater',60,'How’s the color holding up?','Color stay?',
    'Somebody put a white shirt in after you. Says he’s got a job in Administration if he can keep it that shade.')
  back('sunday','polished',35,'What do you wear on Sunday if that’s your Sunday rig?','Sunday gun?',
    'My kid likes to see the shine on it. I walk her to school and come back and change. She thinks I spend all day doing that.')
  back('nightLight','cone',45,'How’s the view from the watch?','Light good?',
    'I can see the man on the next watch asleep on his feet. First time I’ve ever been sorry for him.')
  back('morningCall','ghostPay',75,'Does your caller ask for anyone by name?','He say name?',
    'Once. Somebody’s mother. I shut the line off that morning. I didn’t care what my supervisor said.')
  back('reimbursement','watchIce',25,'Ever kept back a case?','You keep some?',
    'The first one. My hands shook so much I cracked three seals getting it open. It was still cold when I took it to the furnace.')
  back('cousins','kin',20,'What do your cousins call you?','They call you?',
    'Dee. You put the whole name on anything and they’ll know you got it from the man who bought us.',c=>!c.s.joraFreed&&!c.s.dornResolved)
  back('bootHole','bootknife',15,'How will you keep the boot on without the buckle?','Keep shoe how?',
    'You go out of here on your hands and knees. I can do that barefoot.',c=>!c.s.joraFreed&&!c.s.dornResolved)
  back('fan','cellHeat',45,'You ever spend a night in that cell?','You sleep here?',
    'Two hours with the door open. Drill. I got ten minutes off and a glass of water for it.')
  back('refused','askedFirst',30,'Did Calloway tell you who was next?','Who next?',
    'No. I did ask. He smiled as though I’d offered to take the other fellow’s place.')
  back('practice','tutor',20,'Who wrote those wrong answers?','Bad answers?',
    'They’re the right ones for the exam I took. We have rather a good record of failing our own parents.')
  back('readingGlass','library',20,'How long do our names stay in the archive?','Names stay?',
    'They’re still charging a man rent on a book he checked out before the war. I think we’re in for it.')
  back('billPayer','clinicStamp',120,'Where did you get the fifteen?','Whose money?',
    'I’d saved up for dinner on the Courtyard side. You have any idea how much they charge to eat outside?')
  back('toolsBack','apprentice',60,'Who taught you?','Who teach?',
    'Dad could sell you anything he’d found in the dirt. Then I had to make it do what he said it would do.')
  back('rubberWheels','badHand',45,'What did you end up doing with the cart?','Cart fixed?',
    'Cut off the legs. Now it’s a tray. You can’t take your eyes off it or somebody’ll put wheels on it again.')
  back('patient','buriedBreath',60,'What did she say when you told her?','She mad?',
    'She asked me to spell it so she could look it up for herself. I did. That took some time.')
  back('pipes','windows',35,'What shuts the little valve?','Turn how?',
    'Anything with teeth. Bring your own. They invent a new name for the job every time you have to borrow a wrench.')
  back('fenceLine','witnessLine',45,'Where do you stand when he comes out?','Where you hide?',
    'On this side where he can see me. I’d sooner he spent his time worrying about me than looking around for you.')
  back('rings','opal',35,'What else did he want you to put away?','What else?',
    'His wedding ring. Said I could sell it. I wired it to the inside of my coat while he watched.')
  back('exercise','callBack',45,'Did you tell him your real birthday?','Real birthday?',
    'Used my sister’s. I keep meaning to ask what the prize was, in case we won.')
  back('ladder','snow',20,'Did you ever step on that thing in the dark?','You step on it?',
    'Once. I thought it was two things. That made my first mistake a little more expensive.')
  back('handPrint','blued',60,'Did the stain come out?','Blue gone?',
    'Ruined one shirt. Sold it to a mechanic. He bought a second one to keep for good.')
  back('proofHouse','lug',45,'Does the inspector ever look in a box?','He look in?',
    'Every one. I stand at the end of the table and tell him if he’s right. He pays me to do that.')
  back('gateBook','gentle',60,'Any trouble with the captain?','Captain mad?',
    'No. He wants to bring the whole class in tomorrow. I need another eight people who can forget what they saw.')
  back('decks','openBarrel',90,'How do you tell a free man on a wagon?','How you know?',
    'I ask where he wants to get off. Then I ask the driver. I’ve had to let a few of those drivers walk.')
  back('farBank','threeRuts',45,'Did they look on the other side of the trail?','Other side?',
    'Both sides. One wheel went right over the tracks coming home. That’s how I know the litter came back empty.')
  back('oldTape','oldCrush',30,'Did you know the man who was after the tape?','You know him?',
    'I knew his boots. Had a heel made up of little pieces like a pie. He used to take them off to come down here. He came down in a hurry that time.')
  back('shaking','oldBreak',60,'When did you start betting against your own men?','Your man lose?',
    'When I found out how hard I could cheer for a man I’d just bet against.')
  back('counter','talkOdds',45,'Find a pencil?','Got pencil?',
    'Had one stuck behind my ear. The fellow collecting at the door took it as payment for something.')
  back('saltBeers','paidSalt',30,'Your boy make count?','Boy okay?',
    'Right to the cap. First time in a month he’s left here with all his pay. You should’ve seen how he walked.')
  back('fishTin','dryRail',30,'Is that the ocean fish you told me about?','Sea fish?',
    'Mind the key. That’s the last one. Fish’ll keep another lifetime if I don’t open it.')
  back('fairGame','tapper',30,'What does a clean game bring in?','Win honest?',
    'I’ve had to find out. People lose slower. They seem willing to make an evening of it.')
  back('neckHigh','woodenFoot',20,'Did your wife catch up to you?','Wife here?',
    'She left me a message. “I know.” I could sit here till morning trying to work out which thing it is.')
  back('wedding','wrongCow',45,'What did the other head do?','Other head?',
    'Ate my flowers. That’s how I know the picture over there’s from my wedding. See? I’m holding nothing but string.')
  back('boxLocks','sellBlue',75,'Any sign of a buyer yet?','Sold it?',
    'Three men asked me this morning if I’d seen a piece of blue glass. I asked them how much it was worth for me to say no.')
})(window.DistrictLife)
