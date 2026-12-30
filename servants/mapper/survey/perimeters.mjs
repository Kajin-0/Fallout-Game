// Straight courses on the compact floor lattice. A run ends at a real
// gap. Never bridge a gateway or disturb a script, survey or moving leaf.
const corner=o=>o.proto==='rail'||o.proto==='wire-corral'
const free=o=>!o.door&&!o.action&&!o.container&&!o.examine&&!o.trigger&&!o.detail&&
  !o.landmark&&!o.counter&&!o.pivot&&!o.offset&&!o.scale&&!o.prefab
export function rails(map,reg){
  if(map.survey||!map.objects.some(o=>corner(o)||o.proto==='rails'))return map
  const here=o=>o.x+','+o.y
  const next=o=>(o.x+144)+','+(o.y-36)
  const runs=new Map(),replace=new Map()
  for(const o of map.objects)if(free(o)){
    if(corner(o))runs.set(here(o),o)
    if(o.proto==='rails')replace.set(o,[{...o,proto:'split-corral'}])
  }
  const joined=new Set([...runs.values()].map(next))
  for(const first of runs.values()){
    if(joined.has(here(first)))continue
    const row=[]
    for(let o=first;o;o=runs.get(next(o)))row.push(o)
    if(row.length===1)continue
    // 2 x 1.5 course sockets become 3 x 1. The final half socket
    // belongs to a stop, never to another right angle in the middle.
    let cursor=0
    for(let i=0;i<row.length;i++){
      const old=row[i],batch=[]
      const until=(i+1)*1.5
      while(cursor<until){
        const proto=cursor+.5===row.length*1.5?'corral-stub':'round-rail'
        const id=batch.length?old.id+'-tie':old.id
        batch.push({...old,id,proto,x:first.x+96*cursor,y:first.y-24*cursor})
        cursor+=reg.get(proto).span
      }
      replace.set(old,batch)
    }
    if(cursor!==row.length*1.5)throw Error('Check pasture sockets at '+map.id+'/'+first.id)
  }
  return replace.size?{...map,objects:map.objects.flatMap(o=>replace.get(o)||o)}:map
}
