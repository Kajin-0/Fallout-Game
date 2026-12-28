'use strict';
// A stranger can ask about something actually seen. Keep it out of
// ambient barks. The same object never becomes a second reward source.
((life,details)=>{
  function ask(sight,who,question,simple,line){
    const prop=details.entries.get(sight)
    if(!prop||prop.conversation||prop.clue)throw Error('Check subject '+sight)
    prop.conversation=who
    life.add(who,[{id:'about-'+sight,sight,aside:true,
      ask:'“'+question+'”',simple:'“'+simple+'”',line,
      when:c=>!!c.book.sights?.[sight]
    }])
  }
  ask('blackBox','valerieMech','Which of these bolts in your parts bin is a quarter inch?','Which bolt fits?',
    'Hand me that one — no, the other one. Now hold still. Congratulations, you’re officially my new parts rack.')
  ask('wash','valerieMech','Do you get much of a view out of those workshop windows?','See outside?',
    'Best view in town — I watched my last annoying customer walk right out through it.')
  ask('porter','clerk','Could someone actually squeeze through that intake pass-through slot?','Fit through slot?',
    'We tried widening that mail slot once and lost a servant from Collections right through it. Last I heard, she made it all the way to Redding.')
  ask('canvas','cook','Who gets the shade under that tarp once the sun moves?','Who gets shade?',
    'We just drag the cot around after it. Last month we put a guy with a busted leg on it — by four o’clock he’d seen more of the yard than I had.')
  ask('inTray','fitter','How long does an “urgent” repair request sit in the Annex inbox?','Fix stuff fast?',
    'If you stamp “urgent” on it twice, they don’t send a mechanic — they send an investigator to ask who broke it.')
  ask('shine','innerGateGuard','How do you decide when it’s dark enough to switch on the gate floodlights?','Turn lights on?',
    'When the shift captain turns one off just to make sure we’re paying attention.')
  ask('berth','barracksServant','Do two people really have to share one narrow barracks cot?','Two in one bed?',
    'If you want privacy, you pay for a third blanket to hang between you. Otherwise you take the wall and hope your neighbor doesn’t snore.')
  ask('bean','courtyardTrader','Do I pick the gravel out of these beans before or after you weigh them?','Rocks in beans?',
    'After. If I let you pick them out before, you’d walk off with the good beans too.')
  ask('stool','tessaStacks','Is there room for one more on that bench?','Room to sit?',
    'There’s always room on the ends. It’s whoever sits in the middle that keeps falling through the cracked plank.')
  ask('nails','vexStacks','I nearly took a sip out of that rusted gas can over there.','Gas can water?',
    'Good thing you didn’t — that’s our clean drinking water. Put gas in a gas can and thieves siphon it; put water in a water jug and they steal the jug.')
  ask('rags','ricoStacks','What’s the smallest crate you can cobble together from those broken planks?','Make little box?',
    'Just big enough to hold all the nails I bent trying to build it.')
  ask('tins','stServant2','I can smell those pickled cabbage barrels all the way from the gate.','Smells like cabbage.',
    'Me too, and honestly I miss it. We had a good harvest the year they packed those.')
  ask('shoulder','tunnelRunner','What do you do down here when a tunnel light bulb burns out?','Fix dead light?',
    'Unscrew it and ask Maintenance for a metal cover plate. Vault City never has spare bulbs, just hundreds of cover plates.')
  ask('spit','dtServant1','Nice clean street out here. Where are you allowed to sit on break?','Where you sit?',
    'Nowhere — I just lean on my broom. If a Citizen walks past, nudge me so I look like I’m sweeping.')
  ask('fine','dtCitizen2','How hard is it to get permission to water a tree in Downtown?','Water the tree?',
    'My late husband planted that tree for the shade, and my son sits under it. Half the council only visits me to complain about the roots.')
  ask('lower','correctionsGuard','What’s that battered book wedged under the cell bunk?','What’s that book?',
    'Some pre-war novel about a guy breaking out of prison. Don’t spoil the ending — I’ve been pulling out a page a night to read on shift.')
  ask('retained','deputyRook','Why are there two Julys listed in the detention logs?','Two Julys?',
    'Happens back in the NCR too. Whenever an election’s coming up, the paperwork magically sprouts an extra month of “good numbers.”')
  ask('washTub','proconsulExam','Is there a servants’ entrance around the back of those Council steps?','Back door here?',
    'Not today. The maintenance crew is still scrubbing the front stairs so Citizens don’t scuff their shoes.')
  ask('garland','councilorMarsh','How many ornamental trees did the Council actually vote to plant?','How many trees?',
    'Six. When I ran for my seat there were five, and someone trimmed the sixth out of the official Council photograph.')
  ask('sitting','chamberCorvus','How long has the palm had a seat on the Council?','Tree votes?',
    'Longer than I’ve had one. Abstains on everything except water.')
  ask('quiet','auctionClerk','Did somebody steal the velvet queue rope from the auction stand?','Rope missing?',
    'Just the back half of it. The last six contractors tried following it all the way to Gecko looking for the end of the line.')
  ask('stoolBar','oldSkeev','How much for a barstool that actually has all four legs?','Need four legs?',
    'You’re thinking of a fancier bar. Ask at the caravan camp — tell them Skeev sent you if you want the fancy crate.')
  ask('date','curtisBar','What would you take for that dusty yellow lamp behind the bar?','Sell yellow lamp?',
    'Not for sale. On a good night that lamp’s the best-looking thing in The Spittoon — on a bad night it’s me.')
  ask('swill','barCaravan1','Is my barstool wobbling, or is it just the whiskey?','Chair moving?',
    'First time drinking Curtis’s brew? If the stool stops wobbling, put both feet on the floor and hang on.')
  ask('purse','cassVisitor','Ever seen a rad-wasp crawl into one of those whiskey bottles?','Bug in bottle?',
    'Saw one crawl back out once. Poor bastard had to walk halfway across the bar before it remembered how to fly.')
  ask('glasses','barPatron2','How do people get coins back out of that melted glass ring on the counter?','Money stuck?',
    'With a sharp knife — which reminds me, I just lent mine to the guy who glued the coins in there.')
  ask('loose','citizenPhyllis','Which wall clock do you go by when your medical shift ends?','Which clock right?',
    'Whichever one the patient is looking at. It’s the only clock in Vault 8 I can talk into moving a little faster.')
  ask('smile','drTroy','Has Engineering fixed that flickering green status light yet?','Green light fixed?',
    'Oh, certainly. This is an entirely different flickering green light.')
  ask('swillPool','bexCistern','Would you actually drink out of that cistern runoff?','Drink that water?',
    'You first. If you start glowing in the dark on the way out, at least we’ll save on flashlight batteries.')
  ask('stand','haldenBos','Why did the Brotherhood haul sandbags up onto a hill made of dirt and rock?','Why sandbags?',
    'Recon hauled the sacks up empty, and the Quartermaster demanded them back full. I’m still deciding whether to fill them with gravel or paperwork.')
})(window.DistrictLife,window.DistrictDetails)
