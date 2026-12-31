'use strict';
// Native district coordinates. These are small pieces of the existing plates.
// c marks a practical clue, + opens a conversation, * needs the second reading.
// A negative threshold is an upper bound, as it is in the dialogue book.
;(typeof window==='undefined'?globalThis:window).DistrictDetails=(()=>{
  const places=new Map(), entries=new Map()
  function at(zone,rows){
    const district=[]
    if(places.has(zone))throw Error('Second plate '+zone)
    for(const [id,kind,x,y,w,h,name,examine,extra,clue,buildingId] of rows){
      if(entries.has(id))throw Error('Duplicate scenery '+id)
      const item={id:'see-'+id,detail:id,kind,x,y,hit:[w,h],zone,name,label:'Look at '+name,look:true,
        examine,extra,clue,buildingId}
      district.push(item)
      entries.set(id,item)
    }
    places.set(zone,district)
  }
  at('vcMaintenance',[
    ['mend','machine',326,420,63,36,'bench motor','A heavy vise clamps this motor down while the vise on the next bench sits empty.',['repair',37,'The motor has vibrated one mounting clamp loose — the spindle is going to chatter. Valerie ought to hear about it.'],'*'],
    ['vise','furniture',392,420,46,46,'bench vise','Little crescents of soft lead keep the jaws from marking a barrel.',['smallGuns',50,'A messenger’s cut-down carbine would fit between those pads. The long vise is on the other bench.']],
    ['vent','architecture',342,353,44,51,'inspection port','Somebody’s used the condensation to practice a capital V.'],
    ['rackLight','machine',675,224,78,14,'bench light','The bulb at this bench hums a note higher than its mate.'],
    ['blackBox','container',613,419,27,25,'parts tray','A tray of similar but regrettably different nuts.'],
    ['dents','damage',481,448,48,38,'tool drawers','The bottom drawer has a heel-sized dent. It still won’t stay shut.'],
    ['storeRoof','architecture',817,206,44,35,'armored conduit','The outside wall has been built up around the old mains.'],
    ['hinge','machine',1077,390,65,31,'junction strip','Each brass lug has a fishhook bend in it.',['traps',36,'A tug would pull all four wires loose at once. A convenient way to stop a runaway lathe.']],
    ['yardLine','sign',735,439,42,14,'warning stripe','Yellow for the customer’s side. The black part is mostly old thumbprints.'],
    ['swarf','quest',537,496,29,19,'shop ledger','A split binding held together with copper wire.',['PE',6,'She’s traced the head of a wrench on the paper. A heavy one from the yard would match.'],'c'],
    ['bar','furniture',559,531,15,31,'side table','A stool used to stand here. Four clean spots give it away.'],
    ['rivet','damage',1297,571,30,17,'split rim','The rim was torn opening the drum. Nobody’s tried to close it again.'],
    ['spares','container',898,681,65,34,'olive service chest','Painted under the handle in very small letters, “Good hinges.”'],
    ['wash','humor',1211,348,33,42,'round window','The view is blue. The view from the other two is also blue.'],
    ['tube','architecture',681,701,16,60,'door trim','Polished to a shine at the height of a shoulder.']
  ])
  at('processingGate',[
    ['district','sign',1011,142,94,42,'stenciled number','VC 08. The paint is older than the wire.'],
    ['coil','damage',846,258,87,28,'concertina wire','Fresh twists of wire hold a cut shut.',['traps',35,'The cut ends point into the yard. Someone was breaking out of the City.'],'c'],
    ['canvas','furniture',216,193,98,28,'porch awning','A little shade, just wide enough for a cot.'],
    ['mailSlot','quest',364,228,37,33,'boarded window','The bottom board lifts from the inside.'],
    ['stoop','architecture',479,249,32,67,'sheet metal door','An old bed spring pulls it shut.'],
    ['bundles','container',324,287,62,36,'stacked boxes','Two of the boxes are nailed to the pavement. Saves arguing about how far the line goes.'],
    ['lash','quest',386,301,54,35,'pair of rusty drums','A wet ring marks the left drum, while the empty right one rattles oddly. Ask Marta what it’s for.',['PE',6,'The empty right drum rattles whenever Marta steps away — someone tied a short signal chain to the lid.'],'+'],
    ['hinges','damage',254,118,104,36,'patched roof','Someone hammered a stop sign flat and laid it face down.'],
    ['cisternPipe','machine',857,129,38,76,'ventilator','Two turns and a dry scrape, two turns and a dry scrape.',['repair',32,'The fan runs off a little belt. The heavier vibration is coming from below the road.'],'c'],
    ['scanner','machine',1504,314,46,48,'door junction','The new cable is marked IN. Both ends.'],
    ['wicket','architecture',946,381,48,55,'swing gate','Rides on a brick so the hinge won’t have to take the weight.'],
    ['queue','sign',1041,526,43,33,'yellow stripe','A faded arrow under the paint points the other way.',['IN',-3,'A yellow path. Stand on it long enough and somebody gives you a job.']],
    ['porter','humor',1276,498,77,27,'booth window','An inch of glass to keep the public out and half an inch of air to let the money in.'],
    ['slab','damage',1296,736,73,53,'broken paving','A row of half-moons left by a heavy load on a wheel with a split rim.'],
    ['sacks','container',132,521,50,37,'open packing case','The nails have been pulled straight and saved in one corner.'],
    ['warmth','remains',66,536,50,34,'stove parts','What’s left of a good stove. Fire still smells of shoe leather.'],
    ['market','architecture',225,402,77,30,'lean-to','The rear wall of the shop is also the front wall of the house.'],
    ['dies','machine',1303,427,46,27,'floodlight','A caged yard floodlight glaring down at the dirt.',['sneak',38,'Both floodlights are aimed at the exact same patch of dirt — Vance can’t see past his own glare at night.'],'*']
  ])
  at('processingAnnex',[
    ['manifest','quest',768,271,47,25,'open folder','Neat black tally marks grouped in fives down the margin.',['IN',6,'The shift log completely skips the cleaning crew’s hours. Clerk Lindner at the gate might answer for it.'],'*'],
    ['rake','furniture',775,227,30,25,'desk chair','An expensive chair with the springs removed.'],
    ['angle','furniture',848,221,46,56,'gooseneck lamp','A band of clean metal where the clerk takes off a ring and hangs it on the arm.'],
    ['inTray','humor',600,231,33,28,'stack of files','On the top sheet somebody’s stamped URGENT in a rather antique hand.'],
    ['file','container',693,166,78,69,'steel card files','Near the bottom the names give way to numbers.',['lockpick',29,'A single bar locks all those drawers. They keep that job for the night man.']],
    ['bodySlot','furniture',605,285,42,23,'registry counter','The underside is covered in tiny, furious scratches.'],
    ['belly','machine',999,217,33,48,'disconnect box','The switch is down. Something under the grate is trying to start.',['repair',38,'This one isolates the desk circuit. Power for the pumps has to come up through the grate.'],'c'],
    ['back','architecture',462,247,41,56,'utility riser','Raw brass. Somebody stripped off a great deal of lead.'],
    ['grill','sign',1168,402,23,14,'caution chevrons','The grease under the yellow paint marks a second set of screws.'],
    ['tubeLight','machine',1165,203,80,14,'tube light','It flickers in time with a pulse in the wall.'],
    ['mouse','remains',382,422,20,29,'corner seam','The wall traps eraser crumbs. A tiny white jaw with two yellow teeth.']
  ])
  at('outerCourtyard',[
    ['berth','furniture',330,323,64,34,'first cot','The blankets are warm at both ends. They sleep two to a bed.',null,null,'barracks'],
    ['wool','quest',414,300,59,29,'center cot','Fresh red stains soak through the pillow. Dr. Lin ought to know.',['firstAid',37,'Bright, frothy blood on the pillow — this servant needs to be propped upright. Tell Dr. Lin.'],'+','barracks'],
    ['ration','container',369,365,33,23,'flour box','The white crust has been licked out of every seam.',null,null,'barracks'],
    ['awningBed','furniture',626,337,36,63,'barracks shelves','Full above shoulder level. A small child might think there was nothing to eat.',null,null,'barracks'],
    ['fans','machine',437,219,33,23,'exhaust fan','A little gray ribbon hangs quite still in the grate.',null,null,'barracks'],
    ['hatchMark','sign',263,392,55,42,'rags on the wall','Flat for a free cot, twisted for taken. No loose ends today.',null,null,'barracks'],
    ['firearm','machine',1348,143,55,34,'armory rack','The long guns face out. A visitor is meant to see them.',['smallGuns',52,'They’ve removed every other bolt for cleaning. A very considerate armorer.'],null,'fieldPost'],
    ['weigh','furniture',1640,200,51,25,'clerk’s side desk','No knees go under this one. Just a couple of boots.',null,null,'fieldPost'],
    ['bellLamp','furniture',1381,229,27,21,'brass desk lamp','The shade points right at the face of the applicant.',null,null,'fieldPost'],
    ['safety','container',1274,200,47,46,'City files','One drawer has a better lock than the front door.',['lockpick',37,'A warded lock. The thin teeth on a day pass punch would leave those same double cuts.'],'c','fieldPost'],
    ['badge','sign',1613,128,26,49,'wall board','Staff names in neat rows. One name has its own row.',null,null,'fieldPost'],
    ['camera','machine',1569,582,75,64,'belt-fed sentry','A faint whine follows every wagon that passes.',['bigGuns',33,'The feed chute is full of dust. The other gun’s doing all the work.'],'c'],
    ['feet','damage',1750,411,54,25,'split walkway','A tree root broke through a long time ago. Someone cut it flush with a saw.'],
    ['bean','container',775,758,60,44,'grocer’s crate','Mixed beans. The bag has an uncharitable estimate of the number of stones.'],
    ['hawk','remains',400,507,52,34,'crushed barrel','A lizard got in through the bung. Only the skin came back out.',null,null,'barracks'],
    ['sight','architecture',1388,613,85,29,'gate arch','Clearance for two heads and a load of hides. A water tower would be a tight fit.'],
    ['pin','quest',910,715,44,24,'hitching rail','A fresh hitch pin is already bent sideways, with two sets of hoofprints dug in here.',['outdoorsman',38,'Uneven brahmin tracks — Mira’s last loaded wagon was pulling heavily to the left.'],'*'],
    ['shine','humor',996,598,21,57,'lit post','A man’s wages for a week to light a square foot of desert at noon.'],
    ['pallet','furniture',847,740,47,23,'pallet','Somebody’s laid a dry seat above the ants.']
  ])
  at('stacksTenements',[
    ['stew','furniture',666,331,51,28,'supper table','Six plates, two cups. They must expect company.'],
    ['stool','humor',649,378,58,21,'bench','There’s room for three on the bench. Four if the cook’s had a bad week.'],
    ['lantern','machine',716,310,20,35,'oil lamp','A blue flame hangs off one end of the wick.',['PE',7,'The flame bends toward the hatch even when the wind shifts. There’s a draft below.'],'c'],
    ['fire','quest',787,384,45,52,'cookfire','A tin bowl of bitter tea sits right in the coals where an injured man can reach it.',['doctor',31,'Over-steeped willow bark boiled down to harsh brown sludge — Toma shouldn’t be drinking this.'],'*'],
    ['handPrint','sign',824,197,23,33,'piece of washing','A square of white by the back door. The handprint is in blue.',['IN',-3,'Big blue hand. Same on the other house. Show the man who paints.'],'c'],
    ['draw','container',787,241,24,36,'stone jug','Weighs next to nothing. There’s a wet cork floating in the bottom.'],
    ['dust','damage',737,136,55,39,'open rafters','Several good sheets have been moved to the part over the beds.'],
    ['stake','architecture',626,153,40,69,'stable door','The bolt is on the outside.'],
    ['ladder','furniture',39,415,40,63,'leaning ladder','Each rung is lower in the middle.'],
    ['tins','container',201,456,74,54,'water barrels','One smells of boiled cabbage. The other smells worse.'],
    ['screw','machine',286,481,52,26,'rubber line','Old tire valves join the good stretches.',['repair',33,'A thumb’s width of hose has stretched to twice that. They’re drawing by suction, downhill.']],
    ['tat','remains',359,129,41,27,'tire carcass','A hearth for a family of birds. Two empty shells, one full.'],
    ['nails','humor',1566,477,57,29,'matched cans','The one marked GAS smells of drinking water. That should slow the next man down.'],
    ['hatchBox','container',1114,518,47,34,'square case','Stub ends of candles, match heads and a dozen old bootlaces.'],
    ['shade','architecture',960,147,91,50,'tied hide','Three different hides sewn end to end across the stoop.'],
    ['rounds','sign',1279,315,25,38,'line of washing','A red cuff here, a white one across the way. A lot of signaling for laundry.'],
    ['scorch','remains',147,675,74,40,'burnt cart','Little strips of rubber where something has been gnawing.',['outdoorsman',31,'Short toes, long heels and a thin line where the tail dragged. A rat run ends behind the west shed.'],'c'],
    ['fall','damage',1464,704,82,42,'loose bricks','The whole end of somebody’s house, still in the road.'],
    ['pillows','quest',1135,452,22,25,'covered barrel','Clean linen folded over a drum. One corner has a black V stitched in double thread.'],
    ['rags','container',1009,817,112,43,'broken crates','The slats have been sorted into kindling and things just big enough to build a smaller crate.']
  ])
  at('maintenanceTunnels',[
    ['tally','sign',308,191,37,44,'chalk strokes','Five chalk marks, then four, then three — a countdown getting shorter.',['PE',7,'Fresh chalk dust at the tips — someone’s been crossing off supply runs to the cistern. Ask Trix.'],'*'],
    ['filing','container',349,310,44,30,'salt-stained box','The label is good for a thousand years. The wood has about an hour.'],
    ['plan','furniture',557,204,65,25,'folding table','A ruler is nailed down along one edge. A run of blue pencil ends at the six-inch mark.'],
    ['duct','architecture',809,246,20,63,'support bracket','The bracket goes right through both pipes. It was here first.'],
    ['dosage','machine',1044,236,18,30,'caged bulb','Small brown drops gather inside the glass.'],
    ['offcut','remains',538,188,19,16,'discarded tin','A crushed lunch tin full of hard black crumbs.'],
    ['battery','machine',728,152,22,39,'green lamp','Green light, black flies.'],
    ['drip','quest',662,310,32,27,'wet patch','The water stops short of the drain. More of it ends up on the ceiling.',['science',42,'Steam flashing off fresh condensate. That stain should be on the pressure side of the bypass.'],'c'],
    ['steam','machine',1256,352,50,52,'return elbow','Fresh gasket around the flange. Still hissing.'],
    ['knuckle','damage',884,250,45,17,'lower pipe','A clumsy weld, blistered black at the edges.',['repair',44,'It’s a sleeve over a good pipe. There was a tap here before the leak.'],'c'],
    ['foodRail','remains',484,288,43,17,'catch grate','The light picks out a dozen little skulls down there.'],
    ['eaters','container',431,330,31,27,'red case','Stenciled FRONT TOWARD ENEMY. A chalk thumb points toward the lunch table.'],
    ['bolt','architecture',360,488,24,77,'bulkhead','The metal rings hollow. Then something rings back.'],
    ['shoulder','humor',504,364,19,34,'service light','On a very small plate, “Bulb to be removed in case of breakage.”']
  ])
  at('vcDowntown',[
    ['lower','furniture',1047,351,64,30,'bottom bunk','The man on the bottom has the use of a whole book. It’s leveling the bed.',null,null,'corrections'],
    ['upper','furniture',1040,292,62,29,'top bunk','A shallow hollow where the rifle goes.',null,null,'corrections'],
    ['cot','quest',478,302,56,29,'detention cot','A frayed blanket hem with an arm’s length of thread pulled loose.',['PE',6,'The loose thread snakes under the cell door and ends in a loop just wide enough to snare a key. Tell Della.'],'*','corrections'],
    ['flap','architecture',694,207,33,22,'meal slot','The bolts are on the wrong side to keep the food out.',null,null,'corrections'],
    ['grounder','machine',611,341,18,32,'field control','The switch makes a faint ticking sound.',['energyWeapons',32,'A leaky ground. The switch would give you a nasty burn even with the barrier down.'],null,'corrections'],
    ['retained','container',855,377,44,46,'evidence file','The drawers are stamped with the names of months. Two Julys, no December.',null,null,'corrections'],
    ['prize','container',1126,368,46,53,'personal lockers','Somebody’s borrowed a spare uniform and left a wet towel.',null,null,'corrections'],
    ['office','furniture',827,482,42,37,'intake desk','The front edge is worn dark where people lean across it.',null,null,'corrections'],
    ['vtrack','architecture',1698,473,53,36,'vault track','An inch of polished metal where the door travels. Several tons to keep out the neighbors.'],
    ['pit','sign',1630,181,64,34,'red truss','The chipped enamel on the beam is the only red you’ve seen on a public building.'],
    ['stele','architecture',1370,277,29,93,'retaining wall','The wall follows the cliff. The cliff appears to have had some work done.'],
    ['spit','humor',159,322,19,43,'street lamp','No place to sit. Excellent lighting to appreciate that fact by.'],
    ['summer','machine',1628,694,71,36,'air intake','Hot air comes out of the service shop in short bursts.',['repair',33,'Somebody’s testing a load on a bench motor. Three last strains before it cuts.'],'c'],
    ['palm','quest',446,827,55,37,'trimmed hedge','Broken twigs on the far side of the hedge snag a shred of gray broadcloth.',['outdoorsman',37,'Heavy cart mud crushed right onto freshly trimmed stems — a heavy load crossed here after dawn. Ask Deputy Commissioner Castellano.'],'*'],
    ['razor','remains',398,626,39,22,'road drain','A clump of short gray hair, a button and half a pigeon.'],
    ['coupon','sign',927,1082,46,23,'tree plaque','“Presented in lieu of flowers.”'],
    ['ledge','damage',2011,742,34,41,'wall joint','Cracked from the bottom up. Somebody filled it with plaster and drew the crack back on.'],
    ['fine','humor',318,757,48,66,'civic tree','Somebody has gone to the trouble of watering a perfectly good source of firewood.'],
    ['stoolPigeon','remains',59,915,39,29,'planter','Under the tree, a few gnawed seeds. The rest of the bird is in the street.']
  ])
  at('vcCouncil',[
    ['gold','architecture',838,127,148,76,'golden dome','From here you can see the pattern of little soldered patches.',['science',43,'Copper, acid washed and lacquered. The dimpled glass directs daylight into the center of the chamber.']],
    ['northFan','machine',633,150,61,34,'west fan','The big condenser moves a great deal of air on behalf of a very few people.'],
    ['shroud','container',476,179,49,36,'roof strongbox','A padlock, two clasps and a nice dry place for pigeons.'],
    ['seal','sign',634,286,15,21,'small dedication','“Built entirely by the people of Vault City.”'],
    ['mortar','damage',622,355,17,78,'corner seam','Fresh plaster at the join. They’ve added a whole wing.'],
    ['councilBus','architecture',936,272,104,35,'black arch','Cross braces heavy enough for a railroad bridge.'],
    ['washTub','humor',863,479,56,22,'stone steps','If you don’t own good boots you can always go up on your knees.'],
    ['equal','furniture',69,501,49,33,'single bench','A name cut into the seat and very carefully filled with cement.'],
    ['two','furniture',1529,821,57,33,'bench by the road','Somebody’s left a warm place on the far end.'],
    ['block','quest',1351,725,61,32,'bench by the shade','Tucked under the bench is a chalked sheet of Citizenship Test study notes.',['IN',6,'Every single answer relies on the same outdated formula. The Citizenship examiner might want to know who’s selling crib sheets here.'],'*'],
    ['skirt','quest',732,482,52,30,'planter wall','A muddy boot mark. Tall enough for someone to watch through the door.',['PE',7,'Not a boot. Two square marks where a ladder stood. You could see clear through a window from up there.']],
    ['litter','remains',343,509,32,17,'grating','Dried petals, brown paper, stems still tied with a bow.'],
    ['meet','sign',535,258,25,38,'utility stencil','Faint lettering along the pipe. The first three divisions had other names.'],
    ['garland','humor',1414,593,55,61,'tree','Another fine crop of shade for the City to export.']
  ])
  at('vcCouncilChamber',[
    ['gear','sign',664,217,57,51,'City seal','Someone has worked the little gear into the big one with a hammer.'],
    ['left','furniture',809,271,33,32,'leather chair','The seat is padded. Both arms have teeth marks.'],
    ['dais','furniture',885,338,55,29,'horseshoe desk','Knee holes on the inside of the curve. Handholds on the outside.'],
    ['glow','machine',448,259,24,25,'blue wall light','It’s cold enough for water to bead on the glass.',['science',40,'That light is on a separate line from the floor relay. A blackout won’t hide you for long.'],'c'],
    ['riser','architecture',537,382,42,25,'raised floor','One step up for the speakers. Two steps down into the middle.'],
    ['shadow','quest',870,493,77,59,'patch of sunlight','You’ve seen that pattern in the entrance dome. Everybody at the desk is in the shade.'],
    ['word','quest',710,492,25,22,'rope barrier','A loop in the rope at the height of a child’s hand.'],
    ['water','container',415,384,30,32,'earthen pot','The good soil goes right to the bottom.'],
    ['bellCord','machine',1040,159,35,18,'relay cable','The cable disappears through a hole drilled at an angle.',['traps',35,'A thin wire goes down the outside of the relay. Put the cable back before anybody notices.'],'c'],
    ['sealTag','sign',778,204,21,47,'marks on a pillar','The old heights are still here. The tallest bidder last year was six foot eight.'],
    ['sitting','humor',1318,483,59,58,'palm','The only thing in here that gets to keep both its roots and its name.'],
    ['quiet','furniture',786,559,35,47,'line stanchion','Heavy. Quiet. Bolted to the floor just in case.']
  ])
  at('vcSpittoon',[
    ['glasses','furniture',770,541,119,39,'little table','A ring of glass ground into the wood. A tip’s worth of change stuck inside.'],
    ['stoolBar','humor',405,511,34,47,'bar stool','Three legs. Half a man can still stand up from here.'],
    ['cheap','furniture',1216,639,32,55,'high back chair','A square of boot sole has been nailed over a split in the seat.'],
    ['burn','damage',639,712,71,30,'worn carpet','The threads hold the shape of a broad man’s nose.'],
    ['purse','container',1008,358,65,34,'case of empties','The corks have been put back in. Somebody got tired of sweeping up wasps.'],
    ['money','machine',380,412,39,28,'cash register','An old price key has been filed down to fit a nail.',['steal',36,'The little drawer opens separately. That’s the boy’s money. The key’s on a string by the shelf.'],'c'],
    ['bells','sign',986,221,53,36,'red and white ad','Someone’s crossed out “medicinal.”'],
    ['redSun','sign',1109,234,41,27,'beer placard','Two colors of beer. Same picture of the woman.'],
    ['ad','sign',1055,267,45,33,'distillery sign','A familiar whiskey label — though the distillery’s town is buried under tons of rubble.',['barter',40,'That town never even had a rail line. Ask Curtis why he’s charging railroad freight on his bottles.'],'*'],
    ['arc','architecture',837,156,64,15,'ceiling beam','This beam once had a door swinging on it. The hinges are on the top.'],
    ['cup','remains',944,707,67,19,'bottom of a glass','The last of a cigarette floating on a finger of rye.'],
    ['nail','quest',815,508,28,25,'chair back','Tiny, deliberate notches scratched every inch along the wooden chair rail.',['gambling',32,'The notches line up with the card table across the room — a spotter here could signal hands to Red silently.'],'*'],
    ['backbar','furniture',714,288,65,29,'end of the bar','Two cloudy rings, one bright ring. The middle man drank out of a tin cup.'],
    ['date','humor',900,217,14,22,'yellow lamp','Everybody under it looks at least a drink better.'],
    ['stash','container',669,459,37,53,'sealed case','Something in here is beginning to ferment. The nails are on their way out.'],
    ['wait','quest',993,400,32,21,'table bottle','On the bottom, a strip of green paste just the color of a day pass.'],
    ['deadDrop','architecture',239,449,45,72,'side door','A door nailed shut from both sides. The new lintel bears the old name.'],
    ['swill','humor',613,488,30,40,'stool at the service end','Wobbles when a stranger sits down. Probably on purpose.']
  ])
  at('vcVault8',[
    ['leftBed','furniture',308,433,68,31,'empty gurney','Only the linen has been discharged.'],
    ['vials','container',263,367,53,38,'cabinet under the sink','A smell of menthol comes out through the keyhole.'],
    ['mix','machine',340,329,47,48,'dressing trolley','The rollers are still squeezing last night’s wash.',['firstAid',38,'No red coming through. The hard part is getting the antiseptic out again.']],
    ['dosimeter','machine',577,171,46,26,'green monitor','Three sharp blips scroll across the screen, followed by a long flat silence.',['doctor',37,'This patient is stopping breathing between cycles. Dr. Troy’s monitor log might explain why.'],'*'],
    ['dewar','container',647,203,33,52,'oxygen tanks','You could get a good breath and a bad back off these.'],
    ['glove','furniture',716,247,46,38,'instrument table','All the handles point left.'],
    ['loose','humor',901,246,20,21,'round clock','Ten minutes slow on the side where they pay by the hour.'],
    ['record','machine',1078,298,28,41,'tape transport','Turns slowly forward, then spins backward.',['science',42,'Sector eight is being read twice. A search here would leave a second record.'],'c'],
    ['cupboard','furniture',1346,557,31,56,'tall cupboards','The corner one is bolted shut. Something inside is holding the bolt.'],
    ['seat','furniture',1192,437,31,31,'executive chair','The back is high enough to take a nap behind.'],
    ['parcel','container',1386,479,33,35,'file box','A little box of faces clipped out of hospital pictures.'],
    ['smile','humor',1336,398,23,50,'flashing panel','The red light goes off at irregular intervals to remind you the green light is broken.'],
    ['ribs','architecture',817,557,51,62,'pressure door','A gray tide mark where the door used to come down. It would do the job on an ankle.'],
    ['stripe','sign',596,599,52,19,'yellow line','The same line, repainted a little farther from the vault every year.'],
    ['apron','quest',888,354,30,18,'hall grating','Warm air carries the smell of new sheets into Records.',['PE',7,'Two people under your feet can hear everything said in the corridor. A poor place to ask Phyllis about her patients.'],'c'],
    ['tissue','remains',207,383,25,38,'waste can','There’s a tooth lying by the lid. Somebody’s put a tiny crown on it.'],
    ['sill','architecture',380,796,38,21,'raised sill','A groove for the rubber seal. Narrow enough to catch the heel of a shoe.']
  ])
  at('vcOverflowCistern',[
    ['connar','remains',1240,353,36,41,'skeleton','The ribs have fallen in. A thin piece of wire holds two of them together.',['doctor',34,'Clean edges on the lowest pair. He’d lived through a chest wound before he died here.'],'c'],
    ['spent','remains',977,339,61,25,'spent brass','The casings end well short of the pipe.',['smallGuns',44,'Two sets of strikes on the primers. Somebody picked up the bad rounds and tried them again.']],
    ['mouth','damage',1193,238,87,70,'collapsed culvert','Claw marks get deeper as they near the break.',['outdoorsman',39,'The scrape across the top was made by a tail. Something big came down the pipe head first.'],'c'],
    ['time','sign',958,202,59,52,'tally marks','You can read the thin strokes by the light off the water. The last one is a gouge.'],
    ['latch','machine',607,272,32,41,'overflow pipe','The joint moves slightly every time a bubble comes through.'],
    ['reflux','machine',1463,483,23,55,'upright drain','Warm to the touch all the way up.'],
    ['shale','architecture',454,603,37,32,'landing grate','A loose grate by the ladder. One kick and the whole basin would hear you.'],
    ['stretch','damage',983,514,34,27,'cracked apron','The edges are white with salt. The middle smells sweet.'],
    ['redGlow','machine',348,600,28,21,'amber lamp','Much warmer than the others. Little wings patter against the inside of the glass.'],
    ['wirewalk','quest',739,317,53,22,'junction grate','It rocks on its frame.',['AG',7,'One trip across this grate will ring all the way down the tunnel. Walk along the rivets.']],
    ['swillPool','humor',443,738,48,26,'brown puddle','An excellent illustration of why they started charging for water.'],
    ['tooth','remains',1124,314,49,27,'rubble','A jaw like a pair of shears. Half the joint is still buried.']
  ])
  at('vcPerimeterRidge',[
    ['coldAsh','quest',251,318,84,39,'fire ring','Cold campfire ash hiding a pair of half-melted ceramic plugs.',['energyWeapons',31,'Field-laser power insulators — and one is stamped with an Enclave eagle. Ask Scout Torrence on the ridge.'],'*'],
    ['stand','furniture',404,303,53,33,'sandbag seat','A long way to carry sand for a better view of sand.'],
    ['foot','container',387,268,24,22,'patrol box','Three locks and a hole a man could put his hand through.',['lockpick',35,'Those locks keep the top on. The bottom slides out toward the cliff.']],
    ['satellite','machine',1132,127,64,82,'relay dish','The face is pitted but it turns smoothly.',['science',39,'Very little sweep. It’s talking to the nearest hilltop rather than anything in orbit.'],'c'],
    ['masts','machine',1425,152,42,89,'paired aerials','The coax has been clipped and spliced in a hurry.'],
    ['cross','damage',1263,288,60,35,'split roof','A big enough crack to let the daylight in.'],
    ['doorSpring','architecture',1142,383,102,30,'steel shutter','The two tracks aren’t parallel. That’s as far as it goes.'],
    ['corner','architecture',1504,387,60,70,'bunker corner','A thick concrete lip keeps rain out of an empty room.'],
    ['crate','container',964,374,48,41,'metal crate','Light shines through a row of punctures at exactly belt height.'],
    ['run','humor',939,453,51,24,'leaking barrel','Either they’re feeding the local dirt or somebody’s losing money.'],
    ['metering','humor',1276,382,16,12,'signal bulb','The sign below it says 04. Good to know there might be three more of these.'],
    ['ambush','remains',308,694,43,33,'scattered stones','A broken heel. Half-moons lead uphill between the two camps. Only the right boot dragged on the way back.'],
    ['bin','container',1243,566,38,41,'shipping crate','The lid is lined with something very much like the padding in a suit of power armor.']
  ])

  function inspect(c,id,surface){
    const p=entries.get(id)
    if(!p||p.zone!==c.zone)return
    const [trait,n,line]=p.extra||[]
    const value=trait&&(trait.length===2?c.stat(trait):c.skill(trait))
    const more=!!trait&&(n>0?value>=n:value<=-n)
    if(p.conversation||p.clue==='+'||more&&p.clue==='*')(c.book.sights??={})[id]=true
    return more?line:surface?.detail===id?surface.examine:p.examine
  }
  return {places,entries,inspect}
})();
