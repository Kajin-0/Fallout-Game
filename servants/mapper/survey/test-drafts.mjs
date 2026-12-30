// Run against a privately rebuilt kit. No fixed addresses or source layouts.
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../world.mjs'
import * as D from '../drafting.mjs'
import * as X from '../project.mjs'
import {sections} from './drafts.mjs'
import {facingPlayer} from './foreground.mjs'
import {finishes} from './finishes.mjs'
// The visual tests exercise actual layered alpha. Check each side of both
// diagonals here, including the endpoint exclusion on a wall return.
const origin={x:150,y:250}
const left={x:66,y:218},middle={x:150,y:218},right={x:318,y:218}
for(const [rule,expected] of [
  [0,[false,true,true]],[1,[true,true,false]],[2,[true,true,true]],
  [3,[false,true,false]],[4,[false,true,false]],[5,[false,true,false]],
  [-1,[false,false,false]]
])assert.deepEqual([left,middle,right].map(p=>facingPlayer(rule,origin,p)),expected)
const dir=process.argv[2]
const get=k=>JSON.parse(fs.readFileSync(join(dir,k+'.json')))
const catalog=get('catalog')
const forms=finishes(catalog,get('survey/pieces'),false)
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(forms)})
const index=get('survey/index').sites
const field=get('survey/bound').pages.find(m=>m.actors.length&&m.objects.some(o=>o.door))
const fieldEntry=index.find(k=>k.levels.includes('survey-'+field.survey.source+'-'+field.survey.level))
const sample=get('survey/sites/'+fieldEntry.id)
const m=sample.maps.find(m=>m.survey.level===field.survey.level)
const point=W.hex(m,...m.spawn)
const tally={turns:0,joined:0,doors:0,sections:0,room:0,crops:0}
const scene={map:m,reg,groundObjects:[]}
const panelIds=new Set()
for(const piece of forms){
  if(piece.extra){
    assert(!piece.registration)
    const reviewed=piece.reviewPaint||piece.extra
    assert.equal(reviewed.art,piece.coat.paint.art)
    assert.equal(reviewed.rgbaSHA256,piece.coat.paint.rgbaSHA256)
    assert(fs.existsSync(join(dir,reviewed.art)))
    assert(fs.existsSync(join(dir,piece.extra.art)))
    assert(!catalog.pieces.some(p=>p.rgbaSHA256===piece.extra.rgbaSHA256))
    panelIds.add(piece.extra.id)
    tally.crops++
  }
  if(piece.opening){
    const copy={...m,objects:[]}
    const points=D.wallRun(scene,piece,point,{x:point.x+500,y:point.y+115},false,1)
    assert.equal(points.length,1)
    D.stamps(copy,reg,piece,points,{})
    const o=copy.objects[0]
    assert.equal(o.door.open,false)
    assert(W.describe(o,reg).solid)
    o.door.open=true
    assert(!W.describe(o,reg).solid)
    tally.doors++
  }
  for(const dir of ['before','after'])if(piece.course?.[dir]){
    const sign=dir==='before'?-1:1
    const end={x:point.x+sign*525,y:point.y+sign*(piece.axis==='u'?-132:408)}
    const ps=D.wallRun(scene,piece,point,end,false,1)
    assert(ps.length>1&&ps.length<20)
    const placed={...m,objects:[]}
    D.stamps(placed,reg,piece,ps,{})
    const os=placed.objects
    assert.equal(os.length,ps.length)
    for(let j=1;j<ps.length;j++){
      const a=os[j-1],b=os[j]
      const [id,x,y]=reg.get(a.proto).course[dir]
      assert.deepEqual([b.proto,b.x-a.x,b.y-a.y],[id,x,y])
      assert.deepEqual(reg.get(id).course[sign>0?'before':'after'],[a.proto,0-x,0-y])
      const {x:u,y:v}=W.hexAt(m,b)
      assert.equal(u,b.x)
      assert.equal(v,b.y)
      tally.joined++
    }
    tally.turns++
  }
}
assert(tally.joined&&tally.doors)
const roof=m.objects.find(o=>reg.get(o.proto).layer==='roof')
const entries=m.objects.filter(o=>o.group===roof.group).map(o=>W.describe(o,reg))
const dest=structuredClone(m)
const ids=D.duplicate(dest,reg,entries.map(e=>e.o))
const fresh=dest.objects.filter(o=>ids.includes(o.id))
assert.notEqual(fresh[0].group,roof.group)
for(const cap of fresh){
  assert(W.unproject(dest,cap).every(Number.isInteger))
  tally.room++
}
const camera=W.project(m,...W.unproject(m,roof),W.ROOF)
assert.deepEqual(W.snap(m,reg.get(roof.proto),camera),{x:roof.x,y:roof.y})
const root=X.create('test','Shared pages',m)
root.maps.push({...structuredClone(m),id:'reserve'})
let prior
for(const obj of root.maps[0].objects.slice(0,7)){
  obj.label='Revised'
  const snap=sections(root,prior)
  assert.equal(snap.text,JSON.stringify(root))
  if(prior)assert.equal(prior.pages[1],snap.pages[1])
  prior=snap
  tally.sections++
}
console.log('PASS',JSON.stringify({...tally,distinct:panelIds.size}))
