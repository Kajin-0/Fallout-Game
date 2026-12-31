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
  back('herBrick','pillow',20,'What was that wrapped brick you carried around for?','What’s the brick for?',
    'Warm it on the kitchen hearth, wrap it in a towel, and tuck it under the blankets — keeps a bunk warm until the next shift climbs in. Used to think everyone slept in shifts.')
  back('leftSide','ditch',45,'How did you finally make it across that roadside ditch?','How’d you cross the ditch?',
    'Sat down and waited for a little boy to pass so I could see which bank he climbed. He kept pausing every few steps to check I was still behind him.')
  back('shortStitch','seam',45,'Still convinced freedom wears off like new clothes?','Still think freedom wears off?',
    'Honestly, I hoped it would — caught myself counting how many caps it’d take to buy mine. Dangerous math to keep in your head while folding Citizens’ sheets.')
  back('slate','readAloud',60,'Who asked you to read the raid dates out loud a second time?','Who asked you to read the dates again?',
    'Quiet little guy in the back — I’d mispronounced his wife’s name the first time. Now all of us make sure to say it right.')
  back('lastButton','fare',20,'What did you end up doing with that tip button?','What’d you do with the button?',
    'Sewed it right back onto his jacket. Held his dignity together better than it held his pants up.')
  back('cartRut','halfFare',30,'Did anybody hassle you about denting the laundry cart?','Anyone mad about the dented cart?',
    'They actually fined me for denting the wall — told them I couldn’t very well haul the wall inside to show them.')
  back('peel','peachStone',20,'Why didn’t you tell Security yourself that you gave Della those peaches?','Why didn’t you tell the guards yourself?',
    'I sent a servant to tell them. Funny — I suppose I really do always send a servant, even to fix my own mess.')
  back('backGarden','winter',180,'Did you put that servant-call bell back up yet?','Put the call bell back up?',
    'Didn’t have to — the neighborhood kids found the bell string, so I confiscated it after twenty minutes of ringing.')
  back('strapEnd','redSaddle',25,'What kind of leather strap was left on that lost saddlebag?','What kind of strap was it?',
    'Heavy harness hide with three buckle holes. Cut it right and I can cobble a decent pair of sandals for my sister.')
  back('starboard','turnRail',60,'Where does the weigh-man even get all that grease for the loading rail?','Where does he get all that grease?',
    'Buys pan drippings from the mess cook. I work an hour for a spoonful of fat, and he smears it on a rail to cheat my pay.')
  back('waterTest','blueCup',15,'Is it safe to drink out of that blue clinic cup now?','Safe to drink from the blue cup?',
    'Use the tin cup instead. I tally every patient’s water on the blue one — it’s the only chart the wind can’t blow away.')
  back('stool','linSeat',30,'Does that clinic stool actually come with Edie’s cold-room job?','Does Edie get the stool?',
    'Belongs to the tent. Whoever sits on it has full authority to order the doctor to go scrub her hands — takes more nerve than you’d think.')
  back('nurseName','nightSit',20,'Did that fever patient ever tell you his real name?','Did the sick man tell you his name?',
    'Gave me three different names. I wrote down the last one — usually the one folks expect to hear when they wake up.')
  back('wetShoes','lateCount',60,'Did you ever walk past the fence marker when you scouted it?','Did you go past the fence line?',
    'Three whole steps past — took twice as long coming back because I had to think up a story about the view.')
  back('tieOff','fitLoop',30,'Did that one-handed knot help you tie your boots?','Working okay with your boots?',
    'Accidentally tied both laces together in one big bow. Keep sharp objects away from me until I’ve had supper.')
  back('highNote','testPipe',20,'Can the old painter actually feel the lift bell vibrating through the pipe?','Can he feel the bell shake the pipe?',
    'Only if I kick the pipe hard enough — makes him laugh every time, since he’s the only one who can’t hear me cursing.')
  back('dyeBath','hotWater',60,'How’s the blue dye holding up after that hot wash?','Did the blue color hold up?',
    'Someone tossed a white shirt in right after you — jokes he’ll land a clerk job in Administration if he stays that shade.')
  back('sunday','polished',35,'If that shiny holster is your Sunday rig, why wear it on patrol?','Why wear your shiny Sunday holster?',
    'My daughter loves seeing the polished leather when I walk her to school — thinks I spend my whole shift looking that sharp.')
  back('nightLight','cone',45,'How’s the view from the gate tower now that the floodlights are aimed straight?','Lights working better now?',
    'So bright I can clearly see the guard on the opposite tower sleeping on his feet. First time I’ve felt sorry for him.')
  back('morningCall','ghostPay',75,'Does that mysterious ridge caller ever ask for anybody by name?','Does the radio voice say any names?',
    'Once — asked for someone’s mother. I unplugged the radio for the rest of the morning and didn’t care what my supervisor wrote up.')
  back('reimbursement','watchIce',25,'Did you ever try keeping back an expired med case yourself?','Ever try saving a medicine box yourself?',
    'My very first one. Hands shook so hard I broke three seals opening it — it was still ice cold when I tossed it in the incinerator.')
  back('cousins','kin',20,'What nickname do your cousins actually call you back home?','What do your cousins call you?',
    'Dee. Write my full legal name on anything and they’ll know you got it off a Vault City bill of sale.',c=>!c.s.joraFreed&&!c.s.dornResolved)
  back('bootHole','bootknife',15,'How will you keep your boot on after prying the buckle off for the cell shutter?','How will you walk without your boot buckle?',
    'We’re crawling out of here on hands and knees anyway — I can manage that barefoot.',c=>!c.s.joraFreed&&!c.s.dornResolved)
  back('fan','cellHeat',45,'Ever actually spend a night locked in one of your own holding cells?','You ever sleep in one of those cells?',
    'Two hours during training, with the door propped open — earned a ten-minute break and a glass of water for it.')
  back('refused','askedFirst',30,'Did Patron Calloway ever tell you who he planned to sponsor next?','Did Calloway say who came next?',
    'Asked him once. He just smiled like I’d volunteered to trade places with the next servant on the block.')
  back('practice','tutor',20,'Who wrote those bogus Citizenship cheat sheets they’re selling under the tree?','Who wrote the fake test answers?',
    'Actually, they’re the right answers from the exam I took years ago. Vault City has a proud history of failing its own parents.')
  back('readingGlass','library',20,'How long do our names stay flagged in the Vault 8 archive?','How long do our names stay in the file?',
    'The computer is still billing late fines on a book checked out before the war — I’d say we’re in there for good.')
  back('billPayer','clinicStamp',120,'Where did you pull those fifteen caps to subsidize my clinic fee?','Where’d you get the fifteen caps?',
    'Saved them up for a real dinner out in the Courtyard — no idea how expensive decent food is outside the wall.')
  back('toolsBack','apprentice',60,'Who taught you how to rebuild half the machinery in Vault City?','Who taught you mechanics?',
    'My dad — he could sell people any hunk of junk he dug out of the dirt, then stuck me with making it actually work.')
  back('rubberWheels','badHand',45,'What did you end up doing with that rickety service cart?','Did you fix your service cart?',
    'Sawed the legs clean off — now it’s a floor tray. Turn your back for five minutes and somebody will bolt wheels back on it.')
  back('patient','buriedBreath',60,'How did that patient’s mother react when you played her the breathing monitor?','Was the mother mad when you told her?',
    'She asked me to spell the medical term so she could look it up herself. Took a while, and I stayed until she had it right.')
  back('pipes','windows',35,'What tool actually fits that hidden shutoff valve?','What turns that little valve?',
    'Anything with steel teeth — bring your own, because Management invents a new job title every time you borrow a wrench.')
  back('fenceLine','witnessLine',45,'Where do you stand when the watch guard steps out of the booth?','Where do you stand when guards come out?',
    'Right out in the open where he sees me — I’d rather keep his eyes locked on me than searching for you.')
  back('rings','opal',35,'Did Connar ask you to stash anything else besides his holotape?','What else did Connar give you?',
    'His wedding ring — told me to sell it if he didn’t come back. I wired it inside my coat lining right in front of him.')
  back('exercise','callBack',45,'Did you really give Corporal McAllister your actual birthday as the drill code?','Did you give him your real birthday?',
    'Gave him my sister’s. Still keep meaning to ask what the prize is if we won his little war game.')
  back('ladder','snow',20,'Ever accidentally step on a radscorpion down in the dark cistern?','Ever step on a scorpion down there?',
    'Once — thought I’d stepped on two separate critters, which made my first jump a lot more expensive.')
  back('handPrint','blued',60,'Did that cheap gun-bluing stain ever wash off your hands?','Did the blue gun-stain wash off?',
    'Ruined one work shirt, sold it to a mechanic — and he came back to buy a second stained shirt on purpose.')
  back('proofHouse','lug',45,'Does the NCR customs inspector ever actually open your weapon crates?','Does the inspector check inside the boxes?',
    'Every single crate. I stand at the end of the table telling him if his count is right — and he actually pays me for it.')
  back('gateBook','gentle',60,'Did Sergeant Stark give you any grief over our escort drill?','Was Stark mad about our guard drill?',
    'Not a bit — wants to run the whole rookie class through tomorrow. Now I need eight more volunteers who know how to keep quiet.')
  back('decks','openBarrel',90,'How can you tell whether a worker riding a caravan wagon is free or bonded?','How do you tell free workers from servants?',
    'Ask the passenger where they’re getting off, then ask the driver. Had to make more than a few drivers walk home.')
  back('farBank','threeRuts',45,'Did whoever carried that stretcher check both sides of the ridge trail?','Did they search both sides of the trail?',
    'Both sides — and on the way back one wheel rolled straight over their own prints, which is how I knew the stretcher came back empty.')
  back('oldTape','oldCrush',30,'Did you recognize who led the squad chasing Connar’s holotape?','Did you know who chased Connar?',
    'Recognized his boot heels — patched together in little wedges like a pie. Used to take them off down here, except that night he came in running.')
  back('shaking','oldBreak',60,'When did you start betting against your own pit fighters?','Why do you bet against your own fighters?',
    'The night I discovered how loud I could still cheer for a guy I’d just bet my shirt against.')
  back('counter','talkOdds',45,'Did you ever find a pencil to write down tonight’s fight odds?','Find a pencil for the odds?',
    'Had one tucked behind my ear — then the guy working the door confiscated it to cover a bar tab.')
  back('saltBeers','paidSalt',30,'Did your bar-boy’s cash drawer finally balance out tonight?','Is your bar-boy out of trouble?',
    'Right down to the last cap — first night all month he walked home with his full wages. You should’ve seen him strut.')
  back('fishTin','dryRail',30,'Is that dusty tin on the shelf the “ocean fish” you were joking about?','Is that the ocean fish?',
    'Hands off the tin key — it’s my last one. That fish will stay fresh another hundred years as long as I never open it.')
  back('fairGame','tapper',30,'How much does an honest dice game actually bring in?','You still making caps playing fair?',
    'Had to learn the hard way: folks lose slower, which somehow keeps them sitting at the table all night.')
  back('neckHigh','woodenFoot',20,'Did your wife ever catch up to you after the boot bet?','Did your wife find you?',
    'Left a note at the door: “I know.” I could drink till sunrise trying to guess which stunt she means.')
  back('wedding','wrongCow',45,'What did the other brahmin head do on that wedding photo you mentioned?','What’d the other cow head do?',
    'Ate my whole wedding bouquet — that’s how I know it’s my photo, I’m standing there holding nothing but ribbon.')
  back('boxLocks','sellBlue',75,'Any luck finding a buyer for Valerie’s stolen optics kit?','Did you sell the stolen lenses yet?',
    'Three separate guys asked me this morning if I’d seen blue scope glass. I asked how much they’d pay for me to say no.')
})(window.DistrictLife)
