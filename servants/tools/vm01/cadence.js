// Private review harness supplies measurements, never artwork or extracted
// sequences here. Tile crossings still pass through the game's arrival code.
function vaultCadence(strips) {
  let run=null;
  const vectors=[[16,-12],[32,0],[16,12],[-16,12],[-32,0],[-16,-12]];
  function segment(s,d) {
    const {offsets,tick}=strips[s.mode][d];
    const [dx,dy]=vectors[d];
    const from=s.end,first=s.index;
    const residual=[s.x,s.y];
    for(let i=0;i<offsets.length*2;i++){
      const k=s.index++%offsets.length;
      s.x+=offsets[k][0];s.y+=offsets[k][1];
      if(s.x*dx>=dx*dx||(dy&&s.y*dy>=dy*dy)){
        s.x-=dx;s.y-=dy;
        // Initial frame zero is presented on dispatch. The next exposure
        // uses a complete tick. Carry signed remainders across corners.
        s.end=(s.index-1)*tick;
        return {from,to:s.end,first,residual,d};
      }
    }
    throw Error('Invalid stride calibration');
  }
  function reset(){run=null}
  function advance(dt,p,path,eligible) {
    if(!eligible||!path.length){
      reset();
      return dt/(p.running?.18:.32);
    }
    const mode=p.running?'AT':'AB';
    const heading=(a,b)=>toward(b.x-a.x,b.y-a.y);
    if(!run||run.p!==p||run.mode!==mode||run.dest!==path[0]){
      const d=heading(p.cell,path[0]);
      run={p,mode,x:0,y:0,time:0,index:0,end:0,dest:path[0]};
      run.part=segment(run,d);
      // A new order can be issued in the middle of a step.
      const span=Math.hypot(p.cell.x-path[0].x,p.cell.y-path[0].y);
      run.frac=span?Math.min(1,Math.hypot(p.x-p.cell.x,p.y-p.cell.y)/span):0;
      run.time=run.frac*run.end;
    }
    const s=run;
    s.time+=dt*1000;
    let edges=0;
    while(s.time+1e-7>=s.end&&edges<path.length){
      edges++;
      if(edges===path.length)break;
      s.dest=path[edges];
      s.part=segment(s,heading(path[edges-1],s.dest));
    }
    const {from,to}=s.part;
    const frac=edges===path.length?0:Math.max(0,(s.time-from)/(to-from));
    const budget=edges+frac-s.frac;
    s.frac=frac;
    return Math.max(0,budget);
  }
  function support(p,pose) {
    const s=run;
    if(!s||p!==s.p||!p.moving)return null;
    const fast=s.mode==='AT';
    if(fast?typeof pose!=='string'||!pose.startsWith('free/Run:'):
       typeof pose!=='number'||pose<1||pose>16)return null;
    const {d,residual,first}=s.part;
    const {offsets,tick}=strips[s.mode][d];
    const u=s.time/tick;
    const key=Math.floor(u*2+1e-8)%(offsets.length*2);
    // Draw the measured sub-tile travel independently of the logical
    // movement along a traversable edge. Do not displace map contacts.
    let [x,y]=residual;
    for(let j=first;j<=Math.floor(u+1e-8);j++){
      const off=offsets[j%offsets.length]; x+=off[0];y+=off[1];
    }
    const [dx,dy]=vectors[d];
    const next=offsets[(Math.floor(u+1e-8)+1)%offsets.length];
    const sub=u-Math.floor(u+1e-8);
    x+=next[0]*sub-dx*s.frac;y+=next[1]*sub-dy*s.frac;
    return [fast?'free/Run:'+key:key+1,x*84/32,y*32/12];
  }
  return {advance,support,reset,get active(){return !!run}};
}
