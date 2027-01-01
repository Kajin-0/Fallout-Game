// Native signed offsets in Mapper projection. Only use extensions actually
// present as movement pins in the source. A long return may run three hexes
// beyond its origin. The far end also defines the local draw bearing.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'

const returns={
  TABLE7:[[126,96],[84,64],[42,96],[0,64]],
  TABLE6:[[-168,64],[-126,32],[-84,64]],
  DESK2:[[84,64]],DESK1:[[-84,0],[-126,32]],
  DRESR1:[[84,64]],DRESR3:[[-126,32]],
  NECPEW1:[[84,64]],TBLMETL2:[[126,-32],[84,-64]],
  TBLRUST1:[[126,-32],[84,-64]],LTABLE2:[[-126,32],[126,-32]],
  BED5:[[-126,32],[-168,0]],BED7:[[-168,0]],
  BED6:[[210,-32],[126,-32]],BED8:[[84,-64]]
}
export function contacts(src,reg,objects){
  const pins=new Map(src.survey.pins.map(h=>{
    const c=W.hex(src,...h)
    return [[c.x,c.y].join(),h]
  }))
  return objects.map(o=>{
    const label=reg.get(o.proto).label
    assert(o.solid&&!o.multiHex&&!o.offset,'Unsigned fitting '+o.id)
    const extra=returns[label]||[]
    const signed=extra.map(([x,y])=>{
      const h=pins.get(String([o.x+x,o.y+y]))
      assert(h,'Unsigned extension '+label+' '+[x,y])
      return h
    })
    return {o,signed,bearing:extra[0]}
  })
}
