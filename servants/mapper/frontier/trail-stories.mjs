// Each stop has its own one-shot decision, optional people and physical
// evidence. Non-hostile choices are ordinary map dialogue transactions.
import {flat,low,narrow,light,lamp,look,stock,use,weapon,talk,leave,node,opt} from './author.mjs'
import {pursuit} from './pursuit.mjs'
export const plots={
  caravan(c){
    const {prop,local,table}=c
    prop('load','tanker',917,463,{slope:-.25,...look('Water tanker','A small padlock guards the drinking tap, and a heavy iron one locks the main hose.')})
    prop('stores','bundled-crates',1195,420,low)
    prop('pails','drum',773,538)
    table('My transfer hose is twelve feet too short to pump this tank out. If I dump half a barrel to lighten the load, the axle clears that rock — but nobody on this caravan gets a full drink.',
      [['Count out equal cups. Save one for the driver.','cups','Even the two armed guards wait their turn in line. Orra nods her thanks and pours you a cup too.',{standing:{freight:3},xp:20}],
       ['Give her your rope to sling the full barrel clear. [Lose Rope]','rope','With your rope rigged as a second sling, the crew hoists the full barrel off the rock without spilling a drop. Orra pays you thirteen caps.',{bag:{rope:-1},caps:13,standing:{freight:5}},{bag:{rope:1}}],
       ['Auction the last full cup to the highest bidder.','bid','A thirsty caravan guard pays you eight caps just to drink it in front of his brother. Orra spits in the dust.',{caps:8,standing:{freight:-3}}]])
    local('lead','Orra','Teamster','Vest',815,619,{shop:{caps:40,bag:{mutatedFruit:3,ammo:4,soda:1},barter:36}})
    local('rear','Reef','Tail rider','Jacket',1299,519,{ai:'guard',appearance:'B',...weapon('pistol',1,18)})
  },
  traveler({prop,local,table}){
    prop('cab','red-car',1330,480,{slope:-.28,...look('Empty cab','Fresh tire tracks end right where the rear wheels should be.')})
    prop('tap','pump-other',874,443)
    prop('bed','bedroll',493,331,flat)
    table('I lost a rear wheel. Leaned it against the pump for one minute and it rolled right down the hill. Got a few minutes to help me track it down?',
      [['Follow the wheel tracks down through the brush.','track','A local kid has been rolling it like a hoop. Skip trades him the busted steering wheel to get his tire back.',{xp:18,standing:{freight:2}}],
       ['Lift the car frame so Skip can rig a wooden skid. [STR 6]','skid','Skip walks away with two good tires and a pile of splinters, and presses a pouch of healing powder into your hand for the lift.',{xp:24,bag:{healingPowder:1}},{stats:{strength:6}}],
       ['Ask about the handbill sticking out from under his bedroll.','bill','It’s a water flyer for Dry Wells, west of the Vault City scales — water sold by the load. Skip lets you copy the route onto your map.',{set:{'wells-sign':true}}]])
    local('lead','Skip','Stranded mechanic','Peasant',992,581,{appearance:'A'})
  },
  ambush({prop,local,foe,table}){
    prop('gun','rig',1032,467,{sight:true,...look('Gun truck','The searchlight swivels on its mount, and the heavy gun welded beside it turns wherever the beam points.')})
    prop('bulb','flood',937,443,{...narrow,...lamp(1,'soft',340,{outage:'beam-dead'})})
    prop('hose','hose',689,593,flat)
    table('The mounted gun tracks wherever that searchlight sweeps, and a generator behind the cab keeps it fed. Its power cable snakes under a cracked orange road cone.',
      [['Short out the searchlight power cable. [Repair 30 or Wrench]','short','Sparks pop and the yard goes pitch-black. Blinded without their searchlight, the ambush crew bolts for the hills.',{xp:32,set:{'beam-dead':true}},{any:[{skills:{repair:30}},{bag:{wrench:1}}]}],
       ['Yank the cable and swing the blinding lamp straight into the cab. [-4 HP]','cab','A wild shot punches through the windshield and grazes you, then the blinded driver bails into the ditch and the crew scatters.',{xp:15,harm:4,set:{'beam-dead':true}}],
       ['Kick the road cone into the light and draw their fire. [Fight]','fight','The searchlight snaps right onto you. The gunner opens fire!',{alarm:'ambush'}]])
    prop('cone','flash-red',649,663,{...narrow,...use('Lamp cable','A thick power cable snakes under the cone, with a thorn wedged straight through the insulation.',cId('ambush'),'Check')})
    foe('lead','Beam operator','Leather',1251,489,{...weapon('pistol',2,25,59),hp:27,reach:5})
    foe('rear','Loader','Jacket',1301,605,{hp:19,reach:4})
  },
  rats({prop,foe}){
    prop('wheel','tip-wagon',988,447,{...low,...look('Bait wagon','The tires have been stripped, and giant rats have torn through most of the flour sacks.')})
    prop('sack','sacks',906,523,stock('Ripped sack','Only five pounds of flour left out of twenty — the rest ruined by rain and rats. A dry box of noodles survived inside.',{bag:{boxOfNoodles:1}}))
    prop('carton','case',1157,659,stock('Rat catchers’ pay','A leather coin purse with rat teeth marks punched through both sides. Seven caps left inside.',{caps:7}))
    foe('lead','Sack rat','Rat',846,609,{hp:9,reach:4,scale:.79,xp:9})
    foe('second','White paw','Rat',1107,571,{hp:10,dir:4,reach:5,scale:.83,xp:9})
    foe('third','Wire tail','Rat',1243,780,{hp:8,reach:3,scale:.75,xp:9})
  },
  dogs({prop,local,table}){
    prop('stake','peg-post',781,517,narrow)
    prop('hide','hide',1156,712,flat)
    prop('stake-two','rough-cross',1318,424,{...low,...look('Shallow grave','A leather dog leash runs under the headstone. It has been chewed through twice.')})
    table('Two sheepdogs guard a roadside grave. The big one offers you a warm leather leash, while the smaller dog keeps staring at a fresh dirt mound behind the camp.',
      [['Share a strip of jerky with both dogs. [Lose Meat Jerky]','share','The smaller dog trots off and returns with a water seller’s brass tag stamped Dry Wells. You mark the route and leave the leash by their master’s grave.',{bag:{meatJerky:-1},xp:18,set:{'wells-sign':true}},{bag:{meatJerky:1}}],
       ['Tie a shade cloth above their water bowl to keep it cool.','shade','Two wet noses dip into the shaded bowl, taking turns without a growl.',{xp:10}],
       ['Pocket the brass dog license off the grave for scrap. [+3 Caps]','theft','The bigger sheepdog sits down in the dust and stares straight through you, waiting for you to put its master’s tag back.',{caps:3,standing:{freight:-1}}]])
    local('lead','Latch','Sheepdog','Dog',890,585,{ai:'flee',hp:13,dir:4,scale:.7})
    local('small','Pepper','Sheepdog','Dog',1021,534,{ai:'wander',reach:2,hp:11,dir:5,scale:.7,dialogue:cId('dogs')})
  },
  axle({prop,local,foe,table}){
    prop('trailer','hauler',954,421,{slope:-.2,...look('Relief wagon','A red medical cross painted hastily over a gunpowder merchant’s old logo.')})
    prop('box','iron-straps',1024,555,{...low,...look('Filter crate','Stamped “Burn after opening” — though the sterile water filters inside are worth more than gold out here.')})
    prop('split','axle',757,455,flat)
    table('My axle just snapped, and these sterile water filters are ruined if they touch dirt. Got a clean jacket to wrap them in? No? Then hold the damn crate while I jack this up!',
      [['Wrap the filter crate in my leather jacket. [Lose Leather Jacket]','sling','“You’re a lifesaver. I’ll have the relief crew stash a case of clean filters by the signal at Redding — driver’s prices, six caps.”',{bag:{jacket:-1},xp:32,set:{'relief-pledge':true}},{bag:{jacket:1}}],
       ['Hold the heavy crate off the dirt while you brace the axle. [-5 HP]','hold','A snapped leaf spring tears a strip of skin off your arm, but you keep the sterile crate clean until Kite gets the wheel under it.',{harm:5,xp:18,standing:{freight:2}}],
       ['Pry the crate open and take two Stimpaks as my cut.','take','You grab two clean Stimpaks from the broken crate. Dust blows across the rest — Kite curses and has to burn the ruined filters.',{bag:{shot:2},standing:{freight:-5}}]])
    local('lead','Kite','Relief driver','LongHairJacket',735,602)
    foe('sting','Axle scorpion','Radscorpion',1428,525,{hp:22,scale:.85,reach:4,xp:35})
  },
  toll({prop,local,table}){
    prop('planks','barrier-block',867,505,{slope:.41})
    prop('fees','register',812,589,narrow)
    prop('camp','bivouac',1042,240,highCover())
    table('Road toll’s five caps. One cap for road repairs, and four caps for my buddy back there to stop you asking where the first cap went.',
      [['Pay one cap and help fix the road damage myself. [STR 5]','patch','Five minutes of hard work with a pry bar and the rut is bridged. The road thugs grumble, but Sawyer waves you through.',{caps:-1,xp:25},{stats:{strength:5}}],
       ['Pay all five caps to clear the roadblock.','paid','Sawyer pockets your five caps and hands you a receipt scribbled on the back of somebody else’s old receipt.',{caps:-5}],
       ['Rip the plank barricade apart and push through. [Fight]','rush','Sawyer shouts and his guard behind the barrier shoulders his spear!',{alarm:'toll'},null,'fight']])
    local('lead','Sawyer','Road syndicate','Leather',923,649,{faction:'toll',appearance:'C',...weapon('pistol',2,19,47),hp:23,xp:26})
    local('rear','Briar','Picket','Jacket',1185,431,{faction:'toll',ai:'guard',dir:4,...weapon('spear',1,16),xp:15})
  },
  inspection({prop,table,local}){
    prop('post','staff-car',965,449,{...look('Patrol car','A Vault City patrol car towed between checkpoints by brahmin. The roof siren still works.')})
    prop('chain','screen-gate',1366,478,{...low,slope:-.28})
    table('My scanner says your collar’s registered dead. The caravan driver swears a corpse doesn’t owe road toll. I’m willing to hear both sides before I haul you in.',
      [['Show her the official transit seal on my dispatch.','permit','“Courtesy transit.” Ensign Ferrel raises the checkpoint chain without meeting your eyes.',{xp:20},{flags:{'road-authority':true}}],
       ['Tell her to cite the driver for hauling an undocumented corpse.','body','“Check the axle weight,” Ferrel snaps at the driver. While they argue over the manifest, you slip past on the other side of the chain.',{xp:14}],
       ['Slip her nine caps to stamp you clear.','pay','She pockets the nine caps and hands you a transit card stamped PAID — the ink is still wet. Good for one checkpoint.',{caps:-9,set:{'road-cleared':true}}],
       ['Grab for the checkpoint keys and fight your way past. [Fight]','fight','Ensign Ferrel snaps her holster strap open as her driver levels his pistol!',{alarm:'inspection'},null,'fight']])
    local('lead','Ensign Ferrel','Acquisition','Combat',838,626,{faction:'inspection',appearance:'B',...weapon('pistol',5,40,69),hp:44,xp:55})
    local('watch','Patrol driver','Security','Leather',1148,560,{ai:'guard',dir:3,faction:'inspection',...weapon('pistol',2,29,51)})
  },
  survey({prop,local,table}){
    prop('rod','gauge-post',891,391,narrow)
    prop('rod-two','peg-post',902,845,narrow)
    prop('desk','plank-table',1207,570,low)
    table('This north border stake belongs to the NCR survey. That south stake belongs to Vault City’s crew. Those travelers sleeping between the stakes are tomorrow’s jurisdiction problem.',
      [['Stretch my blanket between both stakes to shelter the sleepers.','blanket','Neither surveyor wants to move the other side’s stake, so both crews end up sharing the same night watch over the family.',{xp:27,standing:{republic:2}}],
       ['Sell the NCR surveyor the shortest line to Modoc’s water. [+16 Caps]','water','He pays you sixteen caps and circles which Modoc farms will have to be cleared to make room for the line.',{caps:16,standing:{creek:-3}}],
       ['Ask what’s stalled two miles short of the gate.','queue','“A big freight convoy out of Redding,” Pine mutters. “Nobody’s told us which way those empty cars are headed yet.”',{set:{'ncr-tip':true}}]])
    local('lead','Pine','Republic survey','Peasant',918,602,{appearance:'A'})
    local('west','Ash','Boundary crew','Vest',1285,658,{dir:4})
  },
  courier({prop,local,table}){
    prop('load','handcart',1073,495,low)
    prop('tube','iron-straps',956,482,narrow)
    table('I’ve got a sealed dispatch tube carrying a road report for the Guild. If the boss wanted me to rush it, he’d have paid for a brahmin instead of a busted handcart.',
      [['Pay him twelve caps to lose the report down a well.','lost','Holler pockets the twelve caps, screws the cap tight on the brass tube, and drops it straight down a dry well.',{caps:-12,set:{'tube-lost':true}}],
       ['Slip a forged transit clearance into his dispatch tube. [Steal 33]','commend','You slide a forged commendation inside without breaking the wax. It’ll clear you through one checkpoint before the next courier catches up.',{xp:24,set:{'road-cleared':true}},{skills:{steal:33}}],
       ['Help him fix the dragging brake on his handcart.','brake','You free up the jammed wheel. Holler promises the freight crews will remember the favor, though he still won’t say what’s inside the tube.',{xp:13,standing:{freight:2}}]])
    local('lead','Holler','Guild dispatch','Jacket',936,620,{appearance:'C',ai:'idle',bag:{soda:1},onDeath:{set:{'tube-lost':true}}})
  },
  wheel({prop,local,table}){
    prop('trailer','cart',914,425,low)
    prop('wheel','wheel-set',709,464,rubble())
    prop('chain','hook',1009,600,narrow)
    table('Our cart wheel snapped off this morning, and that labor drover back there has us chained to the bare axle turning it by hand so we “don’t lose the habit.”',
      [['Drop your lockpicks by their chains while the drover looks away. [Lose Lockpicks]','pick','Two shackles click open quietly; the third was only held with frayed string. All three debt-workers bolt into the sagebrush before the drover notices.',{bag:{lockpicks:-1},xp:34,standing:{crews:4}},{bag:{lockpicks:1}}],
       ['Pay the balance on their contracts — 24 caps — and burn all three leases.','cancel','You buy out their debts and light the papers. Vale asks if you need help, while Patch grabs his shoes and promises to repay you at the Dry Wells pump house.',{caps:-24,xp:38,standing:{crews:5}}],
       ['Slip the axle chain loose and hold off the drover while they run. [Fight]','run','The workers sprint for the scrub. By the time the armored drover spins around with his spear, you’re the only one left standing by the chain!',{xp:23,alarm:'lease'}],
       ['Pay six caps to put all three work leases on your own account.','bound','“You actually paying wages on yours?” Vale asks bitterly as the drover signs all three over to you.',{caps:-6,standing:{crews:-6}}]])
    local('lead','Vale','Wheel hand','Peasant',832,559,{hp:18,appearance:'D',ai:'flee'})
    local('pair','Nest','Wheel hand','PrimitiveFemale',1072,556,{dir:4,ai:'flee',hp:16})
    local('third','Patch','Wheel hand','Jacket',961,516,{dir:2,appearance:'B',ai:'flee',hp:19})
    local('holder','Drover','Lease carrier','Metal',1314,509,{dir:4,faction:'lease',...weapon('spear',4,29,48)})
  },
  poster({prop,local,table}){
    prop('post','reading',827,541,{...narrow,...look('Wanted board','A fresh Wanted poster. Whoever sketched your face under that helmet guessed at your chin and gave you two.')})
    prop('bed','lean-to',921,308,highCover())
    table('Hold it right there. If that’s your face on this Wanted poster, you’re coming with us — though honestly, the artist didn’t do you any favors.',
      [['Joke around and offer to pose for a better likeness.','sit','While Tack argues over your jawline, his partner runs out of nails and gives up trying to hang the poster. They let you walk.',{xp:14},{not:{flags:{'road-wanted':true}}}],
       ['Show your official transit papers and tell them to take it up with Vault City.','papers','“Damn, that was an expensive nail,” Tack mutters. He pockets the seal, tears down your poster, and steps aside.',{xp:16},{flags:{'road-authority':true}}],
       ['Point out the fine print: the bounty only pays alive on delivery. [Speech 45]','bluff','Tack starts muttering over haulage fees and doctor bills if you bleed out on the trail. You walk off before he finishes the math.',{xp:28},{skills:{speech:45}}],
       ['Bribe them seventeen caps to pretend the sign fell down.','pay','Tack pockets the seventeen caps and kicks the wooden post straight over. “Looks like the wind knocked it down.”',{caps:-17}],
       ['Tell them the nails in that board are worth more than both of them. [Fight]','duel','Tack curses and both bounty hunters go straight for their weapons!',{alarm:'poster'},null,'fight']])
    local('lead','Tack','Bounty hunter','Leather',961,549,{appearance:'C',faction:'poster',...weapon('pistol',2,23,59),xp:42})
    local('other','Dimple','Tracker','Jacket',1132,658,{dir:4,faction:'poster',...weapon('spear',1,17),xp:27})
  },
  coasters({prop,local,table}){
    prop('truck','truck',887,422,{slope:-.23,...look('Buried truck','A half-buried supply truck turned into a roadside bar. Its shipping labels have dissolved under sixteen kinds of beer.')})
    prop('cups','pub-end',907,584,low)
    prop('chips','bottles',878,561,{...flat,offset:[0,-38]})
    table('Step right up! Genuine Vault-Tec water chip — only two caps! Watch this: set your mug on it... see? Not a single water ring on the table!',
      [['Buy one of his “water chip” coasters for two caps.','bought','Pith tips his mug onto the chip to stamp his guarantee. Beer runs straight off the edge onto your sleeve.',{caps:-2,tokens:{coaster:1}}],
       ['Ask if he’s seen anything stamped Crate 409.','ask','“If I knew where Crate 409 ended up, I’d be selling you the stencil number off the side for fifty caps.”',{xp:11}],
       ['Set your real Vault-Tec water chip on the bar beside his fake.','show','Pith’s jaw drops. “Whoa, go easy with a mint one like that — I only deal in bulk knockoffs!”',{xp:18},{flags:{'road-chip':true}}]])
    local('lead','Pith','Ghoul peddler','Peasant',941,676,{appearance:'D',shop:{caps:41,bag:{beer:4,gammaGulpBeer:2,radAway:1},barter:43}})
  },
  camp({prop,table}){
    prop('tent','bivouac',951,408,{...highCover(),slope:-.21})
    prop('sleep','bedroll',958,541,flat)
    prop('shoes','case',1071,494,{...low,...look('Small case','Two left shoes packed neatly inside, both patched with the same twine.')})
    prop('fire','camp-coals',837,633,{...flat,...light(.61,133),...use('Ashes','Something metallic glints in the warm campfire ashes.',cId('camp'),'Stir')})
    table('Five tin cups stand spaced neatly around the glowing coals, and one person’s fresh boot tracks circle the empty tent five times.',
      [['Leave a box of noodles by the cups and build up the fire. [Lose Box of Noodles]','meal','When you check back at dawn, the noodles are gone and the serving spoon has been wiped spotless.',{bag:{boxOfNoodles:-1},xp:20,standing:{freight:2}},{bag:{boxOfNoodles:1}}],
       ['Cool the fire with dirt before the desert wind catches the sparks.','cool','As you press damp dirt into the ash, you uncover a sixth ring pressed into the coals where another cup used to sit.',{xp:12}],
       ['Pack up all five tin cups to sell for scrap. [+4 Caps]','take','You turn them over in your pack — the exact same name is scratched onto the bottom of every single cup.',{caps:4}]])
  },
  signal({prop,table}){
    prop('wire','radio-u',804,545,{...low,...lamp(.65,'cool',205),...use('Receiver','A dead field radio tapping out a steady code: three short clicks, two long.',cId('signal'),'Tune')})
    prop('rod','signal-stack',1014,395,narrow)
    prop('well','dead-well',679,695,low)
    table('Whenever you tap the radio’s key, something deep inside the sealed dry well knocks the exact same rhythm back — every beat except the last.',
      [['Knock once on the well cap and walk away.','last','You’re fifty yards down the trail before you realize the answering knock came from inside your own pack.',{xp:18}],
       ['Pull the energy cells out of the radio to shut it off. [+2 Small Energy Cells]','quiet','The radio dies. Complete silence for ten seconds — then one slow tap echoes up from the dark well.',{bag:{smallCell:2}}],
       ['Tune the receiver onto the return frequency from the well. [Science 33]','tune','Static clears into a faint relay voice: “...next water delivery routed to Dry Wells.” The tapping stops dead the moment the voice draws breath. You mark Dry Wells on your map.',{xp:25,set:{'wells-sign':true}},{skills:{science:33}}]])
  },
  stake({prop,local,table}){
    prop('machine','booth',824,546,{...lamp(.65,'cool',156),...use('Survey crawler','A rusted pre-war survey bot crawling six feet west every hour, moving boundary markers.',cId('stake'),'Inspect')})
    prop('peg','gauge-post',1086,514,narrow)
    prop('peg-two','peg-post',1231,478,narrow)
    table('The automated survey crawler hammers a boundary stake into the dirt, backs up, pulls the old one out, and marches another six feet into the sharecropper’s field.',
      [['Turn the stake around so the crawler reads the farm line backwards.','turn','Confused by its own reversed peg, the survey machine solemnly drives stakes in a neat square and fences itself in. Bud tips his hat.',{xp:26,standing:{creek:3}}],
       ['Recalibrate the crawler’s odometer to push the line back. [Repair 44]','fix','It shifts the boundary seven feet east into Vault City’s strip. Bud waves you off fast before you can make it any more “accurate.”',{xp:35,standing:{creek:4}},{skills:{repair:44}}],
       ['Charge the farmer nine caps by the hour to stop it taking his land.','bill','Bud glares at you, counts out nine caps into your palm, and tells you to get off his field.',{caps:9,standing:{creek:-4}}]])
    local('owner','Bud','Sharecropper','Peasant',1082,625,{appearance:'D',examine:'His heavy hammer has a notch worn right into the head from pulling up steel survey pegs.'})
  },
  screen({prop,local,table}){
    prop('mic','square-lamp',700,475,narrow)
    prop('lamp','flood',857,455,{...light(.98,250),...narrow})
    prop('star','hall-statue',1205,605,{...look('Leading man','A stone hall statue freshly spray-painted silver to play a space hero.')})
    table('Listen, kid, I’m shooting a silent epic: “The Chosen One vs. The Emperor of Space.” We already wrapped the brahmin close-ups — can you stand over there and look imperial?',
      [['Put a metal bucket on your head backwards and strike a pose. [Low INT]','star','“Brilliant! Pure star power! Don’t learn how to read until we wrap shooting!” He pays you 150 caps and tosses you a wardrobe jacket.',{caps:150,bag:{jacket:1},xp:20},{not:{stats:{intelligence:4}}}],
       ['Offer to hold the floodlight for his crew. [+6 Caps]','lamp','Your left hand gets a screen credit — it’s the only part of you that makes it into the frame — and Gable hands you six caps.',{caps:6,xp:10}],
       ['Tell him his silver-painted leading man wants a raise.','raise','“Not until he learns to move his lips,” Gable snaps, adjusting his sunglasses.',{xp:5}]])
    local('lead','Gable','Ghoul director','Jacket',801,618,{appearance:'D',dir:1})
  },
  choir({prop,local,table}){
    prop('receiver','gauge-post',922,555,narrow)
    prop('pipe','pipe',1032,463,{slope:-.26})
    prop('organ','windlass',1212,403)
    table('This busted water meter vibrates loose if you sing a high C into the pipe, and the price drops to nothing. My brother swears it’s a B-flat. We’ve been arguing an hour and both our buckets are still dry.',
      [['Have both brothers whistle the notes together to rattle the meter loose.','together','The needle jumps and clear water pours out free. Both families whistle the tune all the way back to their farms.',{xp:26,standing:{creek:4}}],
       ['Pop the meter housing open and pin the price needle at zero. [Repair 35]','free','The gauge locks at zero. They’ll get free water until the spring dries up — or the toll collector notices.',{xp:21},{skills:{repair:35}}],
       ['Sell the meter’s trick to the road toll collector so he can fix it. [+12 Caps]','sell','The toll collector pays you twelve caps up front — right out of next year’s water rate hike.',{caps:12,standing:{creek:-4}}]])
    local('lead','Tern','Tenant','Vest',819,562)
    local('bass','Gull','Tenant','Peasant',1108,529,{dir:4,appearance:'B'})
  },
  clinic({prop,local,table}){
    prop('ward','field-bed',884,437,low)
    prop('cool','steri-bin',1016,426,low)
    prop('shade','canvas-wall',958,337,{slope:-.24})
    table('I’ve only got one dose of RadAway left. This sunburnt teamster has a wagon and can make it to another clinic — the sick man stumbling in on foot won’t last the night.',
      [['Pay the driver seven caps to haul the sick man to the next clinic.','ride','The teamster takes the seven caps and clears the bed, while Walt climbs into the back to keep the sick man upright.',{caps:-7,xp:25,standing:{clinic:3}}],
       ['Give Walt my own RadAway so both patients get treated. [Lose RadAway]','give','Your pouch fits right into the empty slot in Walt’s cooler. Both men will live to see morning.',{bag:{radAway:-1},xp:40,standing:{clinic:6}},{bag:{radAway:1}}],
       ['Back Walt up and make the wagon driver wait his turn.','wait','“That fella walked ten miles on bad water,” Walt says firmly. The teamster stares down at his boots and steps back.',{xp:10}]])
    local('lead','Walt','Traveling medic','Peasant',914,574,{appearance:'C',shop:{caps:37,bag:{shot:2,antidote:1},barter:20}})
    local('patient','Sunburnt driver','Teamster','Jacket',1153,461,{ai:'flee',appearance:'A',hp:12})
  },
  copper({prop,local,table}){
    prop('wire','bent-mast',1045,352,narrow)
    prop('coil','reel',881,434,low)
    prop('pliers','slat-case',739,531,low)
    table('I’m splicing the Den relay line. Pretty sure the red wire dispatches a patrol and the green wire sends the all-clear. Think so, anyway. Mind holding this live red wire for a second?',
      [['Cross the red and green wires to jam the Den relay line. [-3 HP]','cut','A sharp jolt stings your palms as the lines arc — down the wire, a Den patrol gets dispatched to repair its own false alarm.',{xp:21,harm:3,set:{'den-cut':true}}],
       ['Tap the green line and listen to the traffic before cutting. [Science 36]','listen','Just a bored clerk reading out the time check — that’s all they ever broadcast on the green wire. Good to know for the road ahead.',{xp:20,set:{'wire-tip':true}},{skills:{science:36}}],
       ['Be a pal and hold the live red wire for him. [+7 Caps, -2 HP]','help','A shock shoots up your wrist as Lid spits out his wire end. “Ow! Okay, definitely the other one!” He pays you seven caps for the trouble.',{caps:7,harm:2}]])
    local('lead','Lid','Repair lineman','Jacket',838,545,{appearance:'A'})
  },
  flour({prop,foe}){
    prop('bags','sacks',906,455,{...low,...look('Payment','Burlap flour sacks stacked as sandbags — every sack has a rifleman’s name and bullet caliber written on it.')})
    prop('post','sandbags-v',1224,535,{...low,slope:.55,channels:{...low.channels,cover:.62}})
    prop('cart','tip-wagon',1037,837,{slope:.48,...look('Grain cart','A rigged grain cart loaded with flour packed inside empty ammunition tins.')})
    foe('lead','Hired rifle','Leather',1174,489,{...weapon('huntingRifle',2,22,57),hp:33,reach:6,xp:53})
    foe('spear','Flour scout','Jacket',924,727,{...weapon('spear',1,18),hp:22,xp:29})
  }
}
function highCover(){return {solid:true,sight:true}}
function rubble(){return {...low,slope:-.23}}
const cId=id=>'choice-'+id
export const facts=key=>'stop-'+key
export function prepareStory(root,b,def,story=plots[def.id]){
  const key=def.id,choice=facts(key),did=cId(key)
  const prop=(id,...rest)=>b.put('story-'+id,...rest)
  const local=(role,name,job,skin,x,y,fields={})=>b.cast('trail-'+key+'-'+role,name,job,skin,b.xy(x,y),{
    faction:'freight',dialogue:role==='lead'&&root.dialogues[did]?did:undefined,...fields})
  const foe=(role,name,skin,x,y,fields={})=>local(role,name,'Ambush',skin,x,y,{faction:skin==='Rat'||skin==='Radscorpion'?'creature':key,ai:'hostile',dir:4,reach:4,...fields})
  function table(line,decisions){
    const trade={label:'What will you trade?',trade:true}
    const choices=[],nodes={}
    decisions.forEach(([label,outcome,reply,award,when,fight])=>{
      const effect={once:'settled-'+key,...award,set:{[choice]:outcome,...award.set}}
      choices.push(opt(label,effect,fight?undefined:outcome,when||undefined))
      if(fight)choices.at(-1).fight=true
      else nodes[outcome]=node(reply,trade,leave('On my way.'))
    })
    choices.push(trade,leave())
    nodes.done=node('There’s nothing more to settle here.',trade,leave())
    talk(root,did,line,choices,nodes,[{when:{claimed:'settled-'+key},node:'done'}])
  }
  story({prop,local,foe,table})
  if(key==='courier')pursuit(root,local)
}
