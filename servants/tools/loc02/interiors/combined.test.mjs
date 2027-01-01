import {test} from 'node:test'
import assert from 'node:assert/strict'
import {brief} from '../../../mapper/location-brief.mjs'
import {conditions} from '../../../mapper/loc02/conditions.mjs'
import {emission} from '../../../mapper/lighting.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {context} from '../inputs.mjs'
import {developed} from '../architecture/neighborhood.mjs'

const input={version:2,recipe:'town/mine',seed:271101,stage:'interiors'}
test('only the selected branch accepts room conditions, each independently',()=>{
  const defaults=brief(input)
  for(const [key,series]of Object.entries(conditions)){
    for(const choice of series)assert.deepEqual(brief({...input,conditions:{[key]:choice}}),
      {...defaults,conditions:{...defaults.conditions,[key]:choice}})
    assert.throws(()=>brief({...input,conditions:{[key]:'other'}}))
  }
  for(const value of [null,0,[],{path:'nowhere'},'abandoned'])assert.throws(()=>brief({...input,conditions:value}))
  for(const stage of ['streets','architecture'])assert.throws(()=>brief({...defaults,stage}))
})
const {KIT,P10_MANIFEST}=process.env
test('reopen the working block with real light transmission and mounted signs',{skip:!KIT||!P10_MANIFEST},()=>{
  const ctx=context(KIT,P10_MANIFEST)
  const {text,manifest}=developed(ctx,brief(input))
  const root=X.decode(text,ctx.reg)
  assert.equal(root.maps.length,5)
  let rays=0,blocked=0,signs=0,desks=0
  const uses=new Set()
  for(const d of manifest.districts){
    const m=X.page(root,d.map),s=W.compilePlay(m,ctx.reg)
    const at=h=>s.byHex.get(String(h))
    for(const u of d.units){
      const {roles,lamps,sign}=u.interior
      for(const v of u.visits){
        assert(roofAt(s,at(v.work)).has(u.id))
        assert.equal(roles[v.role].active[0].id,v.id)
        uses.add(roles[v.role].use)
        desks++
      }
      if(sign?.id){
        signs++
        const o=s.ids.get(sign.id).o
        assert.equal(o.wallMount.id,sign.support)
        for(const change of [{x:o.x+42},{wallMount:{...o.wallMount,id:'missing'}}]){
          const bad={...m,objects:m.objects.map(a=>o.id===a.id?{...a,...change}:a)}
          assert.throws(()=>W.validate(bad,ctx.reg),/sign support/)
        }
      }
      for(const lamp of lamps){
        const e=s.ids.get(lamp.id)
        const light=emission(s,e)
        assert.equal(light.room,u.id)
        assert.equal(light.skirt.length,64)
        const radius=h=>Math.hypot(h.x-light.x,(h.y-light.ground)/.64)
        blocked+=light.skirt.filter(h=>radius(h)<light.l.radius-1).length
        rays+=64
      }
    }
  }
  assert.equal(uses.size,6)
  assert.equal(desks,32)
  assert.equal(signs,4)
  assert(rays>blocked&&blocked>0)
  console.log({rays,blocked,desks,signs})
})
