// Called on the installed project's fully constructed registry.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {missingPlaces} from './frontier/charter/missing.mjs'
import {waysides} from './frontier/charter/wayside.mjs'
import {chart,xy} from './frontier/country.mjs'
import {page} from './project.mjs'
import {position} from './frontier/bearing.mjs'
import {apply,entry,matches,preflight} from './ledger.mjs'
import * as S from './frontier/explore.mjs'

export function auditSpurs(root){
  const {routes}=root
  const before=structuredClone(routes)
  for(const [id] of missingPlaces)delete before.sites[id]
  for(const [id] of waysides)delete before.sites[id]
  assert.equal(S.signature(before),S.sevenRoads)
  const shapes=new Set()
  let time=0
  for(const stop of waysides){
    const id=stop[0],[skill,value]=stop.at(-1)
    const site=routes.sites[id],p=xy(site)
    assert(site.hidden&&S.discoverable(site)&&chart(routes).at(p).rate)
    const m=page(root,site.map)
    const d=root.dialogues[m.objects.find(o=>o.id==='instrument').action.dialogue]
    assert.equal(m.site,id)
    assert(m.objects.some(o=>o.action?.regional))
    shapes.add(m.objects.map(o=>o.x+','+o.y).join('/'))
    const x=clerk(root)
    // Keep the deck closed for these path, fog and distance cases. Trip
    // interruptions and paid crossings have separate fixtures.
    const {s,r,api}=x
    r.at='city'
    const move=n=>S.advance({routes},r,s,n,api.time)
    assert(!r.known[id])
    const t=S.launchWalk(routes,r,s,p)
    move(t.minutes)
    assert.equal(S.arrive(routes,r,s.clockMin),id)
    assert(r.known[id]&&r.survey.seen[id])
    time+=t.minutes
    const back=S.launchWalk(routes,r,s,xy(routes.sites.city),'city')
    move(back.minutes)
    assert.equal(S.arrive(routes,r,s.clockMin),'city')
    time+=back.minutes
    S.checkSurvey({state:s,road:r},root)
    for(const bonus of [false,true]){
      const q=clerk(root,{maxHP:65,skills:{[skill]:value-(bonus?0:1)}})
      q.at(id,site.map)
      const session=q.session,rows=d.nodes[entry(session,d)].choices
      assert.equal(matches(session,rows[1].when),bonus)
      const opt=rows[Number(bonus)]
      assert(apply(session,opt.apply))
      assert.equal(entry(session,d),opt.next)
      assert(preflight(session,rows[1-Number(bonus)].apply))
    }
  }
  for(const dest of ['den','klamath','hills','navarro','city']){
    const {r,s}=clerk(root)
    r.at='reno';r.known.reno=true
    const leg=S.launchWalk(before,r,s,xy(before.sites[dest]))
    r.survey.walked=leg.done=Math.floor(leg.minutes*.44)
    s.clockMin+=leg.done
    const at=position(before,r)
    S.adoptSurvey(r,root)
    S.checkSurvey({road:r,state:s},root)
    assert.deepEqual(position(routes,r),at)
    assert(!leg.walk.pricedOn)
    assert(waysides.every(([id])=>!r.known[id]))
  }
  assert.equal(shapes.size,20)
  console.log('PASS',shapes.size,'paired cross-country approaches,',time,'minutes, both replies and no repeat. Five previous Charter legs keep exact position.')
}

import {meetings} from './frontier/charter/ways.mjs'
import {darkness} from './frontier/bearing.mjs'
import {point,center,distance} from './frontier/country.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {checkDeck} from './frontier/deck.mjs'

export function auditRings(root){
  const deck=root.encounters.filter(c=>c.near),land=chart(root.routes)
  assert.equal(deck.length,30)
  const spots=land.cells.map((c,i)=>c.rate&&point(center(i))&&center(i)).filter(Boolean)
  let actions=0,trials=0
  for(const [id,near,radius,,,,,,,line,,options] of meetings){
    const anchor=xy(root.routes.sites[near]),card=deck.find(d=>d.id===id)
    const d=root.dialogues['choice-'+id],m=page(root,card.map)
    assert(m.actors.some(a=>a.dialogue==='choice-'+id))
    assert.equal(d.nodes.start.text,line)
    assert.equal(card.radius,radius)
    assert.equal(card.near,near)
    const valid=spots.filter(p=>card.cross.includes(land.at(p).id)&&distance(p,anchor)<radius)
    const outside=spots.find(p=>card.cross.includes(land.at(p).id)&&distance(p,anchor)>radius)
    assert(valid.length&&outside,id)
    let met=false
    for(let j=0;j<4200&&!met;j++){
      trials++
      const s={story:{act1Outcome:'reformist'},clockMin:card.period==='night'?1020:300}
      const r=newRoad(113109+j)
      docket(r,s)
      S.chartParty(root.routes,r).walked=420
      s.clockMin+=420
      r.trip={done:420}
      const p=valid[j*73%valid.length]
      const draw=pt=>S.watchCall(root,structuredClone(r),s,pt,34)
      const call=draw(p)
      if(call?.id!==id)continue
      assert.deepEqual(draw(p),call)
      if(card.period)assert.equal(card.period,darkness(s.clockMin)?'night':'sun')
      assert.notEqual(draw(outside)?.id,id)
      r.events['passed-'+id]=true
      assert.notEqual(draw(p)?.id,id)
      met=true
    }
    assert(met,'Not drawn in region '+id)
    for(const [label,result,,award,gate,fight] of options){
      const row=d.nodes.start.choices.find(c=>c.label===label)
      const x=clerk(root,{maxHP:65,skills:gate?.skills,stats:gate?.not?{intelligence:1}:gate?.stats,bag:{...gate?.bag}})
      if(gate?.claimed)x.v.rewards[gate.claimed]=true
      Object.assign(x.f,gate?.flags)
      x.at('city',m.id)
      assert(matches(x.session,row.when),label)
      assert(apply(x.session,row.apply))
      assert.equal(x.f['stop-'+id],result)
      assert.equal(!!row.fight,!!fight)
      assert.equal(x.s.caps,250+(award.caps||0))
      assert(Number.isFinite(x.s.hp)&&x.s.hp>0)
      assert.equal(entry(x.session,d),'done')
      for(const response of d.nodes.start.choices.filter(c=>c.apply))assert(preflight(x.session,response.apply))
      if(id==='priority'){
        x.at('vault','wicket')
        const option=x.line('wicket-meter').choices.find(o=>o.label.includes('wheelchair'))
        assert.equal(!!option,result==='lift')
        if(option){
          const cash=x.s.caps
          assert(apply(x.session,option.apply))
          assert(x.f.inside&&x.f['v-meter']==='lift'&&!x.k.counterfoil)
          assert.equal(x.s.caps,cash)
        }
      }
      actions++
    }
  }
  const one=deck[0]
  for(const change of [{near:'town-on-a-hill'},{radius:-1},{radius:201},{cross:undefined}])
    assert.throws(()=>checkDeck({...root,encounters:[{...one,...change}]}))
  console.log('PASS regional encounters',deck.length,'in',trials,'watch rolls. All replies',actions,'and one-shot locks. Four bad region records rejected.')
}

import {roadGate} from './frontier/arrival.mjs'
import {course} from './frontier/bearing.mjs'
import * as W from './world.mjs'
import {posts} from './frontier/charter/landings.mjs'
import {roadCell} from './session.mjs'

export function auditEntrances(root,reg){
  const {routes}=root
  const arrivals=new Set(),grid=chart(routes)
  let bearings=0
  for(const [to,key] of Object.entries(posts)){
    const home=page(root,key),lanes=home.exits.filter(e=>e.arrivalSide)
    const goal=xy(routes.sites[to])
    const reached=new Set()
    assert.equal(lanes.length,2)
    for(const mode of ['freight','foot'])assert(!roadGate(routes,{to,mode},home))
    for(let a=0;a<24;a++){
      const origin=goal.map((s,i)=>s+Math.round(33*Math.cos(a*Math.PI/12-i*Math.PI/2)))
      if(!point(origin)||!grid.at(origin).rate)continue
      const began=5040+a*30
      const {minutes}=course(routes,origin,goal,began)
      const travel={to,began,minutes,walk:{goal,origin},done:minutes-1}
      assert(!roadGate(routes,travel,home))
      travel.done++
      const gate=roadGate(routes,travel,home)
      if(!gate)continue
      const street=page(root,gate.via)
      assert(street&&!street.district&&street.site===to&&street.vergeOf===home.id,gate.via)
      const scene=W.compile(street,reg),enter=roadCell(scene,street.spawn,W.occupancy(scene,street.actors))
      assert(enter&&enter===scene.start&&scene.islands.length===0)
      const step=street.objects.find(o=>o.id==='step')
      const back=street.exits.find(e=>e.to===key)
      assert(step?.action&&back&&!back.when)
      assert(W.paths(enter).cost.get(scene.byHex.get(back.cell.join(',')))>3)
      if(!reached.has(gate.via)){
        const x=clerk(root)
        x.at(to,gate.via)
        assert(apply(x.session,step.action.apply))
        assert(preflight(x.session,step.action.apply))
      }
      bearings++
      reached.add(gate.via)
      arrivals.add(gate.via)
    }
    assert.deepEqual([...reached].sort(),lanes.map(r=>r.to).sort(),key)
  }
  console.log('PASS',arrivals.size,'exterior roads,',bearings,'landings, return paths, working features, no paid trip diverted.')
}

export function auditDepartures(root,reg){
  const {routes}=root
  const before=structuredClone(routes)
  for(const [id] of missingPlaces)delete before.sites[id]
  assert.equal(S.signature(before),S.spurRoads)
  let rooms=0
  for(const [site,title,x,y] of missingPlaces){
    const at=[x,y],pin=routes.sites[site],m=page(root,pin.map)
    assert.equal(pin.title,title)
    assert(pin.hidden&&pin.find&&!m.actors.length&&m.objects.some(o=>o.action?.regional))
    assert(!routes.links.some(l=>l.a===site||l.b===site))
    const scene=W.compile(m,reg)
    const n=new Set(scene.roofs.map(r=>r.group)).size
    assert(n>=3&&!scene.islands.length,site)
    rooms+=n
    const {s,r,api}=clerk(root)
    r.at='city'
    const t=S.launchWalk(before,r,s,at)
    const mid=Math.floor(t.minutes*.48)
    S.advance({routes:before},r,s,mid,api.time)
    const where=position(before,r)
    S.adoptSurvey(r,root)
    assert(!r.known[site])
    S.checkSurvey({state:s,road:r},root)
    assert.deepEqual(position(routes,r),where)
    S.advance({routes},r,s,t.minutes-mid,api.time)
    assert.equal(S.arrive(routes,r,s.clockMin),site)
    assert(r.known[site]&&r.survey.seen[site])
    const back=S.launchWalk(routes,r,s,xy(routes.sites.city))
    S.advance({routes},r,s,back.minutes,api.time)
    assert.equal(S.arrive(routes,r,s.clockMin),'city')
    assert(r.survey.seen[site])
    const find=id=>root.dialogues[m.objects.find(o=>o.action?.dialogue===id+'-'+site).action.dialogue]
    const learn=find('trace'),work=find('leave')
    for(const look of [false,true]){
      const q=clerk(root)
      q.at(site,m.id)
      assert(!matches(q.session,work.nodes.start.choices[1].when))
      if(look)assert(apply(q.session,learn.nodes.start.choices[0].apply))
      const action=work.nodes.start.choices[Number(look)]
      assert(matches(q.session,action.when)&&apply(q.session,action.apply))
      assert.equal(entry(q.session,work),look?'together':'alone')
      assert(preflight(q.session,work.nodes.start.choices[1-Number(look)].apply))
      assert.equal(m.objects.filter(o=>o.effectFlag&&W.visiblePiece(o,q.f)).length,1)
    }
  }
  assert.equal(missingPlaces.length,6)
  console.log('PASS six walk-up settlements,',rooms,'roof groups, two solutions apiece, previous survey through return')
}
