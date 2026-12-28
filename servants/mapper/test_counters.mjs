import assert from 'node:assert/strict'
import {chances,lift} from './frontier/charter/palming.mjs'
import {clerk} from './charter_driver.mjs'
import {neighbors,validReports} from './social.mjs'
import {destination} from './zone.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'

export function auditCounters(root,reg){
  assert.equal(new Set(chances.map(c=>c.owner)).size,30)
  const sites=new Set()
  let paid=0
  for(const c of chances){
    const m=X.page(root,c.map),scene=W.compile(X.unlocked(m),reg)
    sites.add(m.site||'wells')
    const p=scene.ids.get(c.prop)
    assert.equal(p.o.action.skill,'steal')
    assert.equal(p.o.action.dialogue,c.id)
    const aim=destination(p),hero=W.approach(scene,aim)
    assert(hero)
    const resident=m.actors.find(a=>a.id===c.owner)
    assert(Math.hypot((resident.x-p.o.x)/67,(resident.y-p.o.y)/39)<6,c.owner)
    for(const mode of ['cash','crime','wall','blind','asleep','fallen','absent','empty','reach','guard','hostile']){
      const x=clerk(root,{merchants:{},sneak:true})
      const {s,v,session,api}=x
      x.at(m.site,c.map)
      const shop=s.merchants['stall-'+c.owner]=structuredClone(resident.shop)
      const take=c.take,money=typeof take==='number'
      const left=()=>money?shop.caps:shop.bag[take]||0
      const gain=()=>money?s.caps:s.bag[take]||0
      const quantity=money?take:1
      assert(left()>=quantity)
      const live={...resident,isNpc:true,hp:40,blind:mode==='blind',resting:mode==='asleep',weapon:mode==='guard'?'pistol':null,
        brawler:false,dead:mode==='fallen',hostile:mode==='hostile',name:resident.name}
      let karma=0,rolls=0,fights=0
      Object.assign(api,{actor:id=>id===c.owner?live:null,present:()=>mode==='absent'?[]:[live],player:hero,
        battle:()=>false,hide(){},distance:()=>4,karma:n=>karma+=n,say:()=>{},sound:()=>{},fight:()=>fights++,
        skillRoll:(skill,mod)=>{rolls++;assert.equal(skill,'steal');assert(Number.isFinite(mod));return {ok:mode==='cash'}}})
      Object.assign(session,neighbors(session))
      session.area={}
      session.zone={mapper:{scene,closeTo:()=>mode!=='reach',trace:()=>mode==='wall'},zoneProps:{['part-'+c.prop]:{subject:c.prop,goal:aim}}}
      if(mode==='empty'){
        if(money)shop.caps=quantity-1
        else delete shop.bag[take]
      }
      const pre=left(),bag=gain()
      const choices=session.charterLine(c.id,'start',p.o).choices
      const attempt=choices.find(a=>a.exchange)?.exchange
      if(['empty','absent','fallen','hostile'].includes(mode))assert(!attempt)
      else assert(attempt,c.id)
      const ok=lift(x,c)
      assert.equal(ok,mode==='cash')
      if(ok)paid++
      assert(!lift(x,c))
      assert.equal(left(),pre-(ok?quantity:0))
      assert.equal(gain(),bag+(ok?quantity:0))
      assert.equal(rolls,['absent','reach','empty','fallen','hostile'].includes(mode)?0:1)
      assert.equal(fights,mode==='guard'?1:0)
      const alarm=['guard','crime'].includes(mode)
      assert.equal(karma,alarm?-1:0)
      assert.equal(v.flags[c.id],ok?'taken':alarm?'caught':rolls?'fumbled':undefined)
      assert(validReports(session.area.reports,m,s.clockMin))
      assert.equal(!!session.area.reports?.[c.owner],alarm)
      if(alarm){
        assert(session.account(resident).includes('hands'))
        assert.equal(session.area.reports[c.owner].shut,s.clockMin+120)
        assert.equal(v.standing[live.faction],-1)
      }
    }
  }
  console.log('PASS counter theft',paid,'shops',sites.size,'sites · conservation, blocked sight, guard, failed reach, absent/dead and sold out')
}
