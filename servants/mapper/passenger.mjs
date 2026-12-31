// The private build supplies signed sheet 106 frame deltas. Source-only
// distributions keep their existing movement and native artwork.
const motion = /* private NMLOSRAB motion */ null
const support = /* private 106 support */ null
const tiles = [[16,-12],[32,0],[16,12],[-16,12],[-32,0],[-16,-12]]
const crossed = (value,limit) => limit > 0 ? value >= limit : limit < 0 && value <= limit

export function passengerWalk(data = motion) {
  if (!data) return null
  const {fps,deltas,rotation} = data
  const tick = Math.floor(1000/fps)
  // Presentation is deliberately outside the serializable walker. Only
  // real edges have entries. Duration probes copy the logical state alone.
  const legs=new WeakMap()
  function bind(w,previous,last) {
    if(!support)return
    const n=Math.round(duration({...w,ms:0})*1000/tick)
    const prior=previous?.dir===w.dir&&legs.get(previous)
    legs.set(w,{n,last,start:w.frame,elapsed:0,first:!previous,prior:prior?.n})
  }
  function view(w) {
    const edge=legs.get(w)
    if(!edge||w.arrived||edge.n<1)return
    const {n,last,start,elapsed,first,prior}=edge
    const {index,poses,cameras}=support
    // Hold one pose AND its projected contact until the next subkey.
    // Advancing just the root between two samples creates micro-slides.
    const j=Math.min(3*n-1,3*elapsed+Math.floor(w.ms*3/tick+1e-7))
    const left=3*n-j, end=(start+n)%12
    const span=Math.min(17,Math.max(12,n))
    const switchIn=(9-start%6)%6||3
    const mix=prior>=12&&prior<=17?Math.min(1,j/(3*Math.min(3,switchIn))):1
    const stride=mix===1?span:Math.round(prior+(span-prior)*mix)
    let id=index['c'+stride][(3*start+j)%36]
    if(first&&last&&index['s'+n])id=index['s'+n][j]
    else if(last&&left<=30){
      const prefix='z'+end+'_'
      const closing=index[prefix+n]??index[Object.keys(index).find(k=>k.startsWith(prefix))]
      id=closing[30-left]
    }else if(first&&j<9&&index['a'+n])id=index['a'+n][j]
    const [rate,ramp,back,x,y,z]=poses[id]
    const camera=cameras[w.dir], dir=tiles[w.dir]
    // Solve in the field plane for the sampled ball of the supporting
    // foot. Carry the last support across speed changes and ease the
    // residual away as the heel rises. No signed CE offset is added here.
    const t=j/3
    // A sharp reversal can leave only a few ticks for an entire edge.
    // Never amplify a support change by the ratio of stride to edge time.
    const fitted=n===span&&(!last||left>30||rate===n)
    let anchor=fitted?(t+ramp-back*rate)/n:(t+ramp)/n-back
    if(prior&&prior!==n&&prior>=12&&n>=12){
      const center=3-((start+3)%6)
      const blend=Math.max(0,1-t/(last?Math.max(4,n-4):n))
      anchor+=center*(1/prior-1/n)*blend*blend*(3-2*blend)
    }
    const offset=dir.map((v,k)=>anchor*v*(k?32/12:84/32)+x*camera[0][k]+y*camera[1][k]+z*camera[2][k])
    return {id,offset,j,n}
  }
  function expose(w) {
    const [dx,dy] = deltas[w.dir][w.frame]
    w.x += dx
    w.y += dy
    const [tx,ty] = tiles[w.dir]
    if (crossed(w.x,tx) || crossed(w.y,ty)) {
      w.x -= tx
      w.y -= ty
      w.arrived = true
    }
  }
  function advance(w,seconds) {
    if (w.arrived) return true
    w.ms += seconds*1000
    // Fixed simulation ticks. A late browser paint can contain several
    // ticks, but a cell change always returns control to the turn owner.
    while (w.ms+1e-7 >= tick && !w.arrived) {
      w.ms = Math.max(0,w.ms-tick)
      w.frame = (w.frame+1)%deltas[w.dir].length
      const edge=legs.get(w)
      if(edge)edge.elapsed++
      expose(w)
    }
    return w.arrived
  }
  function start(dir,previous,last=false) {
    // CE installs the next rotation on the crossing tick. It keeps both
    // signed remainders and does not expose the same frame a second time.
    if (previous?.arrived) {
      const w={...previous,dir,arrived:false}
      // A late paint can owe another complete tick. Spend it only after
      // occupancy, the AP charge and the next legal edge are resolved.
      bind(w,previous,last)
      advance(w,0)
      return w
    }
    const w = {dir,frame:0,x:0,y:0,ms:0,arrived:false}
    expose(w)
    bind(w,null,last)
    return w
  }
  function duration(w) {
    // Legacy callers expect span in seconds. This prediction is for
    // bookkeeping only. The signed boundary test is authoritative.
    const trial={...w}
    let n=0
    while (!trial.arrived) {
      advance(trial,tick/1000)
      n++
    }
    return Math.max(.001,(n*tick-w.ms)/1000)
  }
  function offset(w,native=false,k=0) {
    // Map the two tile axes separately. Native fallback also needs
    // AB minus AA artwork registration. The model has its own floor pin.
    const [dx,dy]=native?rotation[w.dir]:[0,0]
    return [w.x*84/32+dx*k,w.y*32/12+dy*k]
  }
  return {start,advance,offset,duration,tick,view}
}
