import {plan,duty} from './defense.mjs'
import {cups} from './cups.mjs'

// Named procedures have no access to a file, to script source supplied by
// the project, or to mutable DOM state. They only construct ordinary lines.
const specials={orders:plan,kernels:cups,bridge:s=>duty(s,'bridge'),lights:s=>duty(s,'lights'),post:s=>duty(s,'post')}
export const builtins=Object.keys(specials)
export function response(s,d,key){
  if(d.procedure&&Object.hasOwn(specials,d.procedure))return specials[d.procedure](s,key)
  return d.nodes[key]
}
export function special(root,id,procedure,description){
  root.dialogues[id]={procedure,nodes:{start:{text:description,choices:[{label:'Walk away.'}]}}}
}
