/* Presentation only. Tile coordinates retain the original pivot and the
   unit() vertical translate. No changes to the yard or its simulation. */
(function (api) {
  'use strict';
  const directions=['NE','E','SE','SW','W','NW'];
  const vectors=[[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]];
  const turns=[1,2,1,4,5,4];
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]], mul=(a,n)=>[a[0]*n,a[1]*n];
  const sub=(a,b)=>add(a,mul(b,-1)), norm=a=>Math.hypot(...a);
  const cap=(a,n)=>mul(a,Math.min(1,n/(norm(a)||1)));
  const clamp=x=>Math.max(0,Math.min(1,x));
  const foot=i=>((i+6)%8)<4?'R':'L'; // zero based exposure
  const roll=i=>['heel','flat','flat','toe'][(i+6)%4];
  const route=d=>[d,d,d,turns[d]];
  function clock(ms,d,mode='route') {
    if(mode==='interrupt'&&ms>=320)return {...clock(320,d),mode,p:vectors[d],d,t:ms,pose:0,running:false,foot:null,combat:true};
    if(mode==='straight')return {...clock(ms%640,d,'cycle'),mode,t:ms,p:mul(vectors[d],ms/320)};
    const still=mode==='cycle', idle=mode==='idle', running=!idle&&(still||ms<1280);
    const t=Math.max(0,ms), f=Math.floor(t/80), i=f%8;
    const dirs=route(d), index=still?0:Math.min(3,Math.floor(t/320));
    const p=still||idle?[0,0]:dirs.reduce((p,r,k)=>add(p,mul(vectors[r],clamp(t/320-k))),[0,0]);
    return {d:still||idle?d:dirs[index],p,t,phase:t/80-f,i,pose:running?i+1:0,
      running, foot:running?foot(i):null, combat:!idle&&!still&&ms>=1520,mode};
  }
  function profile(data,d,suit='v9') {
    if(suit!=='v9')return data[suit][directions[d]];
    const row=data.v9[directions[d]];
    return Array.from({length:9},(_,i)=>{
      const sole=v=>({heel:v.slice(0,2),toe:v.slice(2,4),confidence:v[4]});
      const soles=i?{[foot(i-1)]:sole(row[i+1])}:{R:sole(row[0]),L:sole(row[1])};
      if(i===3||i===7){
        const toe=data.v9.trailingToeAt3And7[directions[d]][i===3?0:1];
        soles[i===3?"L":"R"]={toe,confidence:.25};
      }
      return {soles};
    });
  }
  // Compare like points on each side of a boundary. During heel landing
  // and toe-off use that extremity on BOTH drawings, never heel vs toe.
  function point(frame,side,kind) {
    const s=frame.soles[side];
    return kind==='flat'?mul(add(s.heel,s.toe),.5):s[kind];
  }
  const edgeKind=i=>['heel','flat','toe','toe'][(i+6)%4];
  const cache=new WeakMap();
  function offsets(row,d,h) {
    // Solve for small offsets b by minimising stance differences plus
    // first-difference and magnitude penalties. Do not move the pivot in
    // the atlas. All eight differences include the cyclic seam.
    let table=cache.get(row);
    if(!table){table=new Map();cache.set(row,table)}
    const key=d*1000+h;
    if(table.has(key))return table.get(key);
    const v=mul(vectors[d],.25);
    const edges=Array.from({length:8},(_,i)=>{
      const j=(i+1)%8, f=foot(i),a=row[i+1],b=row[j+1],kind=edgeKind(i);
      const w=f===foot(j)?Math.min(a.soles[f].confidence,b.soles[f].confidence):0;
      return {w,goal:w?sub(mul(sub(point(a,f,kind),point(b,f,kind)),h/202),v):[0,0]};
    });
    let b=edges.map(()=>[0,0]);
    for(let n=0;n<24;n++)b=edges.map((e,i)=>{
      const j=(i+7)%8,k=(i+1)%8,u=edges[j];
      const val=add(add(mul(b[j],u.w+.35),mul(b[k],e.w+.35)),
                    sub(mul(u.goal,u.w),mul(e.goal,e.w)));
      return cap(mul(val,1/(u.w+e.w+1.15)),Math.min(4,norm(v)*.19));
    });
    table.set(key,b);return b;
  }
  function visual(c,row,h,method) {
    if(c.mode==='interrupt'&&!c.running&&method!=='v9'){
      // Unexpected hostile detection cancels the route on a cell edge.
      // Carry only the remaining presentation error into neutral. The
      // simulated position, event time and heading are already final.
      const prev=visual(clock(320-1e-6,c.d),row,h,method);
      const u=clamp((c.t-320)/80);
      return add(c.p,mul(sub(prev,c.p),(1-u)*(1-u)));
    }
    if(!c.running||c.mode==='cycle'||c.mode==='idle')return c.p;
    if(method==='v9')return c.p.map(Math.round);
    const v=mul(vectors[c.d],.25), delta=offsets(row,c.d,h)[c.i];
    const limit=method==='lock'?Infinity:1;
    let enter=cap(add(mul(v,.5),delta),limit);
    let leave=cap(add(mul(v,-.5),delta),limit);
    // Interpolate correction endpoints. At a planned turn or arrival
    // both neighboring endpoints vanish. The last hold never backs up.
    if(c.mode!=='straight'){
      const n=Math.floor(c.t/80);
      if(n===0||n===12)enter=[0,0];
      if(n===11||n===15)leave=[0,0];
    }
    return add(c.p,add(mul(enter,1-c.phase),mul(leave,c.phase)));
  }
  Object.assign(api,{directions,vectors,turns,add,mul,sub,norm,foot,roll,route,clock,profile,
    point,edgeKind,offsets,visual});
})(typeof module==='object'?module.exports:globalThis.RigClock={});
