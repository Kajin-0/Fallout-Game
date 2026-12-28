import {look} from '../author.mjs'

// One home per household, never per mattress. Exclude night desks,
// clinical beds, short-stay hotels and the bolt holes under the works.
// A lodger’s piece of the story stays with the object in the editor.
export const tenancies={
  stacks:['twelve','eleven'],gardens:['end','over','corner','sundial'],diversion:['house','hands'],
  harp:['wash-0','wash-1','wash-2'],fork:['respite','couple'],minutes:['books','night'],dressings:['porter'],
  supper:['mend'],acres:['beck'],barn:['house'],porches:['rent','corner'],brush:['old','manse'],
  pens:['range','sleep'],soak:['tanner'],ghost:['cot'],cellars:['old','sum'],
  beds:['house'],arcade:['dent'],sheriff:['matron'],heights:['high','higher','low','pay','garden'],
  offices:['widow'],headframe:['men']
}
const belongings={
  stacks:[
    ['twelve-tools','Shared footlocker','This shared footlocker has two padlocks and only one key—which didn’t stop someone from sawing the hinges right off the back.'],
    ['eleven-tub','Tin bath','Brown grime rings line the tin tub a finger apart, and someone drew a little sailboat in soap across the washboard.']],
  gardens:[
    ['end-meals','Tea service','Four fine teacups are set out in neat order, though one oversized mug has a handle big enough for a clenched fist.'],
    ['over-dresser','Trophy drawer','Three blue ribbons for the biggest peach sit folded in the drawer. Two others have been cut up to patch a pair of trousers at the knees.']],
  diversion:[
    ['house-spade','Child’s spade','It’s a full-sized garden spade sawed down to a child’s height. The cut-off shaft lies on the floor beside an overflowing ashtray.'],
    ['hands-wardrobe','Bunkhouse wardrobe','Eight pairs of identical company work boots line the shelf, each marked with a different colored cloth patch inside the tongue so nobody takes the wrong pair.']],
  fork:[['couple-seat','Split seat','One seat cushion is still stitched in good leather; the other is an old mail sack stuffed with hair.']],
  minutes:[['night-bed','Lower bunk','A brick heated on the stove still glows dull red at the foot of the bunk to warm the sheets, while a cooled-off brick waits under the pillow.']],
  dressings:[['porter-hob','Soap-melting pan','A small glass pan on the stove holds dozens of shaved soap curls melting down into fresh bars. The room smells sharply of lye and clean soap.']],
  porches:[['rent-clothes','Hand-me-down coats','A couple has been paying the daily room rate here for years. The worn coats hanging on the peg have clearly been passed down through three kids.']],
  brush:[
    ['old-meal','Supper table','The table is set for two kinds of company: honored guests get a whole egg, and everyone else gets half.'],
    ['manse-chest','Cedar chest','Formal wedding clothes in five different sizes are folded inside. One coat has a knife slash across the chest, neatly mended with blue lace.']],
  pens:[['range-table','Breakfast nook','The family tree is burned right into the tabletop, with a cattle brand stamped under every child’s name.']],
  soak:[['tanner-bowl','Wash bowl','A tannery rag has dried stiff as rawhide in the exact shape of a clenched hand, its pinky curled at an ugly angle.']],
  cellars:[
    ['old-basin','Sprouting basin','A narrow beam of daylight drops down a tin skylight tube onto a wad of wet cotton in the basin, where two pale green sprouts are reaching for the sun.'],
    ['sum-chest','School chest','Inside the lid, a Slag child has practiced writing the same word over and over in chalk: “Above. Above. Above.”']],
  arcade:[['dent-tub','Wash tub','A tangle of tiny brass stamping dies sits in the wash tub. The worn emblem on them looks either like a molar or a very small NCR bear.']],
  sheriff:[['matron-stove','Night fire','Two bowls of soup simmer side by side. One has a loop of wire for sliding it through the bars.']],
  heights:[
    ['high-screen','Old television','Someone painted a sunset behind the broken television glass. Drop a nickel in the slot and a salvaged clock motor spins the clouds around.'],
    ['higher-rug','Imported carpet','The pricey carpet bunches three inches up the far wall—whoever ordered it measured the room from the outside of the house.'],
    ['low-basin','Scrub water','Minerals in the standing wash water left a tilted white ring inside the basin—this whole house is slowly leaning toward the mine shaft.'],
    ['pay-clothes','Company coat','A shiny brass company badge is pinned right over an older badge from the rival mine, the clasp punching straight through both.'],
    ['garden-stove','Kitchen range','The oven’s small firebox door swings on a makeshift hinge hammered out of an old gold wedding band.']],
  offices:[['widow-table','Place settings','Silver knives and forks are set neatly on one side of the table; across from them sit only a dish of chewing tobacco and a spotless ashtray.']],
  headframe:[['men-wardrobe','Sunday clothes','A dozen miners share this room and one good Sunday suit, its cuffs adjustable with brass snaps so anyone in the bunkhouse can borrow it.']]
}
export function tenements(project){
  for(const [map,list] of Object.entries(belongings)){
    const m=project.maps.find(x=>x.id===map)
    for(const [key,label,line] of list){
      const o=m.objects.find(o=>o.id===key)
      if(!o||o.action||o.examine||o.container)throw Error('Check household '+map+'/'+key)
      Object.assign(o,look(label,line))
    }
  }
}
