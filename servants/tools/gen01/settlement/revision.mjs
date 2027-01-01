// The previous draft remains the rollback value, including any hand edits.
import assert from 'node:assert/strict'
import * as X from '../../../mapper/project.mjs'
import {compose} from '../../../mapper/environment/compose.mjs'
import {preview} from '../../../mapper/environment/brushes.mjs'
import {transaction,preserve,delta} from '../stop.mjs'
import {draw,frame,verify,briefs} from './place.mjs'

export function revise(ctx,r,previous,soilSeed=r.seed,points){
  return transaction(previous,root=>{
    const f=frame(ctx,r),m=root.maps[0]
    assert.equal(m.landscape?.context,'exposure-v1','Unrecognized previous bake')
    assert.equal(m.id,r.place)
    assert.deepEqual({...m,objects:[],terrain:{},landscape:null,landscapeInput:null},
      {...f.fixed,objects:[],terrain:{},landscape:null,landscapeInput:null},'Draft header changed')
    verify(ctx,r,f,root)
    const recipe={profile:briefs[r.place].terrain,context:'exposure-v1',seed:draw(r.place,soilSeed,'soil')}
    const result=points?preview(m,ctx.reg,ctx.make,{...recipe,tool:'region',action:'regenerate',points}):
      compose(m,ctx.reg,ctx.make,recipe)
    const {map,stats,mask}=result
    if(points)assert(result.ok,'Empty or locked region')
    preserve(m,map,mask)
    root.maps[0]=map
    const encoded=X.encode(root,ctx.reg)
    const saved=X.decode(encoded,ctx.reg)
    const report=verify(ctx,r,f,saved)
    return {root:saved,recipe,stats,report,diff:delta(m,map)}
  })
}
