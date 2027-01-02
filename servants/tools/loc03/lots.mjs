import {shoulder} from '../loc02/people/quarters.mjs'
import {parcel} from '../loc02/architecture/parcel.mjs'

// Organize a second, smaller frontage off a job's actual approach.
// Each uses existing circulation and keeps its own front door and apron.
const food=['pantry','cookhouse','shed','weighhouse','depot']
const service=['records','shopfloor','shed','weighhouse','depot']
const civic=['records','cookhouse','pantry','depot','shed']
export function supportLots(frame,built,library,formOf,spec){
  const {plots,rng,profile}=frame
  const farm=profile.family==='farmland'
  const sites=plots.filter(p=>!p.berths).map(p=>({
    p,rank:rng.get('yard-order/'+p.id)
  })).sort((a,b)=>a.rank-b.rank)
  const ledger=[],used=new Set()
  for(const {p} of sites.slice(0,spec.layout==='loose'?1:3)){
    const type=p.form.type
    const menu=farm||['home','shack','saloon','hotel'].includes(type)?food:
      ['sheriff','clinic','tenement'].includes(type)?civic:service
    const possible=menu.filter(k=>!used.has(k))
    const id='annex-'+p.id,program=possible[rng.get('annex-use/'+p.id)%possible.length]
    const b=parcel(library,program,rng.get('partition/'+id))
    const extra=shoulder(frame,formOf(id,b.unit),p.apron,true)
    ledger.push({parent:p.id,program,partitions:b.attempts.length,
      result:extra?'built':'no independent plot and return lane'})
    if(!extra)continue
    extra.reason='Secondary '+program+' serving '+type
    extra.parent=p.id
    built.set(id,b)
    plots.push(extra)
    used.add(program)
  }
  return ledger
}
