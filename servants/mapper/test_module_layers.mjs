import {test} from 'node:test'
import assert from 'node:assert/strict'
import {artwork,depth,orderDrawables} from './render.mjs'

function fixture(group,source) {
  const item=(id,x,extra={})=>({
    o:{id,x,y:0,...extra},p:{id,survey:true,layer:extra.cutaway?'walls':'props'},
    rect:{x:x-5,y:-35,w:90,h:60},anchor:{x,y:0},group
  })
  const table=item('table',0,{fitting:{base:{bearing:[126,96]}}})
  const chair=item('chair',84)
  const scene={map:{survey:{source},origin:[0,0],spatial:1},roofCells:new Map([['0,0',group]]),
    groundObjects:[item('jamb',0,{cutaway:true}),table,chair]}
  const art=new Map(scene.groundObjects.map(e=>[e.p.id,{image:{}}]))
  const view=artwork(scene,art,{base:{},roofs:new Map([[group,{}]])})
  function frame(actor,cut=false){
    const g={globalAlpha:1,drawImage(){},save(){},restore(){}}
    const queue=actor?[{actor,y:actor.y}]:[]
    view.enqueue(queue,g,actor,1,cut)
    orderDrawables(queue)
    queue.find(d=>d.entry?.o.id==='jamb').draw()
    return {opacity:g.globalAlpha,order:queue.map(d=>d.entry?.o.id).filter(Boolean)}
  }
  return {frame,view,table}
}

test('a modular roof can open without erasing its supporting walls',()=>{
  for(const id of ['unit','lot1-unit']){
    const {frame,view}=fixture(id)
    assert.equal(frame({x:0,y:0}).opacity,1)
    assert.equal(view.reveal.get(id),1)
    assert.equal(frame(null,true).opacity,0) // explicit editor cut
  }
  for(const other of [fixture('custom'),fixture('unit','historical')])
    assert.equal(other.frame({x:0,y:0}).opacity,0)
})

test('stationary chair and table retain their order as the walker changes sides',()=>{
  const {frame,table}=fixture('unit')
  const a={x:-20,y:12},b={x:84.5,y:12}
  assert(depth(table,a)<a.y&&depth(table,b)>b.y)
  for(const actor of [a,b,null])assert.deepEqual(frame(actor).order,['jamb','chair','table'])
})
