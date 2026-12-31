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
  tell('shoeTree','foot','dtCitizen2','Edie’s had trouble with her bad foot since she was nine. Who fitted that brace for her?','Who fixed Edie’s shoe?',
    'I did — out of wooden window-blind slats. We were both nine, and it let her stand straight enough to work the line beside me.')
  tell('wicker','mirrorType','barracksServant','Did Ione Bellis ever tell you her boy keeps pigeons in that spare room?','Ione keeps birds in her spare room?',
    'She told me her boy was sick. After a week of washing bird-seed out of his sheets, I sent up a sack of millet. Now she pays me double on Tuesdays.')
  tell('shortStep','lateCount','stServant2','Toma said he showed you where the perimeter fence wire ended.','Toma showed you the fence?',
    'I already knew where it ended — I helped move it last spring. I just let him explain it because he was so proud to have something useful to show me.')
  tell('wakeWatch','linSeat','tessaStacks','Dr. Lin offered Edie sitting work sewing up bodies at the clinic. Can someone keep her company?','Can you sit with Edie at the clinic?',
    'I know half the people she’ll be stitching up this week — we used to fold laundry together. I’ll sit the first night with her.',
    {when:c=>!c.q.bed&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),minutes:15})
  tell('fortySpoons','catchTray','barracksServant','Marta washes forty spoons every night. How many bowls do you actually clean?','Marta counts forty spoons. How many bowls?',
    'Thirty-nine. She still sets a spoon out for Connar and drinks her own broth straight from the dipper. I’m getting tired of washing that dipper in secret.')
  tell('draftWeight','wetStones','caravanMira','Nadia weighed those freight stones using wet laundry bundles. Will the caravan master believe her?','Will the boss believe Nadia’s weight count?',
    'He’d better — she used to call freight weights for him before she landed here. Paid off her bond in full too, though he still leaves her on the books.')
  tell('towelMan','bellHush','vexStacks','Tessa says Rico can pass messages through the grates. How much do you actually trust him?','Can we trust Rico with messages?',
    'With a message? All the way across town. With the name of the person who sent it? About as far as the clothesline.')
  tell('kitchenKnife','fitLoop','cook','I retied Toma’s arm sling. Who cut the first cloth strap for him?','Who cut Toma’s first sling?',
    'I did, with my bread knife — and he made me swear to put it back. When you’re stuck hurt in the dirt, having one normal thing to worry about helps.')
  tell('baitMoney','dayMark','keeper','Clerk Lindner put my name down as perimeter “bait.” Is that actually a paid detail?','Am I getting paid to be bait?',
    'He started that joke the day I hauled his own kid off the perimeter wire. He wrote himself up for careless storage of a dependent — I still keep a copy.')
  tell('portWatch','polished','fieldClerk','Vance says a left-handed night guard comes by your desk to collect debts.','Does a left-handed guard come here?',
    'Vance likes pretending there are two different guards. Check his belt next time — same extra notch my wife burned into it.',
    {when:c=>!c.s.burned?.taggart})
  tell('ashesDue','watchIce','followersMedic','Hollis says Vault City collects a credit for every expired medicine case they burn.','They burn medicine for a refund?',
    'First year he quietly sent us most of the stock anyway. Second year, half. This year he joked he could still get us a good price on ashes.')
  tell('bentWire','glassPay','followersMedic','Valerie asked if you can return her wooden packing crates next time.','Valerie wants her crates back.',
    'Those crates are the only clean wood I get out here. Tell her to pack the next part in something I can’t turn into a splint.')
  tell('namePrice','clinicStamp','drTroy','Phyllis offered fifteen caps to cover a patient’s follow-up visit. What’s your share?','Phyllis paid fifteen caps. What about you?',
    'I’ll cover the ward bed myself. She’s quietly bankrolled more than that off the books — honestly, I wish she’d just let me record it.',
    {when:c=>!c.d.hospitalBid,minutes:10})
  tell('olderBoy','windowSleep','drTroy','Mrs. Bellis keeps her boy’s bedroom window propped open in spite of your orders.','Mrs. Bellis leaves the window open.',
    'I told her to keep it shut when he had a fever at age four. Every year since, she stops by just to get fresh permission to ignore my advice.')
  tell('lockBoy','pinFile','oldSkeev','Valerie files her key teeth after she sets the spring. Do you do it that way?','Valerie files keys last. You too?',
    'Used to, when I could afford to snap springs. Just stop giving her my name — she gets a kick out of handing my customers their caps back.')
  tell('potsOut','opal','fitter','Trix hid Connar’s holotape under a pot lid. Was that your trick?','Did you tell Trix to hide the tape?',
    'No, I keep my valuables in plain sight on top. She used to get plenty of free work out of our little disagreement.',
    {when:c=>!c.s.chiefServant})
  tell('burntEnds','oldCrush','cook','Trix wanted you to listen to Connar’s cistern holotape before anyone else. Why?','Why did Trix want you to hear the tape first?',
    'Because I’m the one who sent Connar down there. I’ve already said my piece about it — Trix figures it’s only fair I hear his.',
    {when:c=>!c.s.chiefServant})
  tell('unfinished','kin','correctionsGuard','Did Butch get paid bounty money for Della’s cousins too?','Did Butch collect for all three?',
    'He only got a receipt from me for one — thirty caps for an intact detainee. If he’s scamming people out of town, take it up with him.',
    {when:c=>!c.s.dornResolved&&!c.s.joraFreed,minutes:10})
  tell('summerCell','cellHeat','drTroy','Officer Barkus told me to ask a doctor how long the air in his cellblock lasts.','Barkus asked if the cell air is safe.',
    'About fifteen minutes before heat exhaustion sets in. He asked me last summer and didn’t like the answer, so he keeps shopping for another doctor.')
  tell('glassDue','payTongue','cassVisitor','Curtis says he wants his empty whiskey bottle back.','Curtis wants his bottle back.',
    'Tell him to step out from behind that counter and grab it off my saddlebag himself. He’s never been past the north road in his life — promised him a look at the wastes before we’re both too old.')
  tell('looseBet','nines','pitPromoter','Red says some of his gambling losses go to help a kid here. How’s his eyesight?','Red’s money helping the kid’s eyes?',
    'He can see out of one eye now. Red sits him in the bright corner where he spots the same fight tells I do — my fighters are learning to hit with both hands.')
  tell('wallRack','stick','curtisBar','Why do you let Red keep a walking stick stashed behind your bar?','Why does Red keep a stick here?',
    'It’s actually my stick — he won it off me his first night. Every once in a while he borrows it off the wall and I get a couple quiet nights off.')
  tell('northBoot','brownCase','caravanScout','Cass says a dead freight runner was left up the north road. How well did you know him?','Cass found a dead runner on the north road.',
    'Well enough that he knew where I wanted to be buried. Never did tell me where he wanted to rest — can’t even remember if I asked.',
    {when:c=>c.s.day>=2})
  tell('missingLug','lug','valerieMech','Bram has some heavy gun barrels missing their mounting lugs. Interested in buying them?','Want to buy Bram’s stripped barrels?',
    'Last time I bought parts from Bram he charged me for both ends, then sent a polite note asking what the middle was worth. Hard pass.')
  tell('harness','straps','haldenBos','I squared Corporal McAllister’s armor pack yoke. How long have you been watching him?','How long have you been watching that guy?',
    'Nine days. First day I thought his left actuator was shot; by day eight I realized his dorsal pack was riding crooked. Honestly? I was counting on it slowing him down.')
})(window.DistrictLife);
