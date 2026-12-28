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
    ['twelve-tools','Shared footlocker','Two locks, one key. Somebody has sawed the hinges off the back.'],
    ['eleven-tub','Tin bath','Brown rings a finger apart. The small washboard has a sail drawn on it.']],
  gardens:[
    ['end-meals','Tea service','Four places. One cup has a handle large enough for a clenched fist.'],
    ['over-dresser','Trophy drawer','Three blue ribbons for the biggest peach. Two more have gone to patch a pair of knees.']],
  diversion:[
    ['house-spade','Child’s spade','A normal spade cut in half. The missing half lies on the floor beside a very full ashtray.'],
    ['hands-wardrobe','Bunkhouse wardrobe','Eight pairs of identical boots. Each has a different colored patch inside the tongue.']],
  fork:[['couple-seat','Split seat','One cushion is good leather. The other is a post office sack stuffed with hair.']],
  minutes:[['night-bed','Lower bunk','A brick glows cherry red down by the feet. There’s a second, colder brick under the pillow.']],
  dressings:[['porter-hob','Stove top','A little glass pan holds dozens of uniform curls. The air smells of new soap.']],
  porches:[['rent-clothes','Permanent tenants','A man and a woman have kept the daily rate. The clothes on the peg have gone through three children.']],
  brush:[
    ['old-meal','Sunday best','There are two kinds of company here. One gets an egg. The other gets half.'],
    ['manse-chest','Cedar chest','Wedding clothes in five sizes. One has a knife slit neatly edged in blue lace.']],
  pens:[['range-table','Breakfast nook','The family tree is burned into the tabletop. Under each child’s name there’s a brand.']],
  soak:[['tanner-bowl','Wash bowl','A rag has dried to the shape of a hand. The curl of the little finger looks painful.']],
  cellars:[
    ['old-basin','Stone basin','Daylight comes down a tin tube and lands here, on a piece of wet cotton. Two green hooks reach for it.'],
    ['sum-chest','School chest','A child has practiced writing a single word on the inside. Above. Above. Above.']],
  arcade:[['dent-tub','Wash tub','A nest of little brass dies. The pattern on them might be a tooth, or a very small bear.']],
  sheriff:[['matron-stove','Night fire','Two bowls of soup simmer side by side. One has a loop of wire for sliding it through the bars.']],
  heights:[
    ['high-screen','Old television','A painted sunset under the glass. For a nickel, a motor makes the clouds go around.'],
    ['higher-rug','Imported carpet','The pile runs up against the far wall. The room was measured from outside.'],
    ['low-basin','Scrub water','The water left a white tide line on one side. This whole house leans toward the mine.'],
    ['pay-clothes','Company coat','A brass badge covers a second badge from the other pit. The pin goes right through both.'],
    ['garden-stove','Kitchen range','The little door hangs on a hinge made from a wedding band.']],
  offices:[['widow-table','Place settings','Good knives and forks, all on one side. On the other, a dish of tobacco and a clean ashtray.']],
  headframe:[['men-wardrobe','Sunday clothes','A dozen men share this room and one fine suit. The cuffs are held up by brass snaps.']]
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
