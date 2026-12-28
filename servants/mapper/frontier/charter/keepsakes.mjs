// Act III §§1–3. Road 34 and 35. On the way down nobody is told what
// the table will show. No message appears on entry. Examine and then
// handle an actual object. The room keeps only the player's observation.
import {ensure,page} from '../../project.mjs'
import {talk,use} from '../author.mjs'
import {opt,claim,leave,open,end} from '../lines.mjs'

export const keepsakes=[
  ['transfer','scales-pay','Window weight','A glass snow globe holds a miniature replica of the weigh station outside.',
    'Peer through the tiny booth window.','A faint light glows inside the miniature booth. You glance up at the real fixture overhead—no bulb.'],
  ['transfer','clamp','Wheel stop','A torn scrap of shirt cloth is wedged inside the iron wheel stop.',
    'Feel behind the metal teeth.','You pull out a third-class ticket stitched into a shirt collar—good for a one-way trip down.'],
  ['shaft','fly','Cable wheel','Two wear grooves score the cast-iron wheel—one deep, one barely scratched.',
    'Turn the wheel with your thumb.','The deep groove follows the empty cage back up; the shallow one carried all the weight going down.'],
  ['shaft','grate','Ratchet well','This recessed pit looks bone dry, even in direct light.',
    'Put your ear to the bars.','Something small ticks all the way around beneath you, catching once right under your ear.'],
  ['wicket','answer','Family rate','The rubber sleeve inside the speaking tube has been bent nearly double.',
    'Straighten the sleeve.','You catch the tail end of a looped recording: “…if either of your parents is still living.”'],
  ['wicket','sign','Umbrella stand','A green coat hook sits beside a tiny painted rain cloud.',
    'Lift the hook.','A numbered tag drops into the tray. Hang it back up, and the tray withdraws to drop another number.'],
  ['admission','bench','Booster seat','A square patch of brown vinyl repairs the middle of the bench cushion.',
    'Peel up one corner.','Beneath lies yellow sponge stamped with a shoe print pointing backward—someone knelt here to peer over the counter.'],
  ['admission','rail','Height limit','A wide stripe of fresh paint cuts across the rail nearest the service desk.',
    'Scrape the paint with a fingernail.','The older mark underneath reads ADULT; the new height line sits six inches lower.'],
  ['admission','tank','Breathing lesson','A pair of painted lungs decorates the air tank, one mounted on a brass hinge.',
    'Flip the hinged lung open.','A real human lung would be smaller—and the paint is worn bare right around the coin slot.'],

  ['carousel','crates','Personal effects','Two long packing cases carry the exact same serial number on every side.',
    'Lift the top lid an inch.','Rows of white slippers sit nested heel to toe, except at the bottom where someone left one pair side by side.'],
  ['sales','table','Visiting day','Four bright circles mark the tabletop where a small vase used to stand.',
    'Pull open the drawer.','All the artificial flowers are stored inside, wrapped one by one with numbers inked on every leaf.'],
  ['sales','seat','Easy chair','An ashtray on the armrest holds one unbroken, cigar-length tube of ash.',
    'Tap the armrest.','The ash rolls sideways in one solid cylinder, revealing tiny letters underneath: DISPLAY ONLY.'],
  ['benefits','cart','Lift apron','A folding steel ramp rests beside a pillar covered in faint pencil marks.',
    'Follow the pencil marks.','Short marks climb the pillar in pairs at first—then keep going across the floor, stretching farther apart.'],
  ['benefits','cage','Courtesy call','An ivory call button wears a painted bell icon with a tiny spring under its rim.',
    'Hold the rim down.','A wire lifts a felt pad off the bell—someone carefully wound that pad with human hair.'],
  ['dryclean','press','Hot iron','The upper plate of the heavy steam press shows a slight buckle.',
    'Check the shape pressed into the lower plate.','Two delicate wings and a ridged body—a moth got caught between the rollers while the metal was still soft.'],
  ['dryclean','string','Neat things','A straight row of tiny metal loops hangs on a cord, the last three pried open.',
    'Pinch the open ends back together.','They close into three small bands carrying the same stamped number—two sized for a ring finger.'],

  ['debtors','plate-1','End of a mattress','Both ends of the mattress are rubbed as bare and shiny as polished shoe leather.',
    'Slide a hand along the seam.','You find a hidden watch pocket, with frayed cord trailing through the wall into the next room.'],
  ['debtors','fee-2','Night tariff','White numbers ring a black dial whose needle rests pinned off the scale.',
    'Lean close enough to breathe on it.','The needle climbs a fraction—and jumps again every time you exhale.'],
  ['letters','sort','Sorting drum','Faded lettering circles the drum above a narrow slot labeled FLOWERS.',
    'Reach into the slot.','You pull out dried leaves, each pinched flat between two panes of glass.'],
  ['letters','store','Post remaining','A drawer labeled GENERAL DELIVERY sits propped half open.',
    'Slide it out sideways.','Inside lies a single postcard printed on both sides—one side reads I AM HERE; the flip side reads I AM STILL HERE.'],
  ['rehousing','locker-0','Enamel door','The metal locker number plate has been screwed on upside down.',
    'Read the number right side up.','It reads the same either way—clean on the front, while the other side is scored with tiny vertical tally cuts.'],
  ['rehousing','gurney','Low bed','Heavy leather straps drape off a low gurney with one loose wheel and spotless buckles.',
    'Ease a strap loose.','Someone stitched the buckle clasp permanently shut—and the thread outlasted the leather.'],

  ['mortgage','bed','Treatment table','Someone sliced a neat straight line along the vinyl headrest.',
    'Part the cut seam.','Inside sits a rubber tube and a recessed clamp for a small bottle, though the bottle is gone.'],
  ['breach','stand','Scarred duct','A ragged bullet hole in the duct has been patched with the back of a spoon.',
    'Check under the patch.','Two old spots of solder hold it on, while a fresh torch cut beside them still shines under peeling paint.'],
  ['breach','booth','Salvage bucket','Curled copper shavings litter a black rubber mat, one of them hammered flat.',
    'Tilt it to catch the light.','You can make out the tops of four stamped numerals—the last two form a six and a nine.'],
  ['district','feed','Strip reader','A bronze feed slot sits low to the floor with fine ridges combed into the dust before it.',
    'Slide your fingertips along it.','It’s the shutter of a floor-level printer—sheets used to slide right out at your feet.'],
  ['district','point','Address plate','Five rows of brass typewriter keys cover the plate, with no key for spaces.',
    'Push two keys at once.','The carriage jumps back one space and lights a small white bulb behind the word CORRECTION.'],
  ['roll','leads','Lead spool','A spring-loaded wire spool holds a small red tag tucked inside its hub.',
    'Pull the tag out for a look.','It reads RETURN EMPTY—and a long strand of copper has been threaded all the way back into itself.'],
  ['sled','ribs','Pine runners','A faint smell of pine clings to several thin wooden slats cut at an angle.',
    'Raise one to eye level.','The wood still keeps the curve of a snow-sled runner, with a handgrip carved neatly into the far end.'],
  ['waybill','coil','Call ahead','The phone cord is kinked flat from being slammed in the steel door over and over.',
    'Pick up the receiver.','A hand bell rings at the other end of the room, right beside the door you came through.']
]

export function dressShelves(root){
  for(const [map,key,title,detail,inspect,result] of keepsakes){
    const o=page(root,map)?.objects.find(a=>a.id===key)
    ensure(o&&!o.examine&&!o.action&&!o.door&&!o.container,'A display is already in use in '+map+' · '+key)
    const flag='found-'+map+'-'+key
    const id=talk(root,flag,detail,[opt(inspect,claim(flag),'closer'),leave()],{closer:end(result)},[open({claimed:flag},'closer')])
    Object.assign(o,use(title,detail,id,'Examine'))
  }
}
