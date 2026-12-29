import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roadPages,contactKey} from './road_models.mjs'

const dog={skin:'Dog',roadDog:true}
const atk={attacker:dog,kind:'npcPunch',t:.32,wind:.32,span:.58}
const bank={
  actor:104,order:'NE E SE SW W NW',pages:['bite'],
  clips:{bite:{block:5,contact:5,unit:1,keys:Array.from({length:11},(_,i)=>
    Array.from({length:6},(_,d)=>[[0,i*10,d*10,9,9,5,7],[0,111,0,5,5,1,2]]))}}
}
const image={naturalWidth:120,naturalHeight:70}
test('road bite follows the real windup and direction and paints its own shadow once',async()=>{
  const pages=roadPages({Dog:bank},async()=>image)
  const out=[],g={drawImage:(...args)=>out.push(args)}
  const draw=()=>pages.draw(dog,'bite',0,1,50,50,g,atk)
  const enter=await pages.prepare([dog])
  assert.equal(draw(),false)
  enter()
  for (let d=0;d<6;d++) {
    dog.dir=d
    assert.ok(draw())
    assert.equal(out.length,2)
    assert.equal(out.shift()[1],111)
    assert.deepEqual(out.shift().slice(1,7),[50,d*10,9,9,45,43])
  }
  const leave=await pages.prepare([])
  assert.ok(draw())
  leave()
  assert.equal(draw(),false)
  assert.equal(pages.stats().bytes,0)
  for(const wind of [.03,.26,.4]){
    assert.deepEqual([0,wind-.001,wind,atk.span].map(t=>contactKey({...atk,t,wind},11,5)),[0,4,5,10])
  }
})
test('no remap across actors, incomplete directions, missing pages or other actions',async()=>{
  let requests=0
  const crew=[{skin:'Dog'},{skin:'FireGecko'},{skin:'GoldenGecko'}]
  const a=roadPages({Dog:bank},async()=>{requests++;return image})
  ;(await a.prepare(crew))()
  assert.equal(requests,0)
  ;(await a.prepare([dog]))()
  for(const t of crew)assert.equal(a.draw(t,'bite',0,1,0,0,null,{...atk,attacker:t}),false)
  assert.equal(a.draw(dog,'bite',0,1,0,0,null,{...atk,kind:'npcMove'}),false)
  for(const def of [null,{...bank,actor:105},{...bank,order:'reversed'},bank]){
    const p=roadPages({Dog:def},async()=>{throw Error('missing')})
    ;(await p.prepare([dog]))()
    assert.equal(p.stats().pages,0)
  }
  const bad=roadPages({Dog:bank},async()=>({...image,naturalHeight:58}))
  ;(await bad.prepare([dog]))()
  assert.equal(bad.stats().pages,0)
})

test('map descriptors load before the engine assigns roadDog, pets still use their own art',async()=>{
  let loads=0
  const pages=roadPages({Dog:bank},async()=>{loads++;return image})
  const pet={skin:'Dog'}
  ;(await pages.prepare([pet],true))()
  assert.deepEqual(pages.stats().clips,['bite'])
  assert.equal(pages.draw(pet,'bite',0,1,0,0,null,{...atk,attacker:pet}),false)
  ;(await pages.prepare([]))()
  ;(await pages.prepare([dog]))()
  assert.equal(loads,1)
})

test('one missing gecko page demotes only its actions until the next committed landing',async()=>{
  const gecko={skin:'Gecko',dir:3}
  const row=(block,n,p)=>({block,unit:1,keys:Array.from({length:n},()=>
    Array.from({length:6},()=>[[p,0,0,4,4,1,2],[p,6,0,5,5,0,0]]))})
  const Gecko={actor:115,order:bank.order,pages:['body','recoil'],
    clips:{idle:row(0,16,0),rear:row(6,8,1)}}
  let lost=true
  const pages=roadPages({Gecko},async file=>{
    if(lost&&file==='recoil')throw Error('absent')
    return image
  })
  const painted=[]
  const draw=name=>pages.draw(gecko,name,0,1,0,0,{drawImage:page=>painted.push(page)})
  ;(await pages.prepare([gecko]))()
  assert.ok(draw('idle'))
  assert.equal(draw('rear'),false)
  lost=false
  const commit=await pages.prepare([gecko])
  assert.equal(draw('rear'),false)
  assert.equal(painted.length,2)
  commit()
  assert.ok(draw('rear'))
  assert.equal(painted.length,4)
  assert.deepEqual(pages.stats().clips,['idle','rear'])
})

test('adjacent casts can retain one large page without retaining a partial pose',async()=>{
  const row=(block,n,p)=>({block,unit:1,keys:Array.from({length:n},()=>
    Array.from({length:6},()=>[[p,0,0,4,4,1,2],[p,6,0,5,5,0,0]]))})
  const Gecko={actor:115,order:bank.order,pages:['small','large'],
    clips:{idle:row(0,16,0),rear:row(6,8,1)}}
  const requests=[],gecko={skin:'Gecko',dir:1}
  const p=roadPages({Dog:bank,Gecko},async src=>{
    requests.push(src)
    return {naturalWidth:4096,naturalHeight:{small:2048,large:3072,bite:3072}[src]}
  })
  ;(await p.prepare([gecko]))()
  const cancelled=await p.prepare([gecko])
  ;(await p.prepare([dog]))()
  assert.equal(p.stats().residentBytes,96*1024*1024)
  assert.deepEqual(p.stats().clips,['bite'])
  const land=await p.prepare([gecko])
  assert.deepEqual(requests,['small','large','bite','small'])
  assert.deepEqual(p.stats().clips,['bite'])
  land()
  assert.equal(p.stats().residentBytes,80*1024*1024)
  assert.deepEqual(p.stats().clips,['idle','rear'])
  assert.equal(typeof cancelled,'function')
})
