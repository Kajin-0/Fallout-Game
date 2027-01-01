// Solid, floor-mounted light fittings. No implicit light on a work station.
// NEW RENO basement FLAMP7, REDDOWN FLAMP5, SFCHINA FLAMP1.
// The installed survey converts radius 8 / power 65536 to 560 / .85.
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {noise} from '../../mapper/environment/soil.mjs'

const models={FLAMP7:'sv-s123-250',FLAMP5:'sv-s121-248',FLAMP1:'sv-s117-244'}
export function standing(m,reg,room,keep,id,seed,label='FLAMP7',eligible=()=>true){
  const proto=models[label],p=reg.get(proto)
  assert(p?.label===label&&p.defaultSolid&&p.layer==='props','Unsupported floor lamp')
  const anchors=m.objects.filter(o=>o.door||o.fitting||o.lamp||o.action||o.id.endsWith('-fixture'))
  const candidates=room.filter(c=>eligible(c)&&!keep.has(String(pair(c)))&&c.near.length>=3&&
    anchors.every(o=>W.hexDistance(o,c)>(o.door||o.action?2:1)))
  // Leave the silhouette visible behind the station instead of placing
  // the bulb immediately behind the near wall of the cutaway.
  const rank=c=>c.near.length+noise(seed,c.col,c.row)+(label==='FLAMP7'?c.y/56:0)
  for(const c of candidates.sort((a,b)=>rank(a)-rank(b))){
    const free=new Set(room)
    free.delete(c)
    const reached=new Set([free.values().next().value])
    for(const a of reached)for(const b of a.near)if(free.has(b))reached.add(b)
    if(reached.size!==free.size)continue
    const o={id,x:c.x,y:c.y,proto,solid:true,sight:false,
      lamp:{radius:560,color:'soft',strength:.85,source:[.5,.13]}}
    m.objects.push(o)
    return o
  }
  throw Error('No clear lamp position for '+id)
}
