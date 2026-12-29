import test from 'node:test'
import assert from 'node:assert/strict'
import {channel,exposure,index} from './walk109.mjs'
import {restoredCast} from './restored.mjs'

const spec={
  pages:Array.from({length:12},(_,id)=>({width:120,height:60,id})),
  cells:Array.from({length:6},(_,d)=>Array.from({length:120},(_,i)=>[i%12,10*Math.floor(i/12),10*d,9,9,4,8]))
}
test('seven steps cover four cycles without resetting phase at turns or culls',async()=>{
  const closed=[],t={},view=channel(spec,async p=>({...p,close:()=>closed.push(p.id)}))
  const commit=await view.prepare(true)
  assert.equal(view.loaded(),0)
  commit()
  const seen=new Set()
  for(let step=0;step<7;step++){
    const action={}
    for(let tick=0;tick<=460;tick++){
      view.move(t,action,tick/460,1)
      const i=view.cell(t)
      assert.equal(i,((Math.floor((460*step+tick)*120/805-5.5+1e-9)%120)+120)%120)
      seen.add(i)
      if(tick%3)continue
      const d=step%6
      view.draw(t,d,2,46,78,{drawImage:(page,...args)=>{
        assert.equal(page.id,i%12)
        assert.deepEqual(args,[10*Math.floor(i/12),10*d,9,9,42,70,9,9])
      }})
    }
  }
  assert.equal(seen.size,120)
  assert.equal(view.cell(t),index(0))
  const leave=await view.prepare(false)
  assert.equal(view.loaded(),12)
  leave()
  assert.equal(closed.length,12)
})
test('failed walk set leaves the registered same-actor strip available',async()=>{
  const view=channel(spec,async p=>{if(p.id===3)throw Error('absent');return {...p,close(){}}})
  ;(await view.prepare(true))()
  assert.equal(view.draw({},0),false)
})
test('native impact selects the extension, including when the clock skips a sample',()=>{
  const row={keys:11,block:7,times:[0,1,2,3,3.5,4,4.5,5,6,7,8,9,10]}
  assert.equal(row.times[exposure(row,5/11)],4)
  assert.equal(row.times[exposure(row,5.01/11)],4)
  assert.equal(row.times[exposure(row,1)],10)
  assert.equal(exposure({...row,block:40,times:[0]},0),0)
})
test('only the revised registration samples adaptive keys in all six views',async()=>{
  const row={sid:109,group:'Body',name:'Hit',keys:2,times:[0,.25,1],width:30,height:60,
    frames:Array.from({length:6},(_,d)=>[0,10,20].map(x=>[x,d*10,10,10,0,0]))}
  const view=restoredCast({SuperMutant:[row]},async()=>({naturalWidth:30,naturalHeight:60}))
  const actor={skin:'SuperMutant'}
  ;(await view.prepare([actor]))()
  for(let d=0;d<6;d++){
    const ctx={drawImage:(_,x,y)=>assert.deepEqual([x,y],[10,d*10])}
    assert.ok(view.draw(actor,'Body','Hit',d,0,1,0,0,ctx,.125))
    assert.equal(view.draw(actor,'Body','Dodge',d,0,1,0,0,ctx,.125),false)
  }
})
