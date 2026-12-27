'use strict';
// A question belongs to a particular travelling companion. A question about
// something on the road travels with the speaker, a question about a place
// is only offered there. A report in confidence starts with the player.
window.Travellers=(()=>{
  const parts=new Map()
  function voice(id,greeting,short,lines){
    if(parts.has(id))throw Error('Duplicate travelling companion')
    parts.set(id,{greeting,short,lines:lines.map(([key,when,ask,simple,line,bark])=>({key,when,ask,simple,line,bark}))})
  }
  const always=()=>true, short=c=>c.low, wounded=c=>c.cp.hp*2<c.cp.maxHP
  const here=(...sites)=>c=>sites.includes(c.zone)
  const end=(quest,outcome)=>c=>c.v.journal?.[quest]?.ending===outcome
  const stolen=c=>c.met.lifted, sold=c=>c.s.soldHands||c.s.dornResolved==='soldJora'
  const tended=c=>c.s.chemDilemma==='delivered'||c.q.rinse==='hold'
  const aid=c=>c.p.hp*3<=c.p.maxHP
  const after=c=>c.s.act1Outcome && !c.s.imprisoned
  const cold=c=>c.s.gecko_stacks_cold
  const rumor=c=>c.s.rep?.stacks>=3
  const watch=c=>c.s.heat>=4
  const porch=c=>!!c.s.modoc_seed_corn
  voice('bex','If it’s about the blanket, look underneath.','I speak with hands too. Watch.',[
    ['injury',wounded,'“You’re dragging one foot.”','“Foot.”',
      'I know. I did it on the gravel too. If I start drifting right, give me the wall.','Let me have the wall.'],
    ['witness',stolen,'“You saw that?”','“You saw?”',
      'Everybody on the line looks straight ahead. Except the little fellow they send under the cart to count your boots.'],
    ['mira',c=>c.d.orderedOff,'“I gave them the loader’s name.”','“I told. Mira.”',
      'I had a foreman do that. They paid him for every name. He couldn’t write. Didn’t slow him up much.'],
    ['dead',c=>c.s.tomaDead,'“I couldn’t get him up.”','“Toma gone.”',
      'His turn on the east run tomorrow. He always asked if I’d done my laces. Every damned day.'],
    ['clinic',tended,'“Lin got her parcel.”','“Box back.”',
      'I hid a pair of socks in there for the north runner. I’d have bought him some if he’d admitted it was his birthday.'],
    ['tap',here('maintenanceTunnels'),'“Who taught you the short way through?”','“Who goes first?”',
      'People think I know which one’s safe. I know how long they take. There’s a branch in there I won’t hurry anybody down.','Left foot on the seam.'],
    ['grate',here('vcOverflowCistern'),'“Which part came down first?”','“Roof fell?”',
      'The catwalk. There were two people on it. I was at the end holding a coil of rope, waiting for somebody to ask.','That rail won’t take two.'],
    ['paper',c=>c.s.tapeOnly,'“Just got the voice. Lost the rest.”','“Got voice.”',
      'You ever wonder whose voice it’ll play when the battery gives out? Connar’s, or somebody in a factory counting to three?'],
    ['warrant',watch,'“Can you get rid of the search party?”','“Lose men?”',
      'I can put a blanket roll on a pair of boots. Buy you the time it takes a guard to apologize to it. That’s about all.'],
    ['holes',here('chain'),'“What’s wrong with that wheel?”','“What clanks?”',
      'The axle’s fine. It’s that pin. See the little eye? You get me near the cart and start an argument.','Loose pin. Below the hoop.'],
    ['cut',c=>after(c)&&c.s.act1Outcome!=='indentured','“Who missed roll call besides us?”','“Who else out?”',
      'No limit on how many people I can get out on a shift, provided I can carry them all on my back. I can carry one.'],
    ['survey',here('scales','meter'),'“Have you seen this rig before?”','“Know pipe?”',
      'I saw the men fitting it. They put a little table in the shade first. I remember thinking how good it must be to work standing still.'],
    ['crowd',rumor,'“They seem to know me now.”','“They wave.”',
      'Half the laundry crew lied for you last night. All the lies were different. That’s how you know they meant it.'],
    ['sign',short,'Hold up the fingers of one hand. “Talk slow.”','Spread five fingers. “Slow. Five words.”',
      'One. Tap. Means. Wait. Here. That was five. You count this time.'],
    ['coin',always,'“What’s the cap under my blanket for?”','“Cap? Mine?”',
      'Rent. I borrowed it when you went for water. I fall asleep fast. Been working on waking up.']
  ])
  voice('jora','Got a hole in my pocket. Walk where the beans are.','Show me. Don’t tell me.',[
    ['injury',wounded,'“How’s the shoulder?”','“Arm work?”',
      'I can still work the bolt. Getting the rifle back up is the problem. If you have to take it off me, give it back when I ask.','Mind my right side.'],
    ['gun',c=>c.cp.weapon&&c.cp.weapons?.[c.cp.weapon]?.rounds===0,'“You’re counting shots.”','“All gone?”',
      'I’m counting the time it takes to put one back in. A man with a knife can get all the way across the room.'],
    ['theft',stolen,'“Ever picked a pocket?”','“You take too?”',
      'Once. The old man I took it off followed me all the way home. I’d taken his house key.'],
    ['sale',c=>c.d.lockedDoor,'“Barkus knew about the stretcher. I told him.”','“Me told guard.”',
      'I slept in my shoes that night. For the first time in months. You don’t get to decide when I take them off again.'],
    ['box',here('vcDowntown'),'“Want to look in at Corrections?”','“Back there?”',
      'There’s a little nerve here. They press it and you kneel. I was going to show you. I think I won’t.','Go around the long way.'],
    ['fire',here('stacksTenements'),'“Keeping warm?”','“Warm now?”',
      'When I got here I had half a blanket. Next morning it was one and a half. Nobody would take the other half back.'],
    ['toll',c=>c.q.hunter==='splitPot','“I’ve stopped playing for high stakes.”','“No more cards.”',
      'First game after you got me out, I caught myself wondering which one of us he’d have sent for if you lost.'],
    ['doctor',tended,'“Lin says the night shift came through.”','“Sick men better.”',
      'She ought to collect the little blue bottles. In Modoc they put one in the window and it means you knock, even if you know them.'],
    ['court',c=>c.s.rookBriefed,'“What would you tell the Republic?”','“Tell bear?”',
      'The name of the clerk who changed carts at the bend. I thought I’d have to see his face to remember it. I don’t.'],
    ['irrigation',here('acres','creek'),'“Those furrows yours?”','“You dig?”',
      'Two across the bottom. Every April Dad would get the straight row and I’d get the one with the rock in it. There’s the rock.','Look for the bent row.'],
    ['grain',porch,'“How long have we got to plant it?”','“Plant when?”',
      c=>c.s.modoc_seed_corn==='keep'?'We saved it. That means all winter we’ll hear who didn’t eat it.':
        c.s.modoc_seed_corn==='split'?'What’s left will do the west field. If the birds ask you about it, tell them we sent it all.':
        'A lot less time than it takes to bring it back. I hope somebody down the line knows what to do with seed.'],
    ['clerk',c=>!!c.s.della_personal,'“Want to tell Ruthie what happened?”','“Tell home?”',
      'I’ll tell her what I did. She can tell me what she’d have done. After that we can get the peas in.'],
    ['fight',aid,'“Still with me?”','“I tired.”',
      'Lean on me. You’ve got a hand round my collar. Move it. That’s better.'],
    ['lesson',short,'Turn a seed over. “Eat?”','Show her a seed. “Eat?”',
      'That little white eye? That’s where it opens. Take that one out first. The rest go in the pot.'],
    ['beans',always,'“Why keep a pocketful of beans?”','“Why purple?”',
      'Because they’re purple. Put one in water and it goes gray. I want one that stays the color it was. Somebody ought to get a pleasant surprise at a meal.']
  ])
  voice('kess','Talk. I’m fixing something.','Here. Hold this end.',[
    ['injury',wounded,'“You’re leaking.”','“Wet here.”',
      'I said hold this end. The red stuff washes out of it. I tried.','Hold me up a minute.'],
    ['crime',stolen,'“You disapprove?”','“Mad at me?”',
      'You know those searches we get lined up for? They’re going to start at the short end. You’re not at the short end.'],
    ['mercy',c=>c.q.bed==='hem'||c.q.bed==='wringer','“Edie has somewhere to sleep.”','“Edie warm.”',
      'Take a new peg off the line tomorrow. I’ll trade her a game of jacks. I owe her a little time.'],
    ['betrayal',c=>c.d.nameLoader,'“They have Mira’s name.”','“They know.”',
      'I can tell the next driver where to find her. I can’t tell her who to trust in a place like this anymore.'],
    ['night',c=>c.s.bellRelayReported,'“Who taught you to blow a fuse?”','“Who make dark?”',
      'Marta. Cooking for fifty on a plate meant for two. I just did what she does to the whole block at six.'],
    ['scar',here('vcOverflowCistern'),'“How long did the drum keep turning?”','“Drum long?”',
      'I used to count the turns at night from home. Then the house next door got a washer and I could hear it all day too.','Listen between turns.'],
    ['voice',c=>c.s.kessHeardTape,'“Want to hear Connar again?”','“Voice again?”',
      'No. I told myself I’d know when to come back down. A man on a tape never has to decide that.'],
    ['clock',here('vcCouncilChamber'),'“What if the gavel comes down early?”','“Too fast?”',
      'Look out the door. The man in the hall has his hand on the light switch. There’s always somebody who’s paid to hear it fall.','Watch the door.'],
    ['guards',watch,'“That guard was watching you.”','“Guard looks.”',
      'He’s been watching me since I was fourteen. When his kid got sick I made her a rabbit with a wheel instead of a foot.'],
    ['board',c=>c.s.murderOutcome==='pouch','“I gave Guthrie’s case to the NCR.”','“Bear has paper.”',
      'I knew who to be mad at yesterday. How many miles to their nearest suggestion box?'],
    ['dawn',c=>c.s.act1Outcome==='bell','“Anybody hurt in the dark?”','“All out?”',
      'I saw a man sit down right on the stripe. He’d got that far and kept waiting for the guard to tell him to step across.'],
    ['land',here('yard','works'),'“Think the pump’s any good?”','“Good water?”',
      'They’ve got two kinds of bucket. And there’s a man standing between them with a gun. The pump’s probably fine.'],
    ['strike',cold,'“I may have left Gecko without heat.”','“Cold now.”',
      'I said I knew how to put the lights out. If I knew how to get them back on I’d have my own bench.'],
    ['toy',short,'Pass her two little wheels. “Fix?”','Hand her two little wheels. “Fix?”',
      'Two go on the cart. One goes on the rabbit. Which gets there first? That’s right, the kid with the cart.'],
    ['string',always,'“Why carry a spool of thread?”','“String for what?”',
      'Every toy they let you keep in the Stacks has something that comes off it. You get pretty good at putting the ears back on in the dark.']
  ])
  voice('dw-lark','Talking’s free. If you want a tune I get a nickel in advance.','One thing at a time.',[
    ['injury',wounded,'“You still good for a shift?”','“Sit down?”',
      'I’d like to be under that pump about as much as I’d like another hole here. Ask me again when I can bend.','That’s the bad knee.'],
    ['theft',stolen,'“I saw you look the other way.”','“You looked out.”',
      'Did I ever tell you what I got hired to look out for? It’s a different person than the one you had your hand down.'],
    ['hands',sold,'“There was money in the leases.”','“They paid.”',
      'If you split the difference five ways, you can call it an employment office and get a new sign. I like to know what things are called.'],
    ['road',here('yard'),'“Which road did your crew come in on?”','“Walk from where?”',
      'Past the old garage. One man there still fixes water pumps. He wouldn’t take a cup off any one of us. I took it personally at the time.'],
    ['salt',here('square'),'“Where’d the first crew live?”','“Bed where?”',
      'Right there on the steps. Middle one on the way up. Only place in town I could keep the salt off my coat.','Try it after it settles.'],
    ['drill',here('works'),'“Would you take this job again?”','“Job good?”',
      'Pay me for the man underneath and I will. He’s still on the clock as far as I know.'],
    ['bank',here('under'),'“Show me where the bank came down.”','“Show me.”',
      'Put a hand to the wall. You can feel the good line running over the top of it. There. Somebody’s filling up a wagon.','Don’t lean on that shore.'],
    ['bleed',c=>c.v.flags?.split&&!c.v.journal?.taste?.ending,'“What was the crew running into the tank?”','“One pipe. Two?”',
      'You used to have to stop the wagons to make the tap run clear. I thought the old pump was losing its prime. You figure it out.'],
    ['ward',end('taste','filter'),'“They’re drawing clean water.”','“Clean.”',
      'The clinic’s doing stitches by feel. I washed a shirt twice just to see it come out white. Hard to know what to say to the doctor.'],
    ['print',end('taste','board'),'“They’ve got the readings.”','“They know.”',
      'Looks good up on the wall. You can tell who’s read it by who turns up at the hiring rail with a gun.'],
    ['order',end('taste','deal'),'“Think we got fair terms?”','“Good trade?”',
      'When the last guard’s out of work and we’re making a collection to hire him back I’ll have a better idea.'],
    ['wrench',end('taste','wheel'),'“You wanted the valve turned.”','“Our turn.”',
      'Still do. I’d like a couple of miles between me and the first dry stop on that wagon run, too.'],
    ['tip',end('taste','hush'),'“I took the money.”','“Took it.”',
      'Set it aside. The going rate on a decent funeral just went up again.'],
    ['fence',c=>c.v.standing?.watch<0,'“The watch has a long memory.”','“Guard mad.”',
      'A hired gun has to remember every face. God forbid he should shoot anybody for free.'],
    ['finger',short,'“How many still owe you?”','Hold up five fingers.',
      'Five’s right. Four of them are already out of work and the other one thinks we’re friends.'],
    ['six',always,'“Six in. Four paid. Who’s missing?”','“Who gets last pay?”',
      'Me. They said it takes the whole crew to verify a claim. We’re a little short on account of the funeral.']
  ])
  voice('g-mort','If I keep the pencil moving I listen better.','I’ll draw it.',[
    ['injury',wounded,'“How far can you walk?”','“How far?”',
      'Three and a half miles. Strike the half. I once rounded a measurement up and put a kitchen in the river.','Revise that distance.'],
    ['crime',stolen,'“How much do you think that was worth?”','“Worth much?”',
      'I’d have to ask the gentleman you took it from. Would you like me to do that now?'],
    ['dish',c=>c.v.flags?.['g-crossout'],'“What was on the street you crossed out?”','“What gone?”',
      'Just old houses. At the scale I was using every one of them looked like the house I grew up in.'],
    ['title',c=>!!c.s.gecko_housing,'“Any luck with the leaseholders?”','“All have beds?”',
      'Two doors are on the same hinge. I’ve had to list both families together. They took a long time deciding whose name came first.'],
    ['labor',c=>c.s.gecko_labor==='free','“Can the crew leave now?”','“They free?”',
      'They certainly can. There’s a small charge to get back in for their belongings. I’m going to lend them my bag.'],
    ['sale',sold,'“There’s a price for every pair of hands.”','“Paid for men.”',
      'There is a multiplication sign where a man’s second name used to go. I met the fellow who put it there. Quite a good dancer.'],
    ['cold',cold,'“Where will they go without heat?”','“Cold. Where go?”',
      'I’m putting up my half of the loft. I haven’t mentioned it to the people sleeping in the other half.'],
    ['floor',here('harp'),'“Do the stairs move?”','“Why count?”',
      'They took one out to heat the place and left the rest in their old positions. I like to know which one.','Miss the short step.'],
    ['arms',here('sector','hall'),'“How many people in that survey?”','“How many?”',
      'The needle will give you a number. I can give you names. Can we agree to try both before you set the thing?','Take the reading twice.'],
    ['hearth',here('supper','acres'),'“We had any farms on your map?”','“Farm?”',
      'Five from here to the creek. One was called the Rooms on account of the hired men sleeping in the field.'],
    ['kernels',porch,'“Have you got Modoc down right?”','“Mark beans?”',
      'My wife grew beans. I could draw you the row. I was hoping if I could remember how she said my name I’d hear the rest of it too.'],
    ['train',here('platform','beds'),'“That line still runs?”','“Car goes?”',
      'First car on that siding hasn’t moved in my professional lifetime. Someone walks the length of the train every morning with a wrench.'],
    ['fault',c=>c.s.rep?.ncr<0,'“I’ve had trouble with the Republic.”','“Bear angry.”',
      'I lived in three jurisdictions in one year. Slept in the same bed every night. We could walk around their desk.'],
    ['numbers',short,'Hold the map upside down. “Like this?”','Turn the map upside down. “Here?”',
      'Turn with it. That’s it. Keep that little finger where we came from. I have to do that myself.'],
    ['ink',always,'“You’re short a pencil.”','“Where pencil?”',
      'Inside the barrel. On the worst nights I take a measurement through the sights and write it down so I can read it the next morning.']
  ])

  function available(cp,zone){
    return !!(cp&&!cp.dead&&!cp.downed&&cp.hp>0&&parts.has(cp.id)&&(!cp.waitingZone||cp.waitingZone===zone))
  }
  function conversation(p,zone,visit,low){
    const cp=p?.companion
    if(!p?.story||!available(cp,zone))return
    const s=p.story,book=s.districtLife
    const met=s.trailTalk?.[cp.id]||{}
    const place=zone.startsWith('mapper-')?zone.slice(7):zone
    const c={p,s,met,cp,zone:place,d:book?.acts||{},q:book?.outcomes||{},low,v:visit||{}}
    const voice=parts.get(cp.id)
    const lines=voice.lines.filter(r=>!met[r.key]&&r.when(c))
    const heard=r=>{((s.trailTalk??={})[cp.id]??={})[r.key]=true}
    return {voice,lines,low,met,cp,here:place,heard,
      read:r=>typeof r.line==='function'?r.line(c):r.line}
  }

  function lost(s,id){
    if(!s)return ''
    if(id==='kess'&&s.chiefServant)return 'You sold the people who got you out. Find your own way home.'
    if(id==='kess'&&(s.soldHands||s.dornResolved==='soldJora'))return 'They put a price on a woman. You helped them count. I won’t walk with you.'
    if(id==='jora'&&(s.soldHands||s.dellaLeft))return 'I’m going home. You keep that hand off my coat.'
    if(id==='bex'&&s.chiefServant)return 'You gave Lindner the names of my whole crew. You can run your own messages from here.'
    return ''
  }

  function live(){
    if(inBattle()||!state?.companion)return
    const cp=state.companion
    if(!state?.story||!available(cp,ACTIVE_ZONE_ID)||!seesIncident(cp,player,7))return
    return conversation(state,ACTIVE_ZONE_ID,window.mapperSession?.visit,
      effectiveStat2274('intelligence')+2*perkRank2274('smoothTalker')<4)
  }
  function address(cp,line,choices){
    show('Travelling together',cp.name,'',choices,
      '<div class="talkrow"><div class="radio"><canvas id="speaker" width="240" height="240"></canvas></div><p>“'+line+'”</p></div>','dialogue')
    renderNpcPortrait2274($('#speaker'),cp,{mode:'full'})
  }
  function part(cp,line){
    const s=state.story
    ;(s.leftCompany??={})[cp.id]=true
    if(cp.id==='bex')s.bexCisternAlly=false
    dismissCompanion2274()
    update(cp.name.split(' (')[0]+' — “'+line+'”')
  }
  function options(back){
    const first=live()
    if(!first)return []
    const cp=first.cp
    const forbidden=()=>lost(state.story,cp.id)
    if(forbidden()){
      return [['“What’s wrong?”',()=>{
        if(live()?.cp!==cp||!forbidden())return back()
        address(cp,forbidden(),[['Let go.',()=>{hide();part(cp,forbidden())}]])
      }]]
    }
    if(!first.lines.length)return []
    const turn=page=>{
      const now=live()
      if(!now||now.cp!==cp||!now.lines.length||forbidden())return back()
      const {voice,lines,low}=now
      const asks=lines.slice(page,page+5).map(r=>[low?r.simple:r.ask,()=>{
        const current=live()
        if(current?.cp!==cp||!current.lines.includes(r))return back()
        current.heard(r)
        const buttons=[[low?'“Go.”':'“Let’s go.”',hide]]
        if(current.lines.length>1)buttons.unshift([low?'“More.”':'“Something else.”',()=>turn(0)])
        address(cp,current.read(r),buttons)
      }])
      if(page+5<lines.length)asks.push(['“One other thing.”',()=>turn(page+5)])
      asks.push(['“Back to business.”',back],['“Later.”',hide])
      address(cp,low?voice.short:voice.greeting,asks)
    }
    return [[first.low?'“Talk?”':'“A word before we go?”',()=>turn(0)]]
  }
  // No observer in a different map. A companion ordered to wait can
  // witness a theft in front of them but does not follow the player out.
  function witness(kind){
    const cp=state?.companion
    if(!state?.story||!available(cp,ACTIVE_ZONE_ID)||!seesIncident(cp,player,7))return
    const s=state.story
    const heard=((s.trailTalk??={})[cp.id]??={})
    if(kind==='sale'||kind==='names'){
      const reason=lost(s,cp.id)
      if(reason&&!inBattle()&&!cp.waitingZone)part(cp,reason)
      return
    }
    if(kind==='pocket'){
      if(heard.lifted)return
      heard.lifted=true
      spawnFloat16(cp,({bex:'Watch the little one.',jora:'Don’t take his keys.',kess:'I’m standing right here.',
        'g-mort':'Shall I put that down?','dw-lark':'You said I’d watch the road.'})[cp.id],'bark')
      return
    }
    if(kind==='arrival'&&!inBattle()&&!cp.waitingZone){
      const visit=conversation(state,ACTIVE_ZONE_ID,window.mapperSession?.visit,false)
      const r=visit.lines.find(x=>x.bark&&!heard['said-'+x.key])
      if(r){
        heard['said-'+r.key]=true
        spawnFloat16(cp,r.bark,'bark')
      }
    }
  }
  return {parts,conversation,available,lost,options,witness}
})();
