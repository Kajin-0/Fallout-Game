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
  const reviewed=catalog.pieces.filter(p=>p.frameFit)
  const active=reviewed.filter(p=>!p.frameFit.control)
  assert(active.length>0)
  for(const raw of reviewed){
    const p=reg.get(raw.id),ref=p.frameFit
    const alias=reg.get(ref.alias)
    assert.equal(alias.projectArt,ref.frm)
    assert.deepEqual(alias.registration,[p.id,ref.align])
    assert(p.calibration&&!p.fitIssue,p.id)
    if(ref.control)continue
    const q=original.get(p.id)
    assert.equal(q.art,alias.art)
    const at={x:531,y:430,proto:p.id}
    const bed=W.describe(at,reg,{}),ink=W.describe(at,original,{})
    for(const i of [0,1]){
      const span=i?'h':'w',k=i?'y':'x'
      const width=(b,dim,size)=>(b[i+2]-b[i])*dim/size[i]
      const ratio=width(ref.bounds,bed.rect[span],ref.pixels)/width(ref.visible,ink.rect[span],ref.size)
      assert(Math.abs(ratio-1)<=.05,p.id+' check margins of '+span)
      near(bed.rect[k]+bed.pivot[i]*bed.rect[span],at[k])
      near(ink.rect[k]+ink.pivot[i]*ink.rect[span],at[k])
    }
    assert.deepEqual(bed.shapes,ink.shapes)
  }
  const {pinMargin}=await import('./clearance.mjs')
  const meter=live.maps.find(m=>m.id==='meter')
  const entry=id=>W.describe(meter.objects.find(o=>o.id===id),reg,meter)
  const showers=['bath-first','bath-second'].map(entry)
  for(const [i,en] of showers.entries()){
    const surrounding=meter.objects.filter(o=>reg.get(o.proto).layer==='walls'||o.id==='bath-shelf')
    for(const other of [...showers.slice(i+1),...surrounding.map(o=>entry(o.id))]){
      for(const u of en.shapes)for(const v of other.shapes)assert(pinMargin(u,v)>=0,other.o.id)
    }
  }
  assert(entry('freight-crate').rect.w<entry('freight-crate').p.width)
  assert(entry('bath-shelf').rect.h>160)
  for(const m of live.maps)for(const o of m.objects){
    if(o.proto==='crt'&&['at-console','at-maint-terminal'].includes(o.id)){
      assert.equal(o.scale,2)
      near(W.describe(o,reg,m).rect.w,96)
    }
    if(o.proto==='link-rack'||o.proto==='truck')
      assert.deepEqual(W.describe(o,reg,m).rect,W.describe(o,original,m).rect)
  }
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
console.log('Frame, pin, inverse, registration, overrides, modes and lattice checks passed')

// An authored socket is measured in the unclipped original frame, never
// the replacement bitmap. Moving off a reviewed joint frees the brush.
const mount={contact:[15,22.5],reason:'Centre of inset'}
const seats=[{id:'run',x:144,y:81,reason:'Connected run'}]
const inset={...p,frameFit:{...p.frameFit,mount,seats}}
for(const original of [false,true]){
  const piece=registered(inset,original)
  assert.deepEqual(piece.calibration.pin,[30,45])
  assert.deepEqual(get(piece).pivot,[.5,.5])
  assert.equal(exception(piece,{id:'run',x:144,y:81}),'Connected run')
  assert.equal(exception(piece,{id:'run',x:145,y:81}),null)
  assert.equal(exception(piece,{id:'copy',x:144,y:81}),null)
}
const badMount={contact:[0,99],reason:'Outside source'}
assert.equal(registered({...p,frameFit:{...p.frameFit,mount:badMount}}).fitIssue,'STALE_REFERENCE')

// World placement and geometry authoring are distinct. Re-pin without
// accidentally opting back into a historic compact installation.
if(process.argv[2]){
  const D=await import('./drafting.mjs')
  const catalog=JSON.parse(readFileSync(join(process.argv[2],'catalog.json')))
  const reg=W.prototypes(catalog)
  const m=W.blank(reg)
  // Ignore the transparent margin exposed by removing the sheet number.
  const supply={x:620,y:400,proto:'cistern',id:'supply'}
  const tank=W.describePlacement({...supply,designPrint:true},reg,m)
  const looseTank=W.describePlacement(supply,reg,m)
  near(looseTank.rect.w,reg.get('cistern').width*kitX)
  assert(Math.abs(tank.rect.w*647/654/(218*kitX*2)-1)<.004)
  assert(Math.abs(tank.rect.h*342/360/(116*kitY*2)-1)<.004)
  assert(Math.abs((tank.rect.y+tank.rect.h*345/360-supply.y)/(kitY*2)-116*.26)<1)
  // A shared berth is a loose brush with a compact silhouette. Do not
  // demote it to unprojected map offsets while excluding the larger bed.
  const bed=reg.get('campbed')
  const berth={id:'twelve-fold',proto:bed.id,x:720,y:500}
  const retained=W.describePlacement(berth,reg,{...m,id:'stacks'})
  assert.equal(retained.registration,'shared berth clearance')
  near(retained.rect.w,bed.width*kitX)
  assert.notEqual(retained.rect.w,W.describePlacement(berth,reg,m).rect.w)
  // Independent alpha >= 128 bounds in the reviewed replacements.
  const edge=new Map([
    ["garden-tree", [2, 3, 459, 519]],
    ["dry-plant", [3, 3, 124, 280]],
    ["relay-press", [3, 3, 153, 332]],
    ["plank-table", [3, 2, 393, 229]],
    ["campbed", [2, 2, 333, 248]],
    ["sunk-car", [3, 2, 446, 407]],
    ["halfshaft", [2, 3, 253, 135]],
    ["console-back", [2, 3, 176, 216]],
    ["radio", [3, 2, 178, 214]],
    ["relay-front", [2, 2, 181, 322]],
    ["shelf-u", [3, 2, 317, 331]],
    ["smashed-fence-section", [3, 3, 205, 205]],
    ["staff-car", [2, 3, 598, 335]],
    ["pump-other", [3, 3, 164, 227]],
    ["chimney", [3, 3, 278, 256]],
  ])
  assert.equal([...reg.values()].filter(p=>p.measured?.unit).length,15)
  assert.equal([...reg.values()].filter(p=>p.measured&&!p.measured.unit).length,139,'Check reviewed silhouette identities')
  for(const p of reg.values()){
    if(!p.measured)continue
    const o={proto:p.id,x:520,y:670,id:'proof'}
    const edit=W.describePlacement(o,reg,m),f=p.measured
    const reopen=o=>W.compilePlay(W.validate(JSON.parse(JSON.stringify({...m,objects:[o]})),reg),reg).ids.get(o.id)
    assert.deepEqual(edit.rect,reopen(o).rect)
    assert.deepEqual(edit.shapes,W.describe(o,reg,m).shapes)
    for(const [i,d] of [edit.rect.w,edit.rect.h].entries()){
      if(f.unit){
        const box=edge.get(p.id),pitch=2*(i?kitY:kitX)
        near(d/pitch,f.unit*p.pixels[i])
        const visible=d/pitch*(box[i+2]-box[i])/p.pixels[i]
        assert(Math.abs(visible/(f.ink[i+2]-f.ink[i])-1)<=.02,p.id)
        const point=f.ink[i]+(f.ink[i+2]-f.ink[i])*p.pivot[i]
        near(edit.rect[i?'y':'x']+(point-f.origin[i])*pitch,i?o.y:o.x)
        if(i)assert(Math.abs(f.origin[i]+f.unit*box[3]-f.ink[3])<=1,p.id)
        continue
      }
      near(d*(f.bounds[i+2]-f.bounds[i])/f.pixels[i],2*(i?kitY:kitX)*(f.ink[i+2]-f.ink[i]))
    }
    const copy=D.recenter(edit,{x:520,y:668})
    for(const k of ['x','y','w','h'])near(reopen(copy).rect[k],edit.rect[k])
    near(reopen({...copy,scale:1.2}).rect.w,edit.rect.w*1.2)
    near(reopen({...o,scale:.8}).rect.w,p.width*.8)
  }
}
