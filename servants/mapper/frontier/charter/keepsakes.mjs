// Act III §§1–3. Road 34 and 35. On the way down nobody is told what
// the table will show. No message appears on entry. Examine and then
// handle an actual object. The room keeps only the player's observation.
import {ensure,page} from '../../project.mjs'
import {talk,use} from '../author.mjs'
import {opt,claim,leave,open,end} from '../lines.mjs'

export const keepsakes=[
  ['transfer','scales-pay','Window weight','A snow globe with a replica of the little weigh station inside.',
    'Look through the booth window.','A light is on in the little booth. You look up at the full-sized fitting. No bulb.'],
  ['transfer','clamp','Wheel stop','A scrap of cloth has been caught in the upright.',
    'Feel behind the teeth.','A third-class ticket, stitched into a shirt collar. It was good for the trip down.'],
  ['shaft','fly','Cable wheel','Two grooves in the cast iron, one deep, one almost new.',
    'Turn the wheel with your thumb.','The deep groove follows the empty cage up. The little one takes the weight going down.'],
  ['shaft','grate','Ratchet well','A hole that always looks dry, even in direct light.',
    'Put your ear to the bars.','Something small ticks all the way round underneath you. It catches once, directly under your ear.'],
  ['wicket','answer','Family rate','A rubber sleeve inside the speaking tube is bent almost double.',
    'Straighten it.','You get the end of a recorded sentence. “...if either of your parents is still living.”'],
  ['wicket','sign','Umbrella stand','A green hook next to a little picture of a rain cloud.',
    'Lift the hook.','A number drops into the tray. You hang it back up. The tray withdraws and another number drops.'],
  ['admission','bench','Booster seat','A square in the seat cushion has been repaired in brown vinyl.',
    'Lift one corner.','A piece of yellow sponge and the impression of a shoe pointing the wrong way. Somebody knelt here to see over the back.'],
  ['admission','rail','Height limit','There’s a wide strip of new paint on the side nearest the service desk.',
    'Try the paint with a fingernail.','The mark underneath reads ADULT. The new one is six inches lower.'],
  ['admission','tank','Breathing lesson','Painted lungs on a tank. One lung is on a hinge.',
    'Turn the lung over.','A real lung would be a little smaller. The paint has worn off the place where a coin goes in.'],

  ['carousel','crates','Personal effects','Two long packing cases with the same long number on every side.',
    'Lift the top lid an inch.','Pairs of white slippers nested heel to toe. At the bottom someone has left one pair together.'],
  ['sales','table','Visiting day','Four bright spots on the wood where a little vase used to stand.',
    'Pull the drawer.','All the flowers are in here, wrapped individually. Their leaves are numbered.'],
  ['sales','seat','Easy chair','A full ashtray on one armrest. One long cylinder of ash.',
    'Tap the arm.','The ash rolls sideways all in one piece. In small letters on the underside, DISPLAY ONLY.'],
  ['benefits','cart','Lift apron','A steel ramp, a folding handle. There are pencil marks high up the pillar beside it.',
    'Follow the marks.','Small at first. They go up in pairs. Then the marks continue along the floor, getting farther and farther apart.'],
  ['benefits','cage','Courtesy call','An ivory button with a bell on it and a small spring under the rim.',
    'Hold the rim down.','A wire pulls a felt pad off the bell. Somebody has wound the pad very carefully with hair.'],
  ['dryclean','press','Hot iron','The upper plate has a slight buckle in it.',
    'Look at the shape in the lower plate.','Two little wings and a ridged body. A moth got between the rollers when the metal was still soft.'],
  ['dryclean','string','Neat things','A straight row of little metal loops. The last three are open.',
    'Bring the ends together.','They make three small circles. Each has the same number stamped inside. Two are the size of a ring finger.'],

  ['debtors','plate-1','End of a mattress','The ends are as bare as polished shoe leather.',
    'Slide a hand along the seam.','A stitched pocket for a watch. Remnants of a cord run from it through the wall into the next room.'],
  ['debtors','fee-2','Night tariff','White numbers on a black dial. The pointer is off the scale.',
    'Lean close enough to breathe on it.','The needle climbs a fraction. You can make it do this again.'],
  ['letters','sort','Sorting drum','Pale writing on the rounded lip. A slot for FLOWERS.',
    'Reach into the slot.','Dry leaves. Each pinched tight between two pieces of glass.'],
  ['letters','store','Post remaining','A drawer labeled GENERAL DELIVERY. Something is keeping it open.',
    'Slide it out sideways.','One postcard, printed on both sides. On one, I AM HERE. On the other, I AM STILL HERE.'],
  ['rehousing','locker-0','Enamel door','The little metal number plate has been screwed on upside down.',
    'Read the number right side up.','It reads the same in either direction. The face of the plate is clean, the other side is scored with little vertical cuts.'],
  ['rehousing','gurney','Low bed','Leather straps and a loose wheel. No rust on the buckles.',
    'Ease a strap out.','Someone has stitched the clasp shut. The stitching has held much longer than the leather.'],

  ['mortgage','bed','Treatment table','The upholstery has been cut in a neat line along the headrest.',
    'Part the seam.','A gutta-percha tube and a place to fit a little bottle. No bottle.'],
  ['breach','stand','Scarred duct','A bullet hole has been patched with the back of a spoon.',
    'Check the patch.','Two spots of old solder. The cut beside them is still bright under a flake of paint.'],
  ['breach','booth','Salvage bucket','Copper curls on a black mat. One has been pressed flat.',
    'Turn it to catch the light.','The four tops of some stamped figures. The last two make a six and a nine.'],
  ['district','feed','Strip reader','A bronze slot low to the ground. Fine ridges in the dust ahead of it.',
    'Slide your fingertips along it.','It’s the shutter of a little printer. The frame goes right down to the floor. Sheets used to slide out at your feet.'],
  ['district','point','Address plate','Five rows of brass keys. No key for the space between words.',
    'Push two at once.','The carriage moves one place back. A small white light comes on behind the word CORRECTION.'],
  ['roll','leads','Lead spool','A coil under spring tension with a little red tag inside the hub.',
    'Get a better look.','RETURN EMPTY. A long piece of copper has been threaded all the way back into itself.'],
  ['sled','ribs','Pine runners','A faint pine smell. Several long, thin lengths have been cut at an angle.',
    'Raise one to eye level.','The wood still holds the curve of a winter runner. At the other end someone has carved a handgrip.'],
  ['waybill','coil','Call ahead','The cord has been caught in the door and closed on many times.',
    'Pick up the receiver.','A hand bell rings at the other end of the room, by the door you came through.']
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
