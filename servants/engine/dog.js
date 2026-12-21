'use strict';
// Ambient courtyard animal. The save contains only coordinates and cycle state,
// never a reference into the district's disposable hex graph.
const yardDog = (() => {
  let sheet;
  async function load() {
    sheet = await loadImage('Courtyard dog', 'art/dog.webp');
  }

  const same = (p,q) => p.x === q.x && p.y === q.y;
  const distance = (p,q) => dist(p.x-q.x,p.y-q.y);
  const scale = () => HEX_DX / dogAtlas.stride.walk * armorSize / 148;
  const home = () => SERVANTS_ZONES[ACTIVE_ZONE_ID]?.dogStops;

  function enter() {
    const stops = home();
    if (!stops) return;
    const start = activeNearest(...stops[0]);
    const d = state.dog ??= {
      x:start.x, y:start.y, dir:0, clip:'idle', phase:0, wait:1.3, stop:1, step:null
    };
    // A map arrival or legacy save may place the player on a resting spot.
    if (distance(player,d)<48) {
      const cell = activeNearest(d.x,d.y).near.find(safe);
      if (cell) Object.assign(d,{x:cell.x,y:cell.y,step:null,wait:.7,clip:'idle',phase:0});
    }
  }

  function safe(cell) {
    if (distance(cell,player)<70 || (player.moving && route.slice(0,3).includes(cell))) return false;
    return !Object.values(state.npcCombat || {}).some(a =>
      a.zoneId===ACTIVE_ZONE_ID && !a.dead && distance(cell,a)<58);
  }

  function begin(d,cell,clip) {
    const dx = cell.x-d.x, dy = cell.y-d.y;
    const dir = toward(dx,dy);
    if (d.clip!==clip || d.dir!==dir) d.phase=0;
    d.dir=dir;
    d.clip=clip;
    d.step={x:cell.x,y:cell.y,dx,dy,t:0};
  }

  function tick(dt) {
    const stops=home(), d=state.dog;
    if (!stops || !d || inBattle() || dt<=0) return;
    const at=activeNearest(d.x,d.y);
    const yieldPath=player.moving && (route.slice(0,3).includes(at) ||
      (d.step && route.slice(0,3).some(c=>same(c,d.step))));
    if (yieldPath || distance(player,d)<53 || (d.step && !safe(d.step))) {
      // Yield before the player's next step. The animal never consumes an AP
      // or reserves an exit, a conversation anchor or a combat target.
      const away=at.near.filter(c=>safe(c) && distance(c,d)<112 &&
        !window.isLosBlocked(d.x,d.y,c.x,c.y)).sort((a,b)=>distance(b,player)-distance(a,player))[0];
      if (away && (!d.step || !same(away,d.step))) {
        begin(d,away,'run');
        d.wait=.8;
      }
    }
    if (!d.step) {
      const stop=stops[d.stop];
      const goal=activeNearest(stop[0],stop[1]);
      if (at===goal) {
        d.stop=(d.stop+1)%stops.length;
        d.wait=stop[2];
      }
      if (d.wait<=0 && at!==goal) {
        const path=findPath(at,goal,player.cell);
        if (path.length && safe(path[0])) {
          const running=stop[3] && path.length>1 && d.clip!=='idle';
          begin(d,path[0],running?'run':'walk');
        } else {
          d.wait=.9;
          if (goal===player.cell) d.stop=(d.stop+1)%stops.length;
        }
      }
      if (!d.step) {
        if (d.clip!=='idle') d.phase=0;
        d.clip='idle';
        d.wait=Math.max(0,d.wait-dt);
        d.phase=(d.phase+dt/2.75)%1;
        return;
      }
    }
    const s=d.step;
    // One hex laterally and one diagonal represent the same ground distance.
    // Key progression follows distance, including through manual scale changes.
    const length=Math.hypot(s.dx,s.dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
    const cycle=scale()*dogAtlas.stride[d.clip];
    const f=Math.min(1-s.t,dt*cycle/length/(d.clip==='walk'?.72:.425));
    s.t+=f;
    d.phase=(d.phase+length*f/cycle)%1;
    d.x+=s.dx*f;d.y+=s.dy*f;
    if (s.t>=1-1e-8) {
      d.x=s.x;d.y=s.y;d.step=null;
    }
  }

  function sample(d) {
    if (inBattle() || (reduced && d.clip==='idle')) return ['idle',0,d.x,d.y];
    const key=Math.round(d.phase*8);
    let x=d.x,y=d.y;
    if (d.step) {
      // Register the body at the sampled instant, so a planted pad is stationary
      // during the hold between sprite keys. Clamp at either end of the segment.
      const s=d.step;
      const length=Math.hypot(s.dx,s.dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
      const delta=limit((key/8-d.phase)*scale()*dogAtlas.stride[d.clip]/length,-s.t,1-s.t);
      x+=s.dx*delta;y+=s.dy*delta;
    }
    return [d.clip,key%8,x,y];
  }

  function enqueue(list) {
    if (!home() || !state.dog || !sheet) return;
    const d=state.dog, [clip,key,x,y]=sample(d);
    const [coat,ground]=dogAtlas.frames[clip][key][d.dir];
    const draw=([u,v,w,h,ox,oy],k)=>ctx.drawImage(sheet,u,v,w,h,x-ox*k,y-oy*k,w*k,h*k);
    list.push({y,draw:()=>{const k=scale()/dogAtlas.ppm;draw(ground,2*k);draw(coat,k)}});
  }
  return {load,enter,tick,enqueue,sample};
})();
