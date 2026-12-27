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
    '“I’ve done a shift. Show me how you keep that sight steady.”','“You teach pistol?”',
    'There. See how much longer the tin lasts when it’s standing on end? I have to teach five of you with one tin.')
  teach('caravanScout','traceLesson','bigGuns','Big Guns',45,0,100,c=>['weighedIn','payPave'].includes(c.q.freight)&&!c.d.nameLoader,
    '“I’ll swing the carriage if you teach me the gunner’s drill.”','“Show me big gun. I turn it.”',
    'You’ve got the hang of the weight. Next time tell the other man you’re coming left before he loses his other ear.')
  teach('haldenBos','cellLesson','energyWeapons','Energy Weapons',40,0,90,c=>c.s.bosRecognized&&c.rep('bos')>0,
    '“I’ll stay on as lookout. Can we go over that range table first?”','“I watch. Teach me laser.”',
    'When I was a boy the range ran all the way through the hill. They filled in half of it and called it progress.')
  teach('pitPromoter','matLesson','unarmed','Unarmed',72,10,90,c=>c.s.pitRank>=1&&c.s.pitRank<3,
    '“I want a round with the bag before the next man.”','“You teach fists?”',
    'Move your feet. The bag can’t come to you. That’s more like it. We’ll put a face on it tomorrow.')
  teach('fitter','reachLesson','meleeWeapons','Melee Weapons',60,0,75,c=>c.s.pellLedgerShown&&c.bag.wrench&&!c.s.chiefServant,
    '“If I bring a wrench down there, what’ll I do when Griggs brings a spear?”','“Show long stick. I have wrench.”',
    'I lay a chalk line right there. That’s how far I can reach. First thing to learn is that sometimes I lie.')
  teach('cook','arcLesson','throwing','Throwing',42,0,45,c=>c.s.martaLedgerShown&&!c.s.chiefServant,
    '“Could I learn that trick with the tin bowls? I’ll stay and help.”','“I help. You show me throw?”',
    'First two chipped, third rolled back and the fourth got about as far as my hand. I’d say you can eat with us.')
  teach('followersMedic','foldLesson','firstAid','First Aid',45,0,90,c=>c.s.returnGauge&&c.s.chemDilemma!=='exposed'&&!c.d.informCot,
    '“Let me put the dressings on this shift. You check them.”','“I wrap. You watch.”',
    'It’s a good sign when they remember the name of the person who helped them. This one’s asking for your address.')
  teach('citizenPhyllis','chartLesson','doctor','Doctor',35,5,80,c=>c.s.metPhyllis&&c.s.vault8Access,
    '“Can I sit in while you check the discharge notes?”','“Show me how you know who’s better.”',
    'You’ve spotted the ones we lost. Now look at the ones we sent back to work. Same handwriting. Very hard to tell the difference.')
  teach('tessaStacks','treadLesson','sneak','Sneak',45,0,65,c=>c.s.raidLedgerDelivered&&!c.s.chiefServant,
    '“Let me take the dates round with you. How do you get past the night desk?”','“I come. Teach quiet.”',
    'I come and go a dozen times with an empty basket. When he finally remembers to stop me, I know his shift’s over.')
  teach('valerieMech','wardLesson','lockpick','Lockpick',40,8,70,c=>c.s.valerieTrust&&c.bag.connarKey&&!c.d.saleLesson,
    '“Can you show me what the second cut on this key does?”','“Show me key teeth.”',
    'Count the teeth. Now count the marks on the shoulder. Good. A man at the gate’s got a copy that only turns halfway.')
  teach('oldSkeev','cuffLesson','steal','Steal',42,15,75,c=>c.s.skeevDeal&&!c.d.badInk,
    '“I’ll pay to see how that paper got into my sleeve.”','“Show sleeve trick.”',
    'We’ll stop there. It isn’t that you’re slow. It’s the way you say excuse me every time you get it right.')
  teach('tunnelRunner','wireLesson','traps','Traps',42,0,75,c=>c.s.tunnelTrapDisarmed&&!c.s.cisternCleared&&!c.s.chiefServant,
    '“I’ll take the next stretch. Show me the catches I missed.”','“I go next. Where wire?”',
    'You found four of my bells. There were four of my bells. The fifth is why I’d like you to come back toward me very slowly.')
  teach('drTroy','slideLesson','science','Science',50,8,80,c=>c.s.metDrTroy&&c.s.vault8Access&&!c.d.glassFraud,
    '“Can I watch the next slide run? I’ve got money for the glass.”','“Teach little glass.”',
    'Very good. The green line’s a colony. The red line is me leaning too hard on the pencil. It bothers the students no end.')
  teach('valerieMech','viseLesson','repair','Repair',45,0,100,c=>c.s.valerieTrust&&c.bag.wrench&&!c.d.saleLesson,
    '“I’ve got a wrench and a little time. Let me take a shift on the vise.”','“I turn. You teach.”',
    'I had a man who used to go through a set of jaws a week. He works on my teeth now. Never had a complaint.')
  teach('proconsulExam','earLesson','speech','Speech',47,0,60,c=>c.s.citizenshipAttempted&&!c.s.citizenshipPassed,
    '“Keep the score. Show me how I should have put my case.”','“No more test. I say it better?”',
    'You may be right. Try a sentence that lets me be right too. Good. You’ll get a different answer from the next man. The examination stands.')
  teach('courtyardTrader','beamLesson','barter','Barter',45,6,45,c=>c.s.metBram&&c.q.lift&&!c.d.falseFriend,
    '“I found the weight. Show me what it costs to carry it.”','“I know heavy. How much money?”',
    'Now you see why I like to sell a man his water before he gets on the wagon. Do the sum again. This time I’m buying it back.')
  teach('redGambler','honestLesson','gambling','Gambling',46,10,45,c=>c.s.redCaught&&!c.book.challenges?.red,
    '“Ten for a lesson. My pick of the cups.”','“Teach dice. My cup.”',
    'You watched both hands and the reflection in the window. I would have bet on you myself if I hadn’t seen you come in.')
  teach('cassVisitor','windLesson','outdoorsman','Outdoorsman',42,0,60,c=>c.s.cassDrinkShared,
    '“Teach me the way you tell a wagon track from the one coming back.”','“How know which way?”',
    'By the bill for the other three wheels. Come over to the light. See that little lip on the edge of the rut?')
})(window.DistrictLife);
