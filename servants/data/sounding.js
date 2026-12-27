'use strict';
// The dry recess can be reached from the end of a bent conduit, at the
// expense of everything below the float line. The guarded haul is unchanged.
(({add,news,greetings})=>{
  const tank='vcOverflowCistern',rock='vcPerimeterRidge';
  const wet=c=>!c.s.connarLastStandLooted&&!c.bag.connarHolotape&&
    [1,2,3].some(i=>!c.dead('cisternScorp'+i,tank));
  const company=c=>wet(c)&&!c.dead('bexCistern',tank)&&!c.dead('tunnelRunner','maintenanceTunnels')&&c.p.companion?.id!=='bex';
  const ledge=c=>wet(c)&&(c.d.oldCrush||c.d.pumpSide||c.d.snow||c.d.lampHead===1||c.d.faint||c.d.opal||c.d.fallMark||c.d.fallIn||c.d.poacher);
  const tape={quest:'pouch',xp:65,reason:'retrieving Connar’s voice before the water got it',
    set:{connarLastStandLooted:true,tapeOnly:true},give:{connarHolotape:1},later:'underWater'};
  add('tunnelRunner',[
    {id:'snow',skill:['outdoorsman',31],when:company,discovery:'last stand',
      ask:'“Salt that thick grows on stone. There’s a ledge behind those grates.”',simple:'“White all down one side?”',
      line:'A maintenance lip. Runs up against the back of the locker. Mind the thing with a hundred legs. Might keep your boots dry.'},
    {id:'opal',stat:['IN',8],when:c=>company(c)&&c.bag.tunnelMap,discovery:'last stand',
      ask:'“Chain of little circles here means a siphon. Does the top end come out dry?”',simple:'Trace the little circles on the map.',
      line:'Just. If you’re after Connar’s tape it’s under the lid in an oilskin sleeve. I put it there. Rest of his stuff’s heavy.'},
    {id:'oldTag',stat:['CH',7],when:c=>company(c)&&!c.s.bexCisternAlly&&c.s.tomaSaved,minutes:40,
      ask:'“I won’t go under alone. I carried a man out of that gate. Who’s carrying me?”',simple:'“I helped Toma. You help?”',
      set:{bexCisternAlly:true},rep:{stacks:1},apply:c=>c.api.refresh(),
      line:'You’d have to come out in pieces. I’ll take the easy way round to the tank. Give me forty minutes.'}
  ]);
  add('bexCistern',[
    {id:'faint',skill:['firstAid',35],when:c=>company(c)&&c.s.bexCisternAlly,minutes:10,discovery:'last stand',
      ask:'“Get your head down. You faint on the grates it’ll sound like a dinner gong.”',simple:'“Sit. Put your feet here.”',
      line:'Yeah. Come to think of it, try that lip at the back. If you can cut the cord the pouch comes loose. Forget the ammo.'},
    {id:'blindToe',when:c=>c.d.faint&&company(c),skill:['sneak',40],roll:['sneak',25],
      minutes:25,rep:{stacks:1},ask:'Settle the loose plates with wads of rag. Quiet one stretch for Trix.',
      simple:'Muffle the noisy plates.',line:'I can hear them chewing. Shit. Hold the end. I can get you a rope on his lid.',
      fail:{minutes:20,line:'That was the good plate. If you’d come any further I’d have had to shoot one of us.'}}
  ]);
  add('connarFootlocker',[
    {id:'pumpSide',stat:['PE',8],when:wet,discovery:'last stand',more:true,
      ask:'Watch the knees of the nearest scorpion. Where do they stop moving?',simple:'Watch the big legs.',
      line:'They crawl straight across a gap without dipping. There’s a solid pipe at the back, level with the lid.'},
    {id:'fallIn',stat:['LK',-3],when:wet,discovery:'last stand',minutes:20,more:true,
      ask:'Test the rotten end with one boot.',simple:'Step there. Gently.',
      line:'Your whole leg goes in. You haul yourself up by a pipe above the water. You could reach the top of the box from here.'},
    {id:'poacher',skill:['traps',32],when:wet,discovery:'last stand',minutes:10,more:true,
      ask:'Trace the snare below the grate to the anchor.',simple:'Find the end of the wire.',
      line:'Connar rigged a little fishing line round the keeper. From the back you can pick the catch on the leather sleeve without waking the family.'},
    {...tape,id:'floatLatch',when:ledge,skill:['lockpick',35],roll:['lockpick',20],minutes:15,
      ask:'Pick the small clasp from above. Take only the tape. Lose the rest.',simple:'Pick it. Just the tape.',
      line:'The little snap opens. The box below swings back on its chain and fills. The tape says PLAY ALL THE WAY TO THE END.',
      fail:{minutes:12,line:'The tip catches and comes loose in two pieces. The cord still holds.'}},
    {...tape,id:'sinkFast',when:c=>ledge(c)&&c.d.blindToe===1,stat:['ST',7],minutes:10,rep:{stacks:1},
      ask:'Pull on Trix’s rope until the lid comes off. The heavy stuff will sink.',simple:'Pull hard. Save tape. Sink the bullets.',
      line:'You catch the oilskin sleeve in your teeth. Twenty pounds of cold steel slide into the deep.'},
    {...tape,id:'dropSound',when:ledge,stat:['AG',8],roll:['traps',24],minutes:20,
      ask:'Hook one foot in the line and kick the safety clear. Save the pouch alone.',simple:'Kick and catch. Just the tape.',
      line:'You catch the tape. A wet bundle of bills and a very good book go dark and flat together.',
      fail:{minutes:15,line:'Half an inch short. You twist upright. A feeler touches your heel and goes back under.'}},
    {...tape,id:'leadToe',when:c=>ledge(c)&&c.bag.spear,minutes:45,take:{spear:1},
      ask:'Jam your spear into the hinge as a lever. Recover only the disk. Leave the spear.',
      simple:'Leave the spear. Get the voice.',
      line:'You work the lashings up the shaft into your hands. Everything else goes under. In the dark the point rolls twice and settles.'}
  ]);
  news.set('underWater',{where:'maintenanceTunnels',return:true,after:90,
    note:'A torn page of Guns and Bullets sails along the drain. The little figures on it are still marching.'});
  add('caravanScout',[
    {id:'cotton',skill:['outdoorsman',30],when:c=>!c.s.bountyWaybill&&!c.s.waybillFound,
      ask:'“Your lead animal’s been eating brush that only grows above the bend. Where’d he get loose?”',
      simple:'“Little white leaves. Where?”',discovery:'ridge',rep:{caravan:1},
      line:'Dead by the trail, we thought. Follow the white tufts up the north side. The boy had a blue bag and a pair of good socks.'},
    {id:'ringBait',skill:['traps',34],when:c=>c.rep('caravan')>=0,roll:['traps',26],bargain:'service',
      minutes:40,rep:{caravan:2},
      ask:'“I’ll keep the wheel thieves off the wagons. Put me down for a good word instead of wages.”',
      simple:'“Bell on the axle. Tell the others.”',
      line:'One bell on the wheel. One under his bed. We got a volunteer for the first test about ten minutes ago.',
      fail:{rep:{caravan:-1},minutes:30,line:'Wheel turned, bell stayed still. If you’d stopped there I’d be a happier man.'}}
  ]);
  add('ridgeTrailProp',[
    {id:'tack',when:c=>!c.s.ridgeTracked&&(c.d.cotton||c.d.threeRuts),
      minutes:20,rep:{bos:1},xp:25,reason:'taking the ridge one switchback at a time',set:{ridgeDiscovered:true,ridgeTracked:true},
      ask:'Leave a cairn for the next patrol. Follow the pack trail along the shelf and back.',
      simple:'“White leaves. Blue bag.” Make a little pile of rocks and look up the trail.',
      line:'A second pile of stones marks the far end. Somebody behind a slit in the rock is keeping count.'},
    {id:'deadWind',stat:['PE',-3],when:c=>!c.s.ridgeTracked,discovery:'wind',
      ask:'Shield your eyes. Turn an ear to the wind instead.',simple:'“Can’t see.” Listen.',
      line:'Down at the left there’s a second voice under the first. Both stop when the wind falls. There’s a repeater under that loose rock.'}
  ]);
  add('cassVisitor',[
    {id:'threeRuts',when:c=>!c.s.ridgeTracked,skill:['outdoorsman',34],discovery:'ridge',
      ask:'“Saw three ruts out in the yard. Two even ones and a third that drags.”',simple:'“Broken wheel?”',
      line:'A litter. Somebody went for the mail boy last night. Came back light. There’s little white clumps of brush along the track on the north side.'},
    {id:'cleanPole',when:c=>c.d.morningPost,stat:['CH',-3],rep:{caravan:1},
      ask:'“I wasn’t trying to be nice. I wanted the bounty.”',simple:'“Not nice. Wanted money.”',
      line:'Then take the compliment for what it’s worth. You did the work. Everybody else in here’s been nice all week.'}
  ]);
  const free=c=>!c.s.relaySilenced&&!c.bag.enclaveHolodisk;
  add('haldenBos',[
    {id:'seep',when:c=>free(c)&&!c.s.haleOutcome,skill:['outdoorsman',40],rep:{bos:1},discovery:'gully',
      ask:'“You want him out of that bunker? There’s a seep he has to come to if you give him enough time.”',
      simple:'“He drinks there.”',
      line:'I intend to be there first. If you want to keep him breathing, get that set off the air. I can’t track him on foot.'},
    {id:'copperSick',stat:['LK',7],when:c=>c.bag.enclaveFragment&&!c.s.haldenSawFrag,minutes:10,rep:{bos:2},
      set:{haldenSawFrag:true},discovery:'relay',
      ask:'“Missing a number on your decoder? There’s one just like it on this bit I found.”',
      simple:'Show him the two matching numbers.',
      line:'One broken piece in the whole territory and it comes with its own key. That buys you a clear lane behind him. I won’t fire.'}
  ]);
  const blind=c=>free(c)&&(c.s.ridgeTracked||c.s.haleOutcome==='talked'||c.dead('haleEnclave',rock)||c.d.copperSick);
  add('relayBeacon',[
    {id:'wireLeft',skill:['traps',30],when:c=>blind(c)||free(c)&&c.d.deadWind,minutes:30,rep:{bos:-1},discovery:'relay',
      ask:'Follow the trip wire under the scree to the repeater. Muffle its bell.',
      simple:'Find the loose wire. Stuff the bell.',
      line:'Nobody moves. The new box has a second pair of little sockets marked TEST. You can reach them without standing up.'},
    {id:'needle',skill:['science',40],when:c=>free(c)&&c.d.wireLeft,
      minutes:30,set:{relaySilenced:true},give:{enclaveHolodisk:1},xp:55,reason:'reading out the backup spool',rep:{bos:1},
      ask:'Switch the repeater to test. Lift the patrol disk out of the return tray.',
      simple:'“Test.” Push it. Take disk.',line:'The spindles back up. For a second the desert sounds like a band falling down a flight of stairs.'},
    {id:'silverWrap',when:c=>blind(c)&&c.d.seep&&!c.s.haleOutcome,skill:['sneak',42],roll:['sneak',32],
      minutes:35,karma:5,rep:{bos:-2},xp:50,reason:'protecting the water trail',set:{relaySilenced:true},
      ask:'Wrap the horn in cloth and pack the locator in the sand. Leave the disk where it is.',
      simple:'Bury the noise. No disk.',
      line:'The meter still wags but the horn is dumb. Somebody whistles from the other side of the pad. Two short notes. Thanks.',
      fail:{rep:{bos:1},minutes:15,line:'You leave a track in the fine sand straight up to the bunker. The knight makes a note.'}}
  ]);
  add('walker21',[
    {id:'backRoad',when:c=>c.bag.connarHolotape&&!c.s.kessHeardTape,skill:['outdoorsman',33],discovery:'last stand',
      ask:'“Is this your chalk down by the spillway? Two short marks, one long.”',simple:'“Your chalk?”',
      line:'It was the way in. We came out of there with our shirts over our faces. If you’ve got his voice on there let me hear it once while I’m looking at you.'}
  ]);
  greetings.push((c,id)=>{
    if(id==='haldenBos'&&c.d.silverWrap===1)return 'Your boy’s still got a day’s water on his back. I can wait.';
    if(id==='walker21'&&c.s.tapeOnly&&c.s.kessHeardTape)return 'Funny. All that firepower and the one thing that came through for us was his voice.';
  });
})(window.DistrictLife);
