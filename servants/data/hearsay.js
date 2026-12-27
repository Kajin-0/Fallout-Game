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
  heard('stServant2','redWash','boiler','Who got the first hot wash?','Who first?',
    'Story is, they ran the collars through first. Backwards. Trying to boil the numbers off.')
  heard('barracksServant','brownPaper','lien','What did the freight desk send over?','What in paper?',
    'Box no bigger than a man’s hand. Everybody on the line says pistol. You ask me, it was something to point it at.')
  heard('courtyardTrader','bigCross','runner','What’s all the writing in the dust at the tent?','Who made X?',
    'My driver says they’re marking where they’ll put a second tent. My driver’s got a tent he’d like to sell.')
  heard('vexStacks','twiceWet','muddyBoots','Tracks in both directions. They turning people back?','Why come back?',
    'One fellow swears the tunnel comes out right behind the man who sold him the map. Nobody’s asking for a refund yet.')
  heard('ricoStacks','clearBeds','nightCases','Two more bunks empty. Did the night crew clear out?','Where they go?',
    'Rumor was fever. I saw them past the fire this morning with sheets under their arms. Fever usually leaves the sheets.')
  heard('caravanMira','lastYellow','sixEmpty','Who left one bottle full?','One sick?',
    'There’s a man in line who answers to three names. They say he’s waiting for one to come up clean. I’d hate to know what mine says.')
  heard('fieldClerk','thumbTrade','spent','They got the reader down to bare glass. Who got the medicine?','Who got last cup?',
    'I heard the same thumb got six cups. Belonged to a fellow in a jar. If you find out it’s true don’t bring it in here.')
  heard('dtCitizen2','ovenHour','surge','Security’s got a list of people who used too much power?','Too much light?',
    'Our row’s on it. One woman says they can tell who left an oven on. I leave ours on every Thursday in case we get meat.')
  heard('barCaravan1','coinOnEdge','doubleFee','Where would a man spend a smooth coin?','Money no face?',
    'The Den. Somebody there buys them by the pound. Says the pictures get in the way when he puts his own on.')
  heard('dtServant1','emptyWalk','stayed','Did anybody come back for the pins on the walk?','Who take pins?',
    'A man in a tan suit. One of the gardeners says he’s a tailor for the Republic. They send a lot of tailors.')
  heard('tessaStacks','roomBelow','names','Who left that space under my name?','Who goes next?',
    'Somebody said a Citizen’s coming down to sign. The only one I saw wanted a chair. He got that.')
  heard('haldenBos','reception','deadAir','Any word back on the recording?','They say what?',
    'I’ve got a boy south of here who swears he heard it on a kitchen set. He’s twenty miles past the edge of my chart.')
  heard('barracksServant','oneBoot','falseTrail','What do they want with a plaster boot?','One foot man?',
    'Men in the laundry say they’ll fit it on everybody in the yard till the man steps forward. I hope they start with the officers.')
  heard('ricoStacks','coatButtons','boot','Anybody selling coat buttons?','Who got buttons?',
    'Rumor’s a brass button gets you through the hatch with dry feet. If it did, I’d have buttons up to my bottom lip.')
  heard('cook','emptyCart','handCart','Who’s the hearse for?','Who died?',
    'Guard told me somebody down the line’s been asking for a ride out feet first. He laughed. He can’t see the road from his end.')
  heard('caravanMira','boxSeal','weighed','Those boxes under seal. Did anybody take a name?','Man in trouble?',
    'No name. Tall, breathes through his mouth, doesn’t trust a clerk with his money. Whole yard answered the description.')
  heard('stServant2','tallWater','roadbed','Is it keeping the wash out of the beds?','Still wet?',
    'These beds. I hear the people down at the bottom are putting another step in. A while longer and we’ll be living on a hill.')
  heard('courtyardTrader','thumbMan','lostJob','What’s the guard asking the drivers?','What guard want?',
    'Wants to buy a wagon with no springs. Somebody told him he could feel what’s hidden in the floor that way.')
  heard('cassVisitor','littleBook','morningPost','What’s in that book going around?','What they read?',
    'Looks like a collection for a dead man’s family. Last time a book came round like that the dead man won the pot.')
  heard('correctionsGuard','wideOpen','glassCold','The Bellis place is wide open. Security been through?','Why open?',
    'My relief said it was quarantine. My relief has to walk past it twice a night. Might explain why I’m still here.')
  heard('curtisBar','stoolTax','sock','Why does he keep taking his boots off?','No boots again?',
    'He says there’s a Citizen in here who has to pay the price of a drink for every pair of bare feet. Hasn’t said what I have to do to collect.')
  heard('barPatron2','noLuck','fedUp','Nobody gets credit now?','No credit?',
    'The man on the end says you can still borrow on a bad hand if you’ve got a good one to sign with.')
  heard('tunnelRunner','littleSoldiers','underWater','Somebody printing little men in the drain?','Little men swim?',
    'They told me a whole column came through at dawn. I went all the way to the grate. One wet page. You can still make out the caliber.')
  heard('drTroy','namesDown','feeLifted','That figure on the ward slate. Is everybody getting fifteen off?','All pay less?',
    'I know what they’re saying in the waiting room. I’d quite like to know where they think she keeps getting fifteen.')
  heard('fieldClerk','yellowDust','newStock','What was in that round he opened?','What came out?',
    'My guard says pepper. I heard it’s what they put in the cartridges for training. Might be the same thing.')
  heard('dtCitizen2','standingReward','emptyTwo','Did they find the man with the stoop?','Where bent man?',
    'The boy upstairs saw somebody in the yard standing up very straight. Shall I send him down for the reward?')
  heard('followersMedic','bentBeam','newWeigh','How far did the news about the scales get?','They hear?',
    'Far enough for two men to ask for a new birth weight. They think there’s some money owing.')
  heard('caravanMira','properTie','realKin','Who’s the man in the clean shirt by the board?','He family?',
    'Says he’s looking for his brother’s grave. First man I ever saw bring two shovels and a necktie.')
  heard('barPatron1','boyPays','shortTill','The boy’s making up the till?','Boy pay?',
    'Every night. Somebody told him he’d wind up owning a share. The way he looks at the place I don’t think that’s what he wants.')
  heard('redGambler','redDinner','runningTab','How long’s the kitchen open?','More dinner?',
    'Till the money runs out. The man who told me how far seventy goes on the road left out the road coming in here for seconds.')
})(window.DistrictLife);
