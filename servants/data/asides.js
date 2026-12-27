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
  ask('blackBox','valerieMech','Which of these nuts is a quarter inch?','Which fits?',
    'Hand me ... no, the other one. Other way. Now hold still. Congratulations. I’ve been looking for a parts rack.')
  ask('wash','valerieMech','Good view from those windows?','You see out?',
    'Excellent. I saw the last customer leave.')
  ask('porter','clerk','Could a man get his collar through the slot?','Head fit?',
    'We tried widening it once. Lost a girl from Collections. She’s in Redding now.')
  ask('canvas','cook','Who gets the shade when the sun moves?','Shade moves?',
    'We move the cot. Last month we put a man on it with a bad leg. By four he’d been further round the yard than I had.')
  ask('inTray','fitter','How long does an urgent repair take in the Annex?','How quick?',
    'Say urgent twice. They send me straight over to see if you’ve got any idea who did it.')
  ask('shine','innerGateGuard','How do you tell when it’s dark enough to light the lamps?','Night yet?',
    'I turn one off.')
  ask('berth','barracksServant','Two in that cot?','Two sleep?',
    'A little privacy costs a third. He takes the middle. You two get a wall.')
  ask('bean','courtyardTrader','Do I pick the stones out before or after you weigh the beans?','Rock food?',
    'After. Before, you might take out one of the good beans. I’ve seen you handle small things.')
  ask('stool','tessaStacks','Room for one more on the bench?','Sit?',
    'There’s always room on the end. It’s the fellow in the middle we keep losing.')
  ask('nails','vexStacks','I nearly took a drink out of that gas can.','Drink gas?',
    'That’s the drinking water. You put gas in the gas can, they siphon it. You put water in the water can, they take the can.')
  ask('rags','ricoStacks','What’s the smallest crate you can make out of the broken ones?','Little box?',
    'Big enough for the nails I bent making it.')
  ask('tins','stServant2','I can smell those cabbage barrels from the gate.','Bad cabbage?',
    'Me too. I miss it. That was a good year.')
  ask('shoulder','tunnelRunner','What do you do when a bulb breaks?','Light broke?',
    'Take it out and ask for one of the little plates. They’ve got hundreds of the little plates.')
  ask('spit','dtServant1','Lovely light. Where do you sit?','You sit?',
    'Right now I’m leaning on the broom. If anybody comes by, tell me. I’ll lean forward.')
  ask('fine','dtCitizen2','What does it take to get a tree watered around here?','Tree thirsty?',
    'My husband planted it for the shade. My son gets to sit in it. I’ve had three marriage proposals on account of the roots.')
  ask('lower','correctionsGuard','What’s the book under the bunk?','Good book?',
    'Something about a man who gets out. Don’t spoil the end. I’ve been moving the bunk a page a night.')
  ask('retained','deputyRook','Two Julys in the jail files?','Two summers?',
    'Happens at home too. Sheriffs come up for re-election. There’s a very good month just before they do.')
  ask('washTub','proconsulExam','Is there a servants’ entrance to those steps?','Feet dirty?',
    'Not today. They’re polishing it.')
  ask('garland','councilorMarsh','How many trees did the Council vote for?','How many trees?',
    'Six. When I stood for election there were five. I’ve been very careful about the photograph.')
  ask('sitting','chamberCorvus','How long has the palm had a seat on the Council?','Tree votes?',
    'Longer than I’ve had one. Abstains on everything except water.')
  ask('quiet','auctionClerk','Somebody steal the rope?','Line gone?',
    'Just the end of it. The last six men followed it halfway to Gecko.')
  ask('stoolBar','oldSkeev','How much for a stool with all four legs?','Four legs?',
    'You’re thinking of the other place. Ask at the caravan. Mention my name before they show you the second head.')
  ask('date','curtisBar','What’ll you take for that yellow lamp?','Sell light?',
    'On a good night it’s the prettiest girl in the house. On a bad night it’s me.')
  ask('swill','barCaravan1','Is my stool wobbling?','Floor moves?',
    'First time in? If it stops, put your feet down and hang on to the floor.')
  ask('purse','cassVisitor','You seen a wasp get into one of those bottles?','Bug drink?',
    'Seen one get out. Had to take a little walk before it could fly.')
  ask('glasses','barPatron2','What’ll get the money out of that glass ring?','Money stuck?',
    'A good sharp knife. I’ve just lent one to the man who puts it there.')
  ask('loose','citizenPhyllis','Which clock do you use when you go off duty?','Time to go?',
    'I ask the patient. That’s the only clock in here I can set a little fast with a smile.')
  ask('smile','drTroy','Has anyone fixed the green light yet?','Green broke?',
    'Certainly. This is a different green light.')
  ask('swillPool','bexCistern','Would you drink that?','Good water?',
    'You go first. If I can see you in the dark on the way out, we’ll know we saved on batteries.')
  ask('stand','haldenBos','Why haul sandbags up a hill made of sand?','Bring sand?',
    'Recon brought them. Quartermaster asked for the empties back. Got a little waiting to do before I decide what to put in them.')
})(window.DistrictLife,window.DistrictDetails)
