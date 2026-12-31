// Candidate tickets through the real newRoad / docket / book / deal path.
// Campaign prerequisites are staged here. Times are world minutes.
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {hash} from './frontier/author.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'
import {roadCard,registerTraffic} from './frontier/range.mjs'
import {originalSkins} from './original_roster.mjs'
const dir=process.argv[2]
const root=JSON.parse(readFileSync(dir+'/'+readdirSync(dir).find(k=>/^charter-.*json$/.test(k))))
registerTraffic(root.routes)
const bySkin={},first={},stops={}
let legs=0,tickets=0
for(const {a,b} of root.routes.links)for(const [from,to] of [[a,b],[b,a]]){
  for(let seed=227400;seed<229400;seed++){
    const r=newRoad(seed),s={story:{act1Outcome:'scandal'},clockMin:510,caps:100}
    docket(r,s)
    r.at=from;r.known[to]=true
    const leg=book(root.routes,r,s,to,'foot',(t,r,s)=>deal(root.encounters,t,r,s,15,true))
    legs++
    for(const c of leg.calls){
      if(!c.company)continue
      const card=roadCard(root,JSON.parse(JSON.stringify(c)))
      assert(card&&(!card.routes.length||card.routes.includes(from+'/'+to)))
      assert.equal(card.id,c.id)
      const name='trail-'+c.id+'-'+c.company
      const variant=['flank','hedge','ridge','reserve','yard','bends'].includes(c.company)
      const circle=['pincer','wreckers'].includes(c.family)
      const entry=variant?'-z'+(c.east?'e':'w')+(circle?'5t'+hash('flank/'+c.stamp)%6:'0'):''
      assert.equal(card.map,name+entry)
      assert.equal(roadCard(root,{...c,approach:undefined}).map,name)
      const record={seed,from,to,id:c.id,map:card.map,minutes:leg.minutes,due:c.due,east:c.east,bypass:c.bypass}
      first[card.map]??=record
      stops[c.company]=(stops[c.company]||0)+1
      tickets++
      for(const [a] of card.cast){
        const row=bySkin[a.skin]??={n:0,routes:{}}
        row.n++
        row.routes[from+'/'+to+'/'+a.name+'/'+(a.weapon||'-')]??=record
        if(a.skin==='Child')assert(!a.weapon&&!a.opposed&&a.profile==='civilian'&&a.bystander)
      }
    }
  }
}
for(const skin of originalSkins)assert(bySkin[skin]?.n,skin)
console.log(JSON.stringify({legs,tickets,stops,first,bySkin}))
