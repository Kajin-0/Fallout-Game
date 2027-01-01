import {components} from '../../plan01/access.mjs'
import {version as network} from '../../plan01/network.mjs'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {stops} from '../../../mapper/survey/furniture.mjs'
import {partition,sides} from '../scan.mjs'
import {hash} from '../../gen01/stop.mjs'
import {stock} from './courses.mjs'

// First item is the working station. All specified pieces must fit.
const uses={
  common:['SSTOVE2','TABLE7','CHAR03','BOKCAS6'],
  sleep:['BED5','DRESR1','CHAR03'],
  trade:['LTABLE2','LOCKER6','BOKCAS3','CHAR01'],
  stock:['BOXES1','BOXES2','BARREL3'],
  repair:['TBLMETL2','LOCKER6','BARREL','BOXES4'],
  parts:['LOCKER2','BOXES2','BARREL3'],
  office:['DESK1','BOKCAS6','CHAR03'],
  intake:['DESK2','BOXES1','BARREL','CHAR03'],
  mess:['SSTOVE1','TABLE7','CHAR01','CHAR03']
}
const names={
  common:['Cookstove','Ash still lines the stove.'],
  sleep:['Bunk','The blanket has been patched with sacking.'],
  trade:['Counter','A shallow groove runs along the counter.'],
  stock:['Supplies','The crates are stacked for collection.'],
  repair:['Repair bench','The metal is scored by old tools.'],
  parts:['Parts locker','Someone scratched sizes into the paint.'],
  office:['Desk','The drawers are jammed with grit.'],
  intake:['Receiving desk','There are tally marks on the wood.'],
  mess:['Kitchen stove','A faint smell of burnt grease.']
}
export function rooms(sc,d){
  if(d.version===network)return components(sc,d)
  const {labels,sizes}=partition(sc)
  const seen=new Set([labels.get(sc.start)])
  assert.equal(sizes.length,d.bays.length+1,'Leaking or extra room')
  return d.bays.map((bay,k)=>{
    const door=sc.ids.get(k?'unit-pass-'+k:'unit-entry').o
    const ends=[...sides(sc,labels,door)]
    const [room,to]=ends.find(([n])=>!seen.has(n))||[]
    const [last,from]=ends.find(([n])=>seen.has(n))||[]
    assert(to&&from&&last===[...seen].at(-1)&&ends.length===2,'Wrong door ends')
    seen.add(room)
    return {door,from,to,cells:[...labels].filter(([,n])=>n===room).map(([c])=>c)}
  })
}
function connected(free){
  const q=new Set([free.values().next().value])
  for(const c of q)for(const n of c.near)if(free.has(n))q.add(n)
  return free.size===q.size
}
export function furnish(lib,{m,bill},d,origin,keep=new Set()){
  const sc=W.compilePlay(m,lib.ctx.reg),all=rooms(sc,d),log=[]
  for(const [k,b] of d.bays.entries()){
    const {cells,to}=all[k],next=all[k+1],free=new Set(cells)
    const reserved=new Set(all[k].ports?all[k].ports.flatMap(p=>[p.to,...W.route(to,p.to)]):[to,...(next?W.route(to,next.from):[])])
    const portals=all[k].doors||all.map(a=>a.door)
    // Reserve the through route, jamb neighbours and at least one working
    // cell per station. Prefer back walls, with chairs next to a surface.
    const eligible=cells.filter(c=>!keep.has(String(pair(c)))&&(all[k].ports||!k||W.unproject(m,c)[0]-origin[0]-b.a>=1.4)&&!reserved.has(c)&&portals.every(o=>W.hexDistance(o,c)>1))
    const front=new Set(),placed=[]
    for(const [n,label] of uses[b.role].entries()){
      const src=stock(lib,label,bill),id='unit-'+b.role+'-'+n
      const target=placed.find(p=>/TABLE|TBL|DESK/.test(p.label))
      const score=c=>{
        const [x,y]=W.unproject(m,c).map((v,i)=>v-origin[i]-(i?b.b||0:0))
        const margin=Math.min(x-b.a,b.a+b.w-x,y,b.d-y)
        const jitter=parseInt(hash([d.seed,id,pair(c).map((v,i)=>v-pair(to)[i])]).slice(0,6),16)/0x1000000
        if(label.startsWith('CHAR')&&target)return Math.abs(W.hexDistance(c,target.o)-2)+jitter
        if(/TABLE|TBL/.test(label)&&b.role!=='trade')
          return Math.abs(x-b.a-b.w/2)+Math.abs(y-b.d/2)+jitter
        return margin+Math.abs(y/b.d-(n%2?.7:.15))+jitter*.6
      }
      const choices=eligible.map(c=>[score(c),c]).sort(([a],[b])=>a-b)
      const refusals={},skip=why=>{refusals[why]=(refusals[why]||0)+1}
      for(const [,c] of choices){
        const o={...src,id,x:c.x,y:c.y}
        const support=[c,...stops(o).map(h=>sc.byHex.get(String(h)))]
        if(support.some(a=>!free.has(a)||!eligible.includes(a)||front.has(a))){skip('contact');continue}
        const open=new Set([...free].filter(a=>!support.includes(a)))
        const face=c.near.find(a=>open.has(a)&&!reserved.has(a)&&!front.has(a)&&(n||a.near.filter(p=>open.has(p)).length>=3))
        if(!face||!connected(open)){skip('access');continue}
        if(!n)[o.label,o.examine]=names[b.role]
        m.objects.push(o)
        front.add(face)
        if(!n)for(const p of face.near)if(open.has(p))front.add(p)
        support.forEach(a=>free.delete(a))
        placed.push({o,label})
        log.push({k,id,label,refusals,support:support.length})
        break
      }
      assert(placed.length===n+1,'No legal '+label+' in '+b.role)
    }
  }
  return log
}
