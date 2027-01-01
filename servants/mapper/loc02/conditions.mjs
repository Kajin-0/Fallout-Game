// Each field changes a separate part of the lot. Defaults leave a working
// district with little capital, a supply of electricity and guarded stock.
export const conditions=Object.freeze(Object.fromEntries(Object.entries({
  occupancy:['occupied','sparse','abandoned'],
  wealth:['working','poor','prosperous'],
  maintenance:['patched','kept','derelict'],
  technology:['grid','salvaged','unpowered'],
  security:['watched','open','fortified'],
  scarcity:['rationed','plentiful','empty']
}).map(([k,v])=>[k,Object.freeze(v)])))

export function conditionSet(input={}){
  if(!input||Object.getPrototypeOf(input)!==Object.prototype||
    Object.keys(input).some(k=>!Object.hasOwn(conditions,k)||!conditions[k].includes(input[k])))
    throw Error('Choose supported occupancy, wealth, maintenance, technology, security and scarcity.')
  return Object.fromEntries(Object.entries(conditions).map(([k,options])=>[k,input[k]??options[0]]))
}
