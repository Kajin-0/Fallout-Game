// Native EDG ground. Side order is +U,+V,-U,-V. P meets packed ground,
// R meets broken ground, a dot can join either. Classification uses the
// predominant adjoining interior material in independent native families.
// Printed indices are identities, not rotatable edge bits.
const sides={
  1000:'..RR',1001:'.P.R',1002:'P.R.',1003:'P.R.',
  2000:'R.P.',2001:'.R.P',2002:'.R.P',3001:'.R.P',5008:'PP..',
  6000:'..PP',6001:'..PP',6002:'.RRP',6003:'P..P',
  6004:'R.P.',6005:'P.R.',6006:'P.R.',6007:'R.P.',
  6008:'RPPR',6009:'...R',6010:'.P..',6011:'PP..',
  7000:'.PP.',7001:'P.R.',7002:'.PP.',7003:'P.R.',
  s000:'.P.R',s001:'.P.R',s002:'RR.R',s003:'R.P.',s004:'..P.'
}
export function face(a,d){
  if(a==='flat'||/^edg500[0-7]$/.test(a))return -1
  if(/^edg(2003|3000|400[0-8])$/.test(a))return 1
  if(!a.startsWith('edg'))return 0
  const code=sides[a.slice(3)]?.[d]
  return code==='R'?1:code==='P'?-1:0
}

// Diffuse the material on the exposed side of fixed neighbours. Do not
// propagate through roads, courtyards, missing terrain or other non-soil.
export function surface(nodes){
  for(const x of nodes)x.bias=0
  for(let k=0;k<5;k++){
    for(const x of nodes){
      let sum=0,weight=1
      for(let d=0;d<4;d++){
        const to=x.links[d]
        if(!to)continue
        const editable=to.t.paint
        const v=editable?to.bias:face(to.t.a,d^2)
        sum+=editable?v:2*v
        weight+=editable?1:2
      }
      x.next=sum/weight
    }
    for(const x of nodes)x.bias=x.next
  }
}

// When a registered finish is available, avoid placing a lone patch of
// original ink in a field of painted ground. Only freely chosen prints
// can change. Preserve the family and every known edge of the proposal.
export function preferFinish(tiles,bank,choose){
  const pool=new Map()
  for(const a of bank){
    const family=a.slice(0,4)
    if(!pool.has(family))pool.set(family,[])
    pool.get(family).push(a)
  }
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  for(const t of tiles.values()){
    if(!t.paint||bank.has(t.a))continue
    const list=pool.get(t.a.slice(0,4))||[]
    const peers=dirs.map(([i,j])=>tiles.get([t.u+i,t.v+j].join())?.a)
    const options=list.filter(a=>peers.every((b,d)=>{
      const before=face(t.a,d),after=face(a,d)
      if(before)return before===after
      return !b||after*face(b,d^2)>=0
    }))
    if(!options.length)continue
    const fresh=options.filter(a=>!peers.includes(a))
    t.a=choose(t,fresh.length?fresh:options)
  }
}

// Final pass over actual print identities. Vertex masks and exposure are
// proposals. Neither sees every fixed neighbour after substitution.
export function reconcile(map,reg,editable){
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
  const bank=new Map()
  for(const [id,p]of reg){
    const a=p.tags?.[2]
    if(p.survey&&p.layer==='terrain'&&/^edg/.test(a)&&dirs.some((_,d)=>face(a,d)))
      bank.set(id,{id,a,sign:dirs.map((_,d)=>face(a,d)),finish:!!(p.registration||p.extra||p.reviewPaint)})
  }
  const field=map.terrain
  let changed=0
  for(const key of Object.keys(field)){
    const old=bank.get(field[key])
    if(!old||!editable(key))continue
    const [x,y]=key.split(',').map(Number)
    const peers=dirs.map(([i,j])=>bank.get(field[[x+i,y+j]]))
    const opposite=peers.map((n,d)=>n?.sign[d^2]||0)
    if(!opposite.some((v,d)=>v*old.sign[d]<0))continue
    let best,low=Infinity
    for(const item of bank.values()){
      if(item.sign.some((v,d)=>v*opposite[d]<0))continue
      let cost=item.finish===old.finish?0:2
      for(let d=0;d<4;d++){
        if(item===peers[d])cost+=4
        if(item.sign[d]!==old.sign[d])cost+=opposite[d]?1:2
        if(!item.sign[d]&&opposite[d])cost+=2
      }
      if(cost<low){best=item;low=cost}
    }
    // No new mismatch is ever introduced. Leave an unsatisfied
    // junction visible to the auditor when no signed print fits.
    if(best){field[key]=best.id;changed++}
  }
  return changed
}
