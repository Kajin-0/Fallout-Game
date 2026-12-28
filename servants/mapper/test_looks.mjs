import assert from 'node:assert/strict'
import {zoneFor} from './zone.mjs'
import {page,unlocked} from './project.mjs'
import * as W from './world.mjs'
import {details} from './frontier/charter/details.mjs'
import {work} from './frontier/charter/handwork.mjs'
import {talents} from './frontier/charter/talents.mjs'
import {chances} from './frontier/charter/palming.mjs'

// Test the actual marker rectangles and origin cells before browser smoke.
// Exclude a stationary actor's full target height and all higher-priority
// markers. A wandering actor can still briefly obscure scenery in play.
function roomToClick(item,others,actors){
  for(const i of [0,-.22,.22,-.41,.41])for(const j of [0,-.22,.22,-.41,.41]){
    const x=item.x+i*item.hit[0],y=item.y+j*item.hit[1]
    if(actors.some(a=>Math.abs(x-a.x)<42&&y>a.y-162&&y<a.y+13))continue
    if(!others.some(t=>t!==item&&Math.abs(t.x-x)<t.hit[0]/2+1&&Math.abs(t.y-y)<t.hit[1]/2+1))return true
  }
  return false
}
export function auditLook(root,reg){
  const active=[...work,...talents,...chances.map(c=>[c.map+'/'+c.prop])]
  const all=[...details,...active]
  assert.equal(details.length,300)
  assert.equal(new Set(details.map(a=>a[2])).size,details.length)
  assert.equal(new Set(all.map(a=>a[0])).size,all.length)
  const todo=Object.groupBy(all,([k])=>k.split('/')[0]),denied=[],locations=new Set()
  for(const [map,entries] of Object.entries(todo)){
    const room=page(root,map)
    const s=W.compile(unlocked(room),reg)
    const {zoneProps:z,mapper:m}=zoneFor(s,{reveal:new Map([...s.roofCells.values()].map(k=>[k,1]))})
    const list=Object.values(z)
    for(const [address,title,text] of entries){
      const id=address.split('/')[1],it=z['part-'+id]
      assert(it&&it.accessible&&!m.hidden(it),address)
      const approach=m.approach(it,s.start)
      assert(approach,address)
      if(typeof text==='string'){
        locations.add(map)
        assert(it.look,address)
        assert.equal(it.name,title)
        assert.equal(it.examine,text)
      }else assert(!it.look,address)
      const i=list.indexOf(it)
      const above=list.filter((o,j)=>!o.look?it.look||j>i:it.look&&j<i)
      if(!roomToClick(it,above,room.actors))denied.push(address)
    }
  }
  assert.deepEqual(denied,[])
  console.log('PASS',details.length,'Look-only targets on',locations.size,'maps and',active.length,'field actions. Reach and static marker priority.')
}
