// No distributed pixels. Feed the real FX03 clock and both selectors with
// synthetic strips. The private build also checks all decoded exposures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {originalCast,facing} from './sheets.mjs'
import {restoredCast} from './restored.mjs'

const directions=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]]
const source=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
const clock=source.slice(source.indexOf('function impactReactions()'),source.indexOf('// FX02. The action'))
const strips={Idle:4,Hit:2,RearHit:2,Down:1,DownFront:1,Rise:15,RiseFront:11}
const clips=Object.fromEntries(Object.entries(strips).map(([name,n])=>
  [name,[0,n,null,Array.from({length:6*n},()=>[0,0,0,4,4,-2,3])]]))
const body={clips,pages:['strip']}
const banks={SuperMutant:[]}
for(const [name,count,keys] of [['DropChest',19],['DropBack',31],['StandChest',63,11],['StandBack',53,15]]){
  const frames=facing.map((_,d)=>Array.from({length:count},(_,i)=>[i,d,1,1,-2,3]))
  const times=keys?frames[0].map((_,i)=>i*keys/count):undefined
  banks.SuperMutant.push({name,page:name,group:'Body',sid:109,width:64,height:6,frames,keys,times})
}
const actor={skin:'SuperMutant',isNpc:true}
const image=name=>({naturalWidth:64,naturalHeight:6,name})
test('a missing or invalid page leaves its whole side on the registered fallback',async()=>{
  for(const broken of banks.SuperMutant){
    const view=restoredCast(banks,async name=>name===broken.name?{}:image(name))
    ;(await view.prepare([actor]))()
    const side=broken.name.endsWith('Back')?'Chest':'Back'
    assert.deepEqual(view.active().sort(),['Drop','Stand'].map(n=>'SuperMutant/Body/'+n+side))
  }
})

test('both sides of the 109 reaction, signed pins, action boundaries and death precedence',async t=>{
  const combat={active:true}
  const sheet=originalCast({SuperMutant:{id:109}},
    {height:()=>124,action:()=>combat.action,reduced:()=>false,time:()=>0})
  const env={window:null,player:{},sheetCast:sheet,state:{combat},reduced:false,HEX_DX:84,HEX_DY:32,
    rocketCell:t=>t.cell,activeNearest:(x,y)=>({x,y}),syncNpcVisual(){},
    toward:(x,y)=>directions.findIndex(([a,b])=>a===x&&b===y)}
  env.window=env
  vm.runInNewContext(clock,env)
  const motion=env.impactMotion
  const view=restoredCast(banks,async name=>image(name))
  for(const [k,value] of Object.entries({
    fetch:async()=>({ok:true,json:()=>({id:109,order:facing,groups:{Body:body}})}),
    Image:class {async decode(){}}, impactMotion:motion,restoredCast:view
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,k)
    t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]})
    globalThis[k]=value
  }
  await sheet.prepare([actor])
  ;(await view.prepare([actor]))()
  let seen,timelines=0,paid=0
  const ctx={drawImage:(im,...args)=>{seen=[im.name,...args]}}
  function draw(v,name,key){
    seen=null
    assert.ok(sheet.draw(v,10,10,ctx))
    if(!name)return assert.equal(seen[0],undefined)
    assert.deepEqual(seen,[name,key,v.dir,1,1,12,7,1,1])
  }
  for(const front of [true,false])for(let d=0;d<6;d++){
    const side=front?'Chest':'Back',drop='Drop'+side,rise='Stand'+side
    const last=front?18:30,span=front?1.1:1.5,n=front?63:53
    const [x,y]=directions[(d+(front?0:3))%6]
    for(const hz of [60,30,15])for(const dist of [0,1,2,6]){
      const v={...actor,dir:d,x:0,y:0,cell:{x:0,y:0}}
      const steps=dist===2&&y?4:dist
      const to={x:x*steps,y:y*steps}
      combat.action={kind:'wait'}
      motion.begin(combat.action,v,{x:-x,y:-y},dist?to:null)
      motion.commit()
      const travel=steps*(y?.4:.8),floor=Math.max(last/30,travel)
      let tick=0
      while(motion.busy()){
        assert.ok(tick<500)
        const age=tick/hz,r=motion.sample(v)
        assert.equal(r.front,front)
        assert.ok(Math.abs(r.travel-travel)<1e-8)
        if(age+1e-7<floor)draw(v,drop,Math.min(last,Math.floor(age*30+1e-7)))
        else draw(v,rise,Math.floor((age-floor)*n/span+1e-7))
        motion.tick(1/hz)
        tick++
      }
      assert.equal(tick,Math.ceil((floor+span)*hz-1e-7))
      assert.ok(v.x===to.x && v.y===to.y)
      timelines++
    }
    const v={...actor,prone:true,faceDown:front,dir:d,downDir:d}
    combat.action=null
    draw(v,drop,last)
    if(!front){
      // A tick on a native boundary can arrive just to either side of it.
      for(const count of [45,46])for(let i=0;i<count;i++){
        const time=Math.max(0,i/30-(count===46?1e-12:0))
        combat.action={kind:'npcStand',t:time,span:motion.riseTime(v,1),attacker:v}
        assert.equal(combat.action.span,1.5)
        draw(v,rise,Math.min(n-1,Math.floor(i*n/45)))
        paid++
      }
    }
    combat.action=null
    for(const flag of ['dead','death','terminalPose'])draw({...v,[flag]:true})
    draw({...v,prone:false})
  }
  assert.equal(timelines,144)
  assert.equal(paid,546)
})
