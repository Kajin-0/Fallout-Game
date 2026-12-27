'use strict';
// The player carries the news. Friendship, grudges and the things two
// trades have in common come out in the answer, not in a dossier.
(({add,rows})=>{
  function tell(id,from,to,ask,simple,line,effect={}){
    const source=rows.get(from)
    if(!source||source.who===to)throw Error('Bad introduction '+id)
    const {when=()=>true,...terms}=effect
    add(to,[{id,fromPerson:from,...terms,when:c=>c.d[from]===1&&!c.s.act1Outcome&&when(c),
      ask:'“'+ask+'”',simple:'“'+simple+'”',line}])
  }
  tell('shoeTree','foot','dtCitizen2','Edie’s had trouble with that foot since she was nine. Who fitted the shoe?','Who fixed Edie’s shoe?',
    'I did. With slats out of a blind. We were both nine. She could stand up straight enough for them to put her to work beside me.')
  tell('wicker','mirrorType','barracksServant','Did Ione Bellis tell you about the pigeons in the spare room?','Ione has birds?',
    'She told me her boy was sick. About a week into washing his sheets I sent her up a sack of millet. She pays me double on Tuesdays now.')
  tell('shortStep','lateCount','stServant2','Toma says he showed you where the wire ended.','Toma show you?',
    'I know where it ends. Last spring I helped them move it. I kept him talking. He looked so pleased to have something to show me.')
  tell('wakeWatch','linSeat','tessaStacks','Lin can give Edie sitting work with the bodies. Can someone sit with her?','Go with Edie?',
    'I know every one she’ll have to sew up this week. We used to turn the sheets together. I’ll take the first night.',
    {when:c=>!c.q.bed&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),minutes:15})
  tell('fortySpoons','catchTray','barracksServant','Marta counts forty spoons. How many bowls do you wash?','Forty spoons. Bowls?',
    'Thirty-nine. She sets a place for Connar and drinks out of the dipper. I’m getting tired of washing that thing in secret.')
  tell('draftWeight','wetStones','caravanMira','Nadia weighed the load in wet sheets. Will the master believe her?','Nadia know weight.',
    'He’d better. She used to call freight for him before she came here. Paid him in full, she did. He’s still carrying her on the books.')
  tell('towelMan','bellHush','vexStacks','Tessa says Rico can get a word through the bars. How far do you trust him?','Rico safe?',
    'With a message? To the other side of town. With the name of the person who sent it? About as far as the wash line.')
  tell('kitchenKnife','fitLoop','cook','I fixed Toma’s sling. Who cut the first strap?','Who cut Toma’s strap?',
    'I used the bread knife. He made me promise to put it back. When you’re lying there in the dust it’s nice to know you’ve got a regular worry.')
  tell('baitMoney','dayMark','keeper','Lindner put me down as bait. Is that a paid position?','I bait?',
    'He started that one the day I hauled his little girl off the wire. He wrote himself up for careless storage of a dependent. I kept the carbon.')
  tell('portWatch','polished','fieldClerk','Vance says a left-handed man comes around for his money.','Left hand comes here?',
    'Vance would like you to think there are two men. Take a look at the belt next time. Same extra hole my wife burnt through it.',
    {when:c=>!c.s.burned?.taggart})
  tell('ashesDue','watchIce','followersMedic','Hollis says they get a refund for every case they burn.','He burns it for money.',
    'The first year he sent us most of it. Year after that he sent us half. This year he says he can still get us a good price on ashes.')
  tell('bentWire','glassPay','followersMedic','Valerie says keep the packing this time.','Val wants box back.',
    'It’s the only clean wood I get. Tell her to wrap the next part in something I can’t make a splint out of.')
  tell('namePrice','clinicStamp','drTroy','Phyllis offered fifteen for a patient’s second visit. What’s your share?','She give fifteen. You?',
    'I’ll cover the bed. She’s lent me more than that. Didn’t put it in the books either. I rather wish she would.',
    {when:c=>!c.d.hospitalBid,minutes:10})
  tell('olderBoy','windowSleep','drTroy','Mrs. Bellis keeps the boy’s window open in spite of you.','Window stays up.',
    'I told her to shut it when he had the fever. He was four. Every year she comes back for permission to disregard my advice.')
  tell('lockBoy','pinFile','oldSkeev','Valerie files the teeth after she sets the spring. Do you?','Val files last. You?',
    'I used to. She can afford to lose a spring. Don’t send anyone else to her with my name. She likes to give them their money back.')
  tell('potsOut','opal','fitter','Trix put Connar’s tape under the lid. Was that your idea?','You tell Trix hide tape?',
    'No. I keep my valuables on top. She used to get a lot of work out of that difference of opinion.',
    {when:c=>!c.s.chiefServant})
  tell('burntEnds','oldCrush','cook','Trix wanted you to hear a tape from the cistern first. Why?','Why you hear first?',
    'I sent him down there. I’ve already had my say about it. Trix thinks I ought to hear his.',
    {when:c=>!c.s.chiefServant})
  tell('unfinished','kin','correctionsGuard','Did Butch get paid for Della’s cousins too?','He get three?',
    'He got a receipt for one. I made him count her fingers and toes. Thirty caps for a person with no missing parts. Take that up with him.',
    {when:c=>!c.s.dornResolved&&!c.s.joraFreed,minutes:10})
  tell('summerCell','cellHeat','drTroy','Barkus said to ask a doctor what the air in that cell’s worth.','Barkus asks. Air good?',
    'Fifteen minutes. He asked for an estimate last summer. That was mine. When the answer’s inconvenient he tries a different doctor.')
  tell('glassDue','payTongue','cassVisitor','Curtis wants his empty back.','Curtis needs bottle.',
    'Make him come for it. He’s never been past the north turn in his life. Promised him a look at the country before we both got too old.')
  tell('looseBet','nines','pitPromoter','Red says some of his losses wind up here. How’s the kid’s eyes?','Red’s money buy eyes?',
    'He can see out of one. Red sets him up in the clean corner. Kid spots the same things I do. My boys are learning to hit with both hands.')
  tell('wallRack','stick','curtisBar','Why do you let Red keep a stick in here?','Red got stick. Why?',
    'It’s mine. He took it off me the first night. Every now and then he takes it off the wall and I get a couple nights off.')
  tell('northBoot','brownCase','caravanScout','Cass says they left a runner up the north road. How long was he with you?','Cass say man on road.',
    'Long enough to know where I wanted to be buried. Never did tell me where he wanted. Can’t remember now if I asked.',
    {when:c=>c.s.day>=2})
  tell('missingLug','lug','valerieMech','Bram has a few barrels without the lugs. Interested?','Buy Bram’s barrels?',
    'Last time I bought from him he made me pay for both ends. Got a lovely little letter afterward. Wondered what the middle was worth.')
  tell('harness','straps','haldenBos','I turned his harness around. How long have you had him under observation?','You watch man hurt?',
    'Nine days. First day I thought he had a limp. Eighth day I figured out it was the pack. I’ll be honest with you. I was counting on it.')
})(window.DistrictLife);
