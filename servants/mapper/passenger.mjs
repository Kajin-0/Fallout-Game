// The private build supplies signed sheet 106 frame deltas. Source-only
// distributions keep their existing movement and native artwork.
const motion = /* private NMLOSRAB motion */ null
const tiles = [[16,-12],[32,0],[16,12],[-16,12],[-32,0],[-16,-12]]
const crossed = (value,limit) => limit > 0 ? value >= limit : limit < 0 && value <= limit

export function passengerWalk(data = motion) {
  if (!data) return null
  const {fps,deltas,rotation} = data
  const tick = Math.floor(1000/fps)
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
      expose(w)
    }
    return w.arrived
  }
  function start(dir,previous) {
    // CE installs the next rotation on the crossing tick. It keeps both
    // signed remainders and does not expose the same frame a second time.
    if (previous?.arrived) {
      const w={...previous,dir,arrived:false}
      // A late paint can owe another complete tick. Spend it only after
      // occupancy, the AP charge and the next legal edge are resolved.
      advance(w,0)
      return w
    }
    const w = {dir,frame:0,x:0,y:0,ms:0,arrived:false}
    expose(w)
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
  return {start,advance,offset,duration,tick}
}
