import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {visits,nextCamp,camp} from './frontier/charter/fireside.mjs'
import {aboard} from './frontier/charter/march.mjs'
const prepare={
  ravine:x=>x.t.joraFreed=true,
  battery:x=>{x.s.bag.connarHolotape=1;x.t.connarLastStandLooted=x.t.kessHeardTape=true},
  supper:x=>{x.at('redding','siding');x.f.weighed=true},
  cartridge:x=>x.f['m-voted']=true,
  hinges:x=>{x.f['bh-delivered']=x.f['latch-road']=true},
  point:x=>x.f['vern-wire']='clear',
  penny:x=>x.f['paid-buzzer']='camp',
  truck:x=>{x.f.grilles=true;x.s.bag.huntingRifle=1},
  wind:x=>x.f['mort-save']='wax',
  orchard:x=>{x.f['wash-bill']=true;x.f['mort-save']='land'},
  cups:x=>x.at('navarro','gas-stop'),
  ditch:x=>{x.f['m-lease']='hidden';x.s.bag.iguanaOnAStick=1}
}
function assemble(row){
  const x=clerk(),{s,t,f,api}=x
  x.at('gecko','harp')
  t.train={reserve:{},rooms:{},gone:{}}
  for(const id of [row.a,row.b]){
    if(id==='buzzer'||id==='latch'){
      t[id+'_joined']=true
      continue
    }
    t.train.reserve[id]={id,hp:12,maxHP:13,playerGiven:{},bag:{}}
  }
  let got=null
  api.warn=message=>{throw Error(message)}
  api.canRest=()=>true
  api.show=(title,heading,copy,options)=>{got=options}
  api.hide=()=>{}
  assert(!nextCamp(x))
  prepare[row.id](x)
  assert.equal(nextCamp(x)?.id,row.id)
  t.train.rooms[row.a]='towels'
  assert(!nextCamp(x),'Someone in a different room '+row.id)
  delete t.train.rooms[row.a]
  x.d[row.a]=true
  assert(!nextCamp(x),'Dead participant '+row.id)
  delete x.d[row.a]
  x.act=i=>{
    const tick=s.clockMin,option=row.work(x)[i].flag
    camp(x,()=>{got=null})
    assert.equal(got.length,2,row.id)
    got[i][1]()
    assert.equal(got.length,1)
    got[0][1]()
    assert.equal(s.clockMin,tick)
    assert.equal(got,null)
    assert.equal(f['night-'+row.id],option)
    assert(!nextCamp(x),'Repeat '+row.id)
  }
  return x
}
for(const row of visits)for(const i of [1,0]){
  const x=assemble(row)
  x.act(i)
  if(row.id==='supper')assert.equal(x.line('r-safe').choices.some(a=>a.label.includes('hatch')),!i)
  if(row.id==='orchard')assert.equal(!!aboard(x.s,'g-mort'),!i)
  if(row.id==='ravine')assert.equal(!!x.e.scout,!i)
  if(row.id==='truck')assert.equal(x.s.bag.huntingRifle||0,i)
  if(row.id==='ditch')assert.equal(x.s.bag.iguanaOnAStick||0,i)
  if(row.id==='point')assert.equal(!!x.f['no-dance'],!!i)
}
console.log('PASS',visits.length,'authored pairs, both decisions, no premature, remote, dead or repeated exchanges, no clock change.')

const conditions=[
 ['bex','chiefServant',true,'names'],['kess','chiefServant',true,'names'],
 ['bex','trixBetrayed',true,'yard'],['jora','dellaLeft',true,'beans'],
 ['vern','vern_departed',true,'compass'],['g-mort','mort_departed',true,'orchard'],
 ...['kess','jora','latch'].flatMap(id=>[[id,'dornResolved','soldJora','sale'],[id,'soldHands',true,'sale']]),
 ...['kess','jora'].map(id=>[id,'settlement','chief','director'])
]
const {release,barred}=await import('./frontier/charter/march.mjs')
for(const [id,key,value,reason] of conditions){
  for(const wait of ['hand','wait','loft']){
    const x=clerk(),{t,s,f,api}=x
    x.at('gecko','return')
    const chair={id,hp:12,maxHP:20,playerGiven:{beer:1},bag:{beer:1}}
    api.partWays=()=>{s.companion=null}
    t.marchOrder=[id]
    t.train={reserve:{},rooms:{},gone:{}}
    const lodging=wait==='loft'||id==='latch'
    if(lodging){
      if(id==='latch')t.latch_joined=true
      else t.train.reserve[id]=chair
      if(wait!=='hand')t.train.rooms[id]='harp'
    }else{
      if(wait==='wait')chair.waitingZone='mapper-harp'
      s.companion=chair
    }
    t[key]=value
    assert.equal(barred(s,id),reason)
    x.at('gecko','return')
    if(wait!=='hand')assert(!t.train.gone[id],'Lost from another post')
    x.at('gecko','harp')
    assert.equal(t.train.gone[id],reason,id+' / '+reason+' / '+wait)
    assert(!s.companion&&!aboard(s,id)&&!t.train.reserve[id])
    release(x,id,reason)
    if(wait==='loft'&&id!=='latch')assert.equal(s.bag.beer,1)
  }
}
console.log('PASS',conditions.length,'refusal or departure reasons, repeated at point, next reunion, and lodged. No second pack refund.')
