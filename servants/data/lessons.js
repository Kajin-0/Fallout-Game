'use strict';
// Small, optional lessons in the course of local work. A teacher stops
// at a particular standard. No experience or character points traded.
// Read the sheet before situational bonuses such as Ghost in darkness.
(({add})=>{
  function teach(who,id,skill,title,limit,cost,minutes,eligible,ask,simple,line){
    const value=c=>c.api.practice(skill)
    const fee=(cost?' $'+cost+', ':' ')+minutes+' min.'
    add(who,[{id,cost,minutes,lesson:{skill,limit},ask:ask+fee,simple:simple+fee,
      when:c=>{
        if(c.s.act1Outcome||c.s.imprisoned||!eligible(c))return false
        const rating=value(c)
        return Number.isFinite(rating)&&rating<limit
      },
      apply:c=>{
        const p=c.p.profile,next=Math.min(value(c)+5,limit)
        p.skills={...p.skills,[skill]:next}
        if(skill==='unarmed'){
          p.unarmed=next
          p.unarmedByLevel={...p.unarmedByLevel,[p.level]:next}
        }
      },
      line:c=>line+' ('+title+' '+value(c)+'%.)'
    }])
  }
  teach('keeper','sightLesson','smallGuns','Small Guns',60,6,50,c=>c.d.dayMark||c.s.conduitReported,
    '“I’ve done a shift for you — show me how to steady my pistol sights.”','“Teach me how to aim a pistol?”',
    'Better! See how much longer the tin target lasts standing edge-on? I’ve got to train five guards on one tin.')
  teach('caravanScout','traceLesson','bigGuns','Big Guns',45,0,100,c=>['weighedIn','payPave'].includes(c.q.freight)&&!c.d.nameLoader,
    '“I’ll help haul the gun carriage if you drill me on heavy weapons.”','“Show me how to aim the big gun.”',
    'You’re getting the feel for the weight. Just shout before you swing the barrel left, unless you want to deafen your loader.')
  teach('haldenBos','cellLesson','energyWeapons','Energy Weapons',40,0,90,c=>c.s.bosRecognized&&c.rep('bos')>0,
    '“I’ll take a turn on lookout if you walk me through your Brotherhood energy-weapon range tables.”','“I watch the ridge, you teach me lasers.”',
    'Back when I trained, our laser range ran straight through a bunker hill. They filled half of it in and called it progress.')
  teach('pitPromoter','matLesson','unarmed','Unarmed',72,10,90,c=>c.s.pitRank>=1&&c.s.pitRank<3,
    '“Let me work the heavy punching bag for a round and sharpen my footwork.”','“Teach me how to fight better with my fists?”',
    'Move your feet — the bag isn’t walking over to hit you. Much better! Tomorrow we’ll paint a face on it.')
  teach('fitter','reachLesson','meleeWeapons','Melee Weapons',60,0,75,c=>c.s.pellLedgerShown&&c.bag.wrench&&!c.s.chiefServant,
    '“If I go down there with just a wrench, how do I handle someone swinging a spear like Griggs?”','“Show me how to beat a spear with my wrench.”',
    'See this chalk line? That’s my reach. First lesson of close fighting: assume the other guy’s lying about his reach.')
  teach('cook','arcLesson','throwing','Throwing',42,0,45,c=>c.s.martaLedgerShown&&!c.s.chiefServant,
    '“I’ll help clear the mess line if you show me that trick for tossing tin bowls accurately.”','“I help with dishes, you teach me throwing?”',
    'First two chipped, the third bounced back, and the fourth landed square in my palm. Good enough to eat with us.')
  teach('followersMedic','foldLesson','firstAid','First Aid',45,0,90,c=>c.s.returnGauge&&c.s.chemDilemma!=='exposed'&&!c.d.informCot,
    '“Let me help dress wounds this shift while you check my technique.”','“I help bandage folks, you teach me.”',
    'Always a good sign when a patient remembers who patched them up — that last one’s already asking where to find you.')
  teach('citizenPhyllis','chartLesson','doctor','Doctor',35,5,80,c=>c.s.metPhyllis&&c.s.vault8Access,
    '“Can I sit in and learn while you review the Vault medical discharge charts?”','“Teach me how to read doctor charts?”',
    'You spotted the fatal cases right away. Now look at the servants we cleared for labor — exact same handwriting, almost impossible to tell apart.')
  teach('tessaStacks','treadLesson','sneak','Sneak',45,0,65,c=>c.s.raidLedgerDelivered&&!c.s.chiefServant,
    '“Let me run raid notices with you and show me how you slip past the night guards.”','“Teach me how to sneak past guards?”',
    'I walk past carrying an empty basket a dozen times. The night a guard finally remembers to challenge me, I know his shift’s almost over.')
  teach('valerieMech','wardLesson','lockpick','Lockpick',40,8,70,c=>c.s.valerieTrust&&c.bag.connarKey&&!c.d.saleLesson,
    '“Show me how the secondary pins work on this locker key.”','“Teach me how locks and keys work?”',
    'Count the cuts, then check the shoulder wear. Good — by the way, a guard at the gate carries a duplicate that only turns halfway.')
  teach('oldSkeev','cuffLesson','steal','Steal',42,15,75,c=>c.s.skeevDeal&&!c.d.badInk,
    '“I’ll pay you to teach me how you palmed that slip into my sleeve.”','“Teach me your pickpocket trick?”',
    'All right, that’s enough for today. You’re not slow — you just keep saying “excuse me” every time you lift something cleanly.')
  teach('tunnelRunner','wireLesson','traps','Traps',42,0,75,c=>c.s.tunnelTrapDisarmed&&!c.s.cisternCleared&&!c.s.chiefServant,
    '“Let me scout the next tunnel stretch and point out the tripwire triggers I missed.”','“Show me how to spot tunnel traps?”',
    'You spotted four of my warning bells — and I only set four. That fifth wire is why I’d like you to step back toward me very slowly.')
  teach('drTroy','slideLesson','science','Science',50,8,80,c=>c.s.metDrTroy&&c.s.vault8Access&&!c.d.glassFraud,
    '“Can I observe your next lab slide analysis? I’ll cover the glass supplies.”','“Teach me how the lab microscope works?”',
    'Quite right — the green line is a live culture, and the red smudge is just me leaning too hard on my grease pencil. Drives the interns crazy.')
  teach('valerieMech','viseLesson','repair','Repair',45,0,100,c=>c.s.valerieTrust&&c.bag.wrench&&!c.d.saleLesson,
    '“I’ve got a wrench and some spare time — put me on your bench vise and teach me proper repair work.”','“Let me work your tools and learn fixing?”',
    'Used to have an apprentice who snapped a set of vise jaws every week. He’s a dentist now — never gets any complaints.')
  teach('proconsulExam','earLesson','speech','Speech',47,0,60,c=>c.s.citizenshipAttempted&&!c.s.citizenshipPassed,
    '“Never mind changing my test score — show me how I should have argued my case.”','“Teach me how to talk smarter?”',
    'You may be factually right, yet still lose. Frame your argument so the official feels right too — the next examiner will respond very differently. Your score still stands.')
  teach('courtyardTrader','beamLesson','barter','Barter',45,6,45,c=>c.s.metBram&&c.q.lift&&!c.d.falseFriend,
    '“I uncovered the freight weight scam — now teach me how to price cargo properly.”','“Teach me how traders haggle prices?”',
    'Now you see why I sell a traveler water before he boards the wagon. Run the math again — this time pretend I’m buying it back.')
  teach('redGambler','honestLesson','gambling','Gambling',46,10,45,c=>c.s.redCaught&&!c.book.challenges?.red,
    '“Ten caps for an honest lesson in reading dice — and I pick the cups.”','“Teach me dice tricks. My pick of cups.”',
    'You watched both my hands and my reflection in the glass. Honestly, I’d have bet on you myself if I hadn’t seen you walk in.')
  teach('cassVisitor','windLesson','outdoorsman','Outdoorsman',42,0,60,c=>c.s.cassDrinkShared,
    '“Teach me how to read caravan tracks and tell which way a wagon was heading.”','“Teach me how to read road tracks?”',
    'Mostly by the repair bill for three bent wheels. Step into the sun — see that raised lip of dirt along the edge of the rut?')
})(window.DistrictLife);
