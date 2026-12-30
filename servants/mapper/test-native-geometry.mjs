// node test-native-geometry.mjs /path/to/private/kit
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import {stamps,printDefaults} from './drafting.mjs'
import {views} from './native-views.mjs'
import {nativeSeat,nativeView} from './native-geometry.mjs'
import {kitX,kitY} from './survey/grid.mjs'

const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b)
const ids=new Set()
for(const row of views){
  const [id,source,orientation,rgbaSHA256,pixels,pivot,subject,origin,unit]=row
  assert(!ids.has(id))
  ids.add(id)
  const p={id,orientation,rgbaSHA256,pixels,pivot,layer:'props'}
  const f=nativeView(p)
  assert.equal(f.source,source)
  assert(!nativeView({...p,pixels:pixels.map(n=>n*2)}))
  assert(!nativeView({...p,rgbaSHA256:'stale'}))
  assert(!nativeView({...p,orientation:'other'}))
  assert(!nativeView({...p,loop:'moving'}))
  for(const [key,{offset,scale}] of f.seats){
    const [map,id]=key.split('/')
    const o={id,scale,offset}
    assert.equal(nativeSeat(p,o,{id:map}).frame,f)
    assert(!nativeSeat(p,{...o,scale:scale+.1},{id:map}))
    assert(!nativeSeat(p,{...o,offset:[1,222]},{id:map}))
    assert(!nativeSeat(p,{...o,worldFrame:true},{id:map}))
  }
  for(let i=0;i<2;i++){
    const span=i?f.h:f.w
    near(span,2*(i?kitY:kitX)*pixels[i]*unit)
    if(id!=='orchard')near(f.pivot[i]*pixels[i]*unit+origin[i],
      subject[i]+(subject[i+2]-subject[i])*pivot[i])
  }
}
assert(ids.has('field-bed')&&ids.has('card-table')&&ids.has('tyre'))
if(process.argv[2]){
  const read=k=>JSON.parse(readFileSync(join(process.argv[2],k+'.json')))
  const catalog=read('catalog')
  const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(read('survey/pieces'))})
  let n=0
  for(const id of ids){
    const p=reg.get(id),f=nativeView(p)
    assert(f,'Stale approved identity '+id)
    if(!f.loose)continue
    const m=W.blank(reg)
    stamps(m,reg,p,[{x:700,y:520}],{})
    const o=m.objects.at(-1)
    assert(o.designPrint)
    const edit=W.describePlacement(o,reg,m)
    const preview=W.describePlacement({x:o.x,y:o.y,proto:id,...printDefaults(p)},reg,m)
    assert.deepEqual(edit.rect,preview.rect,id)
    assert.equal(edit.registration,'native subject',id)
    assert.deepEqual(edit.rect,W.compilePlay(W.validate(JSON.parse(JSON.stringify(m)),reg),reg).ids.get(o.id).rect,id)
    assert.deepEqual(edit.shapes,W.describePlacement({...o,designPrint:undefined},reg,m).shapes)
    near(edit.rect.w,f.w)
    near(edit.rect.h,f.h)
    n++
  }
  assert(n>0)
  console.log('Native views',ids.size,'new loose placements reopened',n)
}
