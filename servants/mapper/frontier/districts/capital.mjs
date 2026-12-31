import {outside} from './outside.mjs'
import {shops} from './shops.mjs'
import {trails} from './trails.mjs'
import {core} from './core.mjs'
import {east} from './east.mjs'
import {pin,stations,model} from './register.mjs'
import {lanes,desks,extensions,checkTown} from './passages.mjs'
import {link} from '../../project.mjs'

export function capital(root,reg){
  outside(root,reg)
  core(root,reg)
  shops(root,reg)
  trails(root,reg)
  east(root,reg)
  const drafts=root.maps.filter(m=>m.district)
  for(const m of drafts)if(model()[m.district])stations(m,reg)
  const post=pin(root,reg)
  const carpet=(a,b)=>{
    const {x,y}=model()[a].exits.find(e=>e.to===b)
    return [x,y]
  }
  for(const [a,b] of lanes)link(root,post(a,b,carpet(a,b)),post(b,a,carpet(b,a)),{crossing:'carpet'})
  for(const [a,b,at,back] of desks){
    const [x,y]=link(root,post(a,b,at==='cellarHatch'?[201,912]:at),post(b,a,back),{crossing:'action'})
    x.host=at;y.host=back
  }
  for(const [a,b,p,q] of extensions)link(root,post(a,b,p),post(b,a,q),{crossing:'lane'})
  checkTown(drafts)
  return drafts
}
