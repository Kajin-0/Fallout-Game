import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {paintFit,registered,exception,mapPixel,sourcePin} from './frame-fit.mjs'
import * as W from './world.mjs'
import {kitX,kitY} from './survey/grid.mjs'
import {edition} from './survey/edition.mjs'
const near=(x,y,e=1e-6)=>assert(Math.abs(x-y)<e, x+' vs '+y)
const shape=([w,h])=>paintFit([60,90],[12,70],[0,0,1,1],[w,h])
assert.deepEqual(shape([60,90]),shape([600,900]))
const expanded=paintFit([60,90],[12,70],[-.1,-.1,1.2,1.2],[240,360])
near(expanded.width,72)
near(expanded.pivot[0]*72,18)
const r={x:-32.625,y:24,w:72,h:108}
const first=[23.75,99.25]
mapPixel(mapPixel(first,r,[240,360]),r,[240,360],true).forEach((v,i)=>near(v,first[i]))
assert.deepEqual(sourcePin([31,45],[3,-4]),[12,48])
const t={id:'tap',pixels:[60,90],width:30,pivot:[.5,.5],layer:'props',tags:[],foot:[14,7],art:'paint',rgbaSHA256:'a'}
const p={...t,frameFit:{id:'tap',version:1,pixels:t.pixels,size:[30,45],pin:[6,35],offset:[9,9],native:[60,90],
  catalogPivot:t.pivot,align:[0,0,1,1],frame:0,turn:0,variant:null,image:'paint',paint:'a',ink:'ink'}}
const get=(part,o={},m={})=>W.describe({x:144,y:127,proto:'tap',...o},new Map([['tap',part]]),m)
const c=registered(p)
assert.deepEqual(get(c).rect,{x:132,y:57,w:60,h:90})
assert.deepEqual(get(c).shapes,get(t).shapes)
assert.deepEqual(get(c,{offset:[-1,7]}).rect,{x:131,y:64,w:60,h:90})
assert.deepEqual(get(registered(p,true)).rect,get(c).rect)
assert.deepEqual(get(registered(c)).rect,get(c).rect)
assert.equal(registered({...p,rgbaSHA256:'b'}).fitIssue,'STALE_REFERENCE')
assert.equal(registered({...p,loop:{count:2}}).calibration,undefined)
assert.equal(registered({...p,survey:true}).calibration,undefined)
assert.equal(exception(c,{scale:2}),'Existing scale')
assert.deepEqual(get(c,{scale:2}).rect,get(t,{scale:2}).rect)
assert.equal(get(c,{scale:2,scaleFromFrame:true}).rect.w,120)
assert.equal(get(c,{}, {survey:{}}).rect.h,90*kitY)
assert.equal(get(c,{}, {survey:{}}).rect.w,60*kitX)
assert.deepEqual(get(c,{pivot:[.1,.3]}).rect,get(t,{pivot:[.1,.3]}).rect)
if(process.argv[2]){
  const read=n=>JSON.parse(readFileSync(join(process.argv[2],n+'.json')))
  const k=read('catalog'),catalog={...k,pieces:k.pieces.concat(read('survey/pieces'))}
  const reg=W.prototypes(catalog),original=W.prototypes(catalog,true)
  const live=edition(read('charter-'+k.charterHash),reg,read('survey/bound'))
  const found=[]
  for(const m of live.maps)for(const o of m.objects)if(o.proto==='shower'){
    found.push(m.id+'/'+o.id)
    const a=W.describe(o,reg,m),b=W.describe(o,original,m)
    assert.equal(b.p.art,reg.get('sv-s631-621').art)
    assert.deepEqual(b.rect,{x:o.x-42,y:o.y-164,w:132,h:208})
    near(a.rect.w,135.301,.001);near(a.rect.h,208)
    near(a.rect.x,o.x-44,1);near(a.rect.y,o.y-166,1)
    assert.deepEqual(a.shapes,b.shapes)
  }
  assert.deepEqual(found.sort(),['lost-plunge/bath-stall','meter/bath-first','meter/bath-second','towelling/stand'])
}
console.log('Frame, pin, inverse, registration, overrides, modes and lattice checks passed')

const ink=registered(p,true)
assert.equal(registered(ink,true).art,'ink')
const margin=registered({...p,frameFit:{...p.frameFit,optical:true,visible:[0,0,30,45],bounds:[10,15,50,75]}})
assert.deepEqual(get(margin).rect,{x:117,y:34.5,w:90,h:135})
const {recenter}=await import('./drafting.mjs')
const moved=recenter(get(c),{x:150,y:85})
assert.deepEqual(get(c,moved).rect,get(c).rect)
const {fittingNotes}=await import('./fitting-check.mjs')
const warn=(o,part=c)=>fittingNotes({objects:[{id:'t',proto:'tap',x:123,y:100,...o}]},new Map([['tap',part]])).map(x=>x.code)
assert.deepEqual(warn({}),[])
assert(warn({scale:2,scaleFromFrame:true}).includes('FRAME_SCALE'))
assert(warn({pivot:[.1,.5]}).includes('EDITED_PIN'))
assert(warn({scaleFromFrame:true},t).includes('MISSING_FRAME'))
assert(warn({},registered({...p,art:'new'})).includes('STALE_REFERENCE'))
