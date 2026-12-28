// Called on the installed project's fully constructed registry.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {waysides} from './frontier/charter/wayside.mjs'
import {chart,xy} from './frontier/country.mjs'
import {page} from './project.mjs'
import {position} from './frontier/bearing.mjs'
import {apply,entry,matches,preflight} from './ledger.mjs'
import * as S from './frontier/explore.mjs'

export function auditSpurs(root){
  const {routes}=root
  const before=structuredClone(routes)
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
