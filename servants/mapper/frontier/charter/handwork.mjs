// Field work. A short local job can change a neighbor’s day. It cannot
// stand in for evidence, a paid season or one of the six-hour watches.
import {page,ensure} from '../../project.mjs'
import {targetSkills,special} from '../../content.mjs'
import {talk,use} from '../author.mjs'
import {claim,end,leave,opt,open} from '../lines.mjs'

const keep=bag=>({bag:{[bag]:1}})
const relief=heal=>({heal})
export const work=[
  // Klamath. Keep the inn, hide trade and farms going whether or not
  // the family can spare anybody for the caves.
  ['klamath/dry-hide','traps',32,'Smoked hide','A wire snare is still cinched tight around one leg—thin enough to slice a finger clean.',
    'Release the spring catch beneath a folded flap of leather.','Hide over. Push.','A smaller pelt drops free from inside the big hide, leaving a clean snare hanging safely on the beam.',12],
  ['klamath/inn-stove','repair',26,'Smoky stove','The loose damper spins uselessly, trapping stinging smoke right at face height.',
    'Pin the damper spindle through the second notch.','Make smoke go up.','The stove finally draws clean air across the room—though the scorched stew is a lost cause.',7],
  ['flats/shed-vat','science',33,'Tanning vats','Two vats share a single siphon hose—dark brown tanning liquor is creeping over into the clean rinse tub.',
    'Raise the clean end and check the float level.','Clean one up high.','The acid backs off just short of the rinse—a dissolved glove on the rim shows how close it got.',10],
  ['flats/pack','lockpick',29,'Winter chest','White paint seals the latch, and the brass key snapped flush inside the cylinder.',
    'Catch the broken key stub with a belt buckle tip and turn.','Little twist.','Painted inside the lid: TAKE ONE IF COLD. One wrapped strip of jerky is left.',6,keep('meatJerky')],
  ['pegs/steam-machine','repair',43,'Laundry wringer','The crooked drive belt slips off the roller wheel every third turn.',
    'Square the rollers and reseat the belt cleanly.','Fix crooked wheel.','Two dingy brown sheets roll out flat—judging by the hem, the back one used to be blue.',18],
  ['bath/bench','firstAid',26,'Bath bench','Clean towel strips and a tin of blister salve sit untouched at the dry end.',
    'Grease and tape your heels before those blisters split.','Wrap sore feet.','Fresh padding under both heels makes the next ten miles look a lot shorter.',8,relief(3)],
  ['stooks/calve-cow','doctor',39,'Fretting brahmin','Only the near head is eating—the far head just grinds its jaw in misery.',
    'Inspect the sore gums and pull out the stuck barley barb.','Look in other mouth.','Both muzzles dive straight into the feed pan, though the near head looks bitter about sharing.',21],
  ['wart/shed-valve','repair',34,'Hand pump','A spare leather pump cup hangs on a string—the dry handle draws nothing but air.',
    'Seat the fresh leather cup and prime the cylinder.','Make pump suck.','It spits up a slow rusty trickle—good enough for washing boots, terrible for drinking.',15],
  ['slough/lamp','science',52,'Dosimeter strip','An unmarked glass bead hangs beside two strips of radiation-sensitive film.',
    'Compare the film exposure at ankle height against chest height.','Dark down low?','The lower film strip is pitch black—whatever hot runoff crossed this ground soaked deep into the mud.',9],
  ['bristle/cart','traps',37,'Booby-trapped cart','A thin tripwire runs from the axle grease pot straight to a bundle of spring-loaded saplings.',
    'Ease the tension off and lock the trigger catch on safe.','Hold sticks. Let go slow.','An old riding boot with a rusty spur drops out of the brush—its strap was hacked off in a panic.',13],

  // The Den. Nobody’s taking a census of the people who clean up.
  ['den/bread-sink','firstAid',31,'Baker’s sink','Burn marks climb the backsplash, and the only washcloth is stiff with dried blood.',
    'Soak a fresh clean compress beside the oven.','Good wet cloth here.','Clean cool cloth within reach, and the bloody rag goes straight in the ash bucket.',6],
  ['den/repairs-drive','repair',34,'Foot brake','The loose idler wheel chatters wildly every time a freight cart rolls off the lift.',
    'Cut a tight shim out of the scrap bearing.','Put thin bit in.','The brake bites solid on the first notch—right above a long rubber skid mark ending at the workbench.',16],
  ['slice/sell-till','science',48,'Rigged cash tray','A hidden spring under the coin pan flicks heavy brass caps off to one side.',
    'Drop caps in slowly to watch the rigged return chute.','One. Wait. One.','Fast change drops down a hidden second chute—you pull the bent nail jamming the flap open.',8],
  ['arcs/bets-locker','lockpick',44,'Forfeit locker','Bent hinges and a worn combination dial with every single number scraped off.',
    'Work the abandoned lock by listening to the tumbler clicks.','Listen. Click. Open.','One broke gambler left behind a pair of bone dice; another left an actual finger bone.',11,keep('dice')],
  ['sevens/box','repair',28,'Small radio','A loose wire spits blue sparks every time boots shake the floorboards.',
    'Bind the stray lead tightly behind the tuning fork.','Tie wire tight.','The tinny speaker clears its throat and finishes a two-hundred-year-old cough syrup jingle.',9],
  ['chips/right-pipe','science',42,'Still pipe','Clean copper at the inlet, dull soft gray metal downstream right above the drinking spout.',
    'Scrape a shaving to test for lead and chalk the bad stretch.','Bad metal. Mark X.','The gray pipe peels like soft lead under your fingernail—you chalk a big warning X over the drinking spout.',10],
  ['wharf/food-sieve','doctor',36,'Grain sieve','Peppery black ergot fungus crusts the seams of the flour screen.',
    'Sift out the tainted black kernels from the clean grain.','Pick black bits out.','The small test biscuit bakes clean without that bitter poison streak—though the rest of the bin still needs sorting.',22],
  ['brand/stock','traps',40,'Snare latch','Someone rigged a steel wire loop to clamp down on the wrist of whoever pulls the release.',
    'Back off the trigger catch and clip the wire safely to the post.','Keep hand safe.','The trap snaps shut on a chunk of scrap wood instead—matching half a dozen deep scars already chewed into the post.',7],
  ['flue/bag','firstAid',28,'Sooty med bag','A stitched red cross barely shows through a coat of chimney soot.',
    'Pull out the clean inner gauze and dress a bad scrape.','Use clean bandage.','One fresh dressing for you, plus two clean rolls tucked safely back under the dry flap.',10,relief(4)],
  ['spine/kitchen-oven','repair',49,'Street oven','One loose hearthstone tips up every time the baker slides a wooden paddle underneath.',
    'Level the tipping stone firmly in fresh hearth ash.','Make flat rock stay.','Every bun in the next batch slides out whole—and the baker hands you the chipped one.',18,relief(2)],

  // Broken Hills. A little work in the old town is no substitute for
  // finding drinking water or accounting for the scouts.
  ['bh-gate/bh-cart','traps',36,'Axle alarm','A spring-loaded tripwire vanishes behind the left cart hub.',
    'Unwind the alarm wire clear of the wheel spokes.','Wire off wheel.','Now the bell rings once when the gate cart rolls—instead of snapping when the driver brakes.',8],
  ['hills/high','science',39,'Survey glass','Two separate fluid lines sit inside one gauge tube, with a stain well above both.',
    'Tap out the trapped air bubble to take an honest reading.','Get bubble out.','The upper band measures leaked oil, not water—the lower water line tells a much sadder story.',5],
  ['scrip/tank-unit','repair',43,'Counterweight','The lift piston bucks violently against a chipped iron brake shoe.',
    'Flip the worn shoe around and tighten the slack.','Good side down.','The violent hiss drops to a steady whisper—though the clean side won’t last another season.',14],
  ['airline/tower-samples','science',47,'Ore library','A yellow uranium smear streaks across two trays of carefully sorted assay stones.',
    'Sort the ore chips by the color streak they leave.','Sort yellow rocks.','Miners brought the exact same depleted rock from opposite ends of town—both veins ran dry.',19],
  ['airline/rooms-chest','lockpick',35,'Boarders’ chest','An open handprint is painted over a jammed wafer lock.',
    'Pick the jammed latch on the lending drawer.','Open stuck drawer.','A boardinghouse lending library of exactly one book—and somebody spoiled the ending across the cover.',8],
  ['tailings/head-winch','traps',52,'Runaway winch','Someone tied a scrap of wire to hold the safety catch off the heavy brake drum.',
    'Drop the locking pawl squarely while the drum sits still.','Catch before roll.','The emergency brake locks down solid—whoever tied that wire even finished it with a neat bow.',19],
  ['hook/light','repair',36,'Hook lamp','The lantern wick winds down smoothly, but jams solid whenever you try raising it.',
    'Realign the tiny brass gear wheel against the cloth wick.','Teeth grip cloth.','A bright fresh strip of wick climbs up cleanly—right past a nasty thumb-shaped burn scar on the wheel.',12],
  ['cubby/basin','firstAid',32,'Wash basin','Clean rolled gauze sits on the top shelf; a rusty nail juts out at knuckle height on the bottom.',
    'Patch yourself up and pad the exposed nail.','Wrap me. Pad nail.','One scrap rag keeps the next poor miner from needing the rest of the gauze.',8,relief(4)],
  ['cisterns/wet','doctor',41,'Water dipper','The dipper handle is slick with grease, and grubby smudges ring the drinking rim.',
    'Scrub the grime off the rim and scald the handle clean.','Wash mouth edge.','A crust of insect eggs rinses straight down the drain; you hang the clean dipper well clear of the dirt.',16],
  ['towelling/plant-pipe','repair',31,'Shower pipe','Only two threads on the rusted pipe union still gleam clean—the rest are rotted brown.',
    'Back the coupling onto the solid threads so it seals.','Screw pipe straight.','The steady drip cutting into the crack beneath the tub finally quits.',11],

  // Navarro. Weather and salvage, never a second source of the reel.
  ['gas-stop/station-seal','repair',29,'Gas pump','The dried-out cup seal sucks air and sprays black oil over your boots.',
    'Soak the leather seal and tighten the packing nut.','Keep oil inside.','The handle stands neat and upright now—though the tank underneath is still bone dry.',8],
  ['berm/drain','traps',38,'Rattle trap','Someone strung empty brass shell casings under the grate as a trip alarm—and left one live primer cap in the bunch.',
    'Steady the hanging weight and disarm the live striker.','Hold still. Pull pin.','Now the empty shells just clink harmlessly in the coastal breeze.',14],
  ['tarmac/booth-key','lockpick',42,'Flight locker','Enough crusted sea salt blooms around the keyhole to cure a ham.',
    'Tap the salt grit free from the tumbler pins and pick it.','Shake grit. Turn.','Inside sit a tiny pair of flight boots and one signal flare still sealed in wax.',12,keep('flare')],
  ['hangar/hull','science',56,'Inspection ring','Heat-sensitive warning paint survives beneath a peeled flap of scorched foil.',
    'Read the color bands inside the inspection ring.','Red inside too?','Only the outer hull scorched—the engine was stone cold when the fire swept through.',8],
  ['shore/sled','firstAid',35,'Rotted stretcher','The canvas litter has rotted away, but the aluminum splints and straps are solid.',
    'Strap the salvaged splints into a sturdy travel brace.','Tie straight stick.','A little joint support takes the sharp sting right out of a long hike.',13,relief(4)],
  ['culvert/turn','repair',48,'Tide gauge','Salt scale jams the fine adjustment screw behind the glass face.',
    'Pop the bezel ring off and scrape the scale clear.','Clean behind glass.','The needle ticks twice with every surf swell—two painted high-water marks sit a few feet apart.',18],
  ['submarine/hose','traps',47,'Weighted tripwire','A heavy iron bar hangs suspended on a trip loop with its far end sunk beneath the water.',
    'Ease the hanging bar down gently onto the deck.','Put bar down slow.','It settles snugly into a dent it clearly slammed into once before.',9],
  ['roster/cabinet','lockpick',56,'Stationery cabinet','A spring-loaded brass plate shields the keyhole on the bottom drawer.',
    'Hold the spring plate up and tease the lock latch open.','Lift flap. Pick lock.','A dozen sealed envelopes stamped CONFIDENTIAL—every single one stuffed full of pre-war sugar.',16],
  ['highline/pair','repair',42,'Bosun’s winch','The paired ratchets fell out of sync, grinding the slack cable against rusty iron.',
    'Realign both drums and reel off the tangled line.','Make both turn same.','Both hoist hooks finally hang level—even the old rust stain was crooked.',21],
  ['salt-galley/f','science',34,'Salt pan','A thick milky salt crust cakes the smallest burner on the galley stove.',
    'Check the drinking mugs for the same white mineral crust.','Cups salty too?','A crisp white tide line circles every handle—somebody was washing the kitchen dishes in seawater.',6],

  // Sierra. Maintenance supplies, damaged patients and small signs of use.
  ['sentry/bunker-radio','repair',46,'Duty phone','The handset still works, but its light weight won’t press the hook switch down.',
    'Shim the cradle hook up with two spare washers.','Make hook click down.','The open line clicks dead—somewhere deep in the bunker a tape reel just saved hours of dead air.',10],
  ['striae/cart-pilot','science',58,'Axle counter','A gauge needle jumps every time scrap steel passes near the glass sensor.',
    'Wave a metal belt buckle across the glass at two heights.','Wave high, wave low.','A tiny painted truck diagram lights up a fourth axle—this sensor used to count supply wheels.',7],
  ['scales-in/parcels','traps',43,'Dye-trap canister','A tripwire links the lid straight to a glass capsule banded with yellow warning paint.',
    'Lock the firing pin safely into transit position.','Pin stays locked.','Glass security dye—a faded trail of bright yellow bootprints already leads away from the shelf.',11],
  ['war-room/box','lockpick',57,'Map drawer','A worn barrel lock under peeling chrome, with grit clogging the drawer slides.',
    'Lift the front lip to ease the pressure and work the lock.','Lift and wiggle.','An old miniature war-room sand table inside—one tiny lead major has been buried face-down.',17],
  ['bullet/track','traps',59,'Ammo rail','A bent spring striker juts up in a narrow groove directly beneath the rolling cart.',
    'Disengage the firing striker and test it with an empty tray.','Pull tooth. Roll test.','A hidden spring kicks the empty tray clear—would’ve snapped a careless thumb right off.',19],
  ['sorting/trolley','repair',34,'Specimen cart','The one caster wheel that still swivels won’t even reach the floor.',
    'Hammer the bent axle pin all the way back through.','Push wheel down.','All four wheels touch flat, and the cart rolls in one clean straight track through the dust.',10],
  ['triage/med','doctor',48,'Traction frame','Leather harness straps and a sandbag counterweight—a faded chart diagrams three settings.',
    'Adjust the traction rig and stretch out a strained joint.','Pull gentle. Stop.','The counterweight takes the ache right out of your back; you leave the rig adjusted for your height.',26,relief(8)],
  ['bands/side','firstAid',37,'Dressing bench','The loose cloth pads rotted to lint, but one vacuum-sealed bandage still feels crisp.',
    'Break open the last sterile pressure pad.','Press pad tight.','A small red dot spreads across the gauze, then stops cold.',12,relief(5)],
  ['armature/load','science',54,'Induction coil','Iron filings lie sprayed across the concrete in a wide magnetic fan.',
    'Map the magnetic field with a loose steel washer.','See where it pulls.','One dead spot along the copper ring—a dropped screw shredded the winding right there.',14],
  ['oxygen/pump','repair',52,'Emergency bellows','Each stroke of the foot pedal pops the dried leather check valve clean out of its seat.',
    'Tie the valve flap loosely on one edge and run a dry test.','Tie one end only.','The bellows inflate smoothly, puffing a cloud of dust straight through a hole in the emergency hood.',18],

  // Snow line and Vault. Local maintenance cannot alter a claim.
  ['snow-road/watch-unit','repair',35,'Pull starter','The starter pull chain got wound backwards and knotted deep inside the housing.',
    'Unwind the jammed chain from behind the flywheel hub.','Spin other way.','One smooth pull clears the intake—flushing out a whole family of deeply offended beetles.',11],
  ['trestle/shell','science',38,'Snowfall gauge','Five blue depth scratches sit above a brass catch cup; the lowest scratch is stained green.',
    'Melt a measured scoop of snow and check what settles out.','Snow or green stuff?','A thin film of green copper salts coats the bottom—this meltwater dripped off an old copper roof.',16],
  ['transfer/side','lockpick',46,'Cabinet hatch','Someone neatly sawed the thumb grip right off this hinged maintenance lock.',
    'Walk both internal pins inward toward the center slot.','Push both pins in.','Inside sits the official manual for opening the hatch—step one begins with the hatch already open.',8],
  ['shaft/lamp','repair',40,'Drop light','The toggle flips freely, yet the bulb only lights when you jam the switch sideways.',
    'Bend the worn brass contact tongue slightly inward.','Bend tab in.','The bulb flares steady, illuminating a warning stripe stenciled inside the shade: MIND YOUR HEAD.',9],
  ['admission/air','science',51,'Lung gauge','This Vault medical pressure dial includes a second scale numbered in years.',
    'Squeeze the rubber test bulb twice in steady rhythm.','Squeeze like breath.','The shorter the breath, the higher the years climb—until a little red flag snaps up: REFER.',10],
  ['carousel/belt','traps',49,'Conveyor guard','A taut wire stretches across the belt right toward a pair of opposed shearing blades.',
    'Lock the shear blades open and clear the snag wire.','Hold blades apart.','A shred of wool sleeve drops from between the blades—along with a clean slice of fingernail.',15],
  ['dryclean/rags','firstAid',28,'Steaming rags','The thick pressing cloth off the dry cleaner still holds soothing heat.',
    'Pack a sore shoulder in the warm damp cloth.','Put warm rag here.','For ten blissful minutes, pre-war laundry gear beats a hot bath.',17,relief(4)],
  ['baseboard/clean','doctor',39,'Sterilizer tray','Smudged fingerprints ring the dried disinfectant powder beside a small dip basket.',
    'Dip a chemical test strip into the soak basket.','Dip test paper in.','The strip comes out stark white—whoever ran this clinic was dunking surgical tools in plain water.',7],
  ['refuge/handles','repair',56,'Hand primer','The water filter clanks on every downstroke because somebody installed the check valve upside down.',
    'Flip the check valve right-side up and bleed the air line.','Flip bad bit over.','Clear cold water fills one cup before the line runs dry—you take the last clean swallow.',20,relief(3)],
  ['sled/lever','traps',45,'Return spring','A coiled steel spring sits cocked under high tension on a paper-thin lever catch.',
    'Brace the lever high, then seat the spring safely home.','Hold stick. Push spring.','The catch snaps deep into its notch—explaining the two matching dents punched in the plaster wall.',9],

  // Reno. Service entrances, small fixes and dangerous amusements.
  ['reno/shop-irons','repair',21,'Exam lamp','The metal lamp shade spins loose on a stripped pivot bolt.',
    'Wedge a pre-war copper penny in as a friction washer.','Jam flat coin in.','The spotlight finally holds steady—and the battered penny has a bullet hole right through Lincoln’s nose.',9],
  ['commercial/loom-box','lockpick',46,'Loom keybox','The key to the storage lock sits mocking you behind a locked glass pane.',
    'Slide a flat wooden weaving shuttle under the cabinet bolt.','Slide flat stick in.','Keys for three different looms—you hang the ring politely on the outside of the glass.',11],
  ['east-side/house-oven','science',37,'Gas burner','The stove flame burns smoky yellow, coating every cooking pot in thick black soot.',
    'Inspect both air-intake valves on the burner.','Fix smoky flame.','The SUMMER vent draws clean blue flame; WINTER has a fat spider nesting inside it.',9],
  ['second/shark-game','traps',53,'Rigged card table','Hidden brass plates reinforce two table corners—one gives slightly when you press it.',
    'Block the spring holdout and test it with a blank card.','Hold plate. Slip card.','A queen of spades snaps out where the blank card went in—you jam the blank straight into the dealer’s slot.',14],
  ['bonds/bond-reading','lockpick',61,'Chained ledger','A heavy brass padlock and chain keep the reference book slammed shut on Sundays and holidays.',
    'Work enough slack out of the chain one link at a time.','Pull link by link.','The only page still left inside the book is the schedule of fines for damaging the book.',11],
  ['upstairs/onion','science',43,'Onion planter','The onion roots at one end have withered into a white knot of dead ends.',
    'Test the planter runoff against clean kitchen tap water.','Taste both waters.','Pure brine at the roots—the clogged tray drains back onto itself until you yank out a blackened cork.',12],
  ['pantry/pans','doctor',47,'Soup tureen','Fine toxic-looking green dust coats the bottom of the hotel serving bowl.',
    'Trace the green flakes to their source and pull it from service.','Find bad green dust.','A corroded copper ladle sheds another flake as you lift it—straight into the scrap tin.',9],
  ['bottles/store-roll','firstAid',39,'Hotel linen','Someone embroidered a neat little red cross into the hem of a crisp bedsheet.',
    'Tear a clean strip along the hem for an arm sling.','Make cloth sling.','The double-stitched hem makes a solid loop—judging by the torn edge, half a dozen people beat you to it.',14,relief(4)],
  ['induction/still','repair',57,'Still motor','One carbon motor brush has ground down at a brutal angle, throwing sparks.',
    'Square the worn brush clean against the dry grinding wheel.','Grind flat like this.','One revolution out of ten the noisy motor hums dead silent—then two.',16],
  ['wrights/burn','traps',46,'Rigged stovepipe','A heavy iron weight perched above the stove runs on a tripwire straight to a chair leg.',
    'Unhook the tripwire and hang the counterweight back on the wall.','Hang heavy bit up.','A shower of cold soot tumbles out—whoever sat in that chair was scheduled for a sudden exit.',9],
  ['outcry/gaming-seat','repair',44,'Dealer’s chair','The hydraulic seat sinks steadily toward the cash box—the lift spring only drops one way.',
    'Fit the missing ratchet pawl onto the other side.','Make chair go up.','The armrest rises right back to betting-rail height so you can actually see the casino floor.',15],
  ['floor-show/jar','doctor',51,'Makeup bottles','Four unmarked dressing-room bottles—one rubber stopper has corroded hard as rock.',
    'Match the chemical spill marks to the scorch stain on the vanity.','Which bottle burns?','The petrified stopper belongs to caustic brass polish, not makeup remover—you wrap warning tape around its neck.',7],
  ['keys/laundry-return','lockpick',41,'Lost-and-found box','A flimsy lock protects half a wool sock and an envelope of stray buttons.',
    'Fish the cheap latch open right through the return slot.','Hook latch through slot.','A folded note tumbles out of the sock: “If found, please return the foot.”',6],
  ['empties/repair-spool','traps',56,'Delivery reel','A jagged toothed wheel spins directly beneath the drive belt with no safety brake.',
    'Chock the counterweight and route the belt cleanly over the guard.','Put belt on top.','A shredded strip of shirt cuff works loose from the gears—gold cufflinks still clipped on.',13],
  ['mute/bed','firstAid',29,'Backstage cot','A rolled bolster pillow and a cold smooth stone tied neatly in a damp dish towel.',
    'Use the cold compress to bring down the swelling in your joints.','Cold rock on sore bit.','Twenty quiet minutes off your feet—some bored stagehand stitched a map of the ceiling cracks into the pillow.',20,relief(5)],
  ['composing/form','science',38,'Darkroom tray','A developing photo turns dark across the far corner every time daylight shifts.',
    'Mask half the sheet to pinpoint the light leak.','Cover half. Look.','A pinhole in the shutter projects a tiny upside-down Reno street right onto the tray—you plug it with gum.',12],
  ['mangle/water','repair',41,'Foot faucet','The return spring pulls the foot pedal downward instead of shutting the tap off.',
    'Shift the spring hook one lug closer to reverse tension.','Short hook.','Now water flows only when somebody actually steps on the pedal—revolutionary local engineering.',11],
  ['checkroom/locker','lockpick',51,'Service locker','The hidden rear panel of the coat locker has a jammed dual-latch emergency release.',
    'Press both release buttons in unison and slide the bolt home.','Push both buttons.','A lone wire coat hanger clatters out; you slide the empty catch back until it clicks clean.',9],

  // The road north. Use the same scenery as in the four-town project.
  ['meter/end','science',38,'Steam pipe','A white mineral crust blooms in a perfect ring around a test plug.',
    'Inspect the salt ring right along the threaded joint.','White ring growing?','The plug leaks every time the steam pipe cools—you chalk a clear circle around the damp seam.',10],
  ['harp/wash-0-things','firstAid',34,'Blanket stack','Clean, stiff wool blankets—one has a reusable thermal gel pack sewn into the corner.',
    'Knead the gel pack warm and wrap your sore bruises.','Warm corner on bruise.','Gentle heat soaks into aching muscle, even if the blanket smells faintly of wet wool and stale beer.',15,relief(4)],
  ['hall/drop','lockpick',49,'Fuse box','Thick gray paint seals a small metal latch stamped TEST ONLY.',
    'Scrape the dried paint out of the lock and turn the latch.','Scrape paint. Turn.','A dozen blown glass fuses inside—saved just in case the empty glass tubes ever come in handy.',10],
  ['school/step','traps',32,'Rigged step','Someone wired a tin noisemaker under the loose porch step, leaving a razor-sharp edge sticking up.',
    'Unhook the alarm wire and hammer the jagged tin flat.','No sharp bit on feet.','A battered lunch bell finally stops clanging every time a boot hits the step.',6],
  ['supper/mend-bed','doctor',38,'Sickbed','Two deep hollows in the mattress separated by a loose slat jabbing right up the middle.',
    'Reset the loose slat as a proper foot-end splint rest.','Fix board for bad leg.','The bed flattens out cleanly—leaving room for a patient’s good leg, too.',15],
  ['pens/dam','firstAid',38,'Brahmin harness','One frayed edge of the hitch strap is sawing raw sores into the brahmin’s shoulder.',
    'Pad beneath the rubbing strap with a thick wad of clean straw.','Soft straw under strap.','Both heads relax and go right back to chewing—though one eye stays firmly glued to your fingers.',9],
  ['ghost/ladder','repair',43,'Spliced ladder','The bottom rung twists loose in your grip—its locking peg fell out ages ago.',
    'Drive a fresh wooden peg through and test the rung under your weight.','Peg in. Test step.','Two smudged handprints on the side rails show exactly where past climbers braced for a fall.',14],
  ['creek/calves','science',36,'Bubbling reeds','Tiny bursts of air bubbles keep rising from a crack beneath the reeds.',
    'Time the rhythm between bursts to see what’s causing them.','Count bubble pops.','Every burst matches the wind gusts—a hollow buried reed is whistling straight out from its other end.',7],
  ['platform/tie','traps',47,'Banded rails','One overstressed steel band barely holds down the sprung ends of two bent mine rails.',
    'Wedge wooden chocks beneath the ends and ease the band toward the center.','Block ends. Slide band.','The iron rails stop groaning—the old tension strap had worn thin as a razor along its inside edge.',17],
  ['beds/wash-drain','repair',33,'Yard drain','A bent corner in the iron grate wedges the backflow flap stuck wide open.',
    'Hammer the grate frame flat so the return flap swings free.','Pound flat again.','The drain burps up a soggy old hair ribbon and finally starts flowing the right direction.',12],
  ['arcade/boots-tub','doctor',42,'Cobbler’s tub','A harsh chemical stench rises off the last pair of soaked boot insoles.',
    'Check the soaking vat and pull the contaminated insoles out.','Smells bad. Pull out.','The apprentice mixed up raw hide-tanning lye with shoe polish—two bare heels owe you a big favor.',10],
  ['drift/lift','science',52,'Hoist drum','Four depth marks are painted along the lift cable—and one sits dangerously close to the drum.',
    'Measure the drum wrap against the remaining depth marks.','Spin drum. Measure.','That short mark compensates for a missing overhead pulley—the last sloppy repair cost the mine hoist an entire floor.',18]
]

export function workId(key){return 'job-'+key.replace('/','-')}
export function bindWork(root,rows=work){
  for(const [key,gate,level,title,hint,full,short,outcome,minutes,reward] of rows){
    const [map,prop]=key.split('/')
    const o=page(root,map)?.objects.find(a=>a.id===prop)
    ensure(o&&!o.examine&&!o.action&&!o.door&&!o.container,'Occupied work spot '+key)
    const skill=targetSkills.includes(gate)
    ensure(skill||special.includes(gate),'Unknown aptitude '+gate)
    const id=workId(key),pay=claim(id,{minutes,xp:4,...reward})
    const bright={stats:{intelligence:4}},test=skill?{skills:{[gate]:level}}:{stats:{[gate]:level}}
    const spend=action=>action+' ('+minutes+' min)'
    const choices=[opt(spend(full),pay,'done',bright)]
    if(short)choices.push(opt(spend(short),pay,'done',{not:bright}))
    choices.push(leave())
    talk(root,id,hint,choices,{done:end(outcome)},[open({claimed:id},'done')])
    Object.assign(o,use(title,hint,id,'Inspect'))
    Object.assign(o.action,{test:{any:[{claimed:id},test]},fail:hint})
    if(skill)o.action.skill=gate
  }
}

// The scene is the per-visit copy. Refresh both Look and direct use on
// entry and after a job. Never write the solution into the editor master.
export function rememberWork({zone,visit,root}){
  const scene=zone?.mapper?.scene
  if(!scene)return
  for(const item of Object.values(zone.zoneProps)){
    const o=scene.ids.get(item.subject)?.o,id=o?.action?.dialogue
    if(!id?.startsWith('job-')||!visit.rewards[id])continue
    const d=root.dialogues[id]?.nodes
    const text=visit.flags['later-'+id]?d?.later?.text:d?.done?.text
    if(!text)continue
    o.action={verb:o.action.verb,dialogue:id}
    o.examine=item.examine=text
  }
}
