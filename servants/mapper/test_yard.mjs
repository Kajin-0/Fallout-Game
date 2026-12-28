import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {toll,summons,toYard} from './frontier/charter/yard.mjs'
import {DAY} from './frontier/almanac.mjs'

function assay(x,absent=false){
  const {at,click,v,f,d}=x
  at('redding','platform')
  if(!absent){
    click('ladle','Who’s asking','Take the ladle','shorter measure','second bowl','Serve out','Look for')
    assert(f['paz-fed']&&f['ivy-fed']&&f['fen-turn']==='second')
  }else Object.assign(d,{cassidy:true,vern:true,'r-bee':true,halpern:true})
  click(absent?'r-tins':'vern','Trace the missing','Take it')
  click(absent?'r-weigh':'cassidy','Lever the pan','Leave')
  assert.equal(!!x.e.cass,!absent)
  at('redding','siding')
  click('r-safe','sit on','look for')
  at('redding','bullion')
  click('r-truck','Crawl under')
  at('redding','jack')
  if(!absent)click('halpern','Wind the chain','Leave')
  click('r-tap','Raise the empty','Seat the cylinder','Leave')
  assert.equal(v.tokens['map-three'],1)
  assert.equal(f.truck,'rescued')
}
for(const third of ['gecko','modoc','redding']){
  const x=clerk()
  const {f,at,click,r,s,v,e,api}=x
  if(third!=='gecko')f['g-letter']=true
  if(third!=='modoc')f['m-dawn']=true
  assay(x)
  if(third!=='redding'){
    assert(!e.yardDue)
    const key=third==='gecko'?'g-letter':'m-dawn'
    at(third,third==='gecko'?'sector':'barn')
    f[key]=true
    summons(x,{[key]:true})
  }
  const travel=toYard(x.root.routes,third,{cass:true})
  assert.equal(e.yardDue,s.clockMin+travel+DAY)
  api.time(travel)
  at('redding','condemned')
  click('yard-board','Take the ladder','Cross to','children down','Sever','Back to')
  assert.equal(f['yard-result'],'cut')
  assert.equal(f['yard-turn'],4)
  assert(f['burn-0']&&f['burn-1']&&!f['burn-2']&&!f['burn-3'])
  assert.deepEqual(s.story.rehearsal_names,{fen:'aboard',ivy:'aboard',paz:'aboard'})
  const minute=s.clockMin
  at('redding','siding')
  click('rail-wash','Run the wheelbarrow','last walk','get out','both drivers','Leave')
  assert(f['second-meeting']==='hands'&&v.tokens.axle)
  assert.equal(x.advances.reduce((a,b)=>a+b),4*DAY+travel)
  api.time(DAY)
  toll(r,s,v,api.time)
  assert.equal(s.clockMin,minute+DAY)
  assert.equal(v.journal.gold.ending,'cut')
}
console.log('PASS Third cradles in three towns. One summons and one half-day debit, two fires, independent count.')
for(const way of ['late','abandoned','surrender','key','timer','shoot','avoid']){
  const x=clerk(),{at,d,api,s,v,r,e,click,f}=x
  Object.assign(f,{'m-dawn':true,'g-letter':true})
  assay(x,true)
  if(way==='late')api.time(DAY)
  const before=s.clockMin
  at('redding','condemned')
  if(way==='abandoned'){
    click('yard-board','Take the ladder','Drop behind')
    at('redding','siding')
  }else if(way!=='late'){
    if(way==='key'||way==='timer'){
      d.ladle=true
      if(way==='key'){
        at('redding','platform')
        click('r-pot','Unhook')
        at('redding','condemned')
      }else d['condemned-yardmaster']=true
      click('yard-board','Open both','Drop behind')
    }else {
      if(way==='surrender')f['beatrice-held']=true
      if(way==='shoot')d.ladle=true
      click('yard-board','Take the ladder','Drop behind')
    }
    click('yard-lead','Drop behind','Drop behind','Carry the last','Back to')
    assert.equal(f['yard-result'],'endured')
    at('redding','siding')
    const line=x.line('r-stretcher').text
    if(way==='surrender')assert(line.includes('bars'))
    if(d.ladle)assert(line.includes('empty stretcher'))
    if(way==='avoid')assert(x.line('rail-wash').text.includes('poster'))
  }
  if(way==='late'||way==='abandoned'){
    assert.equal(f['yard-result'],'missed')
    assert(v.journal.gold.state==='failed'&&!f['wash-present'])
  }
  assert.equal(s.clockMin,before+720)
  assert(e.yardClosed&&r.known.reno)
  at('reno','reno')
  assert(f['yard-departed']&&!f['wash-present'])
}
console.log('PASS Public alternatives without Cass, Vern, assay clerk or Bess. Deadline, abandonment, custody, key, timer, death and first meeting after the yard.')
