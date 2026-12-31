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
      ask:'“Mineral crust that thick only dries on solid stone — there’s a narrow ledge behind those cistern grates, isn’t there?”',simple:'“Why’s that white salt crust along the wall?”',
      line:'A dry maintenance lip running right behind Connar’s footlocker. Watch out for the radscorpions, and you might even keep your boots dry.'},
    {id:'opal',stat:['IN',8],when:c=>company(c)&&c.bag.tunnelMap,discovery:'last stand',
      ask:'“This chain of little circles on Connar’s map marks a siphon pipe — does the top end stay above the water?”',simple:'Point to the little circles on the map.',
      line:'Barely. If you only want Connar’s holotape, I tucked it inside an oilskin sleeve under the lid — the rest of his gear is too heavy to haul dry.'},
    {id:'oldTag',stat:['CH',7],when:c=>company(c)&&!c.s.bexCisternAlly&&c.s.tomaSaved,minutes:40,
      ask:'“I’m not going down into that flooded cistern alone. I carried Toma out of the gate — come back me up.”',simple:'“I helped Toma. Now you help me in the cistern?”',
      set:{bexCisternAlly:true},rep:{stacks:1},apply:c=>c.api.refresh(),
      line:'You’d come back up in pieces solo. Give me forty minutes to take the dry loop around and meet you by the hatch.'}
  ]);
  add('bexCistern',[
    {id:'faint',skill:['firstAid',35],when:c=>company(c)&&c.s.bexCisternAlly,minutes:10,discovery:'last stand',
      ask:'“Sit down and get your head between your knees — if you pass out on these metal grates, it’ll ring like a dinner gong.”',simple:'“Sit down and catch your breath before you fall.”',
      line:'Good call... Listen, try that narrow ledge behind the locker. Cut the cord and you can grab Connar’s holotape pouch without fighting over his ammo.'},
    {id:'blindToe',when:c=>c.d.faint&&company(c),skill:['sneak',40],roll:['sneak',25],
      minutes:25,rep:{stacks:1},ask:'Wedge rags under the rattling walkway plates to quiet a path for Trix.',
      simple:'Stuff rags under the noisy metal floor plates.',line:'Damn, I can hear the radscorpions clicking down there. Hold this line — I can loop a rope straight onto the locker lid.',
      fail:{minutes:20,line:'Wrong plate — that one clanged loud! Step one inch closer and I’d have had to open fire.'}}
  ]);
  add('connarFootlocker',[
    {id:'pumpSide',stat:['PE',8],when:wet,discovery:'last stand',more:true,
      ask:'Watch how the nearest radscorpion steps — where do its claws stop dipping into water?',simple:'Watch where the big scorpion’s feet stay dry.',
      line:'They scuttle straight across a hidden span without sinking — there’s a solid pipe running along the back, right at lid height.'},
    {id:'fallIn',stat:['LK',-3],when:wet,discovery:'last stand',minutes:20,more:true,
      ask:'Test the rusted edge of the catwalk carefully with one boot.',simple:'Step lightly on the rusty edge.',
      line:'The grate gives way and your leg plunges straight in — hauling yourself out, you grab a dry wall pipe right behind the locker lid.'},
    {id:'poacher',skill:['traps',32],when:wet,discovery:'last stand',minutes:10,more:true,
      ask:'Trace the thin fishing line running underneath the grate back to its anchor.',simple:'Follow the thin wire under the grate.',
      line:'Connar tied a thin fishing line to the locker clasp. From the back ledge you can unhook just the holotape pouch without alerting the radscorpions.'},
    {...tape,id:'floatLatch',when:ledge,skill:['lockpick',35],roll:['lockpick',20],minutes:15,
      ask:'Pick the small pouch clasp from above — saves only Connar’s holotape, sinks the rest of the locker.',simple:'Pick the clasp. Grab only the tape.',
      line:'The little catch pops free as the heavy locker tilts underwater. Scrawled on the holotape: PLAY ALL THE WAY TO THE END.',
      fail:{minutes:12,line:'Your pick snags and snaps in two — the wet strap still holds.'}},
    {...tape,id:'sinkFast',when:c=>ledge(c)&&c.d.blindToe===1,stat:['ST',7],minutes:10,rep:{stacks:1},
      ask:'Haul hard on Trix’s rope to rip the lid clear — saves the holotape, sinks the heavy supplies.',simple:'Yank Trix’s rope! Grab the tape, let the rest sink.',
      line:'You snag the oilskin tape pouch between your teeth as twenty pounds of ammo and steel slide into the dark water.'},
    {...tape,id:'dropSound',when:ledge,stat:['AG',8],roll:['traps',24],minutes:20,
      ask:'Hook your boot around the tether and kick the catch free to snatch only the holotape pouch.',simple:'Kick the catch and grab just the tape.',
      line:'You catch the holotape cleanly as a soggy wad of caps and a gun manual vanish beneath the surface.',
      fail:{minutes:15,line:'Half an inch short — you twist upright just as a scorpion pincer brushes your heel and ducks back under.'}},
    {...tape,id:'leadToe',when:c=>ledge(c)&&c.bag.spear,minutes:45,take:{spear:1},
      ask:'Jam your spear into the rusted hinge as a pry bar — saves only Connar’s holotape, and you lose the spear.',
      simple:'Wedge your spear to snag just the tape. Lose the spear.',
      line:'You slide the tied pouch right up the spear shaft into your palm as everything else drops into the cistern. The spear slips down after it.'}
  ]);
  news.set('underWater',{where:'maintenanceTunnels',return:true,after:90,
    note:'A soaked page from Guns and Bullets sails along the drain, its little illustrated soldiers still marching.'});
  add('caravanScout',[
    {id:'cotton',skill:['outdoorsman',30],when:c=>!c.s.bountyWaybill&&!c.s.waybillFound,
      ask:'“Your lead brahmin has white mountain brush stuck in its muzzle — that only grows up above the north ridge bend. Where’d it wander off?”',
      simple:'“Where’d your cow eat those white leaves?”',discovery:'ridge',rep:{caravan:1},
      line:'Thought we lost our runner up by that bend. Follow the white brush up the north ridge — he was carrying a blue mailbag and a fresh pair of socks.'},
    {id:'ringBait',skill:['traps',34],when:c=>c.rep('caravan')>=0,roll:['traps',26],bargain:'service',
      minutes:40,rep:{caravan:2},
      ask:'“Let me rig silent alarm bells on your wagon axles to catch wheel thieves — just put in a good word with the caravans.”',
      simple:'“I’ll put thief-bells on your wagon wheels if you put in a good word.”',
      line:'One bell on the axle, one under the watchman’s cot — we already caught a volunteer testing it ten minutes ago.',
      fail:{rep:{caravan:-1},minutes:30,line:'Wheel spun right around and the bell never made a peep. Wish you’d stopped while you were ahead.'}}
  ]);
  add('ridgeTrailProp',[
    {id:'tack',when:c=>!c.s.ridgeTracked&&(c.d.cotton||c.d.threeRuts),
      minutes:20,rep:{bos:1},xp:25,reason:'taking the ridge one switchback at a time',set:{ridgeDiscovered:true,ridgeTracked:true},
      ask:'Stack a small stone cairn to mark the trail and scout the ridge switchbacks out and back. (20 minutes)',
      simple:'Stack some trail rocks and follow the white-leaf path for twenty minutes.',
      line:'A second rock cairn marks the far end of the ledge — somebody watching through a narrow rock slit is keeping count.'},
    {id:'deadWind',stat:['PE',-3],when:c=>!c.s.ridgeTracked,discovery:'wind',
      ask:'Shield your eyes from the glare and listen closely to the wind across the ridge instead.',simple:'“Too bright to see.” Stop and listen.',
      line:'Down to the left, a faint second radio echo repeats under the first — and both cut out when the wind drops. There’s a hidden repeater under that loose rock.'}
  ]);
  add('cassVisitor',[
    {id:'threeRuts',when:c=>!c.s.ridgeTracked,skill:['outdoorsman',34],discovery:'ridge',
      ask:'“I noticed three tracks out in the yard — two even wagon wheels and a third drag mark.”',simple:'“Saw a weird third wheel track outside — broken wagon?”',
      line:'Not a wagon — a stretcher litter. Somebody went up the north trail for the dead mail runner last night and came back light. Follow the white brush up the ridge.'},
    {id:'cleanPole',when:c=>c.d.morningPost,stat:['CH',-3],rep:{caravan:1},
      ask:'“Don’t praise me — I wasn’t trying to be charitable, I just wanted the bounty caps.”',simple:'“Wasn’t trying to be nice. Just wanted caps.”',
      line:'Take the compliment anyway. You actually finished the job, while everyone else in this bar just talked nice all week.'}
  ]);
  const free=c=>!c.s.relaySilenced&&!c.bag.enclaveHolodisk;
  add('haldenBos',[
    {id:'seep',when:c=>free(c)&&!c.s.haleOutcome,skill:['outdoorsman',40],rep:{bos:1},discovery:'gully',
      ask:'“Want to flush Corporal McAllister out of that bunker? There’s a lone water seep down the gully he’ll have to visit eventually.”',
      simple:'“He has to come down to that water seep to drink.”',
      line:'And I plan to be waiting there first. If you want him alive, kill his radio beacon — I can’t track him once he goes silent.'},
    {id:'copperSick',stat:['LK',7],when:c=>c.bag.enclaveFragment&&!c.s.haldenSawFrag,minutes:10,rep:{bos:2},
      set:{haldenSawFrag:true},discovery:'relay',
      ask:'“Missing a cipher number on your decoder? This Enclave fragment I found has the exact matching serial.”',
      simple:'Show Torrence the matching serial numbers on your Enclave part.',
      line:'One scrap fragment in the whole wasteland and it carries the exact key we needed. That earns you a clean approach behind his bunker — I’ll hold my fire.'}
  ]);
  const blind=c=>free(c)&&(c.s.ridgeTracked||c.s.haleOutcome==='talked'||c.dead('haleEnclave',rock)||c.d.copperSick);
  add('relayBeacon',[
    {id:'wireLeft',skill:['traps',30],when:c=>blind(c)||free(c)&&c.d.deadWind,minutes:30,rep:{bos:-1},discovery:'relay',
      ask:'Trace the hidden tripwire under the loose gravel to the repeater box and muffle its warning bell.',
      simple:'Follow the hidden wire and stuff the alarm bell quiet.',
      line:'Nobody stirs. The auxiliary box has twin test jacks labeled TEST — you can reach them staying completely low.'},
    {id:'needle',skill:['science',40],when:c=>free(c)&&c.d.wireLeft,
      minutes:30,set:{relaySilenced:true},give:{enclaveHolodisk:1},xp:55,reason:'reading out the backup spool',rep:{bos:1},
      ask:'Flip the repeater to TEST mode and eject the Enclave patrol holodisk from the backup tray.',
      simple:'Push the TEST button and grab the patrol disk.',line:'The spools rewind with a shriek — for one second the desert sounds like a brass band tumbling down a staircase.'},
    {id:'silverWrap',when:c=>blind(c)&&c.d.seep&&!c.s.haleOutcome,skill:['sneak',42],roll:['sneak',32],
      minutes:35,karma:5,rep:{bos:-2},xp:50,reason:'protecting the water trail',set:{relaySilenced:true},
      ask:'Muffle the locator speaker in cloth and bury the transmitter in sand without taking the disk.',
      simple:'Bury the noisy beacon in sand. Leave the disk alone.',
      line:'The needle still twitches, but the broadcast dies completely. From across the ridge, someone whistles two short notes: thanks.',
      fail:{rep:{bos:1},minutes:15,line:'Your boots leave crisp tracks in the fine sand pointing straight to the bunker. Scout Torrence makes a careful note.'}}
  ]);
  add('walker21',[
    {id:'backRoad',when:c=>c.bag.connarHolotape&&!c.s.kessHeardTape,skill:['outdoorsman',33],discovery:'last stand',
      ask:'“Are those your chalk marks down by the spillway — two short ticks and a long line?”',simple:'“Did you draw those chalk marks by the water?”',
      line:'That was our way in — we crawled out with wet shirts tied over our faces. If you really have Connar’s voice on that tape, play it for me face to face.'}
  ]);
  greetings.push((c,id)=>{
    if(id==='haldenBos'&&c.d.silverWrap===1)return 'Your Enclave friend only has a day’s water left in his canteen. I can wait him out.';
    if(id==='walker21'&&c.s.tapeOnly&&c.s.kessHeardTape)return 'All the guns Connar carried down there, and the one thing that actually made it back was his voice.';
  });
})(window.DistrictLife);
