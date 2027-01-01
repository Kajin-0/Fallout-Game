import assert from 'node:assert/strict'
import {registry,types,lower,intent,construct,inspect} from './native.mjs'
const ctx=registry(process.argv[2]),m=ctx.base.maps[0],before=structuredClone(m)
for(const type of types){
  for(const [seed,at] of [[17,[33,47]],[81,[50,54]]]){
    const spec=intent(type,seed),lot=lower(ctx,spec,at,'hall')
    const {map,units,checks}=construct(ctx,m,[lot])
    console.log(type,at,units[0].pins.length,checks[0].usable)
    assert.throws(()=>lower(ctx,{...spec,rooms:2},at,'hall'))
    assert.throws(()=>construct(ctx,m,[lot,lot]),/Foundation/)
    assert.throws(()=>construct(ctx,{...m,survey:null},[lot]),/Detached/)
    const highway=lower(ctx,spec,[42,52],'hall')
    assert.throws(()=>construct(ctx,m,[highway]),/Foundation/)
    const bad=structuredClone(map)
    bad.survey.pins=[]
    assert.throws(()=>inspect(ctx,bad,units),/blocker/)
    const door=map.objects.find(o=>o.door)
    door.door.locked=true
    assert.throws(()=>inspect(ctx,map,units),/Access state/)
    assert.deepEqual(m,before)
  }
}
