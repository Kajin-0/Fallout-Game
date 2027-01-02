import assert from 'node:assert/strict'

// Keep the site's original access credential when reusing an intake desk.
// Consume the incoming parcel once. A paper receipt cannot supply a second load.
export function exchange(o,{id,verb,incoming,outgoing,note,fail,flags,when,minutes}){
  const previous=o.action?.apply?.tokens||{}
  assert(!Object.keys(previous).some(k=>[incoming,outgoing].includes(k)))
  const tokens={...previous,...(incoming&&{[incoming]:-1}),...(outgoing&&{[outgoing]:1})}
  o.action={verb,...((incoming||when)&&{
    test:{...(incoming&&{tokens:{[incoming]:1}}),...(when&&{flags:when})},fail}),
    apply:{once:id,...(Object.keys(tokens).length&&{tokens}),...(flags&&{set:flags}),
      ...(minutes&&{minutes}),note}}
}
