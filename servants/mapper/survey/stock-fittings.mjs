// Only the named Charter placements in the installed campaign. A source
// stem describes the original, not necessarily the redrawn sheet cell.
// Keep site, collision, interaction, trigger, layer and save identities.
const fittings=new Map()
function use(old,art,places){
  for(const key of places.split(/\s+/))fittings.set(key,{old,art})
}

use('shirt-pole','black-post',`square/wash-post harp/pole harp/drip trail-dye/story-line
  dressings/laundry brush/wash tables/wash heights/port
  keyroom/hook breakers/sheet lees/wind lees/stakes
  vcGarden/linen`)
// A generic path marker or laundry stake must never inherit STAKE02.
// Use the plain marker and leave the original script and channel pins intact.
// No substitution on historical floors, player pages or deliberate scenes.
use('shirt-pole','black-post',`trail-rats/edge-5 trail-survey/edge-9 trail-stake/edge-9
  trail-starter/edge-5 trail-mill/edge-9 trail-roll/edge-9 trail-rangefire/edge-9
  trail-chill/edge-5 trail-sheets/edge-9 trail-lining/edge-5 trail-kettle/edge-5
  trail-goats/edge-9 trail-culling/edge-9 trail-bootsale/edge-5 trail-peltmark/edge-5
  spur-pear/set-16 spur-sail/set-1 spur-chairs/set-9 spur-wheel/set-17 spur-glass/set-9
  trail-brace/story-set-0 trail-rangefire/trace trail-sheets/story-set-1
  trail-sheets/story-trace lost-grade/fare spur-roots/set-2 spur-roots/set-3 spur-roots/set-4`)
use('shirt-pole','empty-slatted-box',`vcOrchard/both`)
use('empty-box','empty-slatted-box',`yard/cage-waste vcOrchard/house-spade soak/tanner-spade heights/garden-spade
  lees/pear-spade pastures/root-spade lost-recruit/box bath/boots
  keys/trace-later-job-keys-laundry-return bristle/house-spade steps/box davit/pots
  vacant-nesting/sick-spade vacant-nettle/row-spade`)
use('basin','black-pot',`platform/wash beds/milk hoof/bucket vcGarden/practice-cup
  vcGarden/sundial-basin vcOrchard/house-bowl dressings/porter-basin brush/manse-basin
  pens/sleep-basin soak/tanner-bowl tables/sleep-basin heights/low-basin
  heights/pay-basin heights/garden-bowl lees/pear-bowl lees/lower-basin
  pastures/kitchen-basin pastures/root-bowl pastures/pots tailrace/pan
  lost-sleeper/west-basin lost-sleeper/east-basin arcs/mat-basin pegs/house-basin
  pegs/bunks-basin bath/cheap condemned/bunk-basin bottles/hotel-basin
  wrights/small-basin outcry/out-basin east-rail/work-basin bristle/house-bowl
  steps/home-basin mouthpiece/tub vacant-nesting/family-basin vacant-nesting/sick-bowl
  vacant-nettle/row-bowl vacant-spoonful/side-basin vacant-spoonful/house-basin porch/house-basin`)
use('basin','bathtub',`dressings/clean-tub soak/stitch-tub tables/laundry-tub breakers/cloth-tub
  pegs/steam-tub bottles/store-tub arcade/boots-tub`)
use('half-washstand','black-pot',`spur-blueing/instrument`)
use('ceramic-sinks','salvaged-bath',`vcGarden/low-drain pastures/water bonds/laundry-wet keys/laundry-wet
  dryclean/tub`)
use('bare-fountain','black-pot',`meter/pails acres/drum porch/scuff`)
use('foot-tap','iron-spout',`under/closed meter/taps beds/tap hoof/tap
  spur-ladle/touch`)
use('pot-stove','steri-bin',`yard/toll-stove square/saloon-coal square/wash-stove barn/house-iron
  scales-m/tally-hot acres/beck-fire platform/mess-stove siding/assay-stove
  vcGarden/nest-pan vcGarden/glaze-firing vcGarden/parcel-food vcGarden/sundial-hob
  vcOrchard/house-stove vcOrchard/hands-food vcAllocation/night-food minutes/books-stove
  minutes/night-food dressings/porter-hob brush/old-stove brush/manse-hob
  soak/tanner-stove arcade/dent-stove sheriff/matron-stove heights/low-hob
  heights/garden-stove lees/pear-stove lees/lower-hob pastures/root-stove
  lost-recruit/coach-stove pegs/house-hob pegs/fire bath/fire
  wrights/small-hob wrights/burn east-rail/brew bristle/house-stove
  spine/heat racks/sleep-food mute/fire hotplate/heat
  salt-galley/f vacant-coldmill/fore-stove vacant-oldrung/rent-food vacant-nesting/family-hob
  vacant-nesting/sick-stove vacant-nettle/row-stove vacant-spoonful/house-hob vacant-spoonful/f
  porch/house-hob`)
use('settee','couch',`square/clinic-waiting vcGarden/corner-couch pens/range-couch heights/high-couch
  offices/widow-couch wrights/family-couch sleepers/rest court/bench`)
use('bare-fountain','iron-spout',`yard/tap harp/wells platform/well hoof/drain
  vcGarden/tooth heights/jet`)

export function dressStock(m,reg){
  if(m.survey)return m
  let changed=false
  const key=(m.district||m.id)+'/'
  const objects=m.objects.map(o=>{
    const pair=fittings.get(key+o.id)
    if(!pair||o.proto!==pair.old||!reg.has(pair.art))return o
    changed=true
    const before=reg.get(o.proto)
    return {...o,proto:pair.art,foot:o.foot||[...before.foot]}
  })
  return changed?{...m,objects}:m
}
