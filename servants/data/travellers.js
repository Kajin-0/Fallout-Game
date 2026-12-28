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
  voice('bex','If you’re missing a cap, check under your bedroll — I paid rent.','Talk with hands too? Watch closely.',[
    ['injury',wounded,'“You’re limping on one foot — how bad is it?”','“Your foot hurt?”',
      'Bad enough to slow me on loose gravel. If I start drifting right in a fight, let me brace against the wall.','Let me stay near the wall.'],
    ['witness',stolen,'“You saw me pick that pocket?”','“You saw me take that?”',
      'Everyone on the work line stares straight ahead — except the lookout kid they send under the carts to count boots.'],
    ['mira',c=>c.d.orderedOff,'“I gave Vault City Mira’s name over the freight stones.”','“I ratted Mira out.”',
      'Had a foreman like that once. They paid him for every name — couldn’t even read or write, still turned in half the yard.'],
    ['dead',c=>c.s.tomaDead,'“I couldn’t save Toma under the awning.”','“Toma didn’t make it.”',
      'He was supposed to take the east run tomorrow. Every morning he’d check if I’d tied my bootlaces tight. Every damn day.'],
    ['clinic',tended,'“Dr. Lin got her medical supplies safely.”','“Clinic got the medicine.”',
      'Good — I tucked a dry pair of socks in there for the north runner. Would’ve bought him boots if he’d ever admitted it was his birthday.'],
    ['tap',here('maintenanceTunnels'),'“Who taught you all these tunnel shortcuts?”','“Who showed you these tunnels?”',
      'People think I know which tunnels are safe — truth is I just know which ones are quick. There’s one side branch I’ll never rush anyone down.','Keep your left foot on the dry seam.'],
    ['grate',here('vcOverflowCistern'),'“What gave way first down here in the cistern?”','“What collapsed down here?”',
      'The metal catwalk. Two people were on it, and I stood at the ladder holding a coil of rope waiting for someone to call out.','That rail won’t hold two of us.'],
    ['paper',c=>c.s.tapeOnly,'“Only saved Connar’s holotape — the rest of his gear sank.”','“Only got the tape.”',
      'Ever wonder what’s left on a holotape when the battery dies — Connar’s voice, or some pre-war tech counting to three?'],
    ['warrant',watch,'“Can you help shake the Vault City patrols looking for us?”','“Can we lose the guards?”',
      'I can stuff a bedroll onto a pair of boots and buy you the five seconds it takes a guard to yell at a dummy. That’s about it.'],
    ['holes',here('chain'),'“What’s clanking on that convoy wagon wheel?”','“Why is that wheel rattling?”',
      'Axle’s solid — it’s the hitch pin. See that loose loop? Walk me up beside the wagon and start an argument.','Loose axle pin — right under the hoop.'],
    ['cut',c=>after(c)&&c.s.act1Outcome!=='indentured','“Anyone else make it past roll call besides us?”','“Who else got out?”',
      'No limit to how many people I can sneak out on a shift — long as I can carry them on my back. Which means one.'],
    ['survey',here('scales','meter'),'“Ever seen a pressure gauge rig like this before?”','“Know this pipe rig?”',
      'Watched the surveyors bolt it together. First thing they set up was a folding table in the shade — made me jealous of folks who work standing still.'],
    ['crowd',rumor,'“Folks around the Stacks sure seem friendly toward me now.”','“People keep waving at me.”',
      'Half the laundry shift covered for you with Security last night — and every single person told a different lie. That’s how you know they like you.'],
    ['sign',short,'Hold up five fingers. “Talk slow — five words at a time.”','Hold up five fingers. “Slow. Five words.”',
      'One. Tap. Means. Wait. Here. There — five words. Your turn to count.'],
    ['coin',always,'“Why did you tuck a bottle cap under my bedroll?”','“Why is there a cap under my blanket?”',
      'Rent — I borrowed your spare blanket while you fetched water. I fall asleep fast, still working on waking up fast.']
  ])
  voice('jora','Hole in my pocket — follow the purple beans if I get ahead.','Show me what you mean — keep it simple.',[
    ['injury',wounded,'“How’s your wounded shoulder holding up?”','“Does your arm still work?”',
      'Can still work the rifle bolt, just hurts lifting the stock. If you take my rifle to lighten my load, promise you’ll give it back when I ask.','Watch my bad right side.'],
    ['gun',c=>c.cp.weapon&&c.cp.weapons?.[c.cp.weapon]?.rounds===0,'“You’re out of ammo — counting reloads?”','“Gun empty?”',
      'Counting how long it takes to thumb a fresh round in. Somebody with a knife can sprint clean across a room in that gap.'],
    ['theft',stolen,'“Ever pick anybody’s pocket yourself?”','“Did you ever steal stuff?”',
      'Once — and the old man followed me all the way home. Turned out I’d lifted his front-door key.'],
    ['sale',c=>c.d.lockedDoor,'“I’m the one who tipped Barkus off about the medical stretcher.”','“I told the guard about the stretcher.”',
      'I slept in my boots that night for the first time in months. You don’t ever get to tell me I’m safe again.'],
    ['box',here('vcDowntown'),'“Want to swing by Corrections while we’re Downtown?”','“Want to look back at the jail?”',
      'Guards have a nerve pinch right behind the collarbone that drops you straight to your knees. Almost showed you — never mind, let’s keep walking.','Let’s take the long way around.'],
    ['fire',here('stacksTenements'),'“Staying warm enough out here in the Stacks?”','“Warm enough now?”',
      'Arrived here with half a threadbare blanket. By morning I had one and a half, and nobody would admit who gave me theirs.'],
    ['toll',c=>c.q.hunter==='splitPot','“I’ve sworn off high-stakes gambling since winning your warrant.”','“No more risky card games for me.”',
      'Good — first hand you played after springing me, I caught myself wondering which of us Butch would’ve collared if you’d lost.'],
    ['doctor',tended,'“Dr. Lin says the sick night shift pulled through.”','“Sick folks got better.”',
      'She ought to save those blue medicine bottles. Back in Modoc, setting one in your window means knock first even if you’re family.'],
    ['court',c=>c.s.rookBriefed,'“What are you planning to tell the NCR investigators?”','“What will you tell the NCR?”',
      'The exact name of the Vault City clerk who swapped our transport wagon at the bend. Thought I’d have to see his face again to remember — turns out I don’t.'],
    ['irrigation',here('acres','creek'),'“Did your family plow those furrows out there?”','“You dig those farm rows?”',
      'Two strips down at the low end. Every spring Dad took the straight row and stuck me with the boulder — look, that’s the exact rock.','Look for the crooked furrow.'],
    ['grain',porch,'“How much time do we have left to plant that seed corn?”','“When do we plant the corn?”',
      c=>c.s.modoc_seed_corn==='keep'?'We kept it safe — which means all winter we’ll hear complaints from folks who went hungry.':
        c.s.modoc_seed_corn==='split'?'What’s left covers the west field. If the crows ask, tell them we already shipped the whole harvest.':
        'Way less time than it takes to haul it back. Just hope somebody down the line still knows how to plant seed.'],
    ['clerk',c=>!!c.s.della_personal,'“Ready to tell Ruthie everything that happened?”','“Going to tell your family everything?”',
      'I’ll tell her what I had to do, and she can tell me what she’d have done differently. Then we get the peas planted.'],
    ['fight',aid,'“Still hanging in there with me?”','“I’m hurt bad — stay close.”',
      'Lean on my shoulder — just move your hand off my collar, I’ve had enough of people grabbing my neck. There, better.'],
    ['lesson',short,'Hold up one of her purple beans. “Can we eat these?”','Show her a purple bean. “Eat?”',
      'See that tiny white eye on the edge? That’s the sprout — save those for planting, and the rest go in the stew pot.'],
    ['beans',always,'“Why do you carry a pocketful of purple beans everywhere?”','“Why keep purple beans?”',
      'Most dried beans boil down ugly gray. I want one crop that keeps its color in the bowl — wasteland folks deserve one pleasant surprise at dinner.']
  ])
  voice('kess','Talk while I work — I’m patching a strap.','Here, hold the end of this strap for me.',[
    ['injury',wounded,'“You’re bleeding pretty steady there.”','“You’re hurt bad.”',
      'Told you, hold this strap tight. Blood washes out of cloth eventually — trust me, I’ve tested it.','Steady me for a second.'],
    ['crime',stolen,'“Got a problem with me picking pockets?”','“You mad I stole that?”',
      'When Vault City lines everyone up for a shakedown, they always start beating the smallest folks first. You’re not the one taking the hits.'],
    ['mercy',c=>c.q.bed==='hem'||c.q.bed==='wringer','“At least Edie’s got a warm bed now.”','“Edie has a good bed.”',
      'Good — grab a spare peg off the line tomorrow and I’ll play her a game of jacks. I owe her a few quiet hours.'],
    ['betrayal',c=>c.d.nameLoader,'“Security has Mira’s name on the smuggling charge now.”','“Guards know about Mira.”',
      'I can tell the next caravan driver where she’s hiding — just don’t ask me to tell her who’s still safe to trust around here.'],
    ['night',c=>c.s.bellRelayReported,'“Where’d you learn how to blow a floodlight relay?”','“Who taught you to kill the lights?”',
      'Marta — trying to run a fifty-person soup kitchen off a hotplate wired for two. I just scaled up what she does to the breaker box every evening at six.'],
    ['scar',here('vcOverflowCistern'),'“How long did the cistern pump drum keep turning?”','“That pump drum run all night?”',
      'Used to count its clanks from my bunk at night. Then the neighbor got an electric washer and I started hearing it all day too.','Listen between pump strokes.'],
    ['voice',c=>c.s.kessHeardTape,'“Want to listen to Connar’s holotape again?”','“Want to hear Connar’s voice again?”',
      'No. I swore I’d know when it was time to climb back down — a voice on a tape never has to make that call.'],
    ['clock',here('vcCouncilChamber'),'“What if the Council calls the vote early?”','“What if the Council moves too fast?”',
      'Watch the hallway — the guard outside already has his hand on the breaker switch. Somebody’s always paid to move the second the gavel drops.','Keep an eye on the chamber door.'],
    ['guards',watch,'“That Vault City guard was staring straight at you.”','“Guard keeps watching you.”',
      'He’s been watching me since I was fourteen. Back when his kid caught a fever, I built her a tin rabbit with a wheel for a foot.'],
    ['board',c=>c.s.murderOutcome==='pouch','“I handed the Guthrie murder proof over to the NCR.”','“I gave the murder papers to the NCR.”',
      'Yesterday I at least knew whose throat to aim for. How many hundred miles is it to the Republic’s nearest complaint box?'],
    ['dawn',c=>c.s.act1Outcome==='bell','“Did anybody get hurt during the blackout escape?”','“Everyone make it out in the dark?”',
      'Saw one old servant stop dead on the yellow border stripe and sit down — waited for a guard to give him permission to step across.'],
    ['land',here('yard','works'),'“Think the water pump here is worth fixing?”','“Water pump any good?”',
      'They’ve got two separate buckets and an armed guard standing between them — safe bet the pump itself works fine.'],
    ['strike',cold,'“I may have cut Gecko’s heating lines by mistake.”','“Gecko might be freezing now.”',
      'I told you I know how to knock power OUT. If I knew how to wire a city back up, I’d own my own shop.'],
    ['toy',short,'Hand her two tiny metal wheels. “Can you fix this?”','Give her two little wheels. “Fix?”',
      'Two wheels go on the toy cart, one goes on the tin rabbit. Which one gets across the yard faster? Right — the kid pulling the cart.'],
    ['string',always,'“Why do you always carry a spool of heavy thread?”','“What’s the string for?”',
      'Every scrap toy kids keep in the Stacks falls apart constantly. You get real good at sewing cloth ears back on in the dark.']
  ])
  voice('dw-lark','Conversation’s free — if you want a song, it’s a nickel up front.','Easy — one thing at a time.',[
    ['injury',wounded,'“You still fit for another shift, or need a breather?”','“You hurt — need to sit?”',
      'I’d enjoy crawling under a pump right now about as much as taking another bullet. Ask me again once my knee bends.','Watch out for my bad knee.'],
    ['theft',stolen,'“Noticed you looking the other way when I lifted that.”','“You pretended not to see me steal.”',
      'Did I mention who hired me to play lookout? Wasn’t the guy whose pocket you just picked.'],
    ['hands',sold,'“There was decent money in those labor leases.”','“People paid good money for those workers.”',
      'Split the blood money five ways and slap “Employment Agency” on the door — I just prefer calling slavery by its proper name.'],
    ['road',here('yard'),'“Which road did your work crew march in on?”','“Which way did you walk here?”',
      'Past the old garage. One mechanic there still repairs water pumps for travelers, wouldn’t even accept a drink from us. Took it personally at the time.'],
    ['salt',here('square'),'“Where did the first repair crew camp out?”','“Where did your crew sleep?”',
      'Right on those stone steps — middle tier, only dry perch in town that kept salt runoff off our coats.','Let the sediment settle before drinking.'],
    ['drill',here('works'),'“Would you take this maintenance job all over again?”','“Was this job worth it?”',
      'Pay me the back wages owed to the guy buried under the sump, and sure — far as I know he’s still punched in on the clock.'],
    ['bank',here('under'),'“Show me where the tunnel embankment collapsed.”','“Where did the tunnel cave in?”',
      'Press your palm against that wall — feel the vibration? The clean water main runs right overhead, and someone’s filling a wagon off it.','Don’t lean on that timber shore.'],
    ['bleed',c=>c.v.flags?.split&&!c.v.journal?.taste?.ending,'“What was the pump crew bleeding into the main tank?”','“What were they dumping in the water?”',
      'Used to be you had to halt the tank wagons just to get clear tap water. Thought the old pump was losing prime — turns out somebody split the line.'],
    ['ward',end('taste','filter'),'“Clinic’s finally drawing clean water.”','“Water’s clean now.”',
      'Even washed my shirt twice just to watch it come out white again. Almost don’t know what to say to the doctor.'],
    ['print',end('taste','board'),'“Everyone’s seen the posted water readings now.”','“Folks read the water tests.”',
      'Looks sharp nailed to the board — you can spot who read it by who shows up at the hiring rail packing a rifle.'],
    ['order',end('taste','deal'),'“Think we negotiated fair terms for the crew?”','“Was that a fair deal?”',
      'Ask me again once the company guards lose their jobs and we’re passing a hat to hire them back.'],
    ['wrench',end('taste','wheel'),'“You wanted that main valve shut off, right?”','“Glad we turned the valve?”',
      'Still do — just wish I had two more miles between me and the first dry watering stop on the caravan road.'],
    ['tip',end('taste','hush'),'“I took the hush money to keep quiet.”','“I took their bribe.”',
      'Hang onto it. The going rate for a quiet funeral around here just jumped again.'],
    ['fence',c=>c.v.standing?.watch<0,'“The local guards sure hold a grudge.”','“Guards still mad at us.”',
      'Every hired gun memorizes faces — God forbid they accidentally shoot somebody off the clock for free.'],
    ['finger',short,'“How many bosses still owe you back pay?”','Hold up five fingers. “Still owe you?”',
      'Five’s dead on. Four of them are broke and out of work, and the fifth thinks we’re drinking buddies.'],
    ['six',always,'“Six men went down, four got paid — who’s still waiting on wages?”','“Who didn’t get paid?”',
      'Me. Management says it takes the full crew signing together to authorize payout — and we’re a little short since the funeral.']
  ])
  voice('g-mort','Keep talking — I listen better when my pencil’s moving.','Hold on, I’ll sketch it out for you.',[
    ['injury',wounded,'“How many more miles can you walk on that wound?”','“How far can you walk hurt?”',
      'Three and a half miles — scratch the half. Rounded up a survey figure once and accidentally built a kitchen in a riverbed.','Better shorten that march.'],
    ['crime',stolen,'“How much do you figure that lifted item was worth?”','“Think that stolen thing’s worth much?”',
      'I’d have to ask the gentleman you just relieved of it. Shall I go inquire now?'],
    ['dish',c=>c.v.flags?.['g-crossout'],'“What used to stand on that street you crossed off your map?”','“What did you erase off the map?”',
      'Row of modest old houses. At this map scale, every single one looked identical to the house I grew up in.'],
    ['title',c=>!!c.s.gecko_housing,'“Any luck straightening out the Gecko housing leases?”','“Everybody get a roof?”',
      'Two apartments share one hinged doorframe, so I listed both families together. Took them an hour arguing whose name went on top.'],
    ['labor',c=>c.s.gecko_labor==='free','“So the work crew is free to leave now?”','“Can the workers go home?”',
      'Free to walk out anytime — though the yard charges a small entry fee if they want to fetch their own coats. I’m lending them my pack.'],
    ['sale',sold,'“Seems like there’s a cap price on every pair of hands out here.”','“People keep buying workers.”',
      'I’ve seen ledgers with a multiplication sign where a person’s surname ought to be. Met the clerk who wrote it — surprisingly graceful dancer.'],
    ['cold',cold,'“Where will everyone sleep if Gecko loses heat?”','“Where do folks go in the cold?”',
      'I’m offering up my half of the loft — haven’t actually mentioned it yet to the family sleeping in the other half.'],
    ['floor',here('harp'),'“Why do you keep counting the stairs in here?”','“Why count the steps?”',
      'Somebody pried out a tread for firewood and left the gap. I prefer remembering exactly which step isn’t there.','Watch the missing stair.'],
    ['arms',here('sector','hall'),'“How many residents turned up on your survey?”','“How many people live here?”',
      'The census counter gives you a number; I can give you actual names. Let’s check both before anyone flips a switch.','Always take the reading twice.'],
    ['hearth',here('supper','acres'),'“Any old family farms left on your regional map?”','“Any farms on your map?”',
      'Five between here and the creek. One was nicknamed “the Rooms” because the hired hands slept straight out in the dirt rows.'],
    ['kernels',porch,'“Did you get Modoc’s fields mapped accurately?”','“Mark the bean rows?”',
      'My late wife grew beans — I could still draft her garden to scale. Always hoped if I remembered how she called my name, the rest would come back.'],
    ['train',here('platform','beds'),'“Does that old rail siding still carry anything?”','“Does that train still move?”',
      'Lead boxcar hasn’t budged an inch in my lifetime, yet somebody still walks the full length every morning tapping wheels with a wrench.'],
    ['fault',c=>c.s.rep?.ncr<0,'“I’ve been having trouble staying on the NCR’s good side.”','“NCR’s mad at me.”',
      'I once lived under three different governments in a single year without moving my bed. We can always walk wide around their checkpoint.'],
    ['numbers',short,'Hold his survey map upside down. “Am I reading this right?”','Hold his map upside down. “We here?”',
      'Just turn your feet to match it — keep one thumb pinned where we started. Honestly, I do the exact same thing.'],
    ['ink',always,'“Where’s your spare drafting pencil?”','“Lose your pencil?”',
      'Tucked neatly inside my rifle barrel. On bad nights I sight a landmark through the scope and jot the bearing down for morning.']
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
