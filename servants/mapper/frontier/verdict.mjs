// Working hardware at both pipeline stops. Keep the south rail clear for
// the route round the rifles, and the road open for real combat.
import {apron} from './surfaces.mjs'
import {flat,strut} from './author.mjs'

export function gallery(b){
  const {row,trace,band}=apron(b)
  band('main',.74,['shale-patch','clinker','moss-gravel','coarse-scree-apron'])
  row(-3,0,10,'ground-in-gravel','rough-pavement-patch','gravel-bite','worn-asphalt-shoulder')
  row(-2,1,12,'chipped','cement','open-cable-guides','open-cable-guides','cement',
    'broken-inspection-collar','open-cable-guides','cement','cement','open-cable-guides','open-cable-guides','chipped')
  row(3,2,5,'chipped','grating-supports','grating-supports','grating-supports','ground-in-gravel')
  row(-9,8,22,'dust-over-tar','worn-asphalt-shoulder','ground-in-gravel','gravel-bite','ground-in-gravel')
  row(3,10,6,'moss-gravel','clinker','shale-patch','clinker','coarse-scree-apron','moss-gravel')
  row(-6,9,4,'shale-patch','clinker','moss-gravel','moss-gravel')
  trace('pinch','spill',3.12,1.93)
  trace('overflow','drain-ferrule',8.23,1.89)
  trace('flint','loose-ironstone',5.84,10.84,null,null,.94)
  trace('tumble','blackened-bunchgrass',6.19,10.64,null,null,.51)
  trace('fork','dry-plant',-4.18,9.15)
  trace('reed','white-needle-grass',-4.64,9.89)
  trace('spur-grass','thorns',-4.05,9.87)
}

export function hearingDesk(b){
  // His bound register, the cup and the hinged case share the same
  // folding table. The sheet is in the register until it changes hands.
  b.put('box','case',1097,592,{...flat,depth:-65})
  b.put('register','book',1045,575,{...strut(46,14),scale:1.3,effectUnless:'fitch-copy'})
  b.put('cup','pewter-cup',1046,575,{...strut(49,16),scale:.89,effectUnless:'fitch-spill'})
  b.put('spill','pewter-cup',999,614,{...flat,effectFlag:'fitch-spill',scale:.89})
  b.put('valise','sugar-cases',1611,779,{...flat,scale:.63,depth:-73})
  b.put('bolt','iron-coupling',1327,746,{...flat,scale:.64})
}
