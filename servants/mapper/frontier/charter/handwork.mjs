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
  ['klamath/dry-hide','traps',32,'Smoked hide','A snare is still fast on one leg. The loop is fine enough to cut.',
    'Slip the spring off under a fold of leather.','Hide over. Push.','A small pelt comes loose inside the big one. A clean snare hangs on the beam.',12],
  ['klamath/inn-stove','repair',26,'Sulking stove','The damper spins and spins. Steam hangs at the height of a child’s face.',
    'Pin the spindle through the second hole.','Make smoke go up.','The first good draw clears a stripe through the room. The stew’s a lost cause.',7],
  ['flats/shed-vat','science',33,'Bark liquor','Two vats share a siphon. Dark brown liquid climbs the clear side.',
    'Raise the clean end and test the float.','Clean one up high.','The pickle stops short of the rinse. A ruined glove shows what a close thing it was.',10],
  ['flats/pack','lockpick',29,'Winter box','White paint on the latch. The brass key is broken flush.',
    'Turn the stub with the tip of a buckle.','Little twist.','The inside of the lid says TAKE ONE IF COLD. There’s a wrapped strip of jerky left.',6,keep('meatJerky')],
  ['pegs/steam-machine','repair',43,'Laundry wringer','The belt walks off the wheel every third turn.',
    'Square the rollers and set the belt back on.','Wheel crooked.','Two brown sheets come out. The far one used to be blue.',18],
  ['bath/bench','firstAid',26,'Bath board','A clean strip of towel and a tin of foot grease sit at the dry end.',
    'Dress your blisters before they split.','Wrap feet up.','A strip under each heel makes the next mile look a lot shorter.',8,relief(3)],
  ['stooks/calve-cow','doctor',39,'Fretting cow','Only the near head eats. The far jaw grinds air.',
    'Examine the gum and work the awn out.','Look in mouth. Other mouth.','Both noses crowd the feed pan. The near head looks bitter about it.',21],
  ['wart/shed-valve','repair',34,'Wash pump','A spare leather cup hangs on a string. The handle has no bite.',
    'Seat the spare cup and prime the cylinder.','Make it suck.','It brings up a slow trickle of rusty water. Good for boots, bad for teeth.',15],
  ['slough/lamp','science',52,'Blue marker','An unmarked glass bead dangles against a strip of smoked film.',
    'Compare the film at ankle and chest height.','Dark down low?','The lower strip is black. Whatever ran across here soaked into the silt.',9],
  ['bristle/cart','traps',37,'Bait cart','A thin wire goes from the grease pot to a bundle of bent saplings.',
    'Take the strain off and turn the catch to safe.','Hold sticks. Let go slow.','A boot with a rusty spur falls out of the leaves. The strap was cut in a hurry.',13],

  // The Den. Nobody’s taking a census of the people who clean up.
  ['den/bread-sink','firstAid',31,'Flour burns','Singe marks climb the splash board. The wash rag is stiff with old blood.',
    'Put out a clean compress by the oven.','Good cloth here.','Wet cloth in easy reach. The old one goes in the ash bucket.',6],
  ['den/repairs-drive','repair',34,'Foot brake','The idler chatters every time a cart comes off the lift.',
    'Cut a new shim from the old bearing.','Thin bit. In there.','The brake catches on the first notch. A very long skid mark ends at the bench.',16],
  ['slice/sell-till','science',48,'Change tray','A coil under the pan kicks a brass token to one side.',
    'Check the return under a slow feed.','One. Wait. One.','Fast change goes down a second chute. The nail holding it open comes right out.',8],
  ['arcs/bets-locker','lockpick',44,'Forfeits','Bent hinges and a little dial with all the figures scraped off.',
    'Open the abandoned slot by its clicks.','Hear it. Hear it. There.','One loser left a pair of bone dice. A second loser left a finger bone.',11,keep('dice')],
  ['sevens/box','repair',28,'Small radio','The loose contact spits a spark every time the floor shakes.',
    'Bind the lead behind the tuning fork.','Wire on tight.','A cheap speaker clears its throat and finishes a very old cough syrup commercial.',9],
  ['chips/right-pipe','science',42,'Still line','Copper at one end, dull gray at the other. The drinking spout is downstream.',
    'Test a shaving and chalk the bad section.','Bad metal. Mark it.','The gray side sheds a soft curl under your nail. A big X goes over the spout.',10],
  ['wharf/food-sieve','doctor',36,'Sorting screen','There’s a peppery black crust in the seams of the flour sieve.',
    'Separate the spoiled kernels from the sound ones.','Black ones out.','The little test loaf has no bitter streak. The rest of the lot still needs work.',22],
  ['brand/stock','traps',40,'Return catch','A standing loop closes on the wrist that pulls the release.',
    'Back off the dog and clip the loop to the post.','No hand in there.','The catch takes a bite of wood instead. Several old grooves line up with it.',7],
  ['flue/bag','firstAid',28,'Bundle of rags','A stitched red cross is barely visible under the soot.',
    'Sort the dry inner bandages and dress a scrape.','Use clean bit.','One tight dressing for you. Two clean rolls tucked back under the flap.',10,relief(4)],
  ['spine/kitchen-oven','repair',49,'Street oven','One stone tips when the baker slides a peel under it.',
    'Bed the stone in fresh ash.','Rock stay flat.','Every bun in the next row comes up whole. The chipped one is yours.',18,relief(2)],

  // Broken Hills. A little work in the old town is no substitute for
  // finding drinking water or accounting for the scouts.
  ['bh-gate/bh-cart','traps',36,'Axle bell','A spring-loaded cable disappears behind the left hub.',
    'Ease the bell wire clear of the spokes.','Bell here. Wheel there.','One ring when the gate cart moves. None when the driver tries to stop.',8],
  ['hills/high','science',39,'Survey glass','Two levels in one tube. A tide mark sits well above both.',
    'Tap out the bubble and take a true reading.','Get bubble out.','The top mark measures oil, not water. The lower one tells a much sadder story.',5],
  ['scrip/tank-unit','repair',43,'Counterweight','The piston bucks against a chipped iron shoe.',
    'Reverse the shoe and take up the slack.','Good side down.','The hiss falls to a whisper. The clean face of the shoe won’t last another season.',14],
  ['airline/tower-samples','science',47,'Stone library','A smear of yellow runs across two drawers of carefully graded ore.',
    'Sort the chips by the streak they leave.','Yellow ones together.','Prospectors brought the same stone in from opposite ends of the street. Both claims ran out.',19],
  ['airline/rooms-chest','lockpick',35,'Boarders’ chest','An open palm is painted over a wafer lock. The keeper has jammed.',
    'Free the lending drawer.','Let drawer out.','A lending library of one. Someone wrote the ending across the cover.',8],
  ['tailings/head-winch','traps',52,'Runaway brake','A piece of wire keeps the second tooth clear of the brake drum.',
    'Set the pawl with the drum at rest.','Catch before it rolls.','The emergency brake takes hold. The wire is still tied like a bow.',19],
  ['hook/light','repair',36,'Hook lamp','The wick winds down easily. Coming up is another matter.',
    'Refit the little toothed wheel.','Teeth on cloth.','A strip of bright wick slides up. A long burn scar darkens the thumb wheel.',12],
  ['cubby/basin','firstAid',32,'Clean basin','Wrapped gauze on the high shelf. Rusty nail sticking out of the low one.',
    'Prepare a field dressing and cover the nail.','Wrap me. Wrap nail.','A rag keeps the next visitor from needing the last of the gauze.',8,relief(4)],
  ['cisterns/wet','doctor',41,'Drinking lid','The handle is greasy. A row of small lip prints circles the rim.',
    'Strip the film off the lip and scald the handle.','Wash where mouths go.','A seam full of insect eggs goes down the drain. You hang the dipper clear of the floor.',16],
  ['towelling/plant-pipe','repair',31,'Shower bypass','Two threads on the union still shine. The rest are brown.',
    'Turn the coupling back onto the good threads.','Screw it on straight.','A regular drip stops tracing the crack under the bath.',11],

// Navarro. Weather and salvage, never a second source of the reel.
  ['gas-stop/station-seal','repair',29,'Gas handle','The old cup seal draws air and sprays dirty oil over your boots.',
    'Soak the seal and stop the spray.','Oil goes inside.','The handle stands quietly upright. The pump still doesn’t have gas.',8],
  ['berm/drain','traps',38,'Rattle grate','Somebody has strung shell cases under the grating. One still has a cap.',
    'Cradle the weight and remove the striker.','Hold it. Pull sharp bit.','The cases jingle harmlessly in the breeze.',14],
  ['tarmac/booth-key','lockpick',42,'Flight locker','Enough salt blooms around this lock to cure a ham.',
    'Shake the grit out of the bottom pins.','Shake. Now turn.','You find a pair of very small flying boots and a flare still in its wax.',12,keep('flare')],
  ['hangar/hull','science',56,'Inspection ring','Heat-sensitive paint remains under a flap of scorched foil.',
    'Read the bands inside the ring.','Red inside too?','Only the outside got hot. The machine was cold when the fire reached it.',8],
  ['shore/sled','firstAid',35,'Litter','The stretcher is rotten. Its clips and splints look sound.',
    'Bind the splints into a travel brace.','Straight stick. Tight strap.','A little support takes the sting out of a long walk.',13,relief(4)],
  ['culvert/turn','repair',48,'Salvage gauge','Scale jams the fine screw under the glass.',
    'Slip the bezel free and clean the shoulder.','Turn glass off.','The needle moves twice with each swell. The paint has two sets of high marks, a few feet apart.',18],
  ['submarine/hose','traps',47,'Weighted cable','An iron bar hangs on a trip loop. The far end is under water.',
    'Lower the bar to the floor.','Bar down slow.','The bar settles across a dent it must have made before.',9],
  ['roster/cabinet','lockpick',56,'Stationery cabinet','The bottom drawer is brass. A spring plate protects the keyway.',
    'Lift the plate and tease the latch back.','Press little door up.','A dozen envelopes marked CONFIDENTIAL. All full of sugar.',16],
  ['highline/pair','repair',42,'Bosun’s brake','The two ratchets walk out of step. The line grates on rusty iron.',
    'Align the drums and ease the empty line off.','Both turn same.','The hooks hang level for the first time in a while. Even the rust line’s crooked.',21],
  ['salt-galley/f','science',34,'Salt pan','A milky deposit cakes the smallest ring of the stove.',
    'Check the cups for the same deposit.','Cup white too?','There’s a neat line of salt on every handle. The cups were rinsed in the sea.',6],

  // Sierra. Maintenance supplies, damaged patients and small signs of use.
  ['sentry/bunker-radio','repair',46,'Duty set','The handset works, but its weight won’t break the circuit.',
    'Raise the cradle on two washers.','Make hook go down.','The line drops. Somewhere a recorder has just saved hours of silence.',10],
  ['striae/cart-pilot','science',58,'Load indicator','One needle climbs whenever a scrap of metal passes the glass.',
    'Pass a buckle over the glass at two heights.','Up. Down. Look.','A little drawing of a truck gains a fourth axle. This thing used to count wheels.',7],
  ['scales-in/parcels','traps',43,'Return vessel','The plug has a line to a glass capsule. A yellow stripe marks the neck.',
    'Lock the firing pin in transit position.','Pin stays here.','The glass is full of marking dye. A trail of yellow footprints heads away from the rack.',11],
  ['war-room/box','lockpick',57,'Chart drawer','A rolling lock under peeling nickel. There is sand in the runners.',
    'Rock the barrel with the front lifted.','Lift and wiggle.','An old sand table in a drawer. One little lead major has been buried face down.',17],
  ['bullet/track','traps',59,'Riding rail','A bent striker runs in a slot directly beneath the trolley.',
    'Disengage the striker and test with the empty shoe.','Take tooth off. Now roll.','A spring shoves the empty shoe clear. It would have been a bad place for a thumb.',19],
  ['sorting/trolley','repair',34,'Specimen trolley','The wheel that turns is also the wheel that doesn’t reach the ground.',
    'Knock the pivot all the way through.','Wheel down.','Four wheels touch. The trolley leaves a single straight track in the dust.',10],
  ['triage/med','doctor',48,'Traction frame','Leather ties and a bag of dry sand. A diagram shows three positions.',
    'Adjust the rig and rest a strained joint.','Pull gentle. Stop there.','The weight eases off. You leave the rig set for someone your size.',26,relief(8)],
  ['bands/side','firstAid',37,'Packing bench','The old cloth pads have gone to lint. The sealed ones feel firm.',
    'Use the last pressure pad.','Press and hold.','A little red dot grows on the cloth, then stops.',12,relief(5)],
  ['armature/load','science',54,'Induction field','A long scatter of iron filings makes a fan on the floor.',
    'Plot the field with a loose washer.','See where it pulls.','One dead spot in the ring. A tiny screw has taken the winding with it.',14],
  ['oxygen/pump','repair',52,'Emergency air','Each stroke of the foot plate lifts the leather return valve right out.',
    'Tie the flap back loose and run a dry test.','Tie one end only.','The bellows fill. Dust erupts from a hole in the emergency hood.',18],

  // Snow line and Vault. Local maintenance cannot alter a claim.
  ['snow-road/watch-unit','repair',35,'Chained starter','A length of pull chain is wound backwards and knotted inside the cover.',
    'Unwind it from the back of the hub.','Other way round.','One clean pull clears the intake. A family of very surprised beetles crawls away.',11],
  ['trestle/shell','science',38,'Melt gauge','Five blue scratches above a brass cup. The bottom one is green.',
    'Melt a measured scoop and compare the residue.','Snow or green stuff?','A film of green copper salts settles under the scratch. This runoff crossed a roof.',16],
  ['transfer/side','lockpick',46,'Cabinet hatch','The hinged panel has a thumb lock with the thumb piece neatly cut off.',
    'Walk the two pins toward the center.','Both in.','A diagram for opening the hatch. It starts with the panel open.',8],
  ['shaft/lamp','repair',40,'Drop light','The switch moves freely. The lamp comes on only if you move the switch sideways.',
    'Bend the worn contact inward.','Little bend in.','A thin red stripe appears on the underside of the shade. MIND YOUR HEAD.',9],
  ['admission/air','science',51,'Lung gauge','The pressure scale carries a second row of figures in years.',
    'Pump the test bulb twice.','Squeeze like breathing.','The shorter the breath, the higher the number on the dial. A little red flag says REFER.',10],
  ['carousel/belt','traps',49,'Finger guard','A stiff filament stretches across a belt toward a pair of opposed blades.',
    'Park the blades and clear the filament.','Blades apart. Stay.','A strip of fine wool drops from between the blades. So does a ring of fingernail.',15],
  ['dryclean/rags','firstAid',28,'Hot packs','The old pressing cloth holds heat for a surprisingly long time.',
    'Wrap a sore shoulder in a warm strip.','Hot rag here.','For a few minutes the old machinery is better than a hot bath.',17,relief(4)],
  ['baseboard/clean','doctor',39,'Instrument soak','Finger marks in the dried powder around a little dip basket.',
    'Check the basket with the indicator strip.','Dip paper in.','The paper stays white. Someone was dipping instruments in plain water.',7],
  ['refuge/handles','repair',56,'Hand primer','The filter clanks on every downstroke. One valve is upside down.',
    'Reverse the check valve and bleed the line.','Bad bit turns over.','Clean water fills a cup, then stops. You get the last swallow.',20,relief(3)],
  ['sled/lever','traps',45,'Return spring','A steel spring lies almost flat, held to the lever by a very thin catch.',
    'Prop the lever, then seat the spring.','Hold stick up. Push spring in.','The catch sits deep in the notch. The two matching dents in the wall make sense now.',9],

// Reno. Service entrances, small fixes and dangerous amusements.
  ['reno/shop-irons','repair',21,'Examination lamp','The rim of the reflector spins on a naked bolt.',
    'Use a copper penny as a stop.','Flat bit in there.','A small circle of light stays where you put it. The penny has a hole for a nose.',9],
  ['commercial/loom-box','lockpick',46,'Loom keys','The key for the flat lock sits in a slot behind the locked glass.',
    'Slip a shuttle under the bolt.','Use long flat thing.','Keys for three sizes of loom. You hang them on the outside of the glass.',11],
  ['east-side/house-oven','science',37,'Oven jet','The flame is yellow and the pots have little black beards.',
    'Compare the two air inlets.','Flame like this one.','The valve marked SUMMER burns clean. WINTER has a spider living in it.',9],
  ['second/shark-game','traps',53,'Green baize','Two corners have brass plates. One of the plates gives a little under your hand.',
    'Block the spring and try a blank card.','Hold it. Feed card.','A queen comes out where the blank went in. You wedge the blank in the slot.',14],
  ['bonds/bond-reading','lockpick',61,'Readers’ stand','A brass lock and chain keep the book shut on Sundays and holidays.',
    'Let the chain out a link at a time.','Little more. Little more.','The only page left in the book is the table of penalties for damaging the book.',11],
  ['upstairs/onion','science',43,'Onion box','The roots at one end are a little white knitting of dead ends.',
    'Compare water from the box and the kitchen.','Both water same?','Brine at the roots. The planter drains onto itself. One loose cork comes out black.',12],
  ['pantry/pans','doctor',47,'Dinner service','Fine green dust lines the bottom of the big tureen.',
    'Find the source and set it aside.','Bad green on spoon?','The serving spoon sheds a little more as you lift it out. You leave it in the scrap tin.',9],
  ['bottles/store-roll','firstAid',39,'Hotel linen','Someone has worked a little red cross into the hem of a clean sheet.',
    'Tear off a fresh strip for a sling.','Cloth for arm.','The hem makes a good loop. Half a dozen people had the same idea.',14,relief(4)],
  ['induction/still','repair',57,'Spirits motor','One carbon brush has worn at a terrible angle.',
    'Dress it square against the dry wheel.','Rub like this.','For one turn in ten the little motor goes dead quiet. Then for two.',16],
  ['wrights/burn','traps',46,'Stove alarm','A weighted stovepipe has a wire running to a chair leg.',
    'Hang the weight back on the wall.','Heavy thing up.','A handful of soot tips out. Whoever sat there was meant to leave in a hurry.',9],
  ['outcry/gaming-seat','repair',44,'House seat','The seat sinks gently toward the cash box. The spring only works one way.',
    'Put the missing pawl on the other side.','Chair goes up too.','The arm comes level with the betting rail. You can see the floor again.',15],
  ['floor-show/jar','doctor',51,'Makeup remover','Four bottles. One rubber stopper has gone as hard as rock.',
    'Match the spills to the scorch on the counter.','Which one burns?','The hard stopper fits the bottle of brass cleaner. You put a strip of tape around its neck.',7],
  ['keys/laundry-return','lockpick',41,'Lost property','A cheap lock keeps half a sock and an envelope of buttons safe.',
    'Lift the catch through the return slit.','Hook it through hole.','A note falls out of the sock. “If found, please return the foot.”',6],
  ['empties/repair-spool','traps',56,'Delivery reel','The reel has a toothed edge under the belt and no brake.',
    'Arrest the weight and thread the belt over the guard.','Belt on top.','A strip of shirt cuff works free of the teeth. The cuff links are still on.',13],
  ['mute/bed','firstAid',29,'Stage cot','A rolled bolster and a cold stone tied in a dishtowel.',
    'Get the swelling down before the next walk.','Stone on sore bit.','A few minutes off your feet. Some poor soul has sewn a map of the ceiling into the pillow.',20,relief(5)],
  ['composing/form','science',38,'Photographic bath','A print changes color in daylight. The far edge is dark.',
    'Mask the sheet to find the leak.','Cover bit. See now.','A pinhole above the tray admits a tiny upside-down street. You plug it with gum.',12],
  ['mangle/water','repair',41,'Foot tap','The spring pulls the toe plate down instead of up.',
    'Move the spring one lug closer.','Short hook.','Water runs when somebody wants water. A local innovation.',11],
  ['checkroom/locker','lockpick',51,'Service door','The rear of the cloak locker has a stiff emergency release.',
    'Push in on both locks and ease the slide.','Two buttons together.','A coat hanger falls out. You push the empty slide home and it latches properly.',9],

  // The road north. Use the same scenery as in the four-town project.
  ['meter/end','science',38,'Steam elbow','A white patch spreads in a perfect circle around a trial plug.',
    'Compare the salt band at the joint.','White ring getting big?','The plug weeps when the metal cools. You chalk a circle around the wet edge.',10],
  ['harp/wash-0-things','firstAid',34,'Clean blankets','The wool is clean but very stiff. A gel pack is sewn into one end.',
    'Soften the pack and wrap your bruises.','Soft end on sore bit.','A little warmth returns. The rest of the blanket smells of wet wool and beer.',15,relief(4)],
  ['hall/drop','lockpick',49,'Cable case','Paint seals a small latch marked TEST ONLY.',
    'Strip the paint from the wards and turn the latch.','Paint off. Turn.','A dozen bad fuses, all saved for the day the glass might come in handy.',10],
  ['school/step','traps',32,'Tin step','Somebody rigged a noisemaker to the loose step. Something sharper than tin sticks out.',
    'Unhook the wire and fold the edge down.','No cuts on feet.','A broken lunch bell stops trying to ring under the step.',6],
  ['supper/mend-bed','doctor',38,'Sickbed','Two dents in the tick and a board that puts a hard ridge between them.',
    'Set a proper splint rest against the foot.','Bad leg up here.','The board lies flat and the bed has room for somebody’s good leg, too.',15],
  ['pens/dam','firstAid',38,'Hitch sore','One side of the harness cuts into the animal’s shoulder.',
    'Pad the strap with a handful of clean straw.','Soft stuff under strap.','Both heads settle back to chewing. One keeps an eye on your fingers.',9],
  ['ghost/ladder','repair',43,'Splice ladder','The bottom rung turns in your hand. A peg is missing.',
    'Fit a new peg and put your weight on the rung.','Peg through. Stand here.','Two pairs of handprints show where people expected the rung to break.',14],
  ['creek/calves','science',36,'Reed bed','Little bubbles rise from a crack under the reeds.',
    'Measure the interval between bursts.','Count pops.','The bubbles come with the wind. A buried stalk whistles from its other end.',7],
  ['platform/tie','traps',47,'Shipping band','One thin strap holds the sprung ends of the top two rails.',
    'Chock the bundle and ease the band back to the middle.','Block ends. Slide band.','The rails stop creaking. The old strap has a knife edge on the inside.',17],
  ['beds/wash-drain','repair',33,'Yard drain','A dent in the grate holds the return flap open.',
    'Square the frame and free the flap.','Flat again.','The drain burps up an old hair ribbon. The water goes the right way.',12],
  ['arcade/boots-tub','doctor',42,'Fitting tub','A very acrid smell comes off the last pair of insoles.',
    'Check the treatment vat and separate the pair.','Find stink. Boots out.','The boot black used a hide bath by mistake. Two bare heels owe you a favor.',10],
  ['drift/lift','science',52,'Lift drum','Four throw marks on the cable. One is far too close to the drum.',
    'Match the drum circumference to the surviving lengths.','Round and round. How far?','The short mark allows for a missing pulley. The last repair cost the lift a whole floor.',18]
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
