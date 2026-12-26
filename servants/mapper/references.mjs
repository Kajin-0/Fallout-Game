// Objects refer only to local IDs in the assembly, even after an instance is
// edited and captured again. External story references are never randomized.
export function remap(o,map,external=true){
  const id=x=>map.get(x)??(external?x:null)
  if(o.behind)o.behind=o.behind.map(id).filter(Boolean)
  for(const k of ['target','support'])if(o[k]){
    if(id(o[k]))o[k]=id(o[k])
    else delete o[k]
  }
  if(o.action?.target){
    if(id(o.action.target))o.action.target=id(o.action.target)
    else delete o.action.target
  }
  if(o.action?.do)for(const a of o.action.do)if(a.object&&id(a.object))a.object=id(a.object)
  return o
}
