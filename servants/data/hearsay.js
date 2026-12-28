'use strict';
// News is local. The speaker can misunderstand what they saw. No update to
// a quest, reward or criminal record is inferred from hearing their version.
(({add,news})=>{
  function heard(who,id,event,ask,simple,line){
    const place=news.get(event).where
    if(!place)throw Error('No place to hear about '+event)
    add(who,[{id,rumor:event,ask:'“'+ask+'”',simple:'“'+simple+'”',line,
      when:c=>!c.s.act1Outcome&&c.zone===place&&c.d[event]===1}])
  }
  heard('stServant2','redWash','boiler','Who got first use of the newly fixed hot water?','Who got hot water first?',
    'Word is the servants ran their collared shirts through first, inside out, trying to boil the ID numbers right off.')
  heard('barracksServant','brownPaper','lien','What was in that brown-paper parcel from the freight desk?','What was in that box?',
    'Small package, no bigger than your hand. Everyone in the wash line swears it’s a pistol — though if you ask me, it’s something to point one at.')
  heard('courtyardTrader','bigCross','runner','What’s that big X scratched into the dirt outside Lin’s clinic?','Who drew the big X?',
    'My driver swears they’re marking the spot for a second clinic tent. Coincidentally, my driver happens to have a spare tent for sale.')
  heard('vexStacks','twiceWet','muddyBoots','Muddy bootprints running both ways from the tunnels — are guards turning people back?','Why did folks turn back?',
    'One guy swears the shortcut loops straight back behind the con artist who sold him the map. Nobody’s brave enough to ask for a refund yet.')
  heard('ricoStacks','clearBeds','nightCases','Two more bunks are empty — did the sick night crew leave?','Where did the sick crew go?',
    'Everyone heard fever, but I saw them walk past the fire this morning carrying their own bedsheets. Dead men don’t usually pack their laundry.')
  heard('caravanMira','lastYellow','sixEmpty','Who left one of those six fever bottles full outside Lin’s tent?','Why is one bottle still full?',
    'Some guy in line uses three different aliases and is waiting for one to pass a background check. Makes me nervous to know what my file says.')
  heard('fieldClerk','thumbTrade','spent','Someone scraped the Auto-Doc fingerprint scanner down to bare glass — who got the medicine?','Who emptied the medicine machine?',
    'Word is the exact same thumb claimed six doses — and belonged to a corpse in a jar. If that turns out to be true, keep it out of my office.')
  heard('dtCitizen2','ovenHour','surge','Is Security really checking a list of people who used too much power?','Too much power used?',
    'Our whole block’s on it! My neighbor says they can tell who left an oven running. I leave ours on every Thursday just in case we get meat.')
  heard('barCaravan1','coinOnEdge','doubleFee','Where on earth would somebody spend a coin with both faces filed smooth?','Who buys blank coins?',
    'The Den. Some counterfeiter buys them by the pound — says the original faces get in the way when he stamps his own.')
  heard('dtServant1','emptyWalk','stayed','Did anyone ever come back for those marker pins along the walkway?','Who picked up the pins?',
    'A man in a tan suit. One of the gardeners claimed he’s a tailor from the NCR. Funny how many tailors the Republic sends up here.')
  heard('tessaStacks','roomBelow','names','Why is there a blank space left right underneath your name on the housing list?','Who gets the next spot?',
    'Someone claimed a Downtown Citizen was coming down to sign for a servant. Only Citizen I saw just wanted a chair — and he got one.')
  heard('haldenBos','reception','deadAir','Any word on who picked up that dummy relay broadcast?','Anybody hear the fake radio?',
    'One of our scouts south of here swears it came through on a kitchen radio — twenty miles past the edge of my range chart.')
  heard('barracksServant','oneBoot','falseTrail','Why are the guards carrying around a plaster cast of a bootprint?','Looking for a one-boot man?',
    'Guys in the laundry joke they’re going to try it on everyone in the Courtyard until it fits. I just hope they start with the officers.')
  heard('ricoStacks','coatButtons','boot','Is somebody actually buying brass coat buttons around here?','Who wants coat buttons?',
    'Rumor says flashing a brass button gets you past the cellar hatch with dry boots. If that were true, I’d sew them all the way up to my chin.')
  heard('cook','emptyCart','handCart','Who’s that hand-cart hearse parked outside for?','Who died?',
    'A guard told me some servant down the line asked for a ride out feet first. He thought it was funny — he doesn’t have to look at the road from our side.')
  heard('caravanMira','boxSeal','weighed','Did NCR customs put a trader’s name on those sealed weapon crates?','Who’s in trouble for the boxes?',
    'No name — just a description: tall, mouth-breather, hates trusting clerks with his money. Half the Courtyard fits that profile.')
  heard('stServant2','tallWater','roadbed','Is the new paving keeping runoff out of the basement bunks?','Floor still wet?',
    'Keeps ours dry, mostly. Folks at the low end are adding another step to stay above the water — keep this up and we’ll be living on a hill.')
  heard('courtyardTrader','thumbMan','lostJob','What’s that Vault City guard grilling all the caravan drivers about?','What does the guard want?',
    'Claims he wants to buy a wagon with no leaf springs — somebody told him he can tell when a wagon floor’s carrying hidden weight that way.')
  heard('cassVisitor','littleBook','morningPost','What’s in that little notebook Curtis is passing around the bar?','What are they reading?',
    'Looks like a collection hat for a dead courier’s family. Last time a notebook went around like that, the “dead” courier won the pot.')
  heard('correctionsGuard','wideOpen','glassCold','All the windows at the Bellis house are wide open — did Security raid them?','Why are the windows open?',
    'My relief guard swears it’s a quarantine — and since he walks past twice a night, that might explain why he’s late relieving me.')
  heard('curtisBar','stoolTax','sock','Why does that patron keep kicking his boots off in the bar?','No boots again?',
    'He’s convinced there’s a Citizen in here who buys a round for every pair of bare feet. Still hasn’t told me how I’m supposed to collect.')
  heard('barPatron2','noLuck','fedUp','So Red’s cut off everybody’s credit at the card table?','No more credit?',
    'The guy at the end of the bar says you can still borrow on a bad hand — as long as someone with a good hand co-signs for you.')
  heard('tunnelRunner','littleSoldiers','underWater','Did somebody really dump gun catalogs down the main drain?','Pictures of guns in the pipe?',
    'They swore a whole stack floated through at dawn. I hiked all the way to the grate and found one soggy page — you can still read the caliber chart, though.')
  heard('drTroy','namesDown','feeLifted','People in the waiting room say everyone’s getting fifteen caps off clinic fees now.','Does everyone pay less now?',
    'I hear the rumors. What I’d really like to know is where they think Phyllis keeps pulling fifteen caps from for every patient.')
  heard('fieldClerk','yellowDust','newStock','What was stuffed inside that empty bullet casing Bram opened?','What came out of the shell?',
    'My guard swears it’s black pepper. I heard they pack training rounds with the same stuff — maybe it’s a prank.')
  heard('dtCitizen2','standingReward','emptyTwo','Did Corrections ever catch that hunched escapee?','Did they find the bent-over man?',
    'My boy upstairs spotted a stranger in the yard standing suspiciously straight. Think I should send him down for the reward?')
  heard('followersMedic','bentBeam','newWeigh','How far did the story about the rigged caravan scales spread?','Everyone hear about the bad scale?',
    'Far enough that two people stopped by asking for new birth weights — they’re convinced Vault City owes them back pay.')
  heard('caravanMira','properTie','realKin','Who’s the man in the clean shirt and necktie inspecting the bounty board?','Is he the runner’s family?',
    'Claims he’s looking for his brother’s grave. First mourner I’ve ever seen show up with two shovels and a necktie.')
  heard('barPatron1','boyPays','shortTill','Is Curtis’s bar-boy really paying back the missing money out of his own pocket?','The kid’s paying back the till?',
    'Every single night. Someone told him it’ll earn him a share of the tavern, though judging by his face, that’s the last thing he wants.')
  heard('redGambler','redDinner','runningTab','How long is the Spittoon kitchen staying open tonight?','Still serving dinner?',
    'Until Cass’s seventy-cap tab runs dry. Whoever calculated how far seventy caps goes didn’t count half the caravan road coming back for seconds.')
})(window.DistrictLife);
