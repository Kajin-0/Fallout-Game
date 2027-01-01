import {test} from 'node:test'
import assert from 'node:assert/strict'
import {specification} from '../../mapper/location-spec.mjs'
import {validateThrow,posts} from '../../mapper/loc02/poles.mjs'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {emission} from '../../mapper/lighting.mjs'
import {junction} from '../loc01/roads.mjs'
import {basin} from './basin.mjs'
import {viewProof} from './road-data.mjs'
import {streetPlan,settleMargins} from './axis.mjs'
import {allocate,existing} from './fronts.mjs'
import {context,streams} from './inputs.mjs'
import {generateLocation} from '../locations.mjs'

const spec=specification({version:2,recipe:'town/mine',seed:271101})
test('fixed form phase, approaches, delivery and geologic alternatives',()=>{
  assert.equal(spec.stage,'streets')
  for(const patch of [{profile:'cave_floor'},{wards:2},{exclude:[]},{stage:'broken'}])assert.throws(()=>specification({...spec,...patch}))
  const differences=[],fronts=[]
  for(const seed of [271101,271102,271103]){
    const request={...spec,seed}
    const g=basin(request)
    const seen=[]
    for(const w of g.wards){
      const f=streetPlan(g,request,w)
      const flat=streetPlan(g,request,w,undefined,{flat:true})
      const r=streams(seed)
      const form=existing(w.uses[0],r)
      const bad=()=>allocate(f,[{...form,opening:form.side==='left'?[3,3]:[1,0]}],r)
      assert.throws(bad,/Back-facing/)
      assert.throws(()=>allocate(f,[{...form,width:800}],r),/No compatible frontage/)
      for(const p of f.plots){
        assert.notEqual(String(p.yard),String(p.apron))
        assert.deepEqual(flat.plots.find(q=>q.id===p.id),p)
        assert(!f.nodes.get(String(p.apron)).lot)
        seen.push([p.id,p.zone])
      }
      for(const l of f.lines){
        const alt=flat.lines.find(k=>k.id===l.id)
        if(!alt||String(alt.path)!==String(l.path))differences.push(l.id)
        assert(l.path.every(h=>!f.nodes.get(String(h)).lot))
      }
    }
    fronts.push(JSON.stringify(seen))
  }
  assert.equal(new Set(fronts).size,3)
  assert(differences.some(id=>/^(arm|turn)-/.test(id)))
})
test('paved crossing and both native sidewalks stay in their own phase',()=>{
  for(let x=0;x<7;x++)for(let y=0;y<7;y++)assert.match(junction(x,y),/^(curb|road)/)
  for(const q of [0,1,5,6])for(const i of [-7,15]){
    assert.match(junction(q,i),/^curb/)
    assert.match(junction(i,q),/^curb/)
  }
  for(const q of [2,3,4])for(const i of [-8,12]){
    assert.match(junction(q,i),/^road/)
    assert.match(junction(i,q),/^road/)
  }
  assert(!junction(-1,9))
})
test('street light pool uses its own floor pin, bulb and 64 occlusion rays',()=>{
  for(const d of posts){
    const o={id:'lamp',proto:d.proto,lamp:{throw:d.offset,source:d.source,radius:560}}
    if(!d.offset){assert(!validateThrow(o));continue}
    assert(validateThrow(o))
    const sc={map:{spatial:1,survey:{},origin:[0,0]},roofCells:new Map(),
      trace:(a,b)=>Math.abs(a.x-b.x)>420?{opacity:1,t:.5}:null}
    const light=emission(sc,{o,anchor:{x:10,y:12},rect:{x:5,y:0,w:33,h:100}})
    assert.equal(light.x,10+d.offset[0])
    assert.equal(light.ground,12+d.offset[1])
    assert.equal(light.bulbX,5+d.source[0]*33)
    assert.equal(light.skirt.length,64)
    const radii=light.skirt.map(p=>Math.round(Math.hypot(p.x-light.x,(p.y-light.ground)/.64)))
    assert(radii.includes(280)&&radii.includes(560))
    o.lamp.throw=[0,0]
    assert(!validateThrow(o))
  }
})
const kit=process.env.KIT
test('detached city passes round trip, district replay and destructive controls',{skip:!kit},()=>{
  const ctx=context(kit)
  const a=generateLocation(spec,ctx)
  const root=X.decode(a.text,ctx.reg)
  assert.deepEqual(a.report.errors,[])
  assert.equal(root.maps.length,4)
  for(const r of a.manifest.districts)assert.equal(r.basis.margins.after.editable,0)
  assert.equal(root.maps.flatMap(m=>m.exits).length,8)
  assert.equal(a.manifest.districts.flatMap(m=>m.front).length,12)
  assert.equal(root.maps[0].objects.filter(o=>o.lamp?.throw).length,4)
  const before=JSON.stringify(root)
  const corrupt=change=>{
    const q=structuredClone(root),m=q.maps[0],e=m.exits[0]
    change(q,m,e)
    assert.throws(()=>X.encode(q,ctx.reg))
    assert.equal(JSON.stringify(root),before)
  }
  corrupt((q,m,e)=>e.cells.pop())
  corrupt((q,m,e)=>e.target='missing')
  corrupt((q,m,e)=>e.arrival=e.cell)
  corrupt((q,m,e)=>m.survey.pins.push(e.cells[0]))
  corrupt((q,m)=>m.objects.find(o=>o.lamp?.throw).lamp.throw=[84,32])
  for(const m of root.maps){
    assert.equal(viewProof(root,m,ctx.reg).length,m.exits.length*3)
    const sc=W.compilePlay(m,ctx.reg)
    assert(sc.cells.length)
    for(const e of m.exits){
      const back=X.landing(root,e).dest
      assert(back.to===m.id&&back.target===e.id)
      assert(!e.cells.some(h=>String(h)===String(back.arrival)))
    }
  }
})

test('a donor crop can introduce new exposed edges without permission to change the building',()=>{
  const reg=new Map(['edg4000','edg5000','edg6000','edg6004'].map(a=>[a,
    {layer:'terrain',survey:true,tags:['survey','tile',a]}]))
  const nodes=new Map([0,1,2].map(u=>[u+',1',{u,v:1,k:u+',1',lot:u===2?null:'fixed'}]))
  const m={terrain:{'0,1':'edg4000','1,1':'edg5000','2,1':'edg4000'}}
  const a=settleMargins({nodes},m,reg)
  assert.equal(a.before.fixed,1)
  assert.equal(a.before.editable,1)
  assert.equal(a.changed,1)
  assert.equal(a.after.editable,0)
  assert.equal(a.after.fixed,1)
  assert.equal(m.terrain['1,1'],'edg5000')
  assert.equal(m.terrain['0,1'],'edg4000')
  assert.equal(settleMargins({nodes},m,reg).changed,0)
})
