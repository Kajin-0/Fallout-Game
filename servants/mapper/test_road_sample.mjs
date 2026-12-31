// Stream aggregate results only. Same ordered edges and dice before and after.
// Run with the private kit directory. This file is never imported by the game.
import {readdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book} from './frontier/roads.mjs'
import {roadCard,registerTraffic,families} from './frontier/range.mjs'
import {deal} from './frontier/deck.mjs'
const dir=process.argv[2],file=readdirSync(dir).find(f=>/^charter-[a-f0-9]{64}\.json$/.test(f))
const root=JSON.parse(readFileSync(dir+'/'+file))
const {routes,encounters:deck}=root
const mobs=new Map(deck.map(c=>[c.id,root.maps.find(m=>m.id===c.map).actors.filter(a=>a.ai==='hostile'||a.hostile)]))
const live=!process.argv.includes('--legacy')
if(live)registerTraffic(routes)
// Ignore notice only. Compare the complete fare, clock, approach and
// encounter identity in order, including A06 field company and quiet legs.
const ledger=createHash('sha256')
const groups={},first={},visits={}
const fresh=()=>({legs:0,minutes:0,risk:0,opportunities:0,danger:0,opposition:0,direct:0,crossfire:0,requiredDirect:0,optional:0,compulsoryEntry:0,armed:0,xp:0,caps:0,quietRun:0,maxQuiet:0})
for(const e of routes.links)for(const reverse of [false,true])for(const night of [false,true])for(const depleted of [false,true])for(const scout of [false,true])for(let i=0;i<500;i++){
  const seed=227400+i,s={story:{act1Outcome:'scandal'},caps:200,clockMin:night?1260:510}
  const r=newRoad(seed)
  docket(r,s)
  const [from,to]=reverse?[e.b,e.a]:[e.a,e.b]
  r.at=from;r.known[to]=true
  if(depleted)for(const c of deck)r.events['passed-'+c.id]=true
  const mode=i%5?'foot':'freight'
  const q=book(routes,r,s,to,mode,(t,r,s)=>deal(deck,t,r,s,scout?70:15,live))
  ledger.update(JSON.stringify(q,(k,v)=>['bypass','detection'].includes(k)?undefined:v)+'\n')
  assert(q.calls.filter(c=>!c.family).length<=1)
  assert(q.calls.slice(1).every((c,i)=>c.family&&c.due>=q.calls[i].due+840))
  // Report first-contact incidence per leg. The ledger includes later watches.
  const c=q.calls[0],card=c&&roadCard(root,c),actors=mobs.get(c?.id)||card?.cast.map(([a])=>a).filter(a=>a.ai==='hostile'||a.opposed)||[]
  if(c){
    if(c.family==="talons")assert(["reno/depot","depot/reno","reno/vault","vault/reno"].includes(from+"/"+to))
    const id=c.family||c.id
    visits[id]=(visits[id]||0)+1
    first[[from,to,night,depleted,scout,mode,id,c.variant].join('/')]??=seed
  }
  for(const label of ['all',depleted?'depleted':'fresh',(depleted?'empty':'full')+'-'+(scout?'high':'low')+'-'+mode,e.kind+(night?'-night':'-day'),from+'-'+to]){
    const g=groups[label]??=fresh()
    g.legs++;g.minutes+=q.minutes;g.risk+=q.risk
    if(!c){g.maxQuiet=Math.max(g.maxQuiet,++g.quietRun);continue}
    g.quietRun=0;g.opportunities++
    if(card?.danger)g.danger++
    if(actors.length){
      g.opposition++
      if(card.cast?.some(([a])=>a.opposed))g.crossfire++
      else{g.direct++;if(!c.bypass)g.requiredDirect++}
    }
    if(c.bypass)g.optional++
    else g.compulsoryEntry++
    for(const a of actors){g.armed+=+!!a.weapon;g.xp+=a.xp||0;g.caps+=a.caps||0}
  }
}
if(live){
  const offered=new Set(Object.keys(first).map(k=>k.split('/').slice(-2).join('/')))
  assert.equal(families.length,27)
  for(const f of families)for(const v of f.variants)assert(offered.has(f.id+'/'+v.variant),v.id)
}
console.log(JSON.stringify({total:deck.length,ordinary:deck.filter(x=>!x.cross).length,ledger:ledger.digest('hex'),groups,visits,first}))
